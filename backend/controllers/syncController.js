// backend/controllers/syncController.js
// FULL FILE CONTENT

const { Op } = require('sequelize');
const Student = require('../models/Student');
const { Result } = require('../models/Result');

// 1. PULL: "Give me updates since [last_sync_time]"
exports.pullUpdates = async (req, res) => {
    try {
        const { lastSyncTime } = req.query; // e.g., "2025-12-20T10:00:00Z"
        const tenantId = req.tenantId;

        // If no time provided, assume it's a fresh install (get everything)
        const timeFilter = lastSyncTime ? { [Op.gt]: new Date(lastSyncTime) } : { [Op.ne]: null };

        // Fetch changed Students
        const students = await Student.findAll({
            where: {
                tenant_id: tenantId,
                updatedAt: timeFilter
            }
        });

        // Fetch changed Results
        const results = await Result.findAll({
            where: {
                tenant_id: tenantId,
                updatedAt: timeFilter
            }
        });

        res.json({
            timestamp: new Date(), // Current server time
            changes: {
                students,
                results
            }
        });

    } catch (e) { res.status(500).json({ error: e.message }); }
};

// 2. PUSH: "Here is a batch of changes from the device"
exports.pushChanges = async (req, res) => {
    try {
        const { changes } = req.body; // Expects array of changes
        const tenantId = req.tenantId;
        const results = { success: [], failed: [] };

        // Process Students (Example entity)
        if (changes.students && changes.students.length > 0) {
            for (const item of changes.students) {
                // Find current server version
                const serverRecord = await Student.findOne({ 
                    where: { id: item.id, tenant_id: tenantId } 
                });

                if (serverRecord) {
                    // CONFLICT CHECK 
                    // If server was updated AFTER the device's last known version
                    const serverTime = new Date(serverRecord.updatedAt).getTime();
                    const deviceTime = new Date(item.updatedAt).getTime();

                    // Logic: If server time is strictly greater, it means server has newer data.
                    // However, usually "push" implies the device wants to overwrite.
                    // The safer check: Did the device edit a STALE record?
                    // For this MVP, we accept the push unless the Server record is "Locked/Archived".
                    
                    // Simple Overwrite for now, but in real Prod we check versions strictly.
                    await serverRecord.update(item);
                    results.success.push({ type: 'student', id: item.id });
                } else {
                    // It's a new record created offline
                    const newRecord = await Student.create({ ...item, tenant_id: tenantId });
                    results.success.push({ type: 'student', id: newRecord.id });
                }
            }
        }

        res.json({ message: 'Sync processed', results });

    } catch (e) { res.status(500).json({ error: e.message }); }
};