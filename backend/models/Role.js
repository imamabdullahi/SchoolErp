// backend/models/Role.js
// FULL FILE CONTENT
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const Tenant = require('./Tenant'); 

const Role = sequelize.define('Role', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
    },
    tenant_id: {
        type: DataTypes.STRING,
        allowNull: false,
    },
    name: {
        type: DataTypes.STRING,
        allowNull: false,
    },
    description: {
        type: DataTypes.STRING,
        allowNull: true,
    },
    is_system: {
        type: DataTypes.BOOLEAN,
        defaultValue: false, // System roles (like 'Admin') cannot be deleted
    }
}, {
    paranoid: true, // Soft delete supported
    indexes: [
        {
            unique: true,
            fields: ['tenant_id', 'name'] // Role names unique per tenant
        }
    ]
});

// Relationships
Role.belongsTo(Tenant, { foreignKey: 'tenant_id' });

module.exports = Role;