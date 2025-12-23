// frontend/src/pages/Identity.jsx
// FULL FILE CONTENT

import React, { useState } from 'react';
import api from '../services/api';

const Identity = () => {
    // State for Issue Form
    const [issueData, setIssueData] = useState({ studentId: '', expiryDate: '', reason: '' });
    const [issueMessage, setIssueMessage] = useState('');
    const [newCard, setNewCard] = useState(null);

    // State for Verify Form
    const [verifyNumber, setVerifyNumber] = useState('');
    const [verifyResult, setVerifyResult] = useState(null);

    // 1. Issue Card
    const handleIssue = async (e) => {
        e.preventDefault();
        try {
            const res = await api.post('/identity/issue', {
                studentId: issueData.studentId,
                expiryDate: issueData.expiryDate,
                reason: issueData.reason,
                action: 'issued'
            });
            setNewCard(res.data.card);
            setIssueMessage('Card Generated Successfully!');
        } catch (error) {
            setIssueMessage('Error: ' + (error.response?.data?.error || error.message));
        }
    };

    // 2. Verify Card
    const handleVerify = async (e) => {
        e.preventDefault();
        try {
            const res = await api.post('/identity/verify', { cardNumber: verifyNumber });
            setVerifyResult(res.data);
        } catch (error) {
            setVerifyResult({ valid: false, message: error.response?.data?.message || 'Error checking card' });
        }
    };

    return (
        <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
            
            {/* LEFT: Issue Card */}
            <div style={{ flex: 1, minWidth: '300px', backgroundColor: 'white', padding: '20px', borderRadius: '5px' }}>
                <h3>🪪 Issue New ID Card</h3>
                <form onSubmit={handleIssue} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <input 
                        type="number" placeholder="Student ID (e.g. 1)" required 
                        value={issueData.studentId} onChange={(e) => setIssueData({...issueData, studentId: e.target.value})}
                        style={{ padding: '8px' }}
                    />
                    <label style={{ fontSize: '12px', fontWeight: 'bold' }}>Expiry Date:</label>
                    <input 
                        type="date" required 
                        value={issueData.expiryDate} onChange={(e) => setIssueData({...issueData, expiryDate: e.target.value})}
                        style={{ padding: '8px' }}
                    />
                    <input 
                        type="text" placeholder="Reason (e.g. New Admission)" 
                        value={issueData.reason} onChange={(e) => setIssueData({...issueData, reason: e.target.value})}
                        style={{ padding: '8px' }}
                    />
                    <button type="submit" style={{ padding: '10px', backgroundColor: '#007BFF', color: 'white', border: 'none' }}>
                        Generate Card
                    </button>
                </form>
                
                {issueMessage && <p style={{ marginTop: '10px', color: issueMessage.includes('Success') ? 'green' : 'red' }}>{issueMessage}</p>}
                
                {newCard && (
                    <div style={{ marginTop: '20px', padding: '10px', border: '2px solid #000', backgroundColor: '#f9f9f9' }}>
                        <p><strong>Card No:</strong> {newCard.card_number}</p>
                        <p><strong>Status:</strong> {newCard.status.toUpperCase()}</p>
                        <p style={{ fontSize: '12px', color: 'gray' }}>Simulated QR Data Hidden</p>
                    </div>
                )}
            </div>

            {/* RIGHT: Verify Card */}
            <div style={{ flex: 1, minWidth: '300px', backgroundColor: 'white', padding: '20px', borderRadius: '5px' }}>
                <h3>🔍 Verify Card Status</h3>
                <form onSubmit={handleVerify} style={{ display: 'flex', gap: '10px' }}>
                    <input 
                        type="text" placeholder="Enter Card Number" required 
                        value={verifyNumber} onChange={(e) => setVerifyNumber(e.target.value)}
                        style={{ padding: '8px', flex: 1 }}
                    />
                    <button type="submit" style={{ padding: '10px', backgroundColor: '#28a745', color: 'white', border: 'none' }}>
                        Check
                    </button>
                </form>

                {verifyResult && (
                    <div style={{ marginTop: '20px', padding: '15px', borderRadius: '5px', backgroundColor: verifyResult.valid ? '#d4edda' : '#f8d7da', color: verifyResult.valid ? '#155724' : '#721c24' }}>
                        <h4>{verifyResult.valid ? '✅ VALID CARD' : '❌ INVALID CARD'}</h4>
                        <p>{verifyResult.message}</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Identity;