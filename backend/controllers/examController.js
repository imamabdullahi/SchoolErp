// backend/controllers/examController.js
// FULL FILE CONTENT

const { Result, CorrectionRequest } = require('../models/Result');
const { Subject } = require('../models/Curriculum');
const Student = require('../models/Student');
const AuditLog = require('../models/AuditLog');
const { Op } = require('sequelize');

// Helper: Calculate Grade
const calculateGrade = (total) => {
    if (total >= 70) return { grade: 'A', remark: 'Excellent' };
    if (total >= 60) return { grade: 'B', remark: 'Very Good' };
    if (total >= 50) return { grade: 'C', remark: 'Good' };
    if (total >= 45) return { grade: 'D', remark: 'Pass' };
    if (total >= 40) return { grade: 'E', remark: 'Poor' };
    return { grade: 'F', remark: 'Fail' };
};

// 1. Enter Result (Teacher/Admin)
exports.enterResult = async (req, res) => {
    try {
        const { studentId, subjectId, sessionId, termId, ca, exam } = req.body;
        const tenantId = req.tenantId;

        // Check if result exists
        let result = await Result.findOne({
            where: { 
                tenant_id: tenantId, student_id: studentId, subject_id: subjectId, 
                session_id: sessionId, term_id: termId 
            }
        });

        // Safety: Locked Check
        if (result && result.status === 'locked') {
            return res.status(403).json({ error: 'Result is LOCKED. Request a correction.' });
        }

        const caScore = parseFloat(ca) || 0;
        const examScore = parseFloat(exam) || 0;
        const total = caScore + examScore;
        const { grade, remark } = calculateGrade(total);

        if (result) {
            // Update existing
            result.ca_score = caScore;
            result.exam_score = examScore;
            result.total_score = total;
            result.grade = grade;
            result.remark = remark;
            await result.save();
        } else {
            // Create new
            result = await Result.create({
                tenant_id: tenantId,
                student_id: studentId, subject_id: subjectId,
                session_id: sessionId, term_id: termId,
                ca_score: caScore, exam_score: examScore, total_score: total,
                grade, remark, status: 'draft'
            });
        }

        res.json({ message: 'Result Saved', result });

    } catch (e) { res.status(500).json({ error: e.message }); }
};

// 2. Lock Result (Freeze it)
exports.lockResult = async (req, res) => {
    try {
        const { resultId } = req.body;
        const result = await Result.findByPk(resultId);
        if (!result) return res.status(404).json({ error: 'Result not found' });
        
        result.status = 'locked';
        await result.save();
        
        await AuditLog.create({
            tenant_id: req.tenantId, user_id: req.user.id,
            action: 'RESULT_LOCKED', details: `Locked Result ID ${resultId}`
        });

        res.json({ message: 'Result Locked.' });
    } catch (e) { res.status(500).json({ error: e.message }); }
};

// 3. Get Student Report Card (For a specific term)
exports.getReportCard = async (req, res) => {
    try {
        const { studentId, sessionId, termId } = req.query;
        if (!studentId || !sessionId || !termId) return res.status(400).json({ error: 'Missing parameters' });

        const results = await Result.findAll({
            where: { 
                tenant_id: req.tenantId, 
                student_id: studentId, 
                session_id: sessionId, 
                term_id: termId 
            },
            include: [{ model: Subject, attributes: ['name', 'code'] }]
        });

        res.json(results);
    } catch (e) { res.status(500).json({ error: e.message }); }
};

// 4. Correction Workflow
exports.requestCorrection = async (req, res) => {
    try {
        const { resultId, reason } = req.body;
        const request = await CorrectionRequest.create({
            tenant_id: req.tenantId,
            result_id: resultId,
            requested_by_user_id: req.user.id,
            reason,
            status: 'pending'
        });
        res.json({ message: 'Correction Requested', request });
    } catch (e) { res.status(500).json({ error: e.message }); }
};

exports.approveCorrection = async (req, res) => {
    try {
        const { requestId } = req.body;
        const request = await CorrectionRequest.findByPk(requestId);
        if (!request) return res.status(404).json({ error: 'Request not found' });

        const result = await Result.findByPk(request.result_id);
        result.status = 'draft'; // Unlock
        await result.save();

        request.status = 'approved';
        await request.save();

        await AuditLog.create({
            tenant_id: req.tenantId, user_id: req.user.id,
            action: 'CORRECTION_APPROVED', details: `Unlocked Result ID ${result.id}`
        });

        res.json({ message: 'Result Unlocked.' });
    } catch (e) { res.status(500).json({ error: e.message }); }
};