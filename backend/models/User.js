// backend/models/User.js
// FULL FILE CONTENT

const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const User = sequelize.define('User', {
    tenant_id: { 
        type: DataTypes.STRING, 
        allowNull: false 
    },
    username: { 
        type: DataTypes.STRING, 
        allowNull: false 
    },
    password: { 
        type: DataTypes.STRING, 
        allowNull: false 
    },
    role_id: { 
        type: DataTypes.INTEGER, 
        allowNull: true // Can be null for Super Admin or initial setup
    },
    // Optional: Link to a specific Staff profile or Student profile later
    staff_id: { type: DataTypes.INTEGER, allowNull: true },
    student_id: { type: DataTypes.INTEGER, allowNull: true }
}, {
    timestamps: true,
    paranoid: true // Soft delete
});

module.exports = User;