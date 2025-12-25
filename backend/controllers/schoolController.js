// backend/controllers/schoolController.js
// FULL FILE CONTENT
const { Section, ClassLevel, ClassArm, Session } = require('../models/Academic');
const Student = require('../models/Student');
const User = require('../models/User'); // For authority checks
const AuditLog = require('../models/AuditLog');
const { Op } = require('sequelize');
const sequelize = require('../config/database');

// --- 1. SECTION MANAGEMENT ---
exports.createSection = async (req, res) => {
    try {
        const { name } = req.body;
        const section = await Section.create({
            tenant_id: req.tenantId,
            name
        });
        res.json(section);
    } catch (e) { res.status(500).json({ error: e.message }); }
};

exports.updateSection = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, headOfSectionId } = req.body; // Added headOfSectionId support
        
        const section = await Section.findOne({ where: { id, tenant_id: req.tenantId } });
        if (!section) return res.status(404).json({ error: 'Section not found' });
        
        if (name) section.name = name;
        if (headOfSectionId !== undefined) section.head_of_section_id = headOfSectionId || null;
        
        await section.save();
        res.json({ message: 'Section updated', section });
    } catch (e) { res.status(500).json({ error: e.message }); }
};

exports.deleteSection = async (req, res) => {
    try {
        const { id } = req.params;
        const tenantId = req.tenantId;
        const count = await ClassLevel.count({ where: { section_id: id, tenant_id: tenantId } });
        if (count > 0) return res.status(400).json({ error: 'Cannot delete Section: It contains Classes. Delete them first.' });
        await Section.destroy({ where: { id, tenant_id: tenantId } });
        res.json({ message: 'Section deleted' });
    } catch (e) { res.status(500).json({ error: e.message }); }
};

exports.getHierarchy = async (req, res) => {
    try {
        const sections = await Section.findAll({
            where: { tenant_id: req.tenantId },
            include: [
                { model: User, as: 'HeadOfSection', attributes: ['id', 'username'] }, // Fetch HOS
                {
                    model: ClassLevel,
                    include: [
                        { model: ClassArm },
                        { model: User, as: 'FormMaster', attributes: ['id', 'username'] } // Fetch Form Master
                    ]
                }
            ],
            order: [['name', 'ASC']]
        });
        
        const orphanClasses = await ClassLevel.findAll({
            where: { tenant_id: req.tenantId, section_id: null },
            include: [ClassArm, { model: User, as: 'FormMaster', attributes: ['id', 'username'] }]
        });
        res.json({ sections, orphanClasses });
    } catch (e) { res.status(500).json({ error: e.message }); }
};

// --- 2. CLASS MANAGEMENT ---
exports.createClass = async (req, res) => {
    try {
        const { name, sectionId } = req.body;
        const newClass = await ClassLevel.create({
            tenant_id: req.tenantId,
            name,
            section_id: sectionId || null
        });
        await AuditLog.create({
            tenant_id: req.tenantId, user_id: req.user.id,
            action: 'CLASS_CREATED', details: `Created Class: ${name}`
        });
        res.status(201).json(newClass);
    } catch (e) { res.status(500).json({ error: e.message }); }
};

exports.updateClass = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, sectionId, formMasterId } = req.body; // Added formMasterId support
        
        const classLevel = await ClassLevel.findOne({ where: { id, tenant_id: req.tenantId } });
        if (!classLevel) return res.status(404).json({ error: 'Class not found' });
        
        if (name) classLevel.name = name;
        if (sectionId !== undefined) classLevel.section_id = sectionId || null; 
        if (formMasterId !== undefined) classLevel.form_master_id = formMasterId || null;

        await classLevel.save();
        res.json({ message: 'Class updated', classLevel });
    } catch (e) { res.status(500).json({ error: e.message }); }
};

exports.deleteClass = async (req, res) => {
    try {
        const { id } = req.params;
        const tenantId = req.tenantId;
        const armCount = await ClassArm.count({ where: { class_level_id: id, tenant_id: tenantId } });
        if (armCount > 0) return res.status(400).json({ error: 'Cannot delete Class: It has Arms defined. Delete them first.' });
        const studentCount = await Student.count({ where: { current_class_id: id, tenant_id: tenantId } });
        if (studentCount > 0) return res.status(400).json({ error: 'Cannot delete Class: Students are currently enrolled.' });
        await ClassLevel.destroy({ where: { id, tenant_id: tenantId } });
        res.json({ message: 'Class deleted' });
    } catch (e) { res.status(500).json({ error: e.message }); }
};

