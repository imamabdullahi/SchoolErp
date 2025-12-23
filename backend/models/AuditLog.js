const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

// This is our "Security Camera" footage storage 
const AuditLog = sequelize.define('AuditLog', {
    tenant_id: {
        type: DataTypes.STRING,
        allowNull: false
    },
    user_id: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    action: {
        type: DataTypes.STRING, // e.g., "LOGIN", "UPDATE_FEE"
        allowNull: false
    },
    details: {
        type: DataTypes.TEXT, // Could store "Changed Grade from A to B"
        allowNull: true
    }
    // Sequelize automatically adds 'createdAt' which serves as our Timestamp
});

module.exports = AuditLog;