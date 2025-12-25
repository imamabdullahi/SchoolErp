// backend/models/Tenant.js
// FULL FILE CONTENT
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Tenant = sequelize.define('Tenant', {
    id: {
        type: DataTypes.STRING,
        primaryKey: true, // e.g., 'school_a'
        allowNull: false
    },
    name: {
        type: DataTypes.STRING,
        allowNull: false
    },
    address: {
        type: DataTypes.STRING,
        allowNull: true
    },
    logo_url: {
        type: DataTypes.STRING,
        allowNull: true
    },
    // FIX: Changed allowNull to true to prevent creation errors
    contact_email: {
        type: DataTypes.STRING,
        allowNull: true 
    },
    status: {
        type: DataTypes.ENUM('active', 'suspended'),
        defaultValue: 'active'
    }
}, {
    timestamps: true
});

module.exports = Tenant;