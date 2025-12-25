// frontend/src/pages/Results.jsx
// FULL FILE CONTENT
import React, { useEffect, useState } from 'react';
import api from '../services/api';

const Results = () => {
    // STATE
    const [view, setView] = useState('entry'); // 'entry' or 'report'
    const [loading, setLoading] = useState(false);
    
    // Filters
    const [sessions, setSessions] = useState([]);
    const [terms, setTerms] = useState([]); // Derived from session
    const [structure, setStructure] = useState([]);
    const [subjects, setSubjects] = useState([]);
    
    // Selection
    const [filter, setFilter] = useState({ sessionId: '', termId: '', classId: '', subjectId: '' });
    
    // Data
    const [students, setStudents] = useState([]);
    const [config, setConfig] = useState(null); // The Assessment Rules (CA=40, etc)
    const [scores, setScores] = useState({}); // { studentId: { "CA": 20, "Exam": 50 } }
    const [statusMap, setStatusMap] = useState({}); 

    useEffect(() => {
        fetchInitial();
    }, []);

    const fetchInitial = async () => {
        const [sess, struct, sub] = await Promise.all([
            api.get('/academic/calendar'),
            api.get('/structure'),
            api.get('/subjects')
        ]);
        setSessions(sess.data);
        setStructure(struct.data.sections);
        setSubjects(sub.data);
    };

    // --- LOGIC ---
    
    const handleSessionChange = (e) => {
        const id = e.target.value;
        const sess = sessions.find(s => s.id == id);
        setTerms(sess ? sess.Terms : []);
        setFilter({ ...filter, sessionId: id, termId: '' });
    };

    const loadSheet = async () => {
        if (!filter.classId || !filter.subjectId || !filter.termId) return alert("Select all fields");
        setLoading(true);
        try {
            // 1. Get Section ID from Class ID (to fetch config)
            const flatClasses = structure.flatMap(s => s.ClassLevels.map(c => ({...c, sectionId: s.id})));
            const selectedClass = flatClasses.find(c => c.id == filter.classId);
            
            if (!selectedClass) throw new Error("Class not found");

            // 2. Fetch Config & Students Parallel
            const [confRes, stuRes] = await Promise.all([
                api.get(`/assessment/config/${selectedClass.sectionId}`),
                api.get('/students') // In real app, filter by classId on backend
            ]);

            setConfig(confRes.data);

            // Filter students locally (Optimization: Backend should do this)
            const classStudents = stuRes.data.filter(s => s.current_class_id == filter.classId);
            setStudents(classStudents);

            // 3. Initialize Scores (In real app, fetch existing results here to pre-fill)
            // For MVP, we assume blank or need a fetch endpoint for existing values
            
        } catch (e) { alert(e.response?.data?.error || e.message); }
        setLoading(false);
    };

    const handleScoreInput = (studentId, componentName, value) => {
        const max = config.components.find(c => c.name === componentName)?.max || 100;
        const numVal = parseFloat(value);

        // VALIDATION
        if (numVal > max) {
            alert(`Error: Max score for ${componentName} is ${max}`);
            return;
        }

        setScores(prev => ({
            ...prev,
            [studentId]: {
                ...prev[studentId],
                [componentName]: value // Store as string to allow typing, parse on save
            }
        }));
    };

    const saveResult = async (studentId) => {
        const studentScores = scores[studentId];
        if (!studentScores) return;

        try {
            await api.post('/results/enter', {
                studentId,
                subjectId: filter.subjectId,
                sessionId: filter.sessionId,
                termId: filter.termId,
                scores: studentScores // JSON object: { "CA": 20, "Exam": 50 }
            });
            setStatusMap(prev => ({ ...prev, [studentId]: 'Saved' }));
        } catch (e) { alert(e.response?.data?.error || "Save Failed"); }
    };

    // --- RENDER ---
    const flatClasses = structure.flatMap(s => s.ClassLevels);

    return (
        <div>
            <h2>📊 Result Entry</h2>
            
            {/* FILTERS */}
            <div style={{ backgroundColor: 'white', padding: '15px', borderRadius: '8px', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <select onChange={handleSessionChange}>
                    <option value="">Session</option>
                    {sessions.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
                <select onChange={e => setFilter({...filter, termId: e.target.value})}>
                    <option value="">Term</option>
                    {terms.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
                <select onChange={e => setFilter({...filter, classId: e.target.value})}>
                    <option value="">Class</option>
                    {flatClasses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <select onChange={e => setFilter({...filter, subjectId: e.target.value})}>
                    <option value="">Subject</option>
                    {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
                <button onClick={loadSheet} style={{ backgroundColor: '#007BFF', color: 'white', border: 'none', padding: '8px 15px' }}>
                    Load Sheet
                </button>
            </div>

            {/* DYNAMIC TABLE */}
            {loading && <p>Loading...</p>}
            
            {!loading && config && students.length > 0 && (
                <div style={{ marginTop: '20px', backgroundColor: 'white', padding: '20px', borderRadius: '8px', overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                            <tr style={{ backgroundColor: '#f8f9fa', textAlign: 'left' }}>
                                <th style={{ padding: '10px' }}>Student</th>
                                {/* Dynamic Headers */}
                                {config.components.map((c, idx) => (
                                    <th key={idx} style={{ padding: '10px' }}>{c.name} ({c.max})</th>
                                ))}
                                <th style={{ padding: '10px' }}>Total ({config.total_max_score})</th>
                                <th style={{ padding: '10px' }}>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {students.map(stu => {
                                const stuScores = scores[stu.id] || {};
                                // Calculate total for preview
                                const currentTotal = config.components.reduce((sum, c) => sum + (parseFloat(stuScores[c.name]) || 0), 0);
                                const isOvershoot = currentTotal > config.total_max_score;

                                return (
                                    <tr key={stu.id} style={{ borderBottom: '1px solid #eee' }}>
                                        <td style={{ padding: '10px' }}>{stu.last_name}, {stu.first_name}</td>
                                        
                                        {/* Dynamic Inputs */}
                                        {config.components.map((c, idx) => (
                                            <td key={idx}>
                                                <input 
                                                    type="number" 
                                                    style={{ width: '60px', padding: '5px' }}
                                                    value={stuScores[c.name] || ''}
                                                    onChange={e => handleScoreInput(stu.id, c.name, e.target.value)}
                                                />
                                            </td>
                                        ))}
                                        
                                        <td style={{ padding: '10px', fontWeight: 'bold', color: isOvershoot ? 'red' : 'black' }}>
                                            {currentTotal}
                                        </td>
                                        <td>
                                            <button onClick={() => saveResult(stu.id)} style={{ backgroundColor: '#28a745', color: 'white', border: 'none', padding: '5px 10px', borderRadius: '4px' }}>
                                                {statusMap[stu.id] || 'Save'}
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
};

export default Results;