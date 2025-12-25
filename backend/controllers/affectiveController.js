// backend/controllers/affectiveController.js
// FULL FILE CONTENT
const { StudentBehaviour, AttendanceRecord, BehaviourConfig } = require('../models/Assessment');
const { ClassLevel } = require('../models/Academic');
const Student = require('../models/Student');
const AuditLog = require('../models/AuditLog');

// 1. Get Class Data (Students + Current Behaviour/Attendance)
exports.getClassSheet = async (req, res) => {
    try {
        const { classId, sessionId, termId } = req.query;
        
        // Authority Check: Is user the Form Master?
        if (req.user.role !== 'Admin') {
            const classInfo = await ClassLevel.findByPk(classId);
            if (!classInfo || classInfo.form_master_id !== req.user.id) {
                return res.status(403).json({ error: 'Access Denied: You are not the Form Master.' });
            }
        }

        // Fetch Students
        const students = await Student.findAll({
            where: { tenant_id: req.tenantId, current_class_id: classId },
            attributes: ['id', 'first_name', 'last_name', 'admission_number']
        });

        // Fetch Existing Records
        const [behaviours, attendance] = await Promise.all([
            StudentBehaviour.findAll({ where: { tenant_id: req.tenantId, session_id: sessionId, term_id: termId } }),
            AttendanceRecord.findAll({ where: { tenant_id: req.tenantId, session_id: sessionId, term_id: termId } })
        ]);

        // Merge Data
        const sheet = students.map(stu => {
            const beh = behaviours.find(b => b.student_id === stu.id);
            const att = attendance.find(a => a.student_id === stu.id);
            return {
                student: stu,
                behaviour: beh ? beh.ratings : {},
                attendance: att ? { total: att.total_days_open, present: att.days_present } : { total: 0, present: 0 }
            };
        });

        res.json(sheet);
    } catch (e) { res.status(500).json({ error: e.message }); }
};

// 2. Save Batch Data
exports.saveBatch = async (req, res) => {
    try {
        const { classId, sessionId, termId, data } = req.body; 
        // data: [{ studentId: 1, attendance: {total, present}, behaviour: {Punctuality: 5} }]

        for (const item of data) {
            // Save Attendance
            if (item.attendance) {
                const [attRecord] = await AttendanceRecord.findOrCreate({
                    where: { 
                        tenant_id: req.tenantId, 
                        student_id: item.studentId, 
                        session_id: sessionId, 
                        term_id: termId 
                    }
                });
                attRecord.total_days_open = item.attendance.total || 0;
                attRecord.days_present = item.attendance.present || 0;
                await attRecord.save();
            }

            // Save Behaviour
            if (item.behaviour) {
                const [behRecord] = await StudentBehaviour.findOrCreate({
                    where: { 
                        tenant_id: req.tenantId, 
                        student_id: item.studentId, 
                        session_id: sessionId, 
                        term_id: termId 
                    }
                });
                behRecord.ratings = item.behaviour;
                await behRecord.save();
            }
        }

        await AuditLog.create({
            tenant_id: req.tenantId, user_id: req.user.id,
            action: 'AFFECTIVE_UPDATE', details: `Updated records for Class ${classId}`
        });

        res.json({ message: 'Records Saved' });
    } catch (e) { res.status(500).json({ error: e.message }); }
};