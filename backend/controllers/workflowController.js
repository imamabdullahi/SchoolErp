// backend/controllers/workflowController.js
// FULL FILE CONTENT

const { Op } = require('sequelize');
const AuditLog = require('../models/AuditLog');
const { CorrectionRequest } = require('../models/Result');
const { Transaction } = require('../models/Finance');
const User = require('../models/User');

// 1. Get Pending Approvals (Aggregated Inbox)
exports.getPendingApprovals = async (req, res) => {
    try {
        const tenantId = req.tenantId;

        // A. Fetch Pending Result Corrections
        const corrections = await CorrectionRequest.findAll({
            where: { tenant_id: tenantId, status: 'pending' }
        });

        // B. Fetch Pending Refunds (Reversals)
        const refunds = await Transaction.findAll({
            where: { tenant_id: tenantId, type: 'reversal', reversal_status: 'pending' }
        });

        // Combine them into a standardized format for the Frontend
        const inbox = [
            ...corrections.map(c => ({
                id: c.id,
                type: 'RESULT_CORRECTION',
                description: `Request to change result ID ${c.result_id}`,
                reason: c.reason,
                date: c.createdAt,
                raw: c
            })),
            ...refunds.map(r => ({
                id: r.id,
                type: 'REFUND_REQUEST',
                description: `Refund request of ${r.amount} for Ref ${r.reference}`,
                reason: r.reversal_reason,
                date: r.createdAt,
                raw: r
            }))
        ];

        // Sort by newest first
        inbox.sort((a, b) => new Date(b.date) - new Date(a.date));

        res.json(inbox);

    } catch (e) { res.status(500).json({ error: e.message }); }
};

// 2. Search Audit Logs
exports.getAuditLogs = async (req, res) => {
    try {
        const { userId, action, startDate, endDate } = req.query;
        const tenantId = req.tenantId;

        // Build Filter
        const whereClause = { tenant_id: tenantId };
        
        if (userId) whereClause.user_id = userId;
        if (action) whereClause.action = { [Op.like]: `%${action}%` }; // Partial match
        
        if (startDate && endDate) {
            whereClause.createdAt = { 
                [Op.between]: [new Date(startDate), new Date(endDate)] 
            };
        }

        const logs = await AuditLog.findAll({
            where: whereClause,
            order: [['createdAt', 'DESC']],
            limit: 100 // Safety limit
        });

        res.json(logs);

    } catch (e) { res.status(500).json({ error: e.message }); }
};

// 3. System Health Stats (Basic)
exports.getSystemHealth = async (req, res) => {
    try {
        const tenantId = req.tenantId;
        
        // Count users
        const userCount = await User.count({ where: { tenant_id: tenantId } });
        
        // Count recent errors (optional, if we logged errors to DB)
        // For now, return basic usage stats
        res.json({
            status: 'Healthy',
            activeUsers: userCount,
            serverTime: new Date()
        });
    } catch (e) { res.status(500).json({ error: e.message }); }
};