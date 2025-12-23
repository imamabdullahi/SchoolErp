// backend/models/Tenant.js
// FULL FILE CONTENT

const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Tenant = sequelize.define('Tenant', {
    // This is the ID used in headers (e.g., "school_A")
    id: { 
        type: DataTypes.STRING, 
        primaryKey: true, 
        allowNull: false 
    },
    name: { 
        type: DataTypes.STRING, 
        allowNull: false 
    },
    domain: { 
        type: DataTypes.STRING, 
        allowNull: true, 
        unique: true 
    }, 
    
    // SaaS Status
    status: { 
        type: DataTypes.ENUM('active', 'trial', 'suspended'), 
        defaultValue: 'trial' 
    },
    subscription_plan: { 
        type: DataTypes.STRING, 
        defaultValue: 'basic' 
    },
    subscription_expiry: { 
        type: DataTypes.DATEONLY, 
        allowNull: true 
    },
    
    // Branding & Contact (NEW FIELDS)
    logo_url: { type: DataTypes.STRING, allowNull: true },
    address: { type: DataTypes.TEXT, allowNull: true },
    contact_email: { type: DataTypes.STRING, allowNull: false },
    contact_phone: { type: DataTypes.STRING, allowNull: true },

    // Configuration (JSON)
    config: { 
        type: DataTypes.JSONB, 
        defaultValue: {
            timezone: 'Africa/Lagos',
            currency: 'NGN',
            max_students: 100,
            password_policy: 'medium'
        }
    }

}, {
    paranoid: true, 
    timestamps: true
});

module.exports = Tenant;