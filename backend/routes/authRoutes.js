const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

// We define the URLs here
router.post('/register', authController.register);
router.post('/login', authController.login);

module.exports = router;