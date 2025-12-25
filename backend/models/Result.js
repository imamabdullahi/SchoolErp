// backend/models/Result.js
// FULL FILE CONTENT
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const Student = require('./Student');
const { Subject } = require('./Curriculum');
const { Session, Term } = require('./Academic');

// 1. The Result Record
const Result = sequelize.define('Result', {
    tenant_id: { type: DataTypes.STRING, allowNull: false },
    
    // Links
    student_id: { type: DataTypes.INTEGER, allowNull: false },
    subject_id: { type: DataTypes.INTEGER, allowNull: false },
    session_id: { type: DataTypes.INTEGER, allowNull: false },
    term_id: { type: DataTypes.INTEGER, allowNull: false },

    // DYNAMIC SCORES (The new standard)
    // Example: { "CA1": 15, "CA2": 18, "Exam": 55 }
    score_breakdown: { type: DataTypes.JSONB, defaultValue: {} },

    // Calculated Total (Still useful for sorting/ranking)
    total_score: { type: DataTypes.FLOAT, defaultValue: 0 },
    
    // Legacy Support (Optional - keep if you want backward compatibility for existing data)
    ca_score: { type: DataTypes.FLOAT, defaultValue: 0 }, 
    exam_score: { type: DataTypes.FLOAT, defaultValue: 0 },

    // Grading
    grade: { type: DataTypes.STRING, allowNull: true },     
    remark: { type: DataTypes.STRING, allowNull: true },    
    
    // Ranking
    position: { type: DataTypes.INTEGER, allowNull: true }, 
    
    // Workflow Status
    status: { type: DataTypes.ENUM('draft', 'pending_approval', 'approved', 'published'), defaultValue: 'draft' },
    
    submitted_at: { type: DataTypes.DATE, allowNull: true }, // When teacher clicked "Submit"
    approved_at: { type: DataTypes.DATE, allowNull: true }   // When HOS/Principal approved

}, { paranoid: true });

// 2. Correction Requests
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