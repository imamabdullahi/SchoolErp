// backend/controllers/authController.js
// FULL FILE CONTENT

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { Role, Permission } = require('../models/RBAC');
const AuditLog = require('../models/AuditLog');

// In a real app, use process.env.JWT_SECRET
const SECRET_KEY = 'my_super_secret_school_key';

exports.register = async (req, res) => {
    try {
        const { username, password, roleId } = req.body;
        // TRUSTED CONTEXT: req.tenantId comes from the Middleware, validated against the Tenant Registry.
        const tenantId = req.tenantId; 

        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = await User.create({
            tenant_id: tenantId,
            username,
            password: hashedPassword,
            role_id: roleId 
        });

        await AuditLog.create({
            tenant_id: tenantId,
            user_id: newUser.id,
            action: 'USER_REGISTERED',
            details: `User ${username} created.`
        });

        res.status(201).json({ message: 'User created successfully', userId: newUser.id });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.login = async (req, res) => {
    try {
        const { username, password } = req.body;
        // STRICT ISOLATION: We NEVER search globally.
        // We only look inside the bucket labeled with req.tenantId
        const tenantId = req.tenantId; 

        // 1. Find User (Scoped to Tenant)
        const user = await User.findOne({ 
            where: { username, tenant_id: tenantId }, // <--- CRITICAL SECURITY SCOPE
            include: [{
                model: Role,
                include: [Permission]
            }] 
        });

        if (!user) return res.status(401).json({ error: 'Invalid credentials' }); // Generic error for security

        // 2. Check Password
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(401).json({ error: 'Invalid credentials' });

        // 3. Generate Token
        const permissions = user.Role ? user.Role.Permissions.map(p => p.name) : [];

        const token = jwt.sign(
            { 
                id: user.id, 
                role: user.Role ? user.Role.name : 'Unknown', 
                permissions: permissions, 
                tenant_id: tenantId 
            }, 
            SECRET_KEY, 
            { expiresIn: '1h' }
        );

        await AuditLog.create({
            tenant_id: tenantId,
            user_id: user.id,
            action: 'LOGIN_SUCCESS',
            details: 'User logged in via API'
        });

        res.json({ message: 'Login successful', token, permissions });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};