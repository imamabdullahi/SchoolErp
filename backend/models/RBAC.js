// backend/models/RBAC.js
// FULL FILE CONTENT

const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const User = require('./User');
const Tenant = require('./Tenant');

// 1. Role (e.g. "Teacher", "Bursar")
const Role = sequelize.define('Role', {
    tenant_id: { 
        type: DataTypes.STRING, 
        allowNull: false 
    },
    name: { 
        type: DataTypes.STRING, 
        allowNull: false 
    },
    description: { 
        type: DataTypes.STRING, 
        allowNull: true 
    }
}, {
    timestamps: true
});

// 2. Permission (e.g. "enter_results")
const Permission = sequelize.define('Permission', {
    name: { 
        type: DataTypes.STRING, 
        allowNull: false, 
        unique: true 
    },
    description: { 
        type: DataTypes.STRING, 
        allowNull: true 
    },
    // NEW FIELD ADDED HERE
    group: {
        type: DataTypes.STRING,
        allowNull: true // e.g., 'Academic', 'Finance', 'Settings'
    }
}, {
    timestamps: false
});

// 3. Role-Permission Junction Table
const RolePermission = sequelize.define('RolePermission', {
    role_id: {
        type: DataTypes.INTEGER,
        references: { model: Role, key: 'id' }
    },
    permission_id: {
        type: DataTypes.INTEGER,
        references: { model: Permission, key: 'id' }
    }
}, { timestamps: false });

// Relationships
Role.belongsToMany(Permission, { through: RolePermission, foreignKey: 'role_id' });
Permission.belongsToMany(Role, { through: RolePermission, foreignKey: 'permission_id' });

// Link User to Role
User.belongsTo(Role, { foreignKey: 'role_id' });
Role.hasMany(User, { foreignKey: 'role_id' });

module.exports = { Role, Permission, RolePermission };