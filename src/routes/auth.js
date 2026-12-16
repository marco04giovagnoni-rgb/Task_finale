
const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../db');

const router = express.Router();

router.post('/login', async (req, res) => {
    const { username, password } = req.body || {};

    // Validazione dei dati ricevuti
    if (
        typeof username !== 'string' ||
        username.trim().length === 0 ||
        typeof password !== 'string' ||
        password.length === 0
    ) {
        return res.status(400).json({
            status: 'error',
            message: 'Username e password sono obbligatori'
        });
    }

    try {
        // Ricerca dell'utente nel database
        const result = await pool.query(
            `SELECT id, username, password_hash
             FROM users
             WHERE username = $1`,
            [username.trim()]
        );

        const user = result.rows[0];

        // Verifica delle credenziali
        if (!user || !(await bcrypt.compare(password, user.password_hash))) {
            return res.status(401).json({
                status: 'error',
                message: 'Username o password non corretti'
            });
        }

        // Verifica della presenza del segreto JWT
        if (!process.env.JWT_SECRET) {
            throw new Error('JWT_SECRET non configurato');
        }

        // Generazione del token
        const token = jwt.sign(
            { username: user.username },
            process.env.JWT_SECRET,
            {
                subject: user.id,
                expiresIn: '2h'
            }
        );

        return res.status(200).json({
            status: 'success',
            message: 'Autenticazione effettuata',
            token,
            expiresIn: 7200
        });

    } catch (error) {
        console.error('Errore durante il login:', error.message);

        return res.status(500).json({
            status: 'error',
            message: 'Errore durante l’autenticazione'
        });
    }
});

module.exports = router;
