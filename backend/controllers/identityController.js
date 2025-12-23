// backend/controllers/identityController.js
// FULL FILE CONTENT

const { IDCard, IDCardLog } = require('../models/Identity');
const Student = require('../models/Student');
const AuditLog = require('../models/AuditLog');
const { v4: uuidv4 } = require('uuid'); // We need to install this: npm install uuid

// --- ID CARDS ---

// 1. Issue or Reprint Card
exports.issueCard = async (req, res) => {
    try {
        const { studentId, expiryDate, reason, action } = req.body; // action: 'issued' or 'reprinted'
        const tenantId = req.tenantId;

        // If Reprint, mark old active cards as 'revoked'
        if (action === 'reprinted') {
            await IDCard.update(
                { status: 'revoked' },
                { where: { tenant_id: tenantId, student_id: studentId, status: 'active' } }
            );
        }

        // Create New Card
        const cardNumber = `ID-${new Date().getFullYear()}-${Math.floor(Math.random() * 10000)}`;
        const qrData = JSON.stringify({ sid: studentId, tenant: tenantId, card: cardNumber });

        const newCard = await IDCard.create({
            tenant_id: tenantId,
            student_id: studentId,
            card_number: cardNumber,
            issue_date: new Date(),
            expiry_date: expiryDate,
            qr_code_data: qrData,
            status: 'active'
        });

        // Log it
        await IDCardLog.create({
            tenant_id: tenantId,
            student_id: studentId,
            action: action,
            reason: reason || 'Initial Issue',
            requested_by: req.user.id
        });

        res.json({ message: 'Card issued successfully', card: newCard });
    } catch (e) { res.status(500).json({ error: e.message }); }
};

// 2. Verify Card (Public/Guard Endpoint)
exports.verifyCard = async (req, res) => {
    try {
        const { cardNumber } = req.body;
        // In real app, we might scan QR. Here we lookup number.
        const card = await IDCard.findOne({ 
            where: { card_number: cardNumber, tenant_id: req.tenantId } 
        });

        if (!card) return res.status(404).json({ valid: false, message: 'Card not found' });
        if (card.status !== 'active') return res.status(403).json({ valid: false, message: `Card is ${card.status}` });
        
        // check expiry
        if (new Date(card.expiry_date) < new Date()) {
            return res.status(403).json({ valid: false, message: 'Card expired' });
        }

        res.json({ valid: true, message: 'Card Valid' });
    } catch (e) { res.status(500).json({ error: e.message }); }
};

// --- BULK OPERATIONS ---

// 3. Rollback Import (Undo)
exports.rollbackImport = async (req, res) => {
    try {
        const { batchId } = req.body;
        const tenantId = req.tenantId;

        if (!batchId) return res.status(400).json({ error: 'Batch ID required' });

        // Force Delete (Paranoid = false) or Soft Delete? 
        // Spec says "Rollback", implying complete removal usually, but soft delete is safer.
        // We will Soft Delete all students with this batch ID.
        
        const result = await Student.destroy({
            where: { tenant_id: tenantId, import_batch_id: batchId }
        });

        await AuditLog.create({
            tenant_id: tenantId,
            user_id: req.user.id,
            action: 'BATCH_ROLLBACK',
            details: `Rolled back import batch ${batchId}. Removed ${result} records.`
        });

        res.json({ message: 'Rollback successful', recordsRemoved: result });
    } catch (e) { res.status(500).json({ error: e.message }); }
};