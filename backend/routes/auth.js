const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { db } = require('../database');
const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET || 'secret';

router.post('/register', (req, res) => {
    const { email, password, role, name, description, contact_email, first_name, last_name, bio, location } = req.body;
    
    if (!['volunteer', 'organization'].includes(role)) {
        return res.status(400).json({ error: 'Invalid role' });
    }

    bcrypt.hash(password, 10, (err, hash) => {
        if (err) return res.status(500).json({ error: 'Error hashing password' });

        db.serialize(() => {
            db.run('BEGIN TRANSACTION');
            
            db.run(`INSERT INTO users (email, password_hash, role) VALUES (?, ?, ?)`, [email, hash, role], function(err) {
                if (err) {
                    db.run('ROLLBACK');
                    return res.status(400).json({ error: 'Email already exists' });
                }
                
                const userId = this.lastID;
                
                if (role === 'organization') {
                    db.run(`INSERT INTO organizations (user_id, name, description, contact_email) VALUES (?, ?, ?, ?)`,
                        [userId, name, description, contact_email], function(err) {
                            if (err) {
                                db.run('ROLLBACK');
                                return res.status(500).json({ error: 'Failed to create organization profile' });
                            }
                            db.run('COMMIT');
                            res.status(201).json({ message: 'Organization registered successfully' });
                    });
                } else {
                    db.run(`INSERT INTO volunteers (user_id, first_name, last_name, bio, location) VALUES (?, ?, ?, ?, ?)`,
                        [userId, first_name, last_name, bio, location], function(err) {
                            if (err) {
                                db.run('ROLLBACK');
                                return res.status(500).json({ error: 'Failed to create volunteer profile' });
                            }
                            db.run('COMMIT');
                            res.status(201).json({ message: 'Volunteer registered successfully' });
                    });
                }
            });
        });
    });
});

router.post('/login', (req, res) => {
    const { email, password } = req.body;
    
    db.get('SELECT * FROM users WHERE email = ?', [email], (err, user) => {
        if (err || !user) return res.status(401).json({ error: 'Invalid email or password' });
        
        bcrypt.compare(password, user.password_hash, (err, isMatch) => {
            if (err || !isMatch) return res.status(401).json({ error: 'Invalid email or password' });
            
            // Get profile data based on role
            if (user.role === 'organization') {
                db.get('SELECT * FROM organizations WHERE user_id = ?', [user.id], (err, org) => {
                    const token = jwt.sign({ id: user.id, role: user.role, profileId: org.id }, JWT_SECRET, { expiresIn: '24h' });
                    res.json({ token, user: { id: user.id, role: user.role, profileId: org.id, name: org.name } });
                });
            } else {
                db.get('SELECT * FROM volunteers WHERE user_id = ?', [user.id], (err, vol) => {
                    const token = jwt.sign({ id: user.id, role: user.role, profileId: vol.id }, JWT_SECRET, { expiresIn: '24h' });
                    res.json({ token, user: { id: user.id, role: user.role, profileId: vol.id, name: `${vol.first_name} ${vol.last_name}` } });
                });
            }
        });
    });
});

module.exports = router;
