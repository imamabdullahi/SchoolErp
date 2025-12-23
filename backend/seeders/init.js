// backend/seeders/init.js
// FULL FILE CONTENT

const { Permission } = require('../models/RBAC');

const permissionsList = [
    // 1. STUDENT MANAGEMENT
    { name: 'view_students', group: 'Students' },
    { name: 'admit_student', group: 'Students' },
    { name: 'edit_student', group: 'Students' },
    { name: 'withdraw_student', group: 'Students' },

    // 2. ACADEMIC / RESULTS
    { name: 'view_results', group: 'Academic' },
    { name: 'enter_results', group: 'Academic' },
    { name: 'approve_results', group: 'Academic' }, // VP/Principal
    { name: 'manage_calendar', group: 'Academic' }, // Calendar & Timetable
    { name: 'manage_subjects', group: 'Academic' },

    // 3. FINANCE
    { name: 'view_finance', group: 'Finance' },
    { name: 'collect_fees', group: 'Finance' },
    { name: 'manage_expenses', group: 'Finance' },
    { name: 'approve_refunds', group: 'Finance' },

    // 4. INVENTORY
    { name: 'view_inventory', group: 'Inventory' },
    { name: 'manage_inventory', group: 'Inventory' },
    { name: 'sell_items', group: 'Inventory' },

    // 5. SETTINGS & ROLES
    { name: 'manage_staff', group: 'Settings' },
    { name: 'manage_roles', group: 'Settings' },
    { name: 'view_audit_logs', group: 'Settings' }
];

const seedPermissions = async () => {
    try {
        for (const perm of permissionsList) {
            await Permission.findOrCreate({
                where: { name: perm.name },
                defaults: { group: perm.group, description: `Allow user to ${perm.name.replace('_', ' ')}` }
            });
        }
        console.log('✅ Permissions Seeded');
    } catch (error) {
        console.error('Permission Seeding Failed:', error);
    }
};

module.exports = seedPermissions;