// backend/server.js
// FULL FILE CONTENT
const express = require('express');
const cors = require('cors');
const path = require('path');
const multer = require('multer');
const fs = require('fs');
const sequelize = require('./config/database');

// Middlewares
const tenantMiddleware = require('./middleware/tenantMiddleware');
const authenticateToken = require('./middleware/authMiddleware');
const { platformAuthMiddleware } = require('./middleware/platformAuthMiddleware');
const optimizeUpload = require('./middleware/uploadOptimizer');
const { loginLimiter } = require('./middleware/rateLimiter');
const seedDB = require('./seeders/init');

// Controllers
const authController = require('./controllers/authController');
const authRoutes = require('./routes/authRoutes');
const schoolController = require('./controllers/schoolController');
const subjectController = require('./controllers/subjectController');
const examController = require('./controllers/examController');
const financeController = require('./controllers/financeController');
const syncController = require('./controllers/syncController');
const academicController = require('./controllers/academicController');
const identityController = require('./controllers/identityController');
const platformController = require('./controllers/platformController');
const roleController = require('./controllers/roleController');
const workflowController = require('./controllers/workflowController');
const assessmentController = require('./controllers/assessmentController');
const affectiveController = require('./controllers/affectiveController'); // NEW

// --- MULTER CONFIGURATION ---
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});
const upload = multer({ storage: storage });

// ----------------------------
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
app.use(cors());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// =======================================================
// 1. PUBLIC ROUTES
// =======================================================
app.post('/api/platform/login', platformController.platformLogin);
app.use('/api/auth', loginLimiter);
app.post('/api/auth/login', tenantMiddleware, authController.login); 

app.get('/api/tenant/lookup/:id', async (req, res) => {
    try {
        const Tenant = require('./models/Tenant'); 
        const tenant = await Tenant.findByPk(req.params.id);
        if (!tenant) return res.status(404).json({ error: 'School not found' });
        if (tenant.status === 'suspended') return res.status(403).json({ error: 'School Suspended' });
        res.json({ id: tenant.id, name: tenant.name, logo_url: tenant.logo_url });
    } catch (e) { res.status(500).json({ error: e.message }); }
});

// =======================================================
// 2. PLATFORM LAYER (SUPER ADMIN)
// =======================================================
const platformRouter = express.Router();
platformRouter.use(platformAuthMiddleware);
platformRouter.get('/tenants', platformController.getAllTenants);
platformRouter.post('/register-tenant', platformController.registerTenant);
platformRouter.post('/status', platformController.updateTenantStatus);
platformRouter.post('/impersonate', platformController.impersonateTenant);
platformRouter.post('/repair-permissions', platformController.repairTenantPermissions);
app.use('/api/platform', platformRouter);

// =======================================================
// 3. TENANT LAYER (SCHOOL USERS) - REQUIRES SCHOOL ID
// =======================================================
app.use(tenantMiddleware); 
app.use('/api/auth', authRoutes);
app.use(authenticateToken); 

// Tenant Profile
app.post('/api/tenant/update-profile', upload.single('logo'), optimizeUpload, platformController.updateTenantProfile);
app.get('/api/tenant/my-profile', platformController.getMyTenantProfile);

// SCHOOL STRUCTURE
app.get('/api/structure', schoolController.getHierarchy); 
app.post('/api/sections', schoolController.createSection); 
app.post('/api/classes', schoolController.createClass);
app.post('/api/arms', schoolController.createArm);
app.put('/api/sections/:id', schoolController.updateSection);
app.put('/api/classes/:id', schoolController.updateClass);
app.put('/api/arms/:id', schoolController.updateArm);
app.delete('/api/sections/:id', schoolController.deleteSection);
app.delete('/api/classes/:id', schoolController.deleteClass);
app.delete('/api/arms/:id', schoolController.deleteArm);

// SUBJECTS & CURRICULUM
app.get('/api/subjects', subjectController.getAllSubjects);
app.post('/api/subjects', subjectController.createSubject);
app.put('/api/subjects/:id', subjectController.updateSubject);
app.delete('/api/subjects/:id', subjectController.deleteSubject);
app.post('/api/subjects/assign', subjectController.assignToClasses);
app.post('/api/subjects/assign-teacher', subjectController.assignTeacher);
app.get('/api/subjects/assignments', subjectController.getAssignments);

// Students
app.post('/api/students', schoolController.admitStudent);
app.get('/api/students', schoolController.getStudents);
app.post('/api/students/bulk', schoolController.bulkImportStudents);

