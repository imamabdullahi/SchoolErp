// backend/middleware/uploadOptimizer.js
// FULL FILE CONTENT

const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

const optimizeUpload = async (req, res, next) => {
    if (!req.file) return next();

    // Only process images
    if (!req.file.mimetype.startsWith('image')) return next();

    const originalPath = req.file.path;
    const filename = req.file.filename.split('.')[0]; // remove ext
    const optimizedFilename = `${filename}-opt.webp`;
    const outputPath = path.join(req.file.destination, optimizedFilename);

    try {
        // 1. Resize and Compress
        await sharp(originalPath)
            .resize({ width: 500, height: 500, fit: 'inside' }) // Max 500px dimensions
            .webp({ quality: 80 }) // Convert to WebP at 80% quality
            .toFile(outputPath);

        // 2. Delete the original uncompressed file to save space
        fs.unlinkSync(originalPath);

        // 3. Update req.file to point to the new optimized file
        req.file.path = outputPath;
        req.file.filename = optimizedFilename;
        req.file.mimetype = 'image/webp';

        next();
    } catch (error) {
        console.error('Image Optimization Failed:', error);
        // If optimization fails, we proceed with the original file (fail-safe)
        next(); 
    }
};

module.exports = optimizeUpload;