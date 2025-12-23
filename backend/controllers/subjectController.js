// backend/controllers/subjectController.js
// FULL FILE CONTENT

const { Subject, ClassSubject } = require('../models/Curriculum');
const { ClassLevel } = require('../models/Academic');
const User = require('../models/User'); // For teacher validation
const AuditLog = require('../models/AuditLog');

// --- SUBJECT POOL (CRUD) ---

exports.getAllSubjects = async (req, res) => {
    try {
        const subjects = await Subject.findAll({
            where: { tenant_id: req.tenantId },
            order: [['name', 'ASC']]
        });
        res.json(subjects);
    } catch (e) { res.status(500).json({ error: e.message }); }
};

exports.createSubject = async (req, res) => {
    try {
        const { name, code, isCore, department } = req.body;
        const subject = await Subject.create({
            tenant_id: req.tenantId,
            name, code, is_core: isCore, department
        });
        res.status(201).json(subject);
    } catch (e) { res.status(500).json({ error: e.message }); }
};

exports.updateSubject = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, code, isCore, department } = req.body;
        
        const subject = await Subject.findOne({ where: { id, tenant_id: req.tenantId } });
        if (!subject) return res.status(404).json({ error: 'Subject not found' });

        if (name) subject.name = name;
        if (code !== undefined) subject.code = code;
        if (isCore !== undefined) subject.is_core = isCore;
        if (department !== undefined) subject.department = department;

        await subject.save();
        res.json({ message: 'Subject updated', subject });
    } catch (e) { res.status(500).json({ error: e.message }); }
};

exports.deleteSubject = async (req, res) => {
    try {
        const { id } = req.params;
        const subject = await Subject.findOne({ where: { id, tenant_id: req.tenantId } });
        if (!subject) return res.status(404).json({ error: 'Subject not found' });

        await subject.destroy();
        
        res.json({ message: 'Subject deleted' });
    } catch (e) { res.status(500).json({ error: e.message }); }
};

// --- CURRICULUM & TEACHER ASSIGNMENT ---

exports.assignToClasses = async (req, res) => {
    try {
        const { subjectId, classIds } = req.body; // classIds is array [1, 2, 3]
        const tenantId = req.tenantId;

        // 1. Clear existing assignments for this subject
        await ClassSubject.destroy({ 
            where: { subject_id: subjectId, tenant_id: tenantId } 
        });

        if (classIds && classIds.length > 0) {
            const bulkData = classIds.map(classId => ({
                tenant_id: tenantId,
                subject_id: subjectId,
                class_level_id: classId,
                teacher_id: null // Initially no teacher
            }));
            await ClassSubject.bulkCreate(bulkData);
        }

        res.json({ message: 'Classes assigned successfully' });
    } catch (e) { res.status(500).json({ error: e.message }); }
};

exports.assignTeacher = async (req, res) => {
    try {
        const { classSubjectId, teacherId } = req.body;
        
        const assignment = await ClassSubject.findOne({ where: { id: classSubjectId, tenant_id: req.tenantId } });
        if (!assignment) return res.status(404).json({ error: 'Subject Assignment not found' });

        assignment.teacher_id = teacherId || null; // Allow unassigning
        await assignment.save();

        res.json({ message: 'Teacher Assigned', assignment });
    } catch (e) { res.status(500).json({ error: e.message }); }
};

exports.getAssignments = async (req, res) => {
    try {
        const links = await ClassSubject.findAll({ 
            where: { tenant_id: req.tenantId },
            include: [
                { model: Subject, attributes: ['name', 'code'] },
                { model: ClassLevel, attributes: ['name'] },
                { model: User, as: 'Teacher', attributes: ['username'] }
            ]
        });
        res.json(links);
    } catch (e) { res.status(500).json({ error: e.message }); }
};