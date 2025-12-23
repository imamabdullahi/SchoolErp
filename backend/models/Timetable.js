// backend/models/Timetable.js
// FULL FILE CONTENT

const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const { ClassArm } = require('./Academic');
const { Subject } = require('./Curriculum'); 
const User = require('./User'); 

// 1. Period (Time Slots Definition) - e.g. "Morning", "1st Period"
const Period = sequelize.define('Period', {
    tenant_id: { type: DataTypes.STRING, allowNull: false },
    name: { type: DataTypes.STRING, allowNull: false }, // e.g. "1st Period"
    start_time: { type: DataTypes.TIME, allowNull: false },
    end_time: { type: DataTypes.TIME, allowNull: false },
    // Removed day_of_week here. Periods are templates.
}, { paranoid: true });

// 2. Timetable Slot (The Actual Schedule)
const Timetable = sequelize.define('Timetable', {
    tenant_id: { type: DataTypes.STRING, allowNull: false },
    
    // The "When"
    day_of_week: { type: DataTypes.STRING, allowNull: false }, // "Monday", "Tuesday" (NEW)
    period_id: { type: DataTypes.INTEGER, allowNull: false },
    
    // The "Who" and "What"
    class_arm_id: { type: DataTypes.INTEGER, allowNull: false },
    subject_id: { type: DataTypes.INTEGER, allowNull: false },
    teacher_id: { type: DataTypes.INTEGER, allowNull: false }
    
}, { paranoid: true });

// 3. Student Elective Choice
const StudentElective = sequelize.define('StudentElective', {
    tenant_id: { type: DataTypes.STRING, allowNull: false },
    student_id: { type: DataTypes.INTEGER, allowNull: false },
    subject_id: { type: DataTypes.INTEGER, allowNull: false }
}, { timestamps: true });

// Relationships
Timetable.belongsTo(ClassArm, { foreignKey: 'class_arm_id' });
Timetable.belongsTo(Subject, { foreignKey: 'subject_id' });
Timetable.belongsTo(User, { as: 'Teacher', foreignKey: 'teacher_id' });
Timetable.belongsTo(Period, { foreignKey: 'period_id' });

module.exports = { Period, Timetable, StudentElective };