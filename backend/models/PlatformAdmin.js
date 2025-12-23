// backend/models/PlatformAdmin.js
// FULL FILE CONTENT

const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const bcrypt = require('bcryptjs');

const PlatformAdmin = sequelize.define('PlatformAdmin', {
    id: { 
        type: DataTypes.INTEGER, 
        primaryKey: true, 
        autoIncrement: true 
    },
    email: { 
        type: DataTypes.STRING, 
        allowNull: false, 
        unique: true,
        validate: { isEmail: true }
    },
    password: { 
        type: DataTypes.STRING, 
        allowNull: false 
    },
    name: { 
        type: DataTypes.STRING, 
        allowNull: false 
    },
    // Security audit fields
    last_login: { type: DataTypes.DATE, allowNull: true },
    last_ip: { type: DataTypes.STRING, allowNull: true }
}, {
    timestamps: true
});

module.exports = PlatformAdmin;