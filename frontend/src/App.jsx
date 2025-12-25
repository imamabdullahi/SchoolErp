// frontend/src/App.jsx
// FULL FILE CONTENT
import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';

// Auth Pages
import Login from './pages/Login';
import PlatformLogin from './pages/PlatformLogin';

// Layouts
import Dashboard from './pages/Dashboard';
import PlatformLayout from './pages/PlatformLayout';

// School Pages
import Students from './pages/Students';
import ImportWizard from './pages/ImportWizard';
import Inventory from './pages/Inventory';
import Identity from './pages/Identity';
import Timetable from './pages/Timetable';
import Roles from './pages/Roles'; 
import Workflow from './pages/Workflow';
import SchoolSettings from './pages/SchoolSettings';
import AcademicCalendar from './pages/AcademicCalendar';
import Structure from './pages/Structure';
import Subjects from './pages/Subjects';
import Results from './pages/Results';
import Finance from './pages/Finance';
import Staff from './pages/Staff'; 
import AssessmentSetup from './pages/AssessmentSetup';
import ClassConsole from './pages/ClassConsole'; // NEW IMPORT

// Platform Pages
import SuperAdmin from './pages/SuperAdmin';

function App() {
  return (
    <Router>
      <Routes>
        {/* ============================= */}
        {/* 1. SCHOOL / TENANT ROUTES     */}
        {/* ============================= */}
        <Route path="/" element={<Login />} />
        
        <Route path="/dashboard" element={<Dashboard />}>
            <Route index element={<h3>Welcome. Select an option from the sidebar.</h3>} />
            
            {/* Foundation */}
            <Route path="school-settings" element={<SchoolSettings />} />
            <Route path="structure" element={<Structure />} />
            <Route path="calendar" element={<AcademicCalendar />} />
            <Route path="subjects" element={<Subjects />} />
            <Route path="staff" element={<Staff />} />
            <Route path="assessment-setup" element={<AssessmentSetup />} />

            {/* Operations */}
            <Route path="students" element={<Students />} />
            <Route path="import" element={<ImportWizard />} />
            <Route path="inventory" element={<Inventory />} />
            <Route path="identity" element={<Identity />} />
            <Route path="timetable" element={<Timetable />} />
            <Route path="roles" element={<Roles />} />
            <Route path="workflow" element={<Workflow />} />
            
            {/* Academic */}
            <Route path="results" element={<Results />} />
            <Route path="class-console" element={<ClassConsole />} /> {/* NEW ROUTE */}
            
            {/* Finance */}
            <Route path="finance" element={<Finance />} />
        </Route>

        {/* ============================= */}
        {/* 2. PLATFORM OWNER ROUTES      */}
        {/* ============================= */}
        
        {/* Entry Point */}
        <Route path="/platform/login" element={<PlatformLogin />} />

        {/* Protected Area */}
        <Route path="/platform" element={<PlatformLayout />}>
            <Route path="dashboard" element={<h3>System Overview (Stats Coming Soon)</h3>} />
            <Route path="tenants" element={<SuperAdmin />} />
            <Route path="settings" element={<h3>Global Config</h3>} />
            
            <Route index element={<Navigate to="/platform/dashboard" replace />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;