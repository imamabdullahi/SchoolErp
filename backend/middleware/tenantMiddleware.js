// backend/middleware/tenantMiddleware.js
// FULL FILE CONTENT

const Tenant = require('../models/Tenant');

const tenantMiddleware = async (req, res, next) => {
    const tenantId = req.headers['x-tenant-id'];

    // 1. Check if ID exists in header
    if (!tenantId) {
        return res.status(400).json({ error: 'Tenant ID is missing. Access Denied.' });
    }

    try {
        // 2. Lookup Tenant in Registry (The DB Check)
        // We use "findByPk" (Find By Primary Key)
        const tenant = await Tenant.findByPk(tenantId);

        // 3. Does it exist?
        if (!tenant) {
            return res.status(404).json({ error: 'Invalid Tenant ID. School not registered.' });
        }

        // 4. Is it Suspended? (The Kill Switch)
        if (tenant.status === 'suspended') {
            return res.status(403).json({ error: 'Access Suspended. Please contact support.' });
        }

        // 5. Attach info to request for the app to use
        req.tenantId = tenantId;
        req.tenantConfig = tenant.config; // Pass config down (timezone, currency, etc.)
        
        console.log(`✅ Access Granted: ${tenant.name} (${tenantId})`);
        next();

    } catch (error) {
        console.error('Tenant Middleware Error:', error);
        return res.status(500).json({ error: 'Internal Server Error during Tenant Lookup' });
    }
};

module.exports = tenantMiddleware;