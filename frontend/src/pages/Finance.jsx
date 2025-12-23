// frontend/src/pages/Finance.jsx
// FULL FILE CONTENT

import React, { useEffect, useState } from 'react';
import api from '../services/api';

const Finance = () => {
    const [view, setView] = useState('setup'); // 'setup', 'pay', 'check'
    const [loading, setLoading] = useState(false);

    // Initial Data
    const [structure, setStructure] = useState([]); // Classes
    const [sessions, setSessions] = useState([]);
    const [allStudents, setAllStudents] = useState([]);
    
    // Fee Config
    const [newFee, setNewFee] = useState({ name: '', amount: '', classId: '', sessionId: '', termId: '' });
    const [feeList, setFeeList] = useState([]);

    // Payment Config
    const [payForm, setPayForm] = useState({ studentId: '', amount: '', method: 'Cash', ref: '' });
    const [studentStatus, setStudentStatus] = useState(null); // Debt info

    // Filters for Fee List
    const [configFilter, setConfigFilter] = useState({ sessionId: '', termId: '' });

    useEffect(() => {
        fetchInitial();
    }, []);

    const fetchInitial = async () => {
        try {
            const [st, sess, stu] = await Promise.all([
                api.get('/structure'),
                api.get('/academic/calendar'),
                api.get('/students')
            ]);
            setStructure(st.data.sections);
            setSessions(sess.data);
            setAllStudents(stu.data);
        } catch (e) { console.error(e); }
    };

    // --- FEE SETUP ---
    const handleCreateFee = async (e) => {
        e.preventDefault();
        try {
            await api.post('/finance/fees', newFee);
            alert('Fee Created');
            setNewFee({ ...newFee, name: '', amount: '' });
            fetchFees();
        } catch (e) { alert('Error: ' + e.message); }
    };

    const fetchFees = async () => {
        if (!configFilter.sessionId || !configFilter.termId) return;
        try {
            const res = await api.get(`/finance/fees?sessionId=${configFilter.sessionId}&termId=${configFilter.termId}`);
            setFeeList(res.data);
        } catch (e) { console.error(e); }
    };

    useEffect(() => {
        fetchFees();
    }, [configFilter]);

    // --- PAYMENT ---
    const fetchStudentStatus = async (studentId) => {
        if (!studentId || !configFilter.sessionId || !configFilter.termId) return;
        setLoading(true);
        try {
            const res = await api.get(`/finance/status?studentId=${studentId}&sessionId=${configFilter.sessionId}&termId=${configFilter.termId}`);
            setStudentStatus(res.data);
        } catch (e) { console.error(e); }
        setLoading(false);
    };

    const handlePay = async (e) => {
        e.preventDefault();
        try {
            await api.post('/finance/pay', {
                ...payForm,
                // Optional: Allow paying specific fee head later
            });
            alert('Payment Recorded!');
            fetchStudentStatus(payForm.studentId); // Refresh balance
        } catch (e) { alert('Payment Failed: ' + e.message); }
    };

    // Helper
    const allClasses = structure.flatMap(s => s.ClassLevels);
    const allTerms = sessions.flatMap(s => s.Terms);

    return (
        <div>
            <h2>💰 Finance & Fees</h2>

            <div style={{ marginBottom: '20px', display: 'flex', gap: '10px' }}>
                <button onClick={() => setView('setup')} style={{ padding: '10px', backgroundColor: view==='setup'?'#007BFF':'#ddd', color: view==='setup'?'white':'black', border:'none', borderRadius:'4px' }}>1. Fee Setup</button>
                <button onClick={() => setView('pay')} style={{ padding: '10px', backgroundColor: view==='pay'?'#007BFF':'#ddd', color: view==='pay'?'white':'black', border:'none', borderRadius:'4px' }}>2. Collect Payment</button>
            </div>

            {/* Global Context Selector */}
            <div style={{ backgroundColor: '#fff3cd', padding: '10px', marginBottom: '20px', borderRadius: '4px' }}>
                <strong>Current Context: </strong>
                <select onChange={e => setConfigFilter({...configFilter, sessionId: e.target.value})} style={{ marginLeft: '10px' }}>
                    <option value="">-- Select Session --</option>
                    {sessions.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
                <select onChange={e => setConfigFilter({...configFilter, termId: e.target.value})} style={{ marginLeft: '10px' }}>
                    <option value="">-- Select Term --</option>
                    {allTerms.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
            </div>

            {/* TAB 1: SETUP */}
            {view === 'setup' && (
                <div style={{ display: 'flex', gap: '20px' }}>
                    <div style={{ flex: 1, backgroundColor: 'white', padding: '20px', borderRadius: '8px' }}>
                        <h4>Create New Bill</h4>
                        <form onSubmit={handleCreateFee} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            <input placeholder="Fee Name (e.g. Tuition)" required value={newFee.name} onChange={e => setNewFee({...newFee, name: e.target.value})} style={{ padding: '8px' }} />
                            <input type="number" placeholder="Amount (N)" required value={newFee.amount} onChange={e => setNewFee({...newFee, amount: e.target.value})} style={{ padding: '8px' }} />
                            <select value={newFee.classId} onChange={e => setNewFee({...newFee, classId: e.target.value})} style={{ padding: '8px' }}>
                                <option value="">-- Apply to ALL Classes --</option>
                                {allClasses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                            </select>
                            <small>Session/Term taken from top bar context</small>
                            <button type="submit" onClick={() => setNewFee({...newFee, sessionId: configFilter.sessionId, termId: configFilter.termId})} style={{ backgroundColor: '#28a745', color: 'white', border: 'none', padding: '10px' }}>Create Fee</button>
                        </form>
                    </div>

                    <div style={{ flex: 2, backgroundColor: 'white', padding: '20px', borderRadius: '8px' }}>
                        <h4>Active Fees (This Term)</h4>
                        <ul>
                            {feeList.map(f => (
                                <li key={f.id} style={{ marginBottom: '10px', borderBottom: '1px solid #eee', paddingBottom: '5px' }}>
                                    <strong>{f.name}</strong> - ₦{f.amount} 
                                    <span style={{ fontSize: '12px', color: '#666', marginLeft: '10px' }}>
                                        ({f.ClassLevel ? f.ClassLevel.name : 'All Classes'})
                                    </span>
                                </li>
                            ))}
                            {feeList.length === 0 && <p>No fees defined for this session/term.</p>}
                        </ul>
                    </div>
                </div>
            )}

            {/* TAB 2: PAY */}
            {view === 'pay' && (
                <div style={{ display: 'flex', gap: '20px' }}>
                    <div style={{ flex: 1, backgroundColor: 'white', padding: '20px', borderRadius: '8px' }}>
                        <h4>Receive Payment</h4>
                        <form onSubmit={handlePay} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            <select 
                                required value={payForm.studentId} 
                                onChange={e => {
                                    setPayForm({...payForm, studentId: e.target.value});
                                    fetchStudentStatus(e.target.value);
                                }} 
                                style={{ padding: '8px' }}
                            >
                                <option value="">-- Select Student --</option>
                                {allStudents.map(s => <option key={s.id} value={s.id}>{s.last_name}, {s.first_name}</option>)}
                            </select>

                            <input type="number" placeholder="Amount Paid" required value={payForm.amount} onChange={e => setPayForm({...payForm, amount: e.target.value})} style={{ padding: '8px' }} />
                            
                            <select value={payForm.method} onChange={e => setPayForm({...payForm, method: e.target.value})} style={{ padding: '8px' }}>
                                <option>Cash</option>
                                <option>Transfer</option>
                                <option>POS</option>
                            </select>
                            
                            <input placeholder="Bank Ref / Teller No." value={payForm.ref} onChange={e => setPayForm({...payForm, ref: e.target.value})} style={{ padding: '8px' }} />
                            
                            <button type="submit" style={{ backgroundColor: '#007BFF', color: 'white', border: 'none', padding: '10px' }}>Record Payment</button>
                        </form>
                    </div>

                    <div style={{ flex: 1, backgroundColor: 'white', padding: '20px', borderRadius: '8px' }}>
                        <h4>Student Status</h4>
                        {loading && <p>Loading...</p>}
                        {studentStatus ? (
                            <div>
                                <h2 style={{ margin: '0 0 10px 0', color: studentStatus.summary.balance > 0 ? 'red' : 'green' }}>
                                    Balance: ₦{studentStatus.summary.balance.toLocaleString()}
                                </h2>
                                <p>Total Billed: ₦{studentStatus.summary.totalDue.toLocaleString()}</p>
                                <p>Total Paid: ₦{studentStatus.summary.totalPaid.toLocaleString()}</p>
                                
                                <hr/>
                                <h5>Payment History</h5>
                                <ul style={{ fontSize: '12px', paddingLeft: '20px' }}>
                                    {studentStatus.history.map(h => (
                                        <li key={h.id}>
                                            ₦{h.amount_paid} ({h.payment_method}) - {h.createdAt.substring(0,10)}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        ) : <p>Select a student to see their debt profile.</p>}
                    </div>
                </div>
            )}
        </div>
    );
};

export default Finance;