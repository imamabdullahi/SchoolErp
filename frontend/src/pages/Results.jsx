// frontend/src/pages/Results.jsx
// FULL FILE CONTENT

import React, { useEffect, useState } from 'react';
import api from '../services/api';

const Results = () => {
    const [view, setView] = useState('entry'); // 'entry' or 'report'
    const [loading, setLoading] = useState(false);

    // Initial Data
    const [structure, setStructure] = useState([]); // For Classes
    const [subjects, setSubjects] = useState([]);
    const [sessions, setSessions] = useState([]);

    // Entry Mode State
    const [entryFilter, setEntryFilter] = useState({ classId: '', subjectId: '', sessionId: '', termId: '' });
    const [studentList, setStudentList] = useState([]); // Students in that class
    const [scores, setScores] = useState({}); // { studentId: { ca: 20, exam: 60, status: 'draft' } }

    // Report Mode State
    const [reportFilter, setReportFilter] = useState({ studentId: '', sessionId: '', termId: '' });
    const [reportCard, setReportCard] = useState([]); // Array of results
    const [allStudents, setAllStudents] = useState([]); // For dropdown

    useEffect(() => {
        fetchInitial();
    }, []);

    const fetchInitial = async () => {
        try {
            const [st, sub, sess, allStu] = await Promise.all([
                api.get('/structure'),
                api.get('/subjects'),
                api.get('/academic/calendar'),
                api.get('/students')
            ]);
            setStructure(st.data.sections);
            setSubjects(sub.data);
            setSessions(sess.data);
            setAllStudents(allStu.data);
        } catch (e) { console.error(e); }
    };

    // --- ENTRY LOGIC ---
    const loadEntrySheet = async () => {
        if (!entryFilter.classId || !entryFilter.subjectId) return;
        setLoading(true);
        try {
            // 1. Get Students in Class
            // We filter the allStudents list locally for simplicity, or ideally backend route
            const classStudents = allStudents.filter(s => s.current_class_id === parseInt(entryFilter.classId));
            setStudentList(classStudents);

            // 2. Fetch existing results? Ideally yes, but we handle "Upsert" on save.
            // For now, let's start fresh or rely on teacher knowing.
        } catch (e) { console.error(e); }
        setLoading(false);
    };

    const handleScoreChange = (studentId, field, value) => {
        setScores(prev => ({
            ...prev,
            [studentId]: {
                ...prev[studentId],
                [field]: value
            }
        }));
    };

    const saveResult = async (studentId) => {
        const data = scores[studentId];
        if (!data) return;

        try {
            await api.post('/results/enter', {
                studentId,
                subjectId: entryFilter.subjectId,
                sessionId: entryFilter.sessionId,
                termId: entryFilter.termId,
                ca: data.ca || 0,
                exam: data.exam || 0
            });
            alert('Saved!');
        } catch (e) { alert('Error: ' + e.response?.data?.error); }
    };

    // --- REPORT LOGIC ---
    const generateReport = async () => {
        if (!reportFilter.studentId) return;
        setLoading(true);
        try {
            const res = await api.get(`/results/report?studentId=${reportFilter.studentId}&sessionId=${reportFilter.sessionId}&termId=${reportFilter.termId}`);
            setReportCard(res.data);
        } catch (e) { console.error(e); }
        setLoading(false);
    };

    // Flatten classes
    const allClasses = structure.flatMap(s => s.ClassLevels);
    // Flatten terms
    const allTerms = sessions.flatMap(s => s.Terms);

    return (
        <div>
            <h2>📊 Exam Results & Reports</h2>

            <div style={{ marginBottom: '20px', display: 'flex', gap: '10px' }}>
                <button onClick={() => setView('entry')} style={{ padding: '10px', backgroundColor: view==='entry' ? '#007BFF' : '#ddd', color: view==='entry'?'white':'black', border: 'none', borderRadius: '4px' }}>📝 Score Entry</button>
                <button onClick={() => setView('report')} style={{ padding: '10px', backgroundColor: view==='report' ? '#007BFF' : '#ddd', color: view==='report'?'white':'black', border: 'none', borderRadius: '4px' }}>📜 Report Cards</button>
            </div>

            {/* VIEW 1: ENTRY */}
            {view === 'entry' && (
                <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '8px' }}>
                    <h4>Step 1: Select Context</h4>
                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '20px' }}>
                        <select onChange={e => setEntryFilter({...entryFilter, sessionId: e.target.value})}><option>Select Session</option>{sessions.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
                        <select onChange={e => setEntryFilter({...entryFilter, termId: e.target.value})}><option>Select Term</option>{allTerms.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
                        <select onChange={e => setEntryFilter({...entryFilter, classId: e.target.value})}><option>Select Class</option>{allClasses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
                        <select onChange={e => setEntryFilter({...entryFilter, subjectId: e.target.value})}><option>Select Subject</option>{subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
                        <button onClick={loadEntrySheet} style={{ backgroundColor: '#28a745', color: 'white', border: 'none', padding: '8px 15px' }}>Load Sheet</button>
                    </div>

                    {studentList.length > 0 && (
                        <table>
                            <thead>
                                <tr style={{ textAlign: 'left', backgroundColor: '#f9f9f9' }}>
                                    <th>Student</th>
                                    <th>CA (30/40)</th>
                                    <th>Exam (60/70)</th>
                                    <th>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {studentList.map(stu => (
                                    <tr key={stu.id} style={{ borderBottom: '1px solid #eee' }}>
                                        <td style={{ padding: '10px' }}>{stu.last_name}, {stu.first_name}</td>
                                        <td>
                                            <input 
                                                type="number" style={{ width: '60px', padding: '5px' }} 
                                                onChange={e => handleScoreChange(stu.id, 'ca', e.target.value)}
                                            />
                                        </td>
                                        <td>
                                            <input 
                                                type="number" style={{ width: '60px', padding: '5px' }} 
                                                onChange={e => handleScoreChange(stu.id, 'exam', e.target.value)}
                                            />
                                        </td>
                                        <td>
                                            <button onClick={() => saveResult(stu.id)} style={{ backgroundColor: '#007BFF', color: 'white', border: 'none', padding: '5px 10px', borderRadius: '4px' }}>Save</button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            )}

            {/* VIEW 2: REPORT */}
            {view === 'report' && (
                <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '8px' }}>
                    <h4>Generate Report Card</h4>
                    <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
                        <select onChange={e => setReportFilter({...reportFilter, studentId: e.target.value})}>
                            <option>Select Student</option>
                            {allStudents.map(s => <option key={s.id} value={s.id}>{s.last_name}, {s.first_name}</option>)}
                        </select>
                        <select onChange={e => setReportFilter({...reportFilter, sessionId: e.target.value})}><option>Select Session</option>{sessions.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
                        <select onChange={e => setReportFilter({...reportFilter, termId: e.target.value})}><option>Select Term</option>{allTerms.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
                        <button onClick={generateReport} style={{ backgroundColor: '#17a2b8', color: 'white', border: 'none', padding: '8px 15px' }}>View Report</button>
                    </div>

                    {reportCard.length > 0 && (
                        <div style={{ border: '2px solid black', padding: '20px', marginTop: '20px' }}>
                            <h3 style={{ textAlign: 'center' }}>Student Performance Report</h3>
                            <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '10px' }}>
                                <thead>
                                    <tr style={{ borderBottom: '2px solid black', textAlign: 'left' }}>
                                        <th style={{ padding: '8px' }}>Subject</th>
                                        <th style={{ padding: '8px' }}>CA</th>
                                        <th style={{ padding: '8px' }}>Exam</th>
                                        <th style={{ padding: '8px' }}>Total</th>
                                        <th style={{ padding: '8px' }}>Grade</th>
                                        <th style={{ padding: '8px' }}>Remark</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {reportCard.map(r => (
                                        <tr key={r.id} style={{ borderBottom: '1px solid #ccc' }}>
                                            <td style={{ padding: '8px' }}>{r.Subject?.name}</td>
                                            <td style={{ padding: '8px' }}>{r.ca_score}</td>
                                            <td style={{ padding: '8px' }}>{r.exam_score}</td>
                                            <td style={{ padding: '8px', fontWeight: 'bold' }}>{r.total_score}</td>
                                            <td style={{ padding: '8px', fontWeight: 'bold', color: r.grade === 'F' ? 'red' : 'black' }}>{r.grade}</td>
                                            <td style={{ padding: '8px' }}>{r.remark}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default Results;