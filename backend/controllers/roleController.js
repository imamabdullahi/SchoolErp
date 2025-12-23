// backend/controllers/roleController.js
// FULL FILE CONTENT

const { Role, Permission, RolePermission } = require('../models/RBAC');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const bcrypt = require('bcryptjs');

// --- 1. ROLE MANAGEMENT ---

exports.getRoles = async (req, res) => {
    try {
        const roles = await Role.findAll({
            where: { tenant_id: req.tenantId },
            include: [Permission]
        });
        res.json(roles);
    } catch (e) { res.status(500).json({ error: e.message }); }
};

exports.createRole = async (req, res) => {
    try {
        const { name, description } = req.body;
        const role = await Role.create({
            tenant_id: req.tenantId,
            name,
            description
        });
        res.status(201).json(role);
    } catch (e) { res.status(500).json({ error: e.message }); }
};

exports.updateRolePermissions = async (req, res) => {
    try {
        const { roleId, permissionIds } = req.body; // permissionIds is array [1, 5, 8]
        const role = await Role.findOne({ where: { id: roleId, tenant_id: req.tenantId } });
        
        if (!role) return res.status(404).json({ error: 'Role not found' });

        // Sequelize convenient method to set associations
        await role.setPermissions(permissionIds);

        res.json({ message: 'Permissions Updated' });
    } catch (e) { res.status(500).json({ error: e.message }); }
};

// --- 2. PERMISSION LIST ---

exports.getAllPermissions = async (req, res) => {
    try {
        // Permissions are global (no tenant_id), but we group them for UI
        const permissions = await Permission.findAll();
        
        // Group by 'group' field
        const grouped = permissions.reduce((acc, perm) => {
            const g = perm.group || 'Other';
            if (!acc[g]) acc[g] = [];
            acc[g].push(perm);
            return acc;
        }, {});

        res.json(grouped);
    } catch (e) { res.status(500).json({ error: e.message }); }
};

// --- 3. STAFF / USER MANAGEMENT ---

exports.getAllStaff = async (req, res) => {
    try {
        const staff = await User.findAll({
            where: { tenant_id: req.tenantId },
            include: [{ model: Role }],
            attributes: { exclude: ['password'] } // Security: Don't send passwords
        });
        res.json(staff);
    } catch (e) { res.status(500).json({ error: e.message }); }
};

exports.createStaff = async (req, res) => {
    try {
        const { username, password, roleId } = req.body;
        
        // Check Username Uniqueness (in this tenant)
        const existing = await User.findOne({ where: { username, tenant_id: req.tenantId } });
        if (existing) return res.status(400).json({ error: 'Username already exists in this school' });

        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = await User.create({
            tenant_id: req.tenantId,
            username,
            password: hashedPassword,
            role_id: roleId
        });

        await AuditLog.create({
            tenant_id: req.tenantId,
            user_id: req.user.id,
            action: 'STAFF_CREATED',
            details: `Created user ${username} with Role ID ${roleId}`
        });

        res.status(201).json({ message: 'Staff Created', userId: newUser.id });
    } catch (e) { res.status(500).json({ error: e.message }); }
};

// --- 4. EMERGENCY REPAIR (NEW) ---
exports.resetAdminPermissions = async (req, res) => {
    try {
        // 1. Get current user's role
        const user = await User.findByPk(req.user.id);
        if (!user.role_id) return res.status(400).json({ error: 'User has no role' });

        const role = await Role.findByPk(user.role_id);
        if (!role) return res.status(404).json({ error: 'Role not found' });

        // 2. Fetch ALL available permissions
        const allPerms = await Permission.findAll();
        
        // 3. Assign them to this role
        await role.setPermissions(allPerms);

        res.json({ message: 'SUCCESS: Role reset with full permissions. Please Logout and Login again.' });
    } catch (e) { res.status(500).json({ error: e.message }); }
};