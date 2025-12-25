// backend/middleware/authMiddleware.js
// FULL FILE CONTENT
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Role = require('../models/Role');
const Permission = require('../models/Permission'); // UPDATED: Points to new Permission model

const authenticateToken = async (req, res, next) => {
    // 1. Extract Token
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Access Denied: No Token Provided' });
    }

    try {
        // 2. Verify Signature
        const secret = process.env.JWT_SECRET || 'secret_key'; // Ensure .env matches
        const decoded = jwt.verify(token, secret);

        // 3. GOVERNANCE HARDENING: Database Check
        // We do NOT trust the token payload alone. We must verify the user still exists and is active.
        const user = await User.findOne({ 
            where: { id: decoded.id },
            include: [{ model: Role }] 
        });

        // Check A: User Deleted?
        if (!user) {
            return res.status(403).json({ error: 'Access Denied: Account does not exist.' });
        }

        // Check B: User Suspended? (The "Fired Staff" Rule)
        if (user.status === 'suspended' || user.status === 'inactive') {
            return res.status(403).json({ error: 'Access Denied: Your account is suspended. Contact Admin.' });
        }

        // Check C: Tenant Mismatch?
        // We allow System Admin (Role 1) to cross tenants, but regular users are locked to their tenant.
        // Note: We check if user.Role exists to avoid crashes if role is null
        if (user.Role && user.Role.name !== 'Super Admin') { 
             if (user.tenant_id !== req.tenantId) {
                 return res.status(403).json({ error: 'Access Denied: Tenant Mismatch.' });
             }
        }

        // 4. Attach Enhanced User Object to Request
        req.user = {
            id: user.id,
            username: user.username,
            roleId: user.roleId,
            role: user.Role ? user.Role.name : 'User',
            tenant_id: user.tenant_id
        };

        next();

    } catch (err) {
        return res.status(403).json({ error: 'Invalid or Expired Token' });
    }
};

module.exports = authenticateToken;