// frontend/src/pages/AcademicCalendar.jsx
// FULL FILE CONTENT

import React, { useEffect, useState } from 'react';
import api from '../services/api';

const AcademicCalendar = () => {
    const [sessions, setSessions] = useState([]);
    const [loading, setLoading] = useState(true);
    
    // Forms
    const [newSession, setNewSession] = useState({ name: '', startDate: '', endDate: '' });
    const [newTerm, setNewTerm] = useState({ name: '', sessionId: '' });

    // Editing State
    const [editingSession, setEditingSession] = useState(null); // If not null, show edit form
    const [editingTerm, setEditingTerm] = useState(null);

    useEffect(() => {
        fetchCalendar();
    }, []);

    const fetchCalendar = async () => {
        try {
            const res = await api.get('/academic/calendar');
            setSessions(res.data);
            if (res.data.length > 0) {
                setNewTerm(prev => ({ ...prev, sessionId: res.data[0].id }));
            }
            setLoading(false);
        } catch (error) {
            console.error(error);
            setLoading(false);
        }
    };

    // --- CREATE ACTIONS ---

    const handleCreateSession = async (e) => {
        e.preventDefault();
        try {
            await api.post('/academic/session', newSession);
            setNewSession({ name: '', startDate: '', endDate: '' });
            fetchCalendar();
            alert('Session Created!');
        } catch (error) { alert('Error creating session'); }
    };

    const handleCreateTerm = async (e) => {
        e.preventDefault();
        try {
            await api.post('/academic/term', newTerm);
            fetchCalendar();
            alert('Term Created!');
        } catch (error) { alert('Error creating term'); }
    };

    // --- EDIT & DELETE ACTIONS ---

    const handleDeleteSession = async (id) => {
        if (!window.confirm('Are you sure you want to delete this session?')) return;
        try {
            await api.delete(`/academic/session/${id}`);
            fetchCalendar();
        } catch (error) { alert('Delete Failed: ' + error.response?.data?.error); }
    };

    const handleDeleteTerm = async (id) => {
        if (!window.confirm('Are you sure you want to delete this term?')) return;
        try {
            await api.delete(`/academic/term/${id}`);
            fetchCalendar();
        } catch (error) { alert('Delete Failed: ' + error.response?.data?.error); }
    };

    const handleUpdateSession = async (e) => {
        e.preventDefault();
        try {
            await api.put(`/academic/session/${editingSession.id}`, editingSession);
            setEditingSession(null);
            fetchCalendar();
        } catch (error) { alert('Update Failed'); }
    };

    const handleUpdateTerm = async (e) => {
        e.preventDefault();
        try {
            await api.put(`/academic/term/${editingTerm.id}`, editingTerm);
            setEditingTerm(null);
            fetchCalendar();
        } catch (error) { alert('Update Failed'); }
    };

    const handleActivate = async (sessionId, termId) => {
        if (!window.confirm('⚠️ Changing the Academic Calendar will affect all new records. Proceed?')) return;
        try {
            await api.post('/academic/set-current', { sessionId, termId });
            fetchCalendar();
        } catch (error) { alert('Failed to activate'); }
    };

    return (
        <div>
            <h2>📅 Academic Calendar Manager</h2>
            <p>Define your school years and terms.</p>

            {/* CREATE FORMS */}
            <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', marginBottom: '30px' }}>
                <div style={{ flex: 1, backgroundColor: 'white', padding: '20px', borderRadius: '8px', minWidth: '300px' }}>
                    <h4 style={{ marginTop: 0 }}>Step 1: Create Session</h4>
                    <form onSubmit={handleCreateSession} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <input placeholder="Name (e.g. 2025/2026)" required value={newSession.name} onChange={e => setNewSession({...newSession, name: e.target.value})} style={{ padding: '8px', border: '1px solid #ddd' }} />
                        <div style={{ display: 'flex', gap: '10px' }}>
                            <input type="date" required style={{ width: '100%', padding: '8px', border: '1px solid #ddd' }} value={newSession.startDate} onChange={e => setNewSession({...newSession, startDate: e.target.value})} />
                            <input type="date" required style={{ width: '100%', padding: '8px', border: '1px solid #ddd' }} value={newSession.endDate} onChange={e => setNewSession({...newSession, endDate: e.target.value})} />
                        </div>
                        <button type="submit" style={{ padding: '10px', backgroundColor: '#007BFF', color: 'white', border: 'none', borderRadius: '4px' }}>+ Create Session</button>
                    </form>
                </div>

                <div style={{ flex: 1, backgroundColor: 'white', padding: '20px', borderRadius: '8px', minWidth: '300px' }}>
                    <h4 style={{ marginTop: 0 }}>Step 2: Add Term to Session</h4>
                    <form onSubmit={handleCreateTerm} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <select required value={newTerm.sessionId} onChange={e => setNewTerm({...newTerm, sessionId: e.target.value})} style={{ padding: '8px', border: '1px solid #ddd' }}>
                            <option value="">-- Select Session --</option>
                            {sessions.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                        </select>
                        <input placeholder="Term Name (e.g. First Term)" required value={newTerm.name} onChange={e => setNewTerm({...newTerm, name: e.target.value})} style={{ padding: '8px', border: '1px solid #ddd' }} />
                        <button type="submit" style={{ padding: '10px', backgroundColor: '#28a745', color: 'white', border: 'none', borderRadius: '4px' }}>+ Add Term</button>
                    </form>
                </div>
            </div>

            {/* EDIT SESSION MODAL (Simulated) */}
            {editingSession && (
                <div style={{ marginBottom: '20px', padding: '15px', backgroundColor: '#fff3cd', border: '1px solid #ffeeba' }}>
                    <h4>Editing Session: {editingSession.name}</h4>
                    <form onSubmit={handleUpdateSession} style={{ display: 'flex', gap: '10px' }}>
                        <input value={editingSession.name} onChange={e => setEditingSession({...editingSession, name: e.target.value})} />
                        <button type="submit">Save</button>
                        <button type="button" onClick={() => setEditingSession(null)}>Cancel</button>
                    </form>
                </div>
            )}

            {/* HISTORY LIST */}
            <h3>History & Activation</h3>
            {loading ? <p>Loading...</p> : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    {sessions.map(session => (
                        <div key={session.id} style={{ 
                            backgroundColor: 'white', padding: '20px', borderRadius: '8px', 
                            borderLeft: session.is_current ? '5px solid green' : '5px solid #ccc',
                            boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
                        }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <div>
                                    <h3 style={{ margin: 0, color: session.is_current ? 'green' : 'black' }}>
                                        {session.name} 
                                        {session.is_current && <span style={{ fontSize: '12px', backgroundColor: '#d4edda', padding: '2px 8px', borderRadius: '10px', marginLeft: '10px' }}>CURRENT SESSION</span>}
                                    </h3>
                                    <small>{session.start_date} to {session.end_date}</small>
                                </div>
                                <div style={{ display: 'flex', gap: '10px' }}>
                                    <button onClick={() => setEditingSession(session)} style={{ cursor: 'pointer', background: 'none', border: 'none' }}>✏️ Edit</button>
                                    {!session.is_current && (
                                        <button onClick={() => handleDeleteSession(session.id)} style={{ cursor: 'pointer', background: 'none', border: 'none', color: 'red' }}>🗑️ Delete</button>
                                    )}
                                </div>
                            </div>

                            <div style={{ marginTop: '15px', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                                {session.Terms && session.Terms.map(term => (
                                    <div key={term.id} style={{ 
                                        border: term.is_current ? '2px solid green' : '1px solid #ddd', 
                                        padding: '10px 15px', borderRadius: '6px', 
                                        backgroundColor: term.is_current ? '#e8f5e9' : '#f8f9fa',
                                        display: 'flex', alignItems: 'center', gap: '10px'
                                    }}>
                                        
                                        {editingTerm && editingTerm.id === term.id ? (
                                            <div style={{ display: 'flex', gap: '5px' }}>
                                                <input value={editingTerm.name} onChange={e => setEditingTerm({...editingTerm, name: e.target.value})} style={{ width: '80px' }} />
                                                <button onClick={handleUpdateTerm} style={{ fontSize: '10px' }}>💾</button>
                                                <button onClick={() => setEditingTerm(null)} style={{ fontSize: '10px' }}>❌</button>
                                            </div>
                                        ) : (
                                            <>
                                                <span style={{ fontWeight: 'bold' }}>{term.name}</span>
                                                {term.is_current ? (
                                                    <span style={{ fontSize: '10px', fontWeight: 'bold', color: 'green' }}>ACTIVE</span>
                                                ) : (
                                                    <button onClick={() => handleActivate(session.id, term.id)} style={{ fontSize: '10px', padding: '5px', backgroundColor: '#6c757d', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
                                                        ACTIVATE
                                                    </button>
                                                )}
                                                
                                                <button onClick={() => setEditingTerm(term)} style={{ fontSize: '10px', border: 'none', background: 'none', cursor: 'pointer' }}>✏️</button>
                                                {!term.is_current && (
                                                    <button onClick={() => handleDeleteTerm(term.id)} style={{ fontSize: '10px', border: 'none', background: 'none', cursor: 'pointer', color: 'red' }}>🗑️</button>
                                                )}
                                            </>
                                        )}
                                    </div>
                                ))}
                                {(!session.Terms || session.Terms.length === 0) && <span style={{ color: '#aaa', fontStyle: 'italic' }}>No terms added yet.</span>}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default AcademicCalendar;