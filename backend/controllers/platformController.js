// backend/controllers/platformController.js
// FULL FILE CONTENT

const Tenant = require('../models/Tenant');
const User = require('../models/User');
const { Role, Permission } = require('../models/RBAC');
const PlatformAdmin = require('../models/PlatformAdmin');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { PLATFORM_SECRET_KEY } = require('../middleware/platformAuthMiddleware');
const { v4: uuidv4 } = require('uuid'); // Ensure you have: npm install uuid

// --- 1. PLATFORM AUTHENTICATION ---

exports.platformLogin = async (req, res) => {
    try {
        const { email, password } = req.body;
        const admin = await PlatformAdmin.findOne({ where: { email } });

        if (!admin) return res.status(404).json({ error: 'Admin not found' });

        const isMatch = await bcrypt.compare(password, admin.password);
        if (!isMatch) return res.status(401).json({ error: 'Invalid credentials' });

        // Update Audit
        admin.last_login = new Date();
        admin.last_ip = req.ip;
        await admin.save();

        const token = jwt.sign({ id: admin.id, type: 'SUPER_ADMIN' }, PLATFORM_SECRET_KEY, { expiresIn: '4h' });

        res.json({ message: 'Welcome back, Overlord.', token });
    } catch (e) { res.status(500).json({ error: e.message }); }
};

// --- 2. TENANT LIFECYCLE MANAGEMENT ---

// Register New School (With Auto-Generated Admin)
exports.registerTenant = async (req, res) => {
    try {
        const { id, name, email, plan, expiry } = req.body;

        // Validation
        const existing = await Tenant.findByPk(id);
        if (existing) return res.status(400).json({ error: 'Tenant ID already exists' });

        // A. Create Tenant
        const newTenant = await Tenant.create({
            id, 
            name,
            contact_email: email,
            status: 'active', // Default to active
            subscription_plan: plan || 'basic',
            subscription_expiry: expiry 
        });

        // B. Create Default Roles for this Tenant
        const adminRole = await Role.create({
            tenant_id: id,
            name: 'Admin',
            description: 'School Super Administrator'
        });

        // C. Create the First Admin User
        const generatedPassword = uuidv4().substring(0, 8); // e.g., "a1b2c3d4"
        const hashedPassword = await bcrypt.hash(generatedPassword, 10);

        const adminUser = await User.create({
            tenant_id: id,
            username: 'admin', // Standard first username
            password: hashedPassword,
            role_id: adminRole.id
        });

        // D. Assign All Permissions to Admin Role (Bootstrap)
        const allPerms = await Permission.findAll();
        await adminRole.setPermissions(allPerms);

        res.status(201).json({ 
            message: 'School Onboarded Successfully', 
            tenant: newTenant,
            initialCredentials: {
                loginUrl: 'http://localhost:5173',
                schoolId: id,
                username: 'admin',
                password: generatedPassword
            }
        });

    } catch (e) { res.status(500).json({ error: e.message }); }
};

// Update Tenant Status (Suspend/Activate)
exports.updateTenantStatus = async (req, res) => {
    try {
        const { tenantId, status } = req.body; 
        const tenant = await Tenant.findByPk(tenantId);
        if (!tenant) return res.status(404).json({ error: 'Tenant not found' });

        tenant.status = status;
        await tenant.save();

        res.json({ message: `Tenant ${tenantId} is now ${status.toUpperCase()}` });
    } catch (e) { res.status(500).json({ error: e.message }); }
};

// List All Tenants
exports.getAllTenants = async (req, res) => {
    try {
        const tenants = await Tenant.findAll({ order: [['createdAt', 'DESC']] });
        res.json(tenants);
    } catch (e) { res.status(500).json({ error: e.message }); }
};

// --- 3. IMPERSONATION (The "Login As" Feature) ---
exports.impersonateTenant = async (req, res) => {
    try {
        const { tenantId } = req.body;
        
        // Find the first Admin user in that tenant
        // We look for a user with the 'Admin' role
        const adminRole = await Role.findOne({ where: { tenant_id: tenantId, name: 'Admin' } });
        if (!adminRole) return res.status(400).json({ error: 'No Admin role found for this tenant' });

        const adminUser = await User.findOne({ where: { tenant_id: tenantId, role_id: adminRole.id } });
        if (!adminUser) return res.status(404).json({ error: 'No Admin user found to impersonate' });

        // Generate a standard App Token for this user
        // Note: We use the App's Secret Key (Defined in authController logic usually, but let's hardcode the shared key here or import it)
        const APP_SECRET_KEY = 'my_super_secret_school_key'; // Must match authController
        
        // Fetch permissions
        const permissions = await adminRole.getPermissions();
        const permNames = permissions.map(p => p.name);

        const token = jwt.sign(
            { 
                id: adminUser.id, 
                role: 'Admin', 
                permissions: permNames, 
                tenant_id: tenantId,
                is_impersonation: true // Audit flag
            }, 
            APP_SECRET_KEY, 
            { expiresIn: '1h' }
        );

        res.json({ 
            message: `Impersonating Admin of ${tenantId}`, 
            token, 
            permissions: permNames,
            tenantId: tenantId
        });

    } catch (e) { res.status(500).json({ error: e.message }); }
};

// --- 4. TENANT SELF-MANAGEMENT (Tenant Admin Route) ---
// Update Own Profile (Logo/Address)
exports.updateTenantProfile = async (req, res) => {
    try {
        const tenantId = req.tenantId; // From Tenant Middleware
        const { name, address, phone, email } = req.body;
        
        const tenant = await Tenant.findByPk(tenantId);
        if (!tenant) return res.status(404).json({ error: 'Tenant not found' });

        if (name) tenant.name = name;
        if (address) tenant.address = address;
        if (phone) tenant.contact_phone = phone;
        if (email) tenant.contact_email = email;

        // Handle File Upload (Optimized by Middleware)
        if (req.file) {
            // Path relative to server root
            tenant.logo_url = `/uploads/${req.file.filename}`;
        }

        await tenant.save();
        res.json({ message: 'School Profile Updated', tenant });

    } catch (e) { res.status(500).json({ error: e.message }); }
};

exports.getMyTenantProfile = async (req, res) => {
    try {
        const tenant = await Tenant.findByPk(req.tenantId);
        res.json(tenant);
    } catch (e) { res.status(500).json({ error: e.message }); }
};