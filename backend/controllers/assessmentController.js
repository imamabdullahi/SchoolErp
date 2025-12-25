// backend/controllers/assessmentController.js
// FULL FILE CONTENT
const { AssessmentConfig, GradingScale, BehaviourConfig } = require('../models/Assessment');
const { Section } = require('../models/Academic');
const AuditLog = require('../models/AuditLog');

// 1. Configure Assessment Rules (e.g. CA vs Exam)
exports.saveAssessmentConfig = async (req, res) => {
    try {
        const { sectionId, components, totalMax } = req.body;
        // components example: [{ name: "CA1", max: 20 }, { name: "Exam", max: 60 }]

        // Validate Totals
        const calculatedTotal = components.reduce((sum, c) => sum + parseFloat(c.max), 0);
        if (calculatedTotal !== parseFloat(totalMax)) {
            return res.status(400).json({ 
                error: `Component sum (${calculatedTotal}) does not match Total Max (${totalMax})` 
            });
        }

        const [config, created] = await AssessmentConfig.findOrCreate({
            where: { tenant_id: req.tenantId, section_id: sectionId },
            defaults: { components, total_max_score: totalMax }
        });

        if (!created) {
            config.components = components;
            config.total_max_score = totalMax;
            await config.save();
        }

        await AuditLog.create({
            tenant_id: req.tenantId, user_id: req.user.id,
            action: 'CONFIG_UPDATE', details: `Updated Assessment Rules for Section ${sectionId}`
        });

        res.json({ message: 'Configuration Saved', config });
    } catch (e) { res.status(500).json({ error: e.message }); }
};

exports.getAssessmentConfig = async (req, res) => {
    try {
        const { sectionId } = req.params;
        const config = await AssessmentConfig.findOne({ 
            where: { tenant_id: req.tenantId, section_id: sectionId } 
        });
        
        // Return default if not found (Safe Fallback)
        if (!config) {
            return res.json({ 
                components: [{ name: "CA", max: 40 }, { name: "Exam", max: 60 }], 
                total_max_score: 100 
            });
        }
        res.json(config);
    } catch (e) { res.status(500).json({ error: e.message }); }
};

// 2. Configure Grading Scale (e.g. A = 70-100)
exports.saveGradingScale = async (req, res) => {
    try {
        const { sectionId, grades } = req.body; 
        // grades: [{ grade: "A", min: 70, max: 100, remark: "Excellent" }, ...]

        // Delete existing for clean overwrite
        await GradingScale.destroy({ where: { tenant_id: req.tenantId, section_id: sectionId } });
        
        const payload = grades.map(g => ({ ...g, tenant_id: req.tenantId, section_id: sectionId }));
        await GradingScale.bulkCreate(payload);

        res.json({ message: 'Grading Scale Saved' });
    } catch (e) { res.status(500).json({ error: e.message }); }
};

exports.getGradingScale = async (req, res) => {
    try {
        const { sectionId } = req.params;
        const scales = await GradingScale.findAll({ 
            where: { tenant_id: req.tenantId, section_id: sectionId },
            order: [['min_score', 'DESC']]
        });
        res.json(scales);
    } catch (e) { res.status(500).json({ error: e.message }); }
};

// 3. Configure Behaviour (e.g. Punctuality)
exports.saveBehaviourConfig = async (req, res) => {
    try {
        const { sectionId, traits } = req.body; // ["Punctuality", "Neatness"]

        await BehaviourConfig.destroy({ where: { tenant_id: req.tenantId, section_id: sectionId } });
        
        const payload = traits.map(name => ({ 
            tenant_id: req.tenantId, section_id: sectionId, name, max_rating: 5 
        }));
        await BehaviourConfig.bulkCreate(payload);

        res.json({ message: 'Behaviour Config Saved' });
    } catch (e) { res.status(500).json({ error: e.message }); }
};

exports.getBehaviourConfig = async (req, res) => {
    try {
        const { sectionId } = req.params;
        const traits = await BehaviourConfig.findAll({ 
            where: { tenant_id: req.tenantId, section_id: sectionId } 
        });
        res.json(traits);
    } catch (e) { res.status(500).json({ error: e.message }); }
};