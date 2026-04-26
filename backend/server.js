require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { initDb } = require('./database.js');

const authRoutes = require('./routes/auth');
const opportunitiesRoutes = require('./routes/opportunities');
const signupsRoutes = require('./routes/signups');

const app = express();

app.use(cors());
app.use(express.json());

// Initialize the database on startup
initDb();

app.use('/api/auth', authRoutes);
app.use('/api/opportunities', opportunitiesRoutes);
app.use('/api/signups', signupsRoutes);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
