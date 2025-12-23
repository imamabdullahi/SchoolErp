// backend/models/Curriculum.js
// FULL FILE CONTENT

const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const { ClassLevel } = require('./Academic');
const User = require('./User'); // Import User model for Teacher linking

// 1. The Subject Pool (e.g. "Mathematics")
const Subject = sequelize.define('Subject', {
    tenant_id: { type: DataTypes.STRING, allowNull: false },
    name: { type: DataTypes.STRING, allowNull: false },
    code: { type: DataTypes.STRING, allowNull: true },
    is_core: { type: DataTypes.BOOLEAN, defaultValue: true },
    department: { type: DataTypes.STRING, allowNull: true }
}, { paranoid: true });

// 2. The Curriculum Link (JSS 1 takes Mathematics -> Taught by Mr. X)
const ClassSubject = sequelize.define('ClassSubject', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true }, // Added ID for easier updates
    tenant_id: { type: DataTypes.STRING, allowNull: false },
    class_level_id: { type: DataTypes.INTEGER, allowNull: false },
    subject_id: { type: DataTypes.INTEGER, allowNull: false },
    teacher_id: { type: DataTypes.INTEGER, allowNull: true } // NEW: The assigned teacher
}, { timestamps: false });

// Relationships
Subject.belongsToMany(ClassLevel, { through: ClassSubject, foreignKey: 'subject_id' });
ClassLevel.belongsToMany(Subject, { through: ClassSubject, foreignKey: 'class_level_id' });

// Direct access for fetching assignments
ClassSubject.belongsTo(Subject, { foreignKey: 'subject_id' });
ClassSubject.belongsTo(ClassLevel, { foreignKey: 'class_level_id' });
ClassSubject.belongsTo(User, { as: 'Teacher', foreignKey: 'teacher_id' });

module.exports = { Subject, ClassSubject };