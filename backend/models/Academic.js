// backend/models/Academic.js
// FULL FILE CONTENT

const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

// 1. Academic Session (e.g., "2024/2025")
const Session = sequelize.define('Session', {
    tenant_id: { type: DataTypes.STRING, allowNull: false },
    name: { type: DataTypes.STRING, allowNull: false }, // "2024/2025"
    start_date: { type: DataTypes.DATEONLY, allowNull: true },
    end_date: { type: DataTypes.DATEONLY, allowNull: true },
    is_current: { type: DataTypes.BOOLEAN, defaultValue: false } 
}, { paranoid: true });

// 2. Term (e.g., "First Term")
const Term = sequelize.define('Term', {
    tenant_id: { type: DataTypes.STRING, allowNull: false },
    name: { type: DataTypes.STRING, allowNull: false }, // "First Term"
    session_id: { type: DataTypes.INTEGER, allowNull: false },
    is_current: { type: DataTypes.BOOLEAN, defaultValue: false } 
}, { paranoid: true });

// 3. Section (NEW) - e.g., "Junior Secondary", "Primary"
const Section = sequelize.define('Section', {
    tenant_id: { type: DataTypes.STRING, allowNull: false },
    name: { type: DataTypes.STRING, allowNull: false },
    head_of_section_id: { type: DataTypes.INTEGER, allowNull: true } // Link to a Staff User (Future)
}, { paranoid: true });

// 4. Class Level (e.g., "JSS 1")
const ClassLevel = sequelize.define('ClassLevel', {
    tenant_id: { type: DataTypes.STRING, allowNull: false },
    name: { type: DataTypes.STRING, allowNull: false },
    section_id: { type: DataTypes.INTEGER, allowNull: true } // Linked to Section
}, { paranoid: true });

// 5. Class Arm (e.g., "Gold")
const ClassArm = sequelize.define('ClassArm', {
    tenant_id: { type: DataTypes.STRING, allowNull: false },
    name: { type: DataTypes.STRING, allowNull: false },
    class_level_id: { type: DataTypes.INTEGER, allowNull: false }
}, { paranoid: true });

// Relationships
Term.belongsTo(Session, { foreignKey: 'session_id' });
Session.hasMany(Term, { foreignKey: 'session_id' });

ClassLevel.belongsTo(Section, { foreignKey: 'section_id' });
Section.hasMany(ClassLevel, { foreignKey: 'section_id' });

ClassArm.belongsTo(ClassLevel, { foreignKey: 'class_level_id' });
ClassLevel.hasMany(ClassArm, { foreignKey: 'class_level_id' });

module.exports = { Session, Term, Section, ClassLevel, ClassArm };