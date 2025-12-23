// backend/models/Finance.js
// FULL FILE CONTENT

const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const Student = require('./Student');
const { ClassLevel, Session, Term } = require('./Academic');
const User = require('./User'); 

// 1. Fee Definition (e.g., "JSS 1 Tuition")
const FeeHead = sequelize.define('FeeHead', {
    tenant_id: { type: DataTypes.STRING, allowNull: false },
    name: { type: DataTypes.STRING, allowNull: false }, 
    amount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    
    // Targeting
    class_level_id: { type: DataTypes.INTEGER, allowNull: true }, 
    session_id: { type: DataTypes.INTEGER, allowNull: false },
    term_id: { type: DataTypes.INTEGER, allowNull: false },
    
    is_compulsory: { type: DataTypes.BOOLEAN, defaultValue: true }
}, { paranoid: true });

// 2. Payment Transaction
const Transaction = sequelize.define('Transaction', {
    tenant_id: { type: DataTypes.STRING, allowNull: false },
    
    // Who paid?
    // Changed to allowNull: true to prevent migration crash on existing data
    student_id: { type: DataTypes.INTEGER, allowNull: true }, 
    class_id_at_payment: { type: DataTypes.INTEGER, allowNull: true }, 
    
    // What for?
    fee_head_id: { type: DataTypes.INTEGER, allowNull: true }, 
    
    // Payment Details
    // Changed to allowNull: true to prevent migration crash
    amount_paid: { type: DataTypes.DECIMAL(10, 2), allowNull: true }, 
    payment_method: { type: DataTypes.ENUM('Cash', 'Transfer', 'POS', 'Cheque'), defaultValue: 'Cash' },
    reference_number: { type: DataTypes.STRING, allowNull: true }, 
    
    // Recorded By
    // Changed to allowNull: true to prevent migration crash
    recorded_by_user_id: { type: DataTypes.INTEGER, allowNull: true }, 
    
    // Date
    payment_date: { type: DataTypes.DATEONLY, defaultValue: DataTypes.NOW }

}, { paranoid: true });

// Relationships
FeeHead.belongsTo(ClassLevel, { foreignKey: 'class_level_id' });
FeeHead.belongsTo(Session, { foreignKey: 'session_id' });
FeeHead.belongsTo(Term, { foreignKey: 'term_id' });

Transaction.belongsTo(Student, { foreignKey: 'student_id' });
Transaction.belongsTo(FeeHead, { foreignKey: 'fee_head_id' });
Transaction.belongsTo(User, { as: 'Recorder', foreignKey: 'recorded_by_user_id' });

module.exports = { FeeHead, Transaction };