// backend/models/Permission.js
// FULL FILE CONTENT
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Permission = sequelize.define('Permission', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
    },
    name: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true, // e.g., 'enter_results'
    },
    category: {
        type: DataTypes.STRING, // e.g., 'Academic', 'Finance'
        allowNull: true,
    },
    description: {
        type: DataTypes.STRING,
        allowNull: true,
    }
}, {
    timestamps: false, // Permissions are static system-wide
});

module.exports = Permission;