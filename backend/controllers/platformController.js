// backend/controllers/platformController.js
// FULL FILE CONTENT
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Tenant = require('../models/Tenant');
const PlatformAdmin = require('../models/PlatformAdmin');
const User = require('../models/User');
const Role = require('../models/Role');
const Permission = require('../models/Permission');
const RolePermission = require('../models/RolePermission');
const sequelize = require('../config/database');

// 1. Platform Login (Super Admin)
exports.platformLogin = async (req, res) => {
    try {
        const { email, password } = req.body;
        const admin = await PlatformAdmin.findOne({ where: { email } });
        
        if (!admin || !(await bcrypt.compare(password, admin.password))) {
            return res.status(401).json({ error: 'Invalid Platform Credentials' });
        }

        const token = jwt.sign(
            { id: admin.id, role: 'System Owner' },
            process.env.JWT_SECRET || 'secret_key',
            { expiresIn: '12h' }
        );

        res.json({ token, message: 'Welcome, System Owner.' });
    } catch (e) { res.status(500).json({ error: e.message }); }
};

// 2. Register New Tenant (School)
exports.registerTenant = async (req, res) => {
    const t = await sequelize.transaction();
    try {
        const { id, name, address } = req.body; // id = 'school_a'

        // A. Create Tenant
        const tenant = await Tenant.create({ id, name, address }, { transaction: t });

        // B. Create "Admin" Role for this Tenant
        const adminRole = await Role.create({
            tenant_id: id,
            name: 'Admin',
            description: 'Full Access School Administrator',
            is_system: true
        }, { transaction: t });

        // C. Assign ALL Permissions to Admin Role
        const allPermissions = await Permission.findAll({ transaction: t });
        if (allPermissions.length > 0) {
            const permLinks = allPermissions.map(p => ({
                role_id: adminRole.id,
                permission_id: p.id
            }));
            await RolePermission.bulkCreate(permLinks, { transaction: t });
        }

        // D. Create Initial Admin User
        // Generate random password if not provided (or use default 'admin123')
        const initialPassword = 'admin' + Math.floor(Math.random() * 10000);
        const hash = await bcrypt.hash(initialPassword, 10);

        await User.create({
            tenant_id: id,
            username: 'admin',
            password: hash,
            roleId: adminRole.id,
            status: 'active'
        }, { transaction: t });

        await t.commit();
        res.status(201).json({ 
            message: 'School Registered Successfully', 
            credentials: { username: 'admin', password: initialPassword }
        });

    } catch (e) {
        await t.rollback();
        res.status(500).json({ error: e.message });
    }
};

// 3. Get All Tenants
exports.getAllTenants = async (req, res) => {
    try {
        const tenants = await Tenant.findAll();
        res.json(tenants);
    } catch (e) { res.status(500).json({ error: e.message }); }
};

// 4. Update Tenant Status (Suspend/Active)
exports.updateTenantStatus = async (req, res) => {
    try {
        const { tenantId, status } = req.body;
        await Tenant.update({ status }, { where: { id: tenantId } });
        res.json({ message: `Tenant ${status}` });
    } catch (e) { res.status(500).json({ error: e.message }); }
};

// 5. Impersonate Tenant (View School Dashboard as Owner)
exports.impersonateTenant = async (req, res) => {
    try {
        const { tenantId } = req.body;
        
        // Find the main admin user for this tenant
        const user = await User.findOne({ where: { tenant_id: tenantId, username: 'admin' } });
        if (!user) return res.status(404).json({ error: 'Admin user not found for this school' });

        const token = jwt.sign(
            { id: user.id, tenantId: user.tenant_id, role: 'System Owner Impersonation' },
            process.env.JWT_SECRET || 'secret_key',
            { expiresIn: '1h' }
        );

        res.json({ token, message: `Impersonating ${tenantId}` });
    } catch (e) { res.status(500).json({ error: e.message }); }
};

// 6. Update Tenant Profile (Logo, etc.)
exports.updateTenantProfile = async (req, res) => {
    try {
        const tenant = await Tenant.findByPk(req.tenantId);
        if (!tenant) return res.status(404).json({ error: 'Tenant not found' });

        if (req.body.name) tenant.name = req.body.name;
        if (req.body.address) tenant.address = req.body.address;
        if (req.file) tenant.logo_url = `/uploads/${req.file.filename}`;

        await tenant.save();
        res.json({ message: 'Profile Updated', tenant });
    } catch (e) { res.status(500).json({ error: e.message }); }
};

// backend/controllers/platformController.js
// APPEND THIS FUNCTION 

// 7. Repair Tenant Permissions (Fix Blank Dashboard)
exports.repairTenantPermissions = async (req, res) => {
    const t = await sequelize.transaction();
    try {
        const { tenantId } = req.body;
        
        // Find Admin Role
        const adminRole = await Role.findOne({ where: { tenant_id: tenantId, name: 'Admin' } });
        if (!adminRole) throw new Error('Admin Role not found for this tenant');

        // Get All Permissions
        const allPermissions = await Permission.findAll();
        
        // Clear Existing
        await RolePermission.destroy({ where: { role_id: adminRole.id }, transaction: t });

        // Re-assign All
        const permLinks = allPermissions.map(p => ({
            role_id: adminRole.id,
            permission_id: p.id
        }));
        await RolePermission.bulkCreate(permLinks, { transaction: t });

        await t.commit();
        res.json({ message: `Permissions repaired for ${tenantId}` });
    } catch (e) {
        await t.rollback();
        res.status(500).json({ error: e.message });
    }
};
exports.getMyTenantProfile = async (req, res) => {
    try {
        const tenant = await Tenant.findByPk(req.tenantId);
        res.json(tenant);
    } catch (e) { res.status(500).json({ error: e.message }); }
};