// backend/models/User.js
// FULL FILE CONTENT
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const Tenant = require('./Tenant'); 
const Role = require('./Role'); 

const User = sequelize.define('User', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
    },
    tenant_id: {
        type: DataTypes.STRING,
        allowNull: false,
    },
    username: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: false, // Unique per tenant handled by logic or composite index
    },
    email: {
        type: DataTypes.STRING,
        allowNull: true,
    },
    password: {
        type: DataTypes.STRING,
        allowNull: false,
    },
    roleId: { // Link to Dynamic RBAC Role
        type: DataTypes.INTEGER,
        allowNull: true, 
    },
    
    // SECURITY & STATUS (Governance Hardening)
    status: {
        type: DataTypes.ENUM('active', 'suspended', 'inactive'),
        defaultValue: 'active',
        allowNull: false
    },
    last_login: {
        type: DataTypes.DATE,
        allowNull: true
    },
    password_changed_at: {
        type: DataTypes.DATE,
        allowNull: true
    }
}, {
    paranoid: true, // Soft Delete
    indexes: [
        {
            unique: true,
            fields: ['tenant_id', 'username']
        }
    ]
});

// Relationships
User.belongsTo(Tenant, { foreignKey: 'tenant_id' });
User.belongsTo(Role, { foreignKey: 'roleId' });

module.exports = User;