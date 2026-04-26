const express = require('express');
const { db } = require('../database');
const { authenticateToken, requireRole } = require('../middleware/auth');
const router = express.Router();

// Volunteer signs up for an opportunity
router.post('/:opportunity_id', authenticateToken, requireRole('volunteer'), (req, res) => {
    const volunteer_id = req.user.profileId;
    const opportunity_id = req.params.opportunity_id;

    // Check if opportunity exists and is open
    db.get('SELECT status FROM opportunities WHERE id = ?', [opportunity_id], (err, opp) => {
        if (err) return res.status(500).json({ error: err.message });
        if (!opp) return res.status(404).json({ error: 'Opportunity not found' });
        if (opp.status !== 'open') return res.status(400).json({ error: 'Opportunity is no longer open' });

        // Insert signup
        const query = `INSERT INTO signups (volunteer_id, opportunity_id) VALUES (?, ?)`;
        db.run(query, [volunteer_id, opportunity_id], function(err) {
            if (err) {
                // If UNIQUE constraint fails
                if (err.message.includes('UNIQUE')) {
                    return res.status(400).json({ error: 'Already signed up for this opportunity' });
                }
                return res.status(500).json({ error: err.message });
            }
            res.status(201).json({ message: 'Successfully signed up for opportunity' });
        });
    });
});

// GET all signups for a volunteer
router.get('/my-signups', authenticateToken, requireRole('volunteer'), (req, res) => {
    const volunteer_id = req.user.profileId;
    const query = `
        SELECT s.*, o.title, o.date, o.location, org.name as organization_name
        FROM signups s
        JOIN opportunities o ON s.opportunity_id = o.id
        JOIN organizations org ON o.organization_id = org.id
        WHERE s.volunteer_id = ?
        ORDER BY o.date ASC
    `;
    db.all(query, [volunteer_id], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// GET all signups for an organization's opportunities
router.get('/org/signups', authenticateToken, requireRole('organization'), (req, res) => {
    const organization_id = req.user.profileId;
    const query = `
        SELECT s.*, v.first_name, v.last_name, v.bio, o.title as opportunity_title
        FROM signups s
        JOIN opportunities o ON s.opportunity_id = o.id
        JOIN volunteers v ON s.volunteer_id = v.id
        WHERE o.organization_id = ?
        ORDER BY s.signup_date DESC
    `;
    db.all(query, [organization_id], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

module.exports = router;
