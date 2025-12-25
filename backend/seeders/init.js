// backend/seeders/init.js
// FULL FILE CONTENT
const Role = require('../models/Role');
const Permission = require('../models/Permission');
const RolePermission = require('../models/RolePermission');
const Tenant = require('../models/Tenant');

const seedDB = async () => {
    try {
        // 1. Define Standard Permissions
        const permissions = [
            // Academic
            { name: 'view_students', category: 'Academic', description: 'View student list and profiles' },
            { name: 'admit_student', category: 'Academic', description: 'Admit new students' },
            { name: 'manage_calendar', category: 'Academic', description: 'Manage sessions, terms, and timetable' },
            { name: 'enter_results', category: 'Academic', description: 'Enter CA and Exam scores' },
            { name: 'approve_results', category: 'Academic', description: 'Approve and publish results' },
            
            // Finance
            { name: 'view_finance', category: 'Finance', description: 'View financial records' },
            { name: 'record_payment', category: 'Finance', description: 'Record fee payments' },
            { name: 'manage_expenses', category: 'Finance', description: 'Record expenses and salaries' },
            
            // Inventory
            { name: 'view_inventory', category: 'Inventory', description: 'View inventory items' },
            { name: 'manage_inventory', category: 'Inventory', description: 'Add/Edit stock' },
            
            // Admin
            { name: 'manage_roles', category: 'Admin', description: 'Create roles and assign permissions' },
            { name: 'manage_staff', category: 'Admin', description: 'Add and manage staff accounts' },
            { name: 'manage_settings', category: 'Admin', description: 'Manage school profile and config' },
        ];

        // 2. Sync Permissions (Create if not exist)
        for (const p of permissions) {
            await Permission.findOrCreate({
                where: { name: p.name },
                defaults: p
            });
        }
        console.log(' ✅  Permissions Synced');

        // Note: Actual Role creation (Admin, Teacher) happens dynamically per Tenant
        // This seeder ensures the *Concepts* exist. 
        // When a School is registered, we create the "Admin" role for that specific Tenant ID.
        
    } catch (error) {
        console.error(' ❌  Seeding Error:', error);
    }
};

module.exports = seedDB;