// Academic Lifecycle
app.post('/api/academic/withdraw', academicController.withdrawStudent);
app.post('/api/academic/readmit', academicController.readmitStudent);
app.get('/api/academic/periods', academicController.getPeriods);
app.post('/api/academic/periods', academicController.createPeriod);
app.get('/api/academic/timetable', academicController.getTimetable);
app.post('/api/academic/timetable', academicController.assignSlot);
app.post('/api/academic/electives', academicController.enrollElective);
app.get('/api/academic/calendar', academicController.getAcademicCalendar);
app.post('/api/academic/session', academicController.createSession);
app.put('/api/academic/session/:id', academicController.updateSession);
app.delete('/api/academic/session/:id', academicController.deleteSession);
app.post('/api/academic/term', academicController.createTerm);
app.put('/api/academic/term/:id', academicController.updateTerm);
app.delete('/api/academic/term/:id', academicController.deleteTerm);
app.post('/api/academic/set-current', academicController.setCurrentSession);

// ASSESSMENT & EXAMS
app.post('/api/assessment/config', assessmentController.saveAssessmentConfig);
app.get('/api/assessment/config/:sectionId', assessmentController.getAssessmentConfig);
app.post('/api/assessment/grades', assessmentController.saveGradingScale);
app.get('/api/assessment/grades/:sectionId', assessmentController.getGradingScale);
app.post('/api/assessment/behaviour', assessmentController.saveBehaviourConfig);
app.get('/api/assessment/behaviour/:sectionId', assessmentController.getBehaviourConfig);

app.get('/api/results/report', examController.getReportCard);
app.post('/api/results/enter', examController.enterResult);
app.post('/api/results/submit', examController.submitResult);
app.post('/api/results/submit-batch', examController.submitResultBatch);
app.post('/api/results/publish-batch', examController.publishResultBatch);

// AFFECTIVE DOMAIN (Behaviour & Attendance) - NEW
app.get('/api/affective/sheet', affectiveController.getClassSheet);
app.post('/api/affective/save', affectiveController.saveBatch);

// Finance
app.get('/api/finance/fees', financeController.getFeeHeads);
app.post('/api/finance/fees', financeController.createFeeHead);
app.get('/api/finance/status', financeController.getStudentFinancials);
app.post('/api/finance/pay', financeController.recordPayment);
app.post('/api/finance/lock-period', financeController.lockPeriod);
app.post('/api/finance/waivers', financeController.createWaiver);
app.post('/api/finance/assign-waiver', financeController.assignWaiver);
app.post('/api/finance/inventory', financeController.addInventoryItem);
app.get('/api/finance/inventory', financeController.getInventory);
app.post('/api/finance/sell', financeController.sellItem);
app.post('/api/finance/refund-approval', financeController.approveRefund);

// Identity & Roles
app.post('/api/identity/issue', identityController.issueCard);
app.post('/api/identity/verify', identityController.verifyCard);
app.post('/api/identity/rollback', identityController.rollbackImport);
app.get('/api/roles', roleController.getRoles);
app.post('/api/roles', roleController.createRole);
app.get('/api/permissions', roleController.getAllPermissions);
app.post('/api/roles/permissions', roleController.updateRolePermissions);
app.post('/api/roles/reset-admin', roleController.resetAdminPermissions);

// Staff
app.get('/api/staff', roleController.getAllStaff);
app.post('/api/staff', roleController.createStaff);

// Workflow & Sync
app.get('/api/workflow/inbox', workflowController.getPendingApprovals);
app.get('/api/workflow/audit', workflowController.getAuditLogs);
app.get('/api/workflow/health', workflowController.getSystemHealth);
app.get('/api/sync/pull', syncController.pullUpdates);
app.post('/api/sync/push', syncController.pushChanges);

const startServer = async () => {
    try {
        await sequelize.sync({ alter: true });
        
        // Ensure Assessment Models are registered
        const Assessment = require('./models/Assessment'); 
        
        await seedDB(); 
        const PlatformAdmin = require('./models/PlatformAdmin'); 
        const bcrypt = require('bcryptjs');
        const adminCount = await PlatformAdmin.count();
        if (adminCount === 0) {
            const hash = await bcrypt.hash('master123', 10);
            await PlatformAdmin.create({
                name: 'System Owner',
                email: 'owner@platform.com',
                password: hash
            });
            console.log(' 👑  Super Admin Created: owner@platform.com / master123');
        }
        console.log(' ✅  Database Synced & Platform Ready.');
        app.listen(PORT, () => {
            console.log(` 🚀  Server running on http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error(' ❌  Error:', error);
    }
};
startServer();