// backend/controllers/financeController.js
// FULL FILE CONTENT

const { FeeHead, Transaction } = require('../models/Finance');
const Student = require('../models/Student');
const AuditLog = require('../models/AuditLog');
const { Op } = require('sequelize');

// --- 1. FEE CONFIGURATION ---

exports.createFeeHead = async (req, res) => {
    try {
        const { name, amount, classId, sessionId, termId } = req.body;
        const fee = await FeeHead.create({
            tenant_id: req.tenantId,
            name,
            amount,
            class_level_id: classId || null, // null = all classes
            session_id: sessionId,
            term_id: termId
        });
        res.json({ message: 'Fee Head Created', fee });
    } catch (e) { res.status(500).json({ error: e.message }); }
};

exports.getFeeHeads = async (req, res) => { // NEW: Needed for UI
    try {
        const { sessionId, termId } = req.query;
        const fees = await FeeHead.findAll({
            where: { tenant_id: req.tenantId, session_id: sessionId, term_id: termId }
        });
        res.json(fees);
    } catch (e) { res.status(500).json({ error: e.message }); }
};

// --- 2. PAYMENT PROCESSING ---

exports.recordPayment = async (req, res) => {
    try {
        const { studentId, feeHeadId, amount, method, ref } = req.body;
        
        const student = await Student.findByPk(studentId);
        if (!student) return res.status(404).json({ error: 'Student not found' });

        const transaction = await Transaction.create({
            tenant_id: req.tenantId,
            student_id: studentId,
            class_id_at_payment: student.current_class_id,
            fee_head_id: feeHeadId || null,
            amount_paid: amount,
            payment_method: method,
            reference_number: ref,
            recorded_by_user_id: req.user.id
        });

        await AuditLog.create({
            tenant_id: req.tenantId, user_id: req.user.id,
            action: 'PAYMENT_RECEIVED', 
            details: `Collected ${amount} from ${student.admission_number}`
        });

        res.json({ message: 'Payment Recorded', transaction });
    } catch (e) { res.status(500).json({ error: e.message }); }
};

// --- 3. REPORTS & ANALYSIS ---

exports.getStudentFinancials = async (req, res) => { // NEW: Calculate Debt
    try {
        const { studentId, sessionId, termId } = req.query;
        const student = await Student.findByPk(studentId);
        if (!student) return res.status(404).json({ error: 'Student not found' });

        // A. Total Bill (What they should pay)
        // Find fees for their class OR global fees
        const applicableFees = await FeeHead.findAll({
            where: {
                tenant_id: req.tenantId,
                session_id: sessionId,
                term_id: termId,
                [Op.or]: [
                    { class_level_id: student.current_class_id },
                    { class_level_id: null }
                ]
            }
        });

        const totalDue = applicableFees.reduce((sum, fee) => sum + parseFloat(fee.amount), 0);

        // B. Total Paid
        const payments = await Transaction.findAll({
            where: { 
                tenant_id: req.tenantId, 
                student_id: studentId,
                // Ideally filtering by session/term via date, but simple sum for now
            }
        });

        const totalPaid = payments.reduce((sum, tx) => sum + parseFloat(tx.amount_paid), 0);

        res.json({
            student: { name: `${student.last_name} ${student.first_name}`, adm: student.admission_number },
            breakdown: applicableFees,
            summary: {
                totalDue,
                totalPaid,
                balance: totalDue - totalPaid
            },
            history: payments
        });

    } catch (e) { res.status(500).json({ error: e.message }); }
};

// --- PLACEHOLDERS (To satisfy server.js imports) ---
exports.lockPeriod = async (req, res) => res.json({ msg: 'todo' });
exports.createWaiver = async (req, res) => res.json({ msg: 'todo' });
exports.assignWaiver = async (req, res) => res.json({ msg: 'todo' });
exports.addInventoryItem = async (req, res) => res.json({ msg: 'todo' });
exports.getInventory = async (req, res) => res.json({ msg: 'todo' });
exports.sellItem = async (req, res) => res.json({ msg: 'todo' });
exports.approveRefund = async (req, res) => res.json({ msg: 'todo' });