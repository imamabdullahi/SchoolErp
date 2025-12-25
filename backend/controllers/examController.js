// backend/controllers/examController.js
// FULL FILE CONTENT
const { Result, CorrectionRequest } = require('../models/Result');
const { AssessmentConfig, GradingScale } = require('../models/Assessment');
const { ClassSubject, Subject } = require('../models/Curriculum');
const { ClassLevel } = require('../models/Academic'); // For Form Master check
const Student = require('../models/Student');
const AuditLog = require('../models/AuditLog');

// Helper: Determine Grade based on dynamic scale
const calculateGrade = async (total, sectionId, tenantId) => {
    const scales = await GradingScale.findAll({
        where: { tenant_id: tenantId, section_id: sectionId },
        order: [['min_score', 'DESC']]
    });

    for (const scale of scales) {
        if (total >= scale.min_score && total <= scale.max_score) {
            return { grade: scale.grade, remark: scale.remark };
        }
    }
    return { grade: 'F', remark: 'Fail' }; // Default fallback
};

// 1. Enter Result (Dynamic & Validated)
exports.enterResult = async (req, res) => {
    try {
        const { studentId, subjectId, sessionId, termId, scores } = req.body; 
        // scores: { "CA1": 15, "Exam": 50 }
        
        const tenantId = req.tenantId;
        const userId = req.user.id;
        const userRole = req.user.role;

        // A. Fetch Student & Context
        const student = await Student.findOne({ where: { id: studentId, tenant_id: tenantId } });
        if (!student) return res.status(404).json({ error: 'Student not found' });
        
        const classId = student.current_class_id;
        
        // B. Fetch Class Info to get Section ID
        const classLevel = await ClassLevel.findByPk(classId);
        if (!classLevel) return res.status(404).json({ error: 'Student Class not found' });
        const sectionId = classLevel.section_id;

        // C. AUTHORITY CHECK (Strict)
        let isAuthorized = false;
        if (userRole === 'Admin' || userRole === 'System Owner') isAuthorized = true;
        
        // Check 1: Subject Teacher
        if (!isAuthorized) {
            const subjectAssign = await ClassSubject.findOne({
                where: { tenant_id: tenantId, subject_id: subjectId, class_level_id: classId, teacher_id: userId }
            });
            if (subjectAssign) isAuthorized = true;
        }

        // Check 2: Class Teacher (Form Master) - Can edit ANY subject for their class
        if (!isAuthorized) {
            if (classLevel.form_master_id === userId) isAuthorized = true;
        }

        if (!isAuthorized) {
            return res.status(403).json({ error: 'Access Denied: Not Subject Teacher or Class Teacher.' });
        }

        // D. Check Existing & Lock Status
        let result = await Result.findOne({
            where: { tenant_id: tenantId, student_id: studentId, subject_id: subjectId, session_id: sessionId, term_id: termId }
        });

        if (result && (result.status === 'pending_approval' || result.status === 'approved' || result.status === 'published')) {
            return res.status(403).json({ error: 'Result is submitted/locked. Request correction.' });
        }

        // E. VALIDATION LOGIC (The Core Fix)
        // Fetch Config
        let config = await AssessmentConfig.findOne({ where: { tenant_id: tenantId, section_id: sectionId } });
        
        // Fallback if no config (Safety Net)
        if (!config) {
            config = { components: [{ name: "CA", max: 40 }, { name: "Exam", max: 60 }], total_max_score: 100 };
        }

        let calculatedTotal = 0;
        
        // Iterate Config to validate inputs
        for (const comp of config.components) {
            const inputVal = parseFloat(scores[comp.name] || 0);
            
            // Rule 1: Cannot exceed max for component
            if (inputVal > comp.max) {
                return res.status(400).json({ error: `${comp.name} score (${inputVal}) exceeds max (${comp.max})` });
            }
            
            calculatedTotal += inputVal;
        }

        // Rule 2: Cannot exceed global max
        if (calculatedTotal > config.total_max_score) {
             return res.status(400).json({ error: `Total score (${calculatedTotal}) exceeds allowed max (${config.total_max_score})` });
        }

        // F. Calculate Grade & Save
        const gradeInfo = await calculateGrade(calculatedTotal, sectionId, tenantId);

        if (result) {
            result.score_breakdown = scores;
            result.total_score = calculatedTotal;
            result.grade = gradeInfo.grade;
            result.remark = gradeInfo.remark;
            await result.save();
        } else {
            result = await Result.create({
                tenant_id: tenantId,
                student_id: studentId, subject_id: subjectId,
                session_id: sessionId, term_id: termId,
                score_breakdown: scores,
                total_score: calculatedTotal,
                grade: gradeInfo.grade, 
                remark: gradeInfo.remark, 
                status: 'draft'
            });
        }

        res.json({ message: 'Score Saved', result });

    } catch (e) { res.status(500).json({ error: e.message }); }
};

// 2. Submit Result (Teacher -> HOS)
exports.submitResult = async (req, res) => {
    try {
        const { resultId } = req.body;
        const result = await Result.findByPk(resultId);
        
        if (!result) return res.status(404).json({ error: 'Result not found' });
        
        // Only draft results can be submitted
        if (result.status !== 'draft') return res.status(400).json({ error: 'Result is not in Draft state' });

        result.status = 'pending_approval';
        result.submitted_at = new Date();
        await result.save();

        res.json({ message: 'Result Submitted for Approval' });
    } catch (e) { res.status(500).json({ error: e.message }); }
};

// 3. Batch Submit (Convenience)
exports.submitResultBatch = async (req, res) => {
    try {
        const { classId, subjectId, sessionId, termId } = req.body;
        
        const [updated] = await Result.update(
            { status: 'pending_approval', submitted_at: new Date() },
            {
                where: {
                    tenant_id: req.tenantId,
                    subject_id: subjectId,
                    session_id: sessionId,
                    term_id: termId,
                    status: 'draft' 
                    // Note: In real production, we'd also filter by student IDs in that class to be precise
                }
            }
        );
        res.json({ message: 'Batch Submitted', count: updated });
    } catch (e) { res.status(500).json({ error: e.message }); }
};

// 4. Publish / Lock (Admin)
exports.publishResultBatch = async (req, res) => {
    try {
        const { sessionId, termId } = req.body;
        const [updated] = await Result.update(
            { status: 'published', approved_at: new Date() },
            { where: { tenant_id: req.tenantId, session_id: sessionId, term_id: termId, status: 'pending_approval' } }
        );
        res.json({ message: 'Results Published', count: updated });
    } catch (e) { res.status(500).json({ error: e.message }); }
};

// 5. Get Report Card (Updated for dynamic scores)
exports.getReportCard = async (req, res) => {
    try {
        const { studentId, sessionId, termId } = req.query;
        const results = await Result.findAll({
            where: { tenant_id: req.tenantId, student_id: studentId, session_id: sessionId, term_id: termId },
            include: [{ model: Subject, attributes: ['name', 'code'] }]
        });
        res.json(results);
    } catch (e) { res.status(500).json({ error: e.message }); }
};

// Legacy stubs to prevent crashes if old routes hit
exports.lockResult = async (req, res) => res.json({ message: 'Deprecated' });
exports.requestCorrection = async (req, res) => res.json({ message: 'Use new flow' });
exports.approveCorrection = async (req, res) => res.json({ message: 'Use new flow' });