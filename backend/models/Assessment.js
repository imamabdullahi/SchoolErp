// backend/models/Assessment.js
// FULL FILE CONTENT
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const { Section, Term, Session } = require('./Academic');
const Student = require('./Student');

// 1. Assessment Config (The Rules per Section)
// e.g. Section: Primary -> CA1 (20), CA2 (20), Exam (60)
const AssessmentConfig = sequelize.define('AssessmentConfig', {
    tenant_id: { type: DataTypes.STRING, allowNull: false },
    section_id: { type: DataTypes.INTEGER, allowNull: false },
    
    // JSON Structure: [{ name: "CA1", max: 20 }, { name: "Exam", max: 60 }]
    components: { type: DataTypes.JSONB, allowNull: false, defaultValue: [] },
    
    total_max_score: { type: DataTypes.INTEGER, defaultValue: 100 },
    use_weighted_average: { type: DataTypes.BOOLEAN, defaultValue: false }
}, { paranoid: true });

// 2. Grading Scale (The Output)
// e.g. 70-100 = A (Excellent)
const GradingScale = sequelize.define('GradingScale', {
    tenant_id: { type: DataTypes.STRING, allowNull: false },
    section_id: { type: DataTypes.INTEGER, allowNull: false },
    
    grade: { type: DataTypes.STRING, allowNull: false }, // "A"
    min_score: { type: DataTypes.FLOAT, allowNull: false }, // 70
    max_score: { type: DataTypes.FLOAT, allowNull: false }, // 100
    remark: { type: DataTypes.STRING, allowNull: true }, // "Excellent"
    gpa_point: { type: DataTypes.FLOAT, allowNull: true } // 5.0
}, { paranoid: true });

// 3. Behaviour Config (Traits to Rate)
// e.g. "Punctuality", "Neatness"
const BehaviourConfig = sequelize.define('BehaviourConfig', {
    tenant_id: { type: DataTypes.STRING, allowNull: false },
    section_id: { type: DataTypes.INTEGER, allowNull: false },
    name: { type: DataTypes.STRING, allowNull: false }, // "Punctuality"
    max_rating: { type: DataTypes.INTEGER, defaultValue: 5 } // 1-5 scale
}, { paranoid: true });

// 4. Student Behaviour Record (The Rating)
const StudentBehaviour = sequelize.define('StudentBehaviour', {
    tenant_id: { type: DataTypes.STRING, allowNull: false },
    student_id: { type: DataTypes.INTEGER, allowNull: false },
    session_id: { type: DataTypes.INTEGER, allowNull: false },
    term_id: { type: DataTypes.INTEGER, allowNull: false },
    
    // JSON: { "Punctuality": 3, "Neatness": 5 }
    ratings: { type: DataTypes.JSONB, defaultValue: {} },
    teacher_remark: { type: DataTypes.TEXT, allowNull: true }
}, { paranoid: true });

// 5. Attendance Record (Class Teacher Input)
const AttendanceRecord = sequelize.define('AttendanceRecord', {
    tenant_id: { type: DataTypes.STRING, allowNull: false },
    student_id: { type: DataTypes.INTEGER, allowNull: false },
    session_id: { type: DataTypes.INTEGER, allowNull: false },
    term_id: { type: DataTypes.INTEGER, allowNull: false },
    
    total_days_open: { type: DataTypes.INTEGER, defaultValue: 0 },
    days_present: { type: DataTypes.INTEGER, defaultValue: 0 },
    
    // Virtual field to get percentage easily on fetch
    percentage: { 
        type: DataTypes.VIRTUAL,
        get() {
            if (this.total_days_open === 0) return 0;
            return ((this.days_present / this.total_days_open) * 100).toFixed(1);
        }
    }
}, { paranoid: true });

// Relationships
AssessmentConfig.belongsTo(Section, { foreignKey: 'section_id' });
GradingScale.belongsTo(Section, { foreignKey: 'section_id' });
BehaviourConfig.belongsTo(Section, { foreignKey: 'section_id' });

StudentBehaviour.belongsTo(Student, { foreignKey: 'student_id' });
StudentBehaviour.belongsTo(Session, { foreignKey: 'session_id' });
StudentBehaviour.belongsTo(Term, { foreignKey: 'term_id' });

AttendanceRecord.belongsTo(Student, { foreignKey: 'student_id' });
AttendanceRecord.belongsTo(Session, { foreignKey: 'session_id' });
AttendanceRecord.belongsTo(Term, { foreignKey: 'term_id' });

module.exports = { 
    AssessmentConfig, 
    GradingScale, 
    BehaviourConfig, 
    StudentBehaviour, 
    AttendanceRecord 
};