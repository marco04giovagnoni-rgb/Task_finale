const cors = require('cors');
const express = require('express');
const pool = require('./db');
const bookingsRouter = require('./routes/bookings');
const authRouter = require('./routes/auth');
const adminRouter = require('./routes/admin');
const authenticateToken = require('./middleware/auth');
const serviceRequestsRouter = require('./routes/service-requests');

const app = express();
const PORT = process.env.PORT || 3000;

// Configurazione CORS
const allowedOrigins = [
    'http://127.0.0.1:5500',
    'https://marco04giovagnoni-rgb.github.io'
];
app.use(cors({
    origin: allowedOrigins
}));

app.use(express.json());

// Route API
app.use('/api/bookings', bookingsRouter);
app.use('/api/auth', authRouter);
app.use('/api/admin', authenticateToken, adminRouter);
app.use('/api', serviceRequestsRouter);

// Test backend
app.get('/api/status', (req, res) => {
    res.json({
        status: 'ok',
        message: 'Backend JESAP operativo'
    });
});

// Test database Neon
app.get('/api/db-status', async (req, res) => {
    try {
        const result = await pool.query('SELECT NOW() AS current_time');

        res.json({
            status: 'connected',
            databaseTime: result.rows[0].current_time
        });
    } catch (error) {
        console.error('Errore connessione database:', error.message);

        res.status(500).json({
            status: 'error',
            message: 'Connessione al database non riuscita'
        });
    }
});

// Avvio server locale
if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`Server JESAP avviato su http://localhost:${PORT}`);
    });
}

// Esportazione dell'app per Vercel
module.exports = app;
