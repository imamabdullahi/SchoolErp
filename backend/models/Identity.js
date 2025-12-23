// backend/models/Identity.js
// FULL FILE CONTENT

const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

// 1. ID Card Record
const IDCard = sequelize.define('IDCard', {
    tenant_id: { type: DataTypes.STRING, allowNull: false },
    student_id: { type: DataTypes.INTEGER, allowNull: false },
    card_number: { type: DataTypes.STRING, allowNull: false, unique: true }, // e.g., "ID-2025-001"
    status: { 
        type: DataTypes.ENUM('active', 'lost', 'expired', 'revoked'), 
        defaultValue: 'active' 
    },
    issue_date: { type: DataTypes.DATEONLY, allowNull: false },
    expiry_date: { type: DataTypes.DATEONLY, allowNull: false },
    qr_code_data: { type: DataTypes.TEXT, allowNull: false } // The raw data for the QR
}, { paranoid: true });

// 2. Reprint Log (Audit for Cards)
const IDCardLog = sequelize.define('IDCardLog', {
    tenant_id: { type: DataTypes.STRING, allowNull: false },
    student_id: { type: DataTypes.INTEGER, allowNull: false },
    action: { type: DataTypes.ENUM('issued', 'reprinted', 'revoked'), allowNull: false },
    reason: { type: DataTypes.STRING, allowNull: true }, // e.g., "Lost at playground"
    requested_by: { type: DataTypes.INTEGER, allowNull: false } // User ID
}, { paranoid: true });

module.exports = { IDCard, IDCardLog };