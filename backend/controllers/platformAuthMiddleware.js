// backend/middleware/platformAuthMiddleware.js
// FULL FILE CONTENT

const jwt = require('jsonwebtoken');
const PlatformAdmin = require('../models/PlatformAdmin');

// Distinct Secret Key for Platform Level - In prod, use process.env.PLATFORM_SECRET
const PLATFORM_SECRET_KEY = 'super_secret_master_key_do_not_share';

const platformAuthMiddleware = async (req, res, next) => {
    try {
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.split(' ')[1];

        if (!token) {
            return res.status(401).json({ error: 'Platform Access Denied: No Token' });
        }

        jwt.verify(token, PLATFORM_SECRET_KEY, async (err, decoded) => {
            if (err) {
                return res.status(403).json({ error: 'Platform Access Denied: Invalid Token' });
            }

            // Verify the Admin actually exists
            const admin = await PlatformAdmin.findByPk(decoded.id);
            if (!admin) {
                return res.status(403).json({ error: 'Platform Access Revoked' });
            }

            req.platformUser = admin;
            next();
        });
    } catch (error) {
        return res.status(500).json({ error: 'Platform Auth Error' });
    }
};

module.exports = { platformAuthMiddleware, PLATFORM_SECRET_KEY };