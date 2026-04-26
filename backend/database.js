const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path');

const dbPath = path.join(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Could not connect to database', err);
    } else {
        console.log('Connected to SQLite database');
        // Enable foreign key constraints
        db.run('PRAGMA foreign_keys = ON');
    }
});

// Initialize database with schema.sql
const initDb = () => {
    const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf-8');
    db.exec(schema, (err) => {
        if (err) {
            console.error('Error executing schema', err);
        } else {
            console.log('Database schema initialized');
        }
    });
};

module.exports = { db, initDb };
