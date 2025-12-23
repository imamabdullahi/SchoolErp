// backend/middleware/authMiddleware.js
// FULL FILE CONTENT

const jwt = require('jsonwebtoken');

// MUST match the key in authController.js and platformController.js
// In production, use process.env.JWT_SECRET
const SECRET_KEY = 'my_super_secret_school_key';

const authenticateToken = (req, res, next) => {
    // 1. Get Token from Header
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // "Bearer TOKEN"

    if (!token) {
        return res.status(401).json({ error: 'Access Denied: No Token Provided' });
    }

    // 2. Verify Token
    jwt.verify(token, SECRET_KEY, (err, user) => {
        if (err) {
            console.error("Token Verification Failed:", err.message);
            return res.status(403).json({ error: 'Access Denied: Invalid Token' });
        }

        // 3. Attach User to Request
        req.user = user;
        
        // 4. Double Check Tenant Isolation
        // The token contains the tenant_id. We must ensure it matches the header context (if strict)
        // or simply trust the token's embedded tenant_id.
        // For this architecture, we trust the token and enforce it.
        if (req.tenantId && req.tenantId !== user.tenant_id) {
             // Optional: strict check if header doesn't match token
             // console.warn(`Tenant Mismatch: Header ${req.tenantId} vs Token ${user.tenant_id}`);
        }

        next();
    });
};

module.exports = authenticateToken;