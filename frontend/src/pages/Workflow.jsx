// frontend/src/pages/Workflow.jsx
// FULL FILE CONTENT

import React, { useEffect, useState } from 'react';
import api from '../services/api';

const Workflow = () => {
    const [activeTab, setActiveTab] = useState('inbox'); // 'inbox' or 'audit'
    
    // Inbox State
    const [inbox, setInbox] = useState([]);
    
    // Audit State
    const [logs, setLogs] = useState([]);
    const [filters, setFilters] = useState({ userId: '', action: '' });

    useEffect(() => {
        if (activeTab === 'inbox') fetchInbox();
        if (activeTab === 'audit') fetchAudit();
    }, [activeTab]);

    const fetchInbox = async () => {
        try {
            const res = await api.get('/workflow/inbox');
            setInbox(res.data);
        } catch (error) { console.error(error); }
    };

    const fetchAudit = async () => {
        try {
            // Convert filters to query string
            const params = new URLSearchParams(filters).toString();
            const res = await api.get(`/workflow/audit?${params}`);
            setLogs(res.data);
        } catch (error) { console.error(error); }
    };

    const handleApprove = async (item) => {
        try {
            if (item.type === 'RESULT_CORRECTION') {
                await api.post('/results/approve-correction', { requestId: item.id });
            } else if (item.type === 'REFUND_REQUEST') {
                await api.post('/finance/refund-approval', { transactionId: item.id, action: 'approve' });
            }
            alert('Approved Successfully');
            fetchInbox();
        } catch (error) {
            alert('Action Failed');
        }
    };

    return (
        <div>
            <h2>🚦 Compliance & Workflow Center</h2>
            
            {/* TABS */}
            <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
                <button 
                    onClick={() => setActiveTab('inbox')}
                    style={{ padding: '10px 20px', backgroundColor: activeTab === 'inbox' ? '#007BFF' : '#ddd', color: activeTab === 'inbox' ? 'white' : 'black', border: 'none' }}
                >
                    📥 Approval Inbox ({inbox.length})
                </button>
                <button 
                    onClick={() => setActiveTab('audit')}
                    style={{ padding: '10px 20px', backgroundColor: activeTab === 'audit' ? '#007BFF' : '#ddd', color: activeTab === 'audit' ? 'white' : 'black', border: 'none' }}
                >
                    📜 Audit Logs
                </button>
            </div>

            {/* INBOX VIEW */}
            {activeTab === 'inbox' && (
                <div>
                    {inbox.length === 0 ? <p>No pending approvals. Good job!</p> : (
                        <table style={{ width: '100%', backgroundColor: 'white' }}>
                            <thead>
                                <tr style={{ backgroundColor: '#f8f9fa', textAlign: 'left' }}>
                                    <th style={{ padding: '10px' }}>Date</th>
                                    <th style={{ padding: '10px' }}>Type</th>
                                    <th style={{ padding: '10px' }}>Description</th>
                                    <th style={{ padding: '10px' }}>Reason</th>
                                    <th style={{ padding: '10px' }}>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {inbox.map(item => (
                                    <tr key={item.id + item.type} style={{ borderBottom: '1px solid #eee' }}>
                                        <td style={{ padding: '10px' }}>{new Date(item.date).toLocaleDateString()}</td>
                                        <td style={{ padding: '10px' }}>
                                            <span style={{ backgroundColor: '#ffc107', padding: '2px 5px', fontSize: '12px', borderRadius: '3px' }}>{item.type}</span>
                                        </td>
                                        <td style={{ padding: '10px' }}>{item.description}</td>
                                        <td style={{ padding: '10px' }}>{item.reason}</td>
                                        <td style={{ padding: '10px' }}>
                                            <button onClick={() => handleApprove(item)} style={{ backgroundColor: 'green', color: 'white', border: 'none', padding: '5px 10px', marginRight: '5px' }}>
                                                Approve
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            )}

            {/* AUDIT VIEW */}
            {activeTab === 'audit' && (
                <div>
                    <div style={{ marginBottom: '15px', display: 'flex', gap: '10px' }}>
                        <input 
                            placeholder="Filter by Action (e.g. LOGIN)" 
                            value={filters.action} onChange={e => setFilters({...filters, action: e.target.value})}
                            style={{ padding: '8px' }}
                        />
                        <button onClick={fetchAudit}>Search</button>
                    </div>
                    
                    <div style={{ maxHeight: '400px', overflowY: 'auto', backgroundColor: 'white', padding: '10px' }}>
                        {logs.map(log => (
                            <div key={log.id} style={{ borderBottom: '1px solid #eee', padding: '8px 0', fontSize: '14px' }}>
                                <strong>[{new Date(log.createdAt).toLocaleString()}]</strong> User {log.user_id} performed 
                                <strong style={{ color: '#007BFF' }}> {log.action} </strong>
                                <br />
                                <span style={{ color: 'gray' }}>{log.details}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default Workflow;