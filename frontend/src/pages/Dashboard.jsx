// frontend/src/pages/Dashboard.jsx
// FULL FILE CONTENT
import React, { useState, useEffect } from 'react';
import { useNavigate, Outlet, Link } from 'react-router-dom';
import Protect from '../components/Protect'; 

const Dashboard = () => {
    const navigate = useNavigate();
    const [perms, setPerms] = useState([]);

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token) {
            navigate('/'); 
        } else {
            const savedPerms = JSON.parse(localStorage.getItem('permissions') || '[]');
            setPerms(savedPerms);
        }
    }, [navigate]);

    const handleLogout = () => {
        localStorage.clear();
        navigate('/');
    };

    return (
        <div style={{ display: 'flex', height: '100vh', fontFamily: 'Arial, sans-serif' }}>
            {/* SIDEBAR */}
            <div style={{ width: '250px', backgroundColor: '#2c3e50', color: 'white', display: 'flex', flexDirection: 'column' }}>
                <div style={{ padding: '20px', fontSize: '20px', fontWeight: 'bold', borderBottom: '1px solid #34495e' }}>
                    School ERP
                </div>
                
                <nav style={{ flex: 1, padding: '10px', overflowY: 'auto' }}>
                    <ul style={{ listStyle: 'none', padding: 0 }}>
                        <li style={{ marginBottom: '15px' }}>
                            <Link to="/dashboard" style={{ color: 'white', textDecoration: 'none' }}> 🏠  Home</Link>
                        </li>

                        {/* FOUNDATION */}
                        <Protect permission="manage_calendar">
                            <li style={{ marginBottom: '15px', color: '#aaa', fontSize: '12px', fontWeight: 'bold' }}>FOUNDATION</li>
                            
                            <li style={{ marginBottom: '10px' }}>
                                <Link to="/dashboard/school-settings" style={{ color: 'white', textDecoration: 'none' }}> 🏫  School Profile</Link>
                            </li>
                            <li style={{ marginBottom: '10px' }}>
                                <Link to="/dashboard/structure" style={{ color: 'white', textDecoration: 'none' }}> 🏗️ School Structure</Link>
                            </li>
                            <li style={{ marginBottom: '10px' }}>
                                <Link to="/dashboard/calendar" style={{ color: 'white', textDecoration: 'none' }}> 📅  Academic Year</Link>
                            </li>
                            <li style={{ marginBottom: '10px' }}>
                                <Link to="/dashboard/subjects" style={{ color: 'white', textDecoration: 'none' }}> 📚  Subjects</Link>
                            </li>
                            <li style={{ marginBottom: '10px' }}>
                                <Link to="/dashboard/staff" style={{ color: 'white', textDecoration: 'none' }}> 👥  Staff Directory</Link>
                            </li>
                            <li style={{ marginBottom: '10px' }}>
                                <Link to="/dashboard/assessment-setup" style={{ color: 'white', textDecoration: 'none' }}> 🛠️ Assessment Rules</Link>
                            </li>
                        </Protect>

                        <li style={{ marginBottom: '15px', marginTop: '15px', color: '#aaa', fontSize: '12px', fontWeight: 'bold' }}>OPERATIONS</li>
                        
                        <Protect permission="view_students">
                            <li style={{ marginBottom: '10px' }}>
                                <Link to="/dashboard/students" style={{ color: 'white', textDecoration: 'none' }}> 🎓  Students</Link>
                            </li>
                        </Protect>
                        
                        <Protect permission="admit_student">
                            <li style={{ marginBottom: '10px' }}>
                                <Link to="/dashboard/import" style={{ color: 'white', textDecoration: 'none' }}> 📤  Import Wizard</Link>
                            </li>
                        </Protect>

                        <Protect permission="enter_results">
                            <li style={{ marginBottom: '10px' }}>
                                <Link to="/dashboard/results" style={{ color: 'white', textDecoration: 'none' }}> 📊  Results & Reports</Link>
                            </li>
                        </Protect>

                        {/* NEW: CLASS CONSOLE */}
                        <Protect permission="view_students">
                            <li style={{ marginBottom: '10px' }}>
                                <Link to="/dashboard/class-console" style={{ color: 'white', textDecoration: 'none' }}> 📋  Class Console</Link>
                            </li>
                        </Protect>

                        <Protect permission="view_inventory">
                            <li style={{ marginBottom: '10px' }}>
                                <Link to="/dashboard/inventory" style={{ color: 'white', textDecoration: 'none' }}> 📦  Inventory</Link>
                            </li>
                        </Protect>

                        <Protect permission="view_students">
                            <li style={{ marginBottom: '10px' }}>
                                <Link to="/dashboard/identity" style={{ color: 'white', textDecoration: 'none' }}>🪪 ID Cards</Link>
                            </li>
                        </Protect>

                        <Protect permission="manage_calendar">
                            <li style={{ marginBottom: '10px' }}>
                                <Link to="/dashboard/timetable" style={{ color: 'white', textDecoration: 'none' }}> 📅  Timetable</Link>
                            </li>
                        </Protect>

                        <Protect permission="view_finance">
                            <li style={{ marginBottom: '10px' }}>
                                <Link to="/dashboard/finance" style={{ color: 'white', textDecoration: 'none' }}> 💰  Finance</Link>
                            </li>
                        </Protect>

                        <li style={{ marginBottom: '10px' }}>
                            <Link to="/dashboard/workflow" style={{ color: '#ccc', textDecoration: 'none' }}> 🚦  Approvals</Link>
                        </li>

                        <Protect permission="manage_roles">
                            <li style={{ marginBottom: '10px' }}>
                                <Link to="/dashboard/roles" style={{ color: '#ccc', textDecoration: 'none' }}> ⚙️  Roles</Link>
                            </li>
                        </Protect>
                    </ul>
                </nav>
                <div style={{ padding: '20px', borderTop: '1px solid #34495e' }}>
                    <button onClick={handleLogout} style={{ width: '100%', padding: '10px', backgroundColor: '#e74c3c', color: 'white', border: 'none', cursor: 'pointer' }}>
                        Logout
                    </button>
                </div>
            </div>

            {/* MAIN CONTENT */}
            <div style={{ flex: 1, backgroundColor: '#f4f6f7', overflow: 'auto' }}>
                <header style={{ backgroundColor: 'white', padding: '15px 30px', boxShadow: '0 2px 5px rgba(0,0,0,0.1)' }}>
                    <h3>Welcome</h3>
                </header>
                <div style={{ padding: '30px' }}>
                    <Outlet />
                </div>
            </div>
        </div>
    );
};

export default Dashboard;