// --- 3. ARM MANAGEMENT ---
exports.createArm = async (req, res) => {
    try {
        const { name, classLevelId } = req.body;
        const newArm = await ClassArm.create({
            tenant_id: req.tenantId,
            name,
            class_level_id: classLevelId
        });
        res.status(201).json(newArm);
    } catch (e) { res.status(500).json({ error: e.message }); }
};

exports.updateArm = async (req, res) => {
    try {
        const { id } = req.params;
        const { name } = req.body;
        
        const arm = await ClassArm.findOne({ where: { id, tenant_id: req.tenantId } });
        if (!arm) return res.status(404).json({ error: 'Arm not found' });
        if (name) arm.name = name;
        await arm.save();
        
        res.json({ message: 'Arm updated', arm });
    } catch (e) { res.status(500).json({ error: e.message }); }
};

exports.deleteArm = async (req, res) => {
    try {
        const { id } = req.params;
        const tenantId = req.tenantId;
        const studentCount = await Student.count({ where: { current_arm_id: id, tenant_id: tenantId } });
        if (studentCount > 0) return res.status(400).json({ error: 'Cannot delete Arm: Students are currently enrolled.' });
        await ClassArm.destroy({ where: { id, tenant_id: tenantId } });
        res.json({ message: 'Arm deleted' });
    } catch (e) { res.status(500).json({ error: e.message }); }
};

// --- 4. STUDENT ADMISSION ---
exports.admitStudent = async (req, res) => {
    const t = await sequelize.transaction();
    try {
        const { 
            firstName, lastName, otherNames, dob, gender,
            admissionNumber, 
            classId, armId, sessionId, termId,
            parentName, parentPhone, parentEmail, address 
        } = req.body;
        const tenantId = req.tenantId;

        // SANITIZATION: Convert empty strings to null for integers
        const cleanArmId = armId === '' ? null : armId;
        const cleanSessionId = sessionId === '' ? null : sessionId;
        const cleanTermId = termId === '' ? null : termId;

        // Auto-Generate Admission Number
        let finalAdmNum = admissionNumber;
        if (!finalAdmNum) {
            const year = new Date().getFullYear();
            const random = Math.floor(1000 + Math.random() * 9000);
            finalAdmNum = `${year}-${random}`; 
        }

        // Check duplicate
        const existing = await Student.findOne({ where: { tenant_id: tenantId, admission_number: finalAdmNum } });
        if (existing) {
            await t.rollback();
            return res.status(400).json({ error: `Admission Number ${finalAdmNum} already exists` });
        }

        const student = await Student.create({
            tenant_id: tenantId,
            first_name: firstName, 
            last_name: lastName, 
            other_names: otherNames,
            date_of_birth: dob, 
            gender: gender,
            admission_number: finalAdmNum,
            current_class_id: classId, 
            current_arm_id: cleanArmId,
            admission_session_id: cleanSessionId, 
            admission_term_id: cleanTermId,
            parent_name: parentName,
            parent_phone: parentPhone,
            parent_email: parentEmail,
            home_address: address,
            status: 'active'
        }, { transaction: t });

        await AuditLog.create({
            tenant_id: tenantId, user_id: req.user.id,
            action: 'STUDENT_ADMITTED', details: `Admitted ${firstName} ${lastName} (${finalAdmNum})`
        }, { transaction: t });

        await t.commit();
        res.status(201).json(student);
    } catch (error) {
        await t.rollback();
        res.status(500).json({ error: error.message });
    }
};

exports.getStudents = async (req, res) => {
    try {
        const students = await Student.findAll({ 
            where: { tenant_id: req.tenantId },
            include: [
                { model: ClassLevel, as: 'Class', attributes: ['name'] },
                { model: ClassArm, as: 'Arm', attributes: ['name'] }
            ],
            order: [['createdAt', 'DESC']]
        });
        res.json(students);
    } catch (e) { res.status(500).json({ error: e.message }); }
};

exports.bulkImportStudents = async (req, res) => {
    res.json({ message: 'Bulk Import Logic will go here' });
};