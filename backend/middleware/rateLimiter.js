// backend/middleware/rateLimiter.js
// FULL FILE CONTENT

const rateLimit = require('express-rate-limit');

// Rule: Maximum 5 attempts per 1 minute window
const loginLimiter = rateLimit({
    windowMs: 1 * 60 * 1000, // 1 minute
    max: 5, // Limit each IP to 5 requests per window
    message: {
        error: 'Too many login attempts. Please try again after 1 minute.'
    },
    standardHeaders: true, 
    legacyHeaders: false, 
});

module.exports = { loginLimiter };