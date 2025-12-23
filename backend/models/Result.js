// backend/models/Result.js
// FULL FILE CONTENT

const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const Student = require('./Student');
const { Subject } = require('./Curriculum');
const { Session, Term } = require('./Academic');

// 1. The Result Record (One row per student per subject per term)
const Result = sequelize.define('Result', {
    tenant_id: { type: DataTypes.STRING, allowNull: false },
    
    // Links
    student_id: { type: DataTypes.INTEGER, allowNull: false },
    subject_id: { type: DataTypes.INTEGER, allowNull: false },
    session_id: { type: DataTypes.INTEGER, allowNull: false },
    term_id: { type: DataTypes.INTEGER, allowNull: false },

    // Scores
    ca_score: { type: DataTypes.FLOAT, defaultValue: 0 },   // Continuous Assessment (e.g., 30 or 40)
    exam_score: { type: DataTypes.FLOAT, defaultValue: 0 }, // Exam (e.g., 70 or 60)
    total_score: { type: DataTypes.FLOAT, defaultValue: 0 },
    
    // Grading
    grade: { type: DataTypes.STRING, allowNull: true },     // A, B, C...
    remark: { type: DataTypes.STRING, allowNull: true },    // Excellent, Good...
    
    // Ranking (Calculated later)
    position: { type: DataTypes.INTEGER, allowNull: true }, 

    // Metadata
    status: { type: DataTypes.ENUM('draft', 'locked', 'published'), defaultValue: 'draft' }
    
}, { paranoid: true });

// 2. Correction Requests (Audit trail for changing locked results)
const CorrectionRequest = sequelize.define('CorrectionRequest', {
    tenant_id: { type: DataTypes.STRING, allowNull: false },
    result_id: { type: DataTypes.INTEGER, allowNull: false },
    requested_by_user_id: { type: DataTypes.INTEGER, allowNull: false },
    reason: { type: DataTypes.STRING, allowNull: false },
    status: { type: DataTypes.ENUM('pending', 'approved', 'rejected'), defaultValue: 'pending' }
}, { timestamps: true });

// Relationships
Result.belongsTo(Student, { foreignKey: 'student_id' });
Result.belongsTo(Subject, { foreignKey: 'subject_id' });
Result.belongsTo(Session, { foreignKey: 'session_id' });
Result.belongsTo(Term, { foreignKey: 'term_id' });

CorrectionRequest.belongsTo(Result, { foreignKey: 'result_id' });

module.exports = { Result, CorrectionRequest };