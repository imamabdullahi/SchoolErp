// backend/controllers/authController.js
// FULL FILE CONTENT
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Tenant = require('../models/Tenant');
const Role = require('../models/Role');
const Permission = require('../models/Permission');

exports.login = async (req, res) => {
    try {
        const { username, password } = req.body;
        
        // 1. Find User (scoped to Tenant via Middleware)
        const user = await User.findOne({ 
            where: { 
                tenant_id: req.tenantId, 
                username 
            },
            include: [
                { 
                    model: Role,
                    include: [{ model: Permission }] // Fetch associated permissions
                }
            ]
        });

        if (!user) {
            return res.status(401).json({ error: 'Invalid Credentials' });
        }

        // 2. Security Checks
        if (user.status === 'suspended' || user.status === 'inactive') {
            return res.status(403).json({ error: 'Account Suspended' });
        }

        // 3. Password Check
        const valid = await bcrypt.compare(password, user.password);
        if (!valid) {
            return res.status(401).json({ error: 'Invalid Credentials' });
        }

        // 4. Update Last Login
        user.last_login = new Date();
        await user.save();

        // 5. Generate Token
        const token = jwt.sign(
            { id: user.id, tenantId: user.tenant_id, role: user.Role?.name },
            process.env.JWT_SECRET || 'secret_key',
            { expiresIn: '24h' }
        );

        // 6. Format Permissions for Frontend
        // Flatten the array: ['view_students', 'enter_results']
        const permissions = user.Role && user.Role.Permissions 
            ? user.Role.Permissions.map(p => p.name) 
            : [];

        res.json({
            message: 'Login Successful',
            token,
            user: {
                id: user.id,
                username: user.username,
                role: user.Role ? user.Role.name : 'User',
                permissions
            }
        });

    } catch (error) {
        console.error('Login Error:', error);
        res.status(500).json({ error: error.message });
    }
};