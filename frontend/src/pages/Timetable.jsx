// frontend/src/pages/Timetable.jsx
// FULL FILE CONTENT

import React, { useEffect, useState } from 'react';
import api from '../services/api';

const Timetable = () => {
    const [activeTab, setActiveTab] = useState('periods'); // 'periods' or 'schedule'
    const [loading, setLoading] = useState(true);
    
    // Data
    const [periods, setPeriods] = useState([]);
    const [structure, setStructure] = useState([]); // Used to get arms
    const [timetable, setTimetable] = useState([]);
    
    // Form States
    const [newPeriod, setNewPeriod] = useState({ name: '', start: '', end: '' });
    const [selectedArm, setSelectedArm] = useState('');
    
    // Config for Assigning
    const [assignModal, setAssignModal] = useState(null); // { day, periodId }
    const [subjects, setSubjects] = useState([]);
    const [staff, setStaff] = useState([]);
    const [slotForm, setSlotForm] = useState({ subjectId: '', teacherId: '' });

    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

    useEffect(() => {
        fetchInitial();
    }, []);

    const fetchInitial = async () => {
        try {
            const [pRes, sRes, subjRes, stRes] = await Promise.all([
                api.get('/academic/periods'),
                api.get('/structure'),
                api.get('/subjects'),
                api.get('/staff')
            ]);
            setPeriods(pRes.data);
            setStructure(sRes.data.sections); // Assumes standard structure
            setSubjects(subjRes.data);
            setStaff(stRes.data);
        } catch (e) { console.error(e); }
        setLoading(false);
    };

    // --- PERIODS ---
    const handleCreatePeriod = async (e) => {
        e.preventDefault();
        try {
            await api.post('/academic/periods', newPeriod);
            setNewPeriod({ name: '', start: '', end: '' });
            fetchInitial();
            alert('Period Created');
        } catch (e) { alert('Error creating period'); }
    };

    // --- SCHEDULING ---
    const handleArmChange = async (e) => {
        const armId = e.target.value;
        setSelectedArm(armId);
        if (armId) {
            try {
                const res = await api.get(`/academic/timetable?classArmId=${armId}`);
                setTimetable(res.data);
            } catch (e) { console.error(e); }
        } else {
            setTimetable([]);
        }
    };

    const openAssignModal = (day, periodId) => {
        setAssignModal({ day, periodId });
        setSlotForm({ subjectId: '', teacherId: '' });
    };

    const handleAssignSlot = async () => {
        if (!selectedArm || !assignModal) return;
        try {
            await api.post('/academic/timetable', {
                classArmId: selectedArm,
                subjectId: slotForm.subjectId,
                teacherId: slotForm.teacherId,
                periodId: assignModal.periodId,
                day: assignModal.day
            });
            
            // Refresh
            const res = await api.get(`/academic/timetable?classArmId=${selectedArm}`);
            setTimetable(res.data);
            setAssignModal(null);
        } catch (e) { alert('Conflict or Error: ' + e.response?.data?.error); }
    };

    // Helper to find slot content
    const getSlot = (day, periodId) => {
        return timetable.find(t => t.day_of_week === day && t.period_id === periodId);
    };

    // Flatten arms for dropdown
    const allArms = structure.flatMap(s => s.ClassLevels.flatMap(c => c.ClassArms));

    return (
        <div>
            <h2>📅 Timetable Management</h2>
            
            <div style={{ marginBottom: '20px', display: 'flex', gap: '10px' }}>
                <button onClick={() => setActiveTab('periods')} style={{ padding: '10px', backgroundColor: activeTab==='periods' ? '#007BFF' : '#ddd', color: activeTab==='periods'?'white':'black', border: 'none', borderRadius: '4px' }}>1. Define Periods</button>
                <button onClick={() => setActiveTab('schedule')} style={{ padding: '10px', backgroundColor: activeTab==='schedule' ? '#007BFF' : '#ddd', color: activeTab==='schedule'?'white':'black', border: 'none', borderRadius: '4px' }}>2. Scheduler</button>
            </div>

            {/* TAB 1: PERIODS */}
            {activeTab === 'periods' && (
                <div style={{ display: 'flex', gap: '20px' }}>
                    <div style={{ flex: 1, backgroundColor: 'white', padding: '20px', borderRadius: '8px' }}>
                        <h4>Create Time Slot</h4>
                        <form onSubmit={handleCreatePeriod} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            <input placeholder="Name (e.g. 1st Period)" required value={newPeriod.name} onChange={e => setNewPeriod({...newPeriod, name: e.target.value})} style={{ padding: '8px', border: '1px solid #ddd' }} />
                            <div style={{ display: 'flex', gap: '10px' }}>
                                <input type="time" required value={newPeriod.start} onChange={e => setNewPeriod({...newPeriod, start: e.target.value})} style={{ flex: 1, padding: '8px', border: '1px solid #ddd' }} />
                                <input type="time" required value={newPeriod.end} onChange={e => setNewPeriod({...newPeriod, end: e.target.value})} style={{ flex: 1, padding: '8px', border: '1px solid #ddd' }} />
                            </div>
                            <button type="submit" style={{ backgroundColor: '#28a745', color: 'white', border: 'none', padding: '10px' }}>Add Period</button>
                        </form>
                    </div>

                    <div style={{ flex: 2, backgroundColor: 'white', padding: '20px', borderRadius: '8px' }}>
                        <h4>Existing Slots</h4>
                        {periods.map(p => (
                            <div key={p.id} style={{ padding: '10px', borderBottom: '1px solid #eee', display: 'flex', justifyContent: 'space-between' }}>
                                <span><strong>{p.name}</strong></span>
                                <span>{p.start_time} - {p.end_time}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* TAB 2: SCHEDULER */}
            {activeTab === 'schedule' && (
                <div>
                    <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '8px', marginBottom: '20px' }}>
                        <select onChange={handleArmChange} value={selectedArm} style={{ padding: '10px', fontSize: '16px', width: '100%' }}>
                            <option value="">-- Select Class Arm to Schedule --</option>
                            {allArms.map(a => <option key={a.id} value={a.id}>{a.name} (ID: {a.id})</option>)}
                        </select>
                    </div>

                    {selectedArm && (
                        <div style={{ overflowX: 'auto' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', backgroundColor: 'white' }}>
                                <thead>
                                    <tr>
                                        <th style={{ padding: '10px', border: '1px solid #ddd', background: '#f8f9fa' }}>Day / Time</th>
                                        {periods.map(p => (
                                            <th key={p.id} style={{ padding: '10px', border: '1px solid #ddd', background: '#f8f9fa' }}>
                                                {p.name}<br/><small>{p.start_time}-{p.end_time}</small>
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {days.map(day => (
                                        <tr key={day}>
                                            <td style={{ padding: '10px', border: '1px solid #ddd', fontWeight: 'bold' }}>{day}</td>
                                            {periods.map(p => {
                                                const slot = getSlot(day, p.id);
                                                return (
                                                    <td key={p.id} 
                                                        onClick={() => openAssignModal(day, p.id)}
                                                        style={{ 
                                                            padding: '10px', border: '1px solid #ddd', 
                                                            cursor: 'pointer', textAlign: 'center',
                                                            backgroundColor: slot ? '#d4edda' : 'white' 
                                                        }}
                                                    >
                                                        {slot ? (
                                                            <div>
                                                                <strong>{slot.Subject?.code || 'Sub'}</strong>
                                                                <br/><small>{slot.Teacher?.username || 'No Teacher'}</small>
                                                            </div>
                                                        ) : <span style={{ color: '#ddd' }}>+</span>}
                                                    </td>
                                                );
                                            })}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {/* ASSIGN MODAL OVERLAY */}
                    {assignModal && (
                        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                            <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '8px', width: '300px' }}>
                                <h4>Assign: {assignModal.day}</h4>
                                <label>Subject:</label>
                                <select 
                                    style={{ width: '100%', marginBottom: '10px', padding: '5px' }}
                                    value={slotForm.subjectId}
                                    onChange={e => setSlotForm({...slotForm, subjectId: e.target.value})}
                                >
                                    <option value="">-- Select Subject --</option>
                                    {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                                </select>

                                <label>Teacher:</label>
                                <select 
                                    style={{ width: '100%', marginBottom: '10px', padding: '5px' }}
                                    value={slotForm.teacherId}
                                    onChange={e => setSlotForm({...slotForm, teacherId: e.target.value})}
                                >
                                    <option value="">-- Select Teacher --</option>
                                    {staff.map(s => <option key={s.id} value={s.id}>{s.username}</option>)}
                                </select>

                                <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                                    <button onClick={handleAssignSlot} style={{ flex: 1, backgroundColor: '#28a745', color: 'white', border: 'none', padding: '8px' }}>Save</button>
                                    <button onClick={() => setAssignModal(null)} style={{ flex: 1, backgroundColor: '#dc3545', color: 'white', border: 'none', padding: '8px' }}>Cancel</button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default Timetable;