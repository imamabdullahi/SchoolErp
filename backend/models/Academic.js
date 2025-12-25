// backend/models/Academic.js
// FULL FILE CONTENT
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const User = require('./User'); 

// 1. Academic Session
const Session = sequelize.define('Session', {
    tenant_id: { type: DataTypes.STRING, allowNull: false },
    name: { type: DataTypes.STRING, allowNull: false }, 
    start_date: { type: DataTypes.DATEONLY, allowNull: true },
    end_date: { type: DataTypes.DATEONLY, allowNull: true },
    is_current: { type: DataTypes.BOOLEAN, defaultValue: false } 
}, { paranoid: true });

// 2. Term
const Term = sequelize.define('Term', {
    tenant_id: { type: DataTypes.STRING, allowNull: false },
    name: { type: DataTypes.STRING, allowNull: false }, 
    session_id: { type: DataTypes.INTEGER, allowNull: false },
    is_current: { type: DataTypes.BOOLEAN, defaultValue: false } 
}, { paranoid: true });

// 3. Section (Head of Section Authority)
const Section = sequelize.define('Section', {
    tenant_id: { type: DataTypes.STRING, allowNull: false },
    name: { type: DataTypes.STRING, allowNull: false },
    head_of_section_id: { type: DataTypes.INTEGER, allowNull: true } 
}, { paranoid: true });

// 4. Class Level (e.g., JSS 1)
// REMOVED form_master_id from here. Authority is now at the Arm level.
const ClassLevel = sequelize.define('ClassLevel', {
    tenant_id: { type: DataTypes.STRING, allowNull: false },
    name: { type: DataTypes.STRING, allowNull: false },
    section_id: { type: DataTypes.INTEGER, allowNull: true },
}, { paranoid: true });

// 5. Class Arm (e.g., JSS 1A)
const ClassArm = sequelize.define('ClassArm', {
    tenant_id: { type: DataTypes.STRING, allowNull: false },
    name: { type: DataTypes.STRING, allowNull: false },
    class_level_id: { type: DataTypes.INTEGER, allowNull: false }
}, { paranoid: true });

// 6. Class Arm Master (Junction Table for Co-Form Masters)
// Allows multiple teachers to handle JSS 1A if needed
const ClassArmMaster = sequelize.define('ClassArmMaster', {
    tenant_id: { type: DataTypes.STRING, allowNull: false },
    class_arm_id: { type: DataTypes.INTEGER, allowNull: false },
    teacher_id: { type: DataTypes.INTEGER, allowNull: false },
    is_primary: { type: DataTypes.BOOLEAN, defaultValue: true } // Primary Form Master?
}, { timestamps: true });

// Relationships
Term.belongsTo(Session, { foreignKey: 'session_id' });
Session.hasMany(Term, { foreignKey: 'session_id' });

ClassLevel.belongsTo(Section, { foreignKey: 'section_id' });
Section.hasMany(ClassLevel, { foreignKey: 'section_id' });

ClassArm.belongsTo(ClassLevel, { foreignKey: 'class_level_id' });
ClassLevel.hasMany(ClassArm, { foreignKey: 'class_level_id' });

// Authority Relationships
Section.belongsTo(User, { as: 'HeadOfSection', foreignKey: 'head_of_section_id' });

// Form Master Relationships (Many-to-Many via ClassArmMaster)
ClassArm.belongsToMany(User, { through: ClassArmMaster, foreignKey: 'class_arm_id', as: 'FormMasters' });
User.belongsToMany(ClassArm, { through: ClassArmMaster, foreignKey: 'teacher_id', as: 'ManagedArms' });

module.exports = { Session, Term, Section, ClassLevel, ClassArm, ClassArmMaster };