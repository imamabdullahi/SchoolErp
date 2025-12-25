// frontend/src/pages/ClassConsole.jsx
// FULL FILE CONTENT
import React, { useEffect, useState } from 'react';
import api from '../services/api';

const ClassConsole = () => {
    // STATE
    const [loading, setLoading] = useState(false);
    
    // Config Data
    const [sessions, setSessions] = useState([]);
    const [structure, setStructure] = useState([]);
    const [traits, setTraits] = useState([]); // ["Punctuality", "Neatness"]
    
    // Selections
    const [filter, setFilter] = useState({ sessionId: '', termId: '', classId: '' });
    
    // Sheet Data
    const [sheet, setSheet] = useState([]); // [{ student, behaviour, attendance }]

    useEffect(() => {
        fetchInitial();
    }, []);

    const fetchInitial = async () => {
        const [sess, struct] = await Promise.all([
            api.get('/academic/calendar'),
            api.get('/structure')
        ]);
        setSessions(sess.data);
        setStructure(struct.data.sections);
    };

    const loadSheet = async () => {
        if (!filter.classId || !filter.termId) return alert("Select Class and Term");
        setLoading(true);
        try {
            // 1. Get Traits for this Class's Section
            const flatClasses = structure.flatMap(s => s.ClassLevels.map(c => ({...c, sectionId: s.id})));
            const selectedClass = flatClasses.find(c => c.id == filter.classId);
            const behRes = await api.get(`/assessment/behaviour/${selectedClass.sectionId}`);
            setTraits(behRes.data.map(t => t.name));

            // 2. Fetch Student Data
            const res = await api.get(`/affective/sheet?classId=${filter.classId}&sessionId=${filter.sessionId}&termId=${filter.termId}`);
            setSheet(res.data);
        } catch (e) { alert(e.response?.data?.error || "Load Failed"); }
        setLoading(false);
    };

    // --- HANDLERS ---
    const updateAttendance = (studentId, field, val) => {
        setSheet(prev => prev.map(row => {
            if (row.student.id === studentId) {
                return { 
                    ...row, 
                    attendance: { ...row.attendance, [field]: val } 
                };
            }
            return row;
        }));
    };

    const updateBehaviour = (studentId, trait, val) => {
        setSheet(prev => prev.map(row => {
            if (row.student.id === studentId) {
                return { 
                    ...row, 
                    behaviour: { ...row.behaviour, [trait]: val } 
                };
            }
            return row;
        }));
    };

    const saveAll = async () => {
        try {
            const payload = sheet.map(row => ({
                studentId: row.student.id,
                attendance: row.attendance,
                behaviour: row.behaviour
            }));

            await api.post('/affective/save', {
                classId: filter.classId,
                sessionId: filter.sessionId,
                termId: filter.termId,
                data: payload
            });
            alert("Saved Successfully!");
        } catch (e) { alert("Save Failed"); }
    };

    // Flatten classes
    const flatClasses = structure.flatMap(s => s.ClassLevels);
    // Find active term options
    const activeSession = sessions.find(s => s.id == filter.sessionId);

    return (
        <div>
            <h2>📋 Form Master Console</h2>
            <p>Manage Attendance & Behavioural Ratings for your class.</p>

            {/* FILTERS */}
            <div style={{ backgroundColor: 'white', padding: '15px', borderRadius: '8px', marginBottom: '20px', display: 'flex', gap: '10px' }}>
                <select onChange={e => setFilter({...filter, sessionId: e.target.value})}>
                    <option value="">Select Session</option>
                    {sessions.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
                <select onChange={e => setFilter({...filter, termId: e.target.value})}>
                    <option value="">Select Term</option>
                    {activeSession?.Terms.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
                <select onChange={e => setFilter({...filter, classId: e.target.value})}>
                    <option value="">Select Class</option>
                    {flatClasses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <button onClick={loadSheet} style={{ backgroundColor: '#007BFF', color: 'white', border: 'none', padding: '8px 15px', borderRadius: '4px' }}>
                    Load Class
                </button>
            </div>

            {/* DATA TABLE */}
            {loading && <p>Loading...</p>}
            
            {!loading && sheet.length > 0 && (
                <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '8px', overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                            <tr style={{ backgroundColor: '#f8f9fa', textAlign: 'left', borderBottom: '2px solid #eee' }}>
                                <th style={{ padding: '10px', minWidth: '150px' }}>Student</th>
                                <th style={{ padding: '10px', backgroundColor: '#e3f2fd' }}>Attendance (Days)</th>
                                {traits.map(t => (
                                    <th key={t} style={{ padding: '10px', fontSize: '12px' }}>{t} (1-5)</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {sheet.map(row => (
                                <tr key={row.student.id} style={{ borderBottom: '1px solid #eee' }}>
                                    <td style={{ padding: '10px', fontWeight: 'bold' }}>
                                        {row.student.last_name}, {row.student.first_name}
                                    </td>
                                    
                                    {/* ATTENDANCE INPUTS */}
                                    <td style={{ padding: '10px', backgroundColor: '#f1f8ff' }}>
                                        <div style={{ display: 'flex', gap: '5px', alignItems: 'center' }}>
                                            <small>Pres:</small>
                                            <input 
                                                type="number" style={{ width: '50px' }}
                                                value={row.attendance.present}
                                                onChange={e => updateAttendance(row.student.id, 'present', e.target.value)}
                                            />
                                            <small>/ Total:</small>
                                            <input 
                                                type="number" style={{ width: '50px' }}
                                                value={row.attendance.total}
                                                onChange={e => updateAttendance(row.student.id, 'total', e.target.value)}
                                            />
                                        </div>
                                    </td>

                                    {/* BEHAVIOUR INPUTS */}
                                    {traits.map(t => (
                                        <td key={t} style={{ padding: '5px' }}>
                                            <select 
                                                value={row.behaviour[t] || ''} 
                                                onChange={e => updateBehaviour(row.student.id, t, e.target.value)}
                                                style={{ width: '50px' }}
                                            >
                                                <option value="">-</option>
                                                <option value="5">5</option>
                                                <option value="4">4</option>
                                                <option value="3">3</option>
                                                <option value="2">2</option>
                                                <option value="1">1</option>
                                            </select>
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>

                    <div style={{ marginTop: '20px', textAlign: 'right' }}>
                        <button onClick={saveAll} style={{ padding: '15px 30px', backgroundColor: '#28a745', color: 'white', border: 'none', borderRadius: '4px', fontSize: '16px', cursor: 'pointer' }}>
                            💾 Save All Records
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ClassConsole;