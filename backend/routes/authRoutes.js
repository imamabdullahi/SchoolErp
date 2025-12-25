// backend/routes/authRoutes.js
// FULL FILE CONTENT
const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

// Debug check to ensure controller is loaded correctly
if (!authController.login) {
    console.error("❌ Critical Error: authController.login is undefined. Check authController.js exports.");
}

// Routes
// Note: We only have 'login' in the controller currently.
// Registration happens via platform/admin routes, not public auth routes.
router.post('/login', authController.login);

module.exports = router;