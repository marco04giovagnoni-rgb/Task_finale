
const express = require('express');
const pool = require('../db');

const router = express.Router();

const VALID_SERVICES = [
    'Colazione',
    'Late check-out',
    'Degustazione di olio',
    'Transfer'
];

function isValidUUID(value) {
    return typeof value === 'string' &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function isValidDate(value) {
    if (typeof value !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }

    const date = new Date(`${value}T00:00:00.000Z`);

    return !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value;
}


// Recupero delle richieste extra associate a una prenotazione
router.get('/bookings/:bookingId/requests', async (req, res) => {
    const { bookingId } = req.params;

    if (!isValidUUID(bookingId)) {
        return res.status(400).json({
            status: 'error',
            message: 'Riferimento prenotazione non valido'
        });
    }

    try {
        // Verifica che la prenotazione esista
        const bookingResult = await pool.query(
            'SELECT id FROM bookings WHERE id = $1',
            [bookingId]
        );

        if (bookingResult.rowCount === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'Prenotazione non trovata'
            });
        }

        // Recupera le richieste associate
        const result = await pool.query(
            `SELECT
                id,
                requester_name AS "requesterName",
                service_name AS "serviceName",
                requested_date AS "requestedDate",
                notes,
                status,
                created_at AS "createdAt"
            FROM service_requests
            WHERE booking_id = $1
            ORDER BY created_at DESC`,
            [bookingId]
        );

        return res.status(200).json({
            status: 'success',
            requests: result.rows
        });

    } catch (error) {
        console.error('Errore recupero richieste extra:', error.message);

        return res.status(500).json({
            status: 'error',
            message: 'Impossibile recuperare le richieste extra'
        });
    }
});

// Creazione di una richiesta extra
router.post('/bookings/:bookingId/requests', async (req, res) => {
    const { bookingId } = req.params;
    const {
        requesterName,
        serviceName,
        requestedDate,
        notes
    } = req.body || {};

    if (!isValidUUID(bookingId)) {
        return res.status(400).json({
            status: 'error',
            message: 'Riferimento prenotazione non valido'
        });
    }

    if (
        typeof requesterName !== 'string' ||
        !requesterName.trim() ||
        !VALID_SERVICES.includes(serviceName) ||
        !isValidDate(requestedDate) ||
        requestedDate < new Date().toISOString().slice(0, 10) ||
        (notes != null && typeof notes !== 'string')
    ) {
        return res.status(400).json({
            status: 'error',
            message: 'Dati della richiesta non validi'
        });
    }

    try {
        const result = await pool.query(
            `INSERT INTO service_requests (
                booking_id,
                requester_name,
                service_name,
                requested_date,
                notes
            )
            VALUES ($1, $2, $3, $4, $5)
            RETURNING id, status, created_at`,
            [
                bookingId,
                requesterName.trim(),
                serviceName,
                requestedDate,
                notes?.trim() || null
            ]
        );

        return res.status(201).json({
            status: 'created',
            request: result.rows[0]
        });

    } catch (error) {
        if (error.code === '23503') {
            return res.status(404).json({
                status: 'error',
                message: 'Prenotazione non trovata'
            });
        }

        console.error('Errore salvataggio richiesta extra:', error.message);

        return res.status(500).json({
            status: 'error',
            message: 'Impossibile salvare la richiesta'
        });
    }
});

module.exports = router;
