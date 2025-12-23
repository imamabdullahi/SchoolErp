// backend/models/Student.js
// FULL FILE CONTENT

const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const { ClassLevel, ClassArm, Session, Term } = require('./Academic');

const Student = sequelize.define('Student', {
    tenant_id: { 
        type: DataTypes.STRING, 
        allowNull: false 
    },
    // Core Identity
    first_name: { type: DataTypes.STRING, allowNull: false },
    last_name: { type: DataTypes.STRING, allowNull: false },
    other_names: { type: DataTypes.STRING, allowNull: true },
    date_of_birth: { type: DataTypes.DATEONLY, allowNull: true },
    
    // CHANGED: Allow NULL to prevent crash on existing data
    gender: { type: DataTypes.ENUM('Male', 'Female'), allowNull: true }, 

    // School Identity
    admission_number: { type: DataTypes.STRING, allowNull: false }, // Unique per school
    status: { type: DataTypes.ENUM('active', 'withdrawn', 'suspended', 'graduated'), defaultValue: 'active' },

    // Placement
    current_class_id: { type: DataTypes.INTEGER, allowNull: true },
    current_arm_id: { type: DataTypes.INTEGER, allowNull: true },
    
    // Admission Context (For History)
    admission_session_id: { type: DataTypes.INTEGER, allowNull: true },
    admission_term_id: { type: DataTypes.INTEGER, allowNull: true },

    // Parent / Guardian Info (NEW)
    parent_name: { type: DataTypes.STRING, allowNull: true },
    parent_phone: { type: DataTypes.STRING, allowNull: true },
    parent_email: { type: DataTypes.STRING, allowNull: true },
    home_address: { type: DataTypes.TEXT, allowNull: true },

    // Profile Photo (Future Use)
    passport_url: { type: DataTypes.STRING, allowNull: true }

}, {
    paranoid: true, // Soft Delete
    timestamps: true
});

// Relationships
Student.belongsTo(ClassLevel, { foreignKey: 'current_class_id', as: 'Class' });
Student.belongsTo(ClassArm, { foreignKey: 'current_arm_id', as: 'Arm' });
Student.belongsTo(Session, { foreignKey: 'admission_session_id' });
Student.belongsTo(Term, { foreignKey: 'admission_term_id' });

module.exports = Student;