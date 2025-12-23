// backend/controllers/academicController.js
// FULL FILE CONTENT

const Student = require('../models/Student');
const AuditLog = require('../models/AuditLog');
const { Period, Timetable, StudentElective } = require('../models/Timetable');
const { Session, Term } = require('../models/Academic');
const { Subject } = require('../models/Curriculum');
const { Op } = require('sequelize');

// --- CALENDAR MANAGEMENT ---

exports.getAcademicCalendar = async (req, res) => {
    try {
        const sessions = await Session.findAll({
            where: { tenant_id: req.tenantId },
            include: [{ model: Term }],
            order: [['start_date', 'DESC']]
        });
        res.json(sessions);
    } catch (e) { res.status(500).json({ error: e.message }); }
};

exports.createSession = async (req, res) => {
    try {
        const { name, startDate, endDate } = req.body;
        const session = await Session.create({
            tenant_id: req.tenantId, 
            name, 
            start_date: startDate, 
            end_date: endDate,
            is_current: false 
        });
        res.json(session);
    } catch (e) { res.status(500).json({ error: e.message }); }
};

exports.updateSession = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, startDate, endDate } = req.body;
        
        const session = await Session.findOne({ where: { id, tenant_id: req.tenantId } });
        if (!session) return res.status(404).json({ error: 'Session not found' });

        if (name) session.name = name;
        if (startDate) session.start_date = startDate;
        if (endDate) session.end_date = endDate;
        
        await session.save();
        res.json({ message: 'Session updated', session });
    } catch (e) { res.status(500).json({ error: e.message }); }
};

exports.deleteSession = async (req, res) => {
    try {
        const { id } = req.params;
        const session = await Session.findOne({ where: { id, tenant_id: req.tenantId } });
        if (!session) return res.status(404).json({ error: 'Session not found' });

        // Safety 1: Is it Active?
        if (session.is_current) return res.status(400).json({ error: 'Cannot delete the ACTIVE Session. Switch to another one first.' });

        // Safety 2: Does it have Terms?
        const termCount = await Term.count({ where: { session_id: id } });
        if (termCount > 0) return res.status(400).json({ error: 'Cannot delete Session: It has Terms. Delete them first.' });

        await session.destroy();
        res.json({ message: 'Session deleted' });
    } catch (e) { res.status(500).json({ error: e.message }); }
};

exports.createTerm = async (req, res) => {
    try {
        const { name, sessionId } = req.body;
        const session = await Session.findOne({ where: { id: sessionId, tenant_id: req.tenantId } });
        if (!session) return res.status(404).json({ error: 'Session not found' });

        const term = await Term.create({
            tenant_id: req.tenantId, 
            name, 
            session_id: sessionId,
            is_current: false
        });
        res.json(term);
    } catch (e) { res.status(500).json({ error: e.message }); }
};

exports.updateTerm = async (req, res) => {
    try {
        const { id } = req.params;
        const { name } = req.body;
        
        const term = await Term.findOne({ where: { id, tenant_id: req.tenantId } });
        if (!term) return res.status(404).json({ error: 'Term not found' });

        if (name) term.name = name;
        await term.save();
        
        res.json({ message: 'Term updated', term });
    } catch (e) { res.status(500).json({ error: e.message }); }
};

exports.deleteTerm = async (req, res) => {
    try {
        const { id } = req.params;
        const term = await Term.findOne({ where: { id, tenant_id: req.tenantId } });
        if (!term) return res.status(404).json({ error: 'Term not found' });

        if (term.is_current) return res.status(400).json({ error: 'Cannot delete the ACTIVE Term.' });

        await term.destroy();
        res.json({ message: 'Term deleted' });
    } catch (e) { res.status(500).json({ error: e.message }); }
};

exports.setCurrentSession = async (req, res) => {
    try {
        const { sessionId, termId } = req.body;
        const tenantId = req.tenantId;

        await Session.update({ is_current: false }, { where: { tenant_id: tenantId } });
        await Term.update({ is_current: false }, { where: { tenant_id: tenantId } });

        await Session.update({ is_current: true }, { where: { id: sessionId, tenant_id: tenantId } });
        
        if (termId) {
            const term = await Term.findOne({ where: { id: termId, session_id: sessionId } });
            if (!term) return res.status(400).json({ error: 'Term does not belong to this Session' });
            await Term.update({ is_current: true }, { where: { id: termId, tenant_id: tenantId } });
        }

        await AuditLog.create({
            tenant_id: tenantId, user_id: req.user.id,
            action: 'ACADEMIC_CALENDAR_UPDATE',
            details: `Set Active Session: ${sessionId}, Term: ${termId}`
        });

        res.json({ message: 'Academic Calendar Updated' });
    } catch (e) { res.status(500).json({ error: e.message }); }
};

// --- STUDENT LIFECYCLE ---

