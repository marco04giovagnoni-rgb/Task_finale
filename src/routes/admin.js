const express = require('express');
const pool = require('../db');

const router = express.Router();

router.get('/bookings', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                b.id AS "bookingId",
                b.email,
                b.arrival_date AS "arrivalDate",
                b.departure_date AS "departureDate",
                b.arrival_window AS "arrivalWindow",
                b.booking_channel AS "bookingChannel",
                b.transport,
                b.created_at AS "createdAt",

                g.id AS "guestId",
                g.first_name AS "firstName",
                g.last_name AS "lastName",
                g.birth_date AS "birthDate",
                g.gender,
                g.birth_country AS "birthCountry",
                g.birth_city AS "birthCity",
                g.birth_province AS "birthProvince",
                g.citizenship,
                g.residence_country AS "residenceCountry",
                g.residence_city AS "residenceCity",
                g.residence_province AS "residenceProvince",
                g.is_referent AS "isReferent",

                gd.document_type AS "documentType",
                gd.document_number AS "documentNumber",
                gd.issue_country AS "issueCountry",
                gd.issue_city AS "issueCity",
                gd.issue_province AS "issueProvince"

            FROM bookings b
            LEFT JOIN guests g
                ON g.booking_id = b.id
            LEFT JOIN guest_documents gd
                ON gd.guest_id = g.id

            ORDER BY b.arrival_date ASC, b.created_at DESC, g.is_referent DESC
        `);

        const bookings = new Map();

        for (const row of result.rows) {
            if (!bookings.has(row.bookingId)) {
                bookings.set(row.bookingId, {
                    id: row.bookingId,
                    email: row.email,
                    arrivalDate: row.arrivalDate,
                    departureDate: row.departureDate,
                    arrivalWindow: row.arrivalWindow,
                    bookingChannel: row.bookingChannel,
                    transport: row.transport,
                    createdAt: row.createdAt,
                    guests: []
                });
            }

            if (row.guestId) {
                const guest = {
                    id: row.guestId,
                    firstName: row.firstName,
                    lastName: row.lastName,
                    birthDate: row.birthDate,
                    gender: row.gender,
                    birthCountry: row.birthCountry,
                    birthCity: row.birthCity,
                    birthProvince: row.birthProvince,
                    citizenship: row.citizenship,
                    residenceCountry: row.residenceCountry,
                    residenceCity: row.residenceCity,
                    residenceProvince: row.residenceProvince,
                    isReferent: row.isReferent,
                    document: null
                };

                if (row.documentType) {
                    guest.document = {
                        type: row.documentType,
                        number: row.documentNumber,
                        issueCountry: row.issueCountry,
                        issueCity: row.issueCity,
                        issueProvince: row.issueProvince
                    };
                }

                bookings.get(row.bookingId).guests.push(guest);
            }
        }

        return res.status(200).json({
            status: 'success',
            bookings: Array.from(bookings.values())
        });

    } catch (error) {
        console.error('Errore recupero pre check-in:', error.message);

        return res.status(500).json({
            status: 'error',
            message: 'Impossibile recuperare i pre check-in'
        });
    }
});


// Recupero di tutte le richieste extra per l'area gestore
router.get('/requests', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                sr.id,
                sr.booking_id AS "bookingId",
                sr.requester_name AS "requesterName",
                sr.service_name AS "serviceName",
                sr.requested_date AS "requestedDate",
                sr.notes,
                sr.status,
                sr.created_at AS "createdAt",
                b.email,
                b.arrival_date AS "arrivalDate",
                b.departure_date AS "departureDate"
            FROM service_requests sr
            INNER JOIN bookings b
                ON b.id = sr.booking_id
            ORDER BY sr.created_at DESC
        `);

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


function isValidUUID(value) {
    return typeof value === 'string' &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

// Aggiornamento dello stato di una richiesta extra
router.patch('/requests/:id', async (req, res) => {
    const { id } = req.params;
    const { status } = req.body || {};

    if (!isValidUUID(id)) {
        return res.status(400).json({
            status: 'error',
            message: 'Riferimento richiesta non valido'
        });
    }

    if (!['Confermata', 'Da confermare'].includes(status)) {
        return res.status(400).json({
            status: 'error',
            message: 'Stato della richiesta non valido'
        });
    }

    try {
        const result = await pool.query(
            `UPDATE service_requests
             SET status = $1
             WHERE id = $2
             RETURNING id, status`,
            [status, id]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'Richiesta non trovata'
            });
        }

        return res.status(200).json({
            status: 'success',
            request: result.rows[0]
        });

    } catch (error) {
        console.error('Errore aggiornamento richiesta:', error.message);

        return res.status(500).json({
            status: 'error',
            message: 'Impossibile aggiornare la richiesta'
        });
    }
});


module.exports = router;
