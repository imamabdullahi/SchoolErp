// backend/middleware/platformAuthMiddleware.js
// FULL FILE CONTENT
const jwt = require('jsonwebtoken');
const PlatformAdmin = require('../models/PlatformAdmin');

const platformAuthMiddleware = async (req, res, next) => {
    // 1. Get Token
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) return res.status(401).json({ error: 'No Token Provided' });

    try {
        // 2. Verify Token
        const secret = process.env.JWT_SECRET || 'secret_key';
        const decoded = jwt.verify(token, secret);

        // 3. Verify Role Claim
        if (decoded.role !== 'System Owner' && decoded.role !== 'System Owner Impersonation') {
            return res.status(403).json({ error: 'Access Denied: Not a Platform Admin' });
        }

        // 4. Verify User Exists in Platform Table (Double Check)
        // Note: For impersonation, we skip this check or handle differently, 
        // but for raw "System Owner", we check the DB.
        if (decoded.role === 'System Owner') {
            const admin = await PlatformAdmin.findByPk(decoded.id);
            if (!admin) return res.status(403).json({ error: 'Platform Account Invalid' });
        }

        req.user = decoded;
        next();
    } catch (e) {
        return res.status(403).json({ error: 'Session Expired or Invalid Token' });
    }
};

module.exports = { platformAuthMiddleware };