exports.withdrawStudent = async (req, res) => {
    try {
        const { studentId, reason } = req.body;
        const student = await Student.findOne({ where: { id: studentId, tenant_id: req.tenantId } });
        if (!student) return res.status(404).json({ error: 'Student not found' });
        student.status = 'withdrawn';
        student.withdrawal_reason = reason;
        await student.save();
        await AuditLog.create({
            tenant_id: req.tenantId, user_id: req.user.id,
            action: 'STUDENT_WITHDRAWN', details: `Student ${student.admission_number} withdrawn. Reason: ${reason}`
        });
        res.json({ message: 'Student withdrawn successfully.', student });
    } catch (e) { res.status(500).json({ error: e.message }); }
};

exports.readmitStudent = async (req, res) => {
    try {
        const { studentId, newClassId, newArmId } = req.body;
        const student = await Student.findOne({ where: { id: studentId, tenant_id: req.tenantId } });
        if (!student) return res.status(404).json({ error: 'Student not found' });
        student.status = 'active';
        student.withdrawal_reason = null;
        student.current_class_id = newClassId;
        student.current_arm_id = newArmId;
        await student.save();
        await AuditLog.create({
            tenant_id: req.tenantId, user_id: req.user.id,
            action: 'STUDENT_READMITTED', details: `Student ${student.admission_number} re-admitted.`
        });
        res.json({ message: 'Student re-admitted successfully.', student });
    } catch (e) { res.status(500).json({ error: e.message }); }
};

// --- TIMETABLE & SCHEDULING (UPDATED) ---

exports.getPeriods = async (req, res) => { // NEW
    try {
        const periods = await Period.findAll({ 
            where: { tenant_id: req.tenantId },
            order: [['start_time', 'ASC']]
        });
        res.json(periods);
    } catch (e) { res.status(500).json({ error: e.message }); }
};

exports.createPeriod = async (req, res) => {
    try {
        const { name, start, end } = req.body; // 'day' removed from Period definition?
        // Wait, Period is usually generic (e.g. "1st Period 8:00-8:40"), applies to ALL days.
        // Let's stick to generic periods for simplicity. 
        
        const period = await Period.create({
            tenant_id: req.tenantId, 
            name, 
            start_time: start, 
            end_time: end,
            day_of_week: 'ALL' // Dummy value if schema requires it, or we handle days in Timetable
        });
        res.json(period);
    } catch (e) { res.status(500).json({ error: e.message }); }
};

exports.getTimetable = async (req, res) => { // NEW
    try {
        const { classArmId } = req.query;
        if (!classArmId) return res.status(400).json({ error: 'Class Arm ID required' });

        const slots = await Timetable.findAll({
            where: { tenant_id: req.tenantId, class_arm_id: classArmId },
            include: [
                { model: Period },
                { model: Subject, attributes: ['name', 'code'] },
                { model: require('../models/User'), as: 'Teacher', attributes: ['username'] }
            ]
        });
        res.json(slots);
    } catch (e) { res.status(500).json({ error: e.message }); }
};

exports.assignSlot = async (req, res) => {
    try {
        const { classArmId, subjectId, teacherId, periodId, day } = req.body; // Added 'day'
        const tenantId = req.tenantId;

        // 1. Check Teacher Conflict (Teacher cannot be in two classes at same time/day)
        const teacherBusy = await Timetable.findOne({
            where: { 
                tenant_id: tenantId, 
                teacher_id: teacherId, 
                period_id: periodId,
                day_of_week: day // NEW CHECK
            }
        });
        if (teacherBusy) return res.status(409).json({ error: `Teacher is already booked on ${day} at this time.` });

        // 2. Check Class Conflict (Class cannot have 2 subjects at same time)
        // We generally overwrite or error. Let's overwrite/upsert.
        
        // Find existing slot for this class+day+period
        const existing = await Timetable.findOne({
            where: {
                tenant_id: tenantId,
                class_arm_id: classArmId,
                period_id: periodId,
                day_of_week: day // NEW CHECK
            }
        });

        if (existing) {
            existing.subject_id = subjectId;
            existing.teacher_id = teacherId;
            await existing.save();
            return res.json({ message: 'Timetable updated', slot: existing });
        }

        // Create new
        const slot = await Timetable.create({
            tenant_id: tenantId, 
            class_arm_id: classArmId, 
            subject_id: subjectId, 
            teacher_id: teacherId, 
            period_id: periodId,
            day_of_week: day // Store the specific day (Monday)
        });
        res.json({ message: 'Timetable slot assigned.', slot });
    } catch (e) { res.status(500).json({ error: e.message }); }
};

// --- ELECTIVES ---

exports.enrollElective = async (req, res) => {
    try {
        const { studentId, subjectId } = req.body;
        const subject = await Subject.findByPk(subjectId);
        if (subject.is_core) return res.status(400).json({ error: 'Cannot manually enroll in Core subject.' });
        const enrollment = await StudentElective.create({
            tenant_id: req.tenantId, student_id: studentId, subject_id: subjectId
        });
        res.json({ message: 'Enrolled in elective.', enrollment });
    } catch (e) { res.status(500).json({ error: e.message }); }
};