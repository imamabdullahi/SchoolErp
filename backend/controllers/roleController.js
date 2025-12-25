// backend/controllers/roleController.js
// FULL FILE CONTENT
const Role = require('../models/Role');
const Permission = require('../models/Permission');
const RolePermission = require('../models/RolePermission');
const User = require('../models/User');

// 1. Get All Roles for Tenant
exports.getRoles = async (req, res) => {
    try {
        const roles = await Role.findAll({
            where: { tenant_id: req.tenantId }
        });
        res.json(roles);
    } catch (e) { res.status(500).json({ error: e.message }); }
};

// 2. Create New Role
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

// 3. Get All Available Permissions (System Wide)
exports.getAllPermissions = async (req, res) => {
    try {
        const permissions = await Permission.findAll();
        res.json(permissions);
    } catch (e) { res.status(500).json({ error: e.message }); }
};

// 4. Update Role Permissions (Assign/Revoke)
exports.updateRolePermissions = async (req, res) => {
    try {
        const { roleId, permissionIds } = req.body; // permissionIds = [1, 2, 5]

        // Verify Role belongs to Tenant
        const role = await Role.findOne({ where: { id: roleId, tenant_id: req.tenantId } });
        if (!role) return res.status(404).json({ error: 'Role not found' });

        // Clear existing
        await RolePermission.destroy({ where: { role_id: roleId } });

        // Bulk Insert new
        if (permissionIds.length > 0) {
            const payload = permissionIds.map(pid => ({
                role_id: roleId,
                permission_id: pid
            }));
            await RolePermission.bulkCreate(payload);
        }

        res.json({ message: 'Permissions Updated' });
    } catch (e) { res.status(500).json({ error: e.message }); }
};

// 5. Reset Admin Permissions (Safety Hatch)
exports.resetAdminPermissions = async (req, res) => {
    try {
        const adminRole = await Role.findOne({ 
            where: { tenant_id: req.tenantId, name: 'Admin' } 
        });
        
        if (!adminRole) return res.status(404).json({ error: 'Admin Role not found' });

        const allPerms = await Permission.findAll();
        
        await RolePermission.destroy({ where: { role_id: adminRole.id } });
        
        const payload = allPerms.map(p => ({
            role_id: adminRole.id,
            permission_id: p.id
        }));
        await RolePermission.bulkCreate(payload);

        res.json({ message: 'Admin Permissions Reset to Full Access' });
    } catch (e) { res.status(500).json({ error: e.message }); }
};

// 6. Get All Staff
exports.getAllStaff = async (req, res) => {
    try {
        const staff = await User.findAll({
            where: { tenant_id: req.tenantId },
            include: [{ model: Role, attributes: ['name'] }],
            attributes: { exclude: ['password'] } // Security
        });
        res.json(staff);
    } catch (e) { res.status(500).json({ error: e.message }); }
};

// 7. Create Staff Account
const bcrypt = require('bcryptjs'); // Ensure bcryptjs is installed
exports.createStaff = async (req, res) => {
    try {
        const { username, password, roleId } = req.body;
        
        const existing = await User.findOne({ where: { tenant_id: req.tenantId, username } });
        if (existing) return res.status(400).json({ error: 'Username taken' });

        const hash = await bcrypt.hash(password, 10);
        
        const user = await User.create({
            tenant_id: req.tenantId,
            username,
            password: hash,
            roleId,
            status: 'active'
        });

        res.status(201).json({ message: 'Staff Created', userId: user.id });
    } catch (e) { res.status(500).json({ error: e.message }); }
};