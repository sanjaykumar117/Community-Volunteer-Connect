const express = require('express');
const { db } = require('../database');
const { authenticateToken, requireRole } = require('../middleware/auth');
const router = express.Router();

// GET all open opportunities (with organization details)
router.get('/', (req, res) => {
    const query = `
        SELECT o.*, org.name as organization_name 
        FROM opportunities o
        JOIN organizations org ON o.organization_id = org.id
        WHERE o.status = 'open'
        ORDER BY o.date ASC
    `;
    db.all(query, [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// GET opportunity by ID
router.get('/:id', (req, res) => {
    const query = `
        SELECT o.*, org.name as organization_name, org.description as organization_bio, org.contact_email 
        FROM opportunities o
        JOIN organizations org ON o.organization_id = org.id
        WHERE o.id = ?
    `;
    db.get(query, [req.params.id], (err, row) => {
        if (err) return res.status(500).json({ error: err.message });
        if (!row) return res.status(404).json({ error: 'Opportunity not found' });
        res.json(row);
    });
});

// POST new opportunity (Only Organizations)
router.post('/', authenticateToken, requireRole('organization'), (req, res) => {
    const { title, description, date, location } = req.body;
    const organization_id = req.user.profileId; // extracted from token

    const query = `INSERT INTO opportunities (organization_id, title, description, date, location) VALUES (?, ?, ?, ?, ?)`;
    db.run(query, [organization_id, title, description, date, location], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.status(201).json({ id: this.lastID, message: 'Opportunity created successfully' });
    });
});

// GET opportunities created by the logged-in organization
router.get('/org/my-opportunities', authenticateToken, requireRole('organization'), (req, res) => {
    const query = `
        SELECT * FROM opportunities 
        WHERE organization_id = ?
        ORDER BY created_at DESC
    `;
    db.all(query, [req.user.profileId], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

module.exports = router;
