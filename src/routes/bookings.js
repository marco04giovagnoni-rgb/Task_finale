const express = require('express');
const pool = require('../db');
const { countryToISO } = require('../countries');

const router = express.Router();

function isValidDate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }

    const date = new Date(`${value}T00:00:00.000Z`);

    return !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value;
}

function requiredString(value) {
    return typeof value === 'string' && value.trim().length > 0;
}

function normalizeLocation(country, city, province) {
    const countryCode = countryToISO(country);

    if (countryCode === 'IT') {
        if (!requiredString(city) || !requiredString(province)) {
            throw new Error('Per l’Italia sono obbligatori comune e provincia');
        }

        return {
            country: countryCode,
            city: city.trim(),
            province: province.trim()
        };
    }

    return {
        country: countryCode,
        city: null,
        province: null
    };
}

router.post('/', async (req, res) => {
    const {
        email,
        arrivalDate,
        departureDate,
        arrivalTime,
        arrivalWindow,
        bookingChannel,
        transport,
        consent,
        guests
    } = req.body || {};

    // Validazione dei dati del soggiorno
    if (
        !requiredString(email) ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
        !isValidDate(arrivalDate) ||
        !isValidDate(departureDate) ||
        departureDate <= arrivalDate ||
        consent !== true ||
        !Array.isArray(guests) ||
        guests.length < 1 ||
        guests.length > 10
    ) {
        return res.status(400).json({
            status: 'error',
            message: 'Dati del pre check-in mancanti o non validi'
        });
    }

    if (
        arrivalTime != null &&
        arrivalTime !== '' &&
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(arrivalTime)
    ) {
        return res.status(400).json({
            status: 'error',
            message: 'Orario di arrivo non valido'
        });
    }

    const validArrivalWindows = [
        '15:00–17:00',
        '17:00–19:00',
        '19:00–20:00',
        'Dopo le 20:00 (da concordare)'
    ];

    if (
        arrivalWindow != null &&
        arrivalWindow !== '' &&
        !validArrivalWindows.includes(arrivalWindow)
    ) {
        return res.status(400).json({
            status: 'error',
            message: 'Fascia oraria di arrivo non valida'
        });
    }

    // Il primo ospite deve essere l'unico referente.
    if (
        guests[0]?.isReferent !== true ||
        guests.slice(1).some(guest => guest.isReferent !== false)
    ) {
        return res.status(400).json({
            status: 'error',
            message: 'Il primo ospite deve essere l’unico referente'
        });
    }

    let normalizedGuests;

    try {
        normalizedGuests = guests.map((guest, index) => {
            if (
                !requiredString(guest.firstName) ||
                !requiredString(guest.lastName) ||
                !isValidDate(guest.birthDate) ||
                !['F', 'M'].includes(guest.gender) ||
                typeof guest.isReferent !== 'boolean'
            ) {
                throw new Error(`Dati non validi per l'ospite ${index + 1}`);
            }

            const birth = normalizeLocation(
                guest.birthCountry,
                guest.birthCity,
                guest.birthProvince
            );

            const residence = normalizeLocation(
                guest.residenceCountry,
                guest.residenceCity,
                guest.residenceProvince
            );

            const citizenship = countryToISO(guest.citizenship);

            let document = null;

            if (index === 0) {
                if (
                    !guest.document ||
                    !requiredString(guest.document.type) ||
                    !requiredString(guest.document.number)
                ) {
                    throw new Error('Documento del referente mancante');
                }

                const issue = normalizeLocation(
                    guest.document.issueCountry,
                    guest.document.issueCity,
                    guest.document.issueProvince
                );

                document = {
                    type: guest.document.type.trim(),
                    number: guest.document.number.trim(),
                    issueCountry: issue.country,
                    issueCity: issue.city,
                    issueProvince: issue.province
                };
            } else if (guest.document) {
                throw new Error('Il documento è previsto solo per il referente');
            }

            return {
                firstName: guest.firstName.trim(),
                lastName: guest.lastName.trim(),
                birthDate: guest.birthDate,
                gender: guest.gender,
                birthCountry: birth.country,
                birthCity: birth.city,
                birthProvince: birth.province,
                citizenship,
                residenceCountry: residence.country,
                residenceCity: residence.city,
                residenceProvince: residence.province,
                isReferent: guest.isReferent,
                document
            };
        });
    } catch (error) {
        return res.status(400).json({
            status: 'error',
            message: error.message
        });
    }

    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        // 1. Inserimento del soggiorno
        const bookingResult = await client.query(
            `INSERT INTO bookings (
                email,
                arrival_date,
                departure_date,
                arrival_time,
                arrival_window,
                booking_channel,
                transport,
                consent
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            RETURNING id, created_at`,
            [
                email.trim(),
                arrivalDate,
                departureDate,
                arrivalTime || null,
                arrivalWindow || null,
                bookingChannel || null,
                transport || null,
                consent
            ]
        );

        const booking = bookingResult.rows[0];

        // 2. Inserimento degli ospiti
        for (const guest of normalizedGuests) {
            const guestResult = await client.query(
                `INSERT INTO guests (
                    booking_id,
                    first_name,
                    last_name,
                    birth_date,
                    gender,
                    birth_country,
                    birth_city,
                    birth_province,
                    citizenship,
                    residence_country,
                    residence_city,
                    residence_province,
                    is_referent
                )
                VALUES (
                    $1, $2, $3, $4, $5, $6, $7,
                    $8, $9, $10, $11, $12, $13
                )
                RETURNING id`,
                [
                    booking.id,
                    guest.firstName,
                    guest.lastName,
                    guest.birthDate,
                    guest.gender,
                    guest.birthCountry,
                    guest.birthCity,
                    guest.birthProvince,
                    guest.citizenship,
                    guest.residenceCountry,
                    guest.residenceCity,
                    guest.residenceProvince,
                    guest.isReferent
                ]
            );

            // 3. Inserimento del documento del referente
            if (guest.isReferent) {
                const guestId = guestResult.rows[0].id;
                const document = guest.document;

                await client.query(
                    `INSERT INTO guest_documents (
                        guest_id,
                        document_type,
                        document_number,
                        issue_country,
                        issue_city,
                        issue_province
                    )
                    VALUES ($1, $2, $3, $4, $5, $6)`,
                    [
                        guestId,
                        document.type,
                        document.number,
                        document.issueCountry,
                        document.issueCity,
                        document.issueProvince
                    ]
                );
            }
        }

        await client.query('COMMIT');

        return res.status(201).json({
            status: 'created',
            id: booking.id,
            createdAt: booking.created_at
        });

    } catch (error) {
        await client.query('ROLLBACK');

        console.error('Errore salvataggio pre check-in:', error.message);

        return res.status(500).json({
            status: 'error',
            message: 'Impossibile salvare il pre check-in'
        });

    } finally {
        client.release();
    }
});

router.get('/:id', async (req, res) => {
    const { id } = req.params;

    const uuidRegex =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

    if (!uuidRegex.test(id)) {
        return res.status(400).json({
            status: 'error',
            message: 'Riferimento prenotazione non valido'
        });
    }

    try {
        const result = await pool.query(
            `SELECT id, arrival_date, departure_date
             FROM bookings
             WHERE id = $1`,
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'Prenotazione non trovata'
            });
        }

        const booking = result.rows[0];

        return res.json({
            status: 'success',
            booking: {
                id: booking.id,
                arrivalDate: booking.arrival_date,
                departureDate: booking.departure_date
            }
        });

    } catch (error) {
        console.error('Errore recupero prenotazione:', error.message);

        return res.status(500).json({
            status: 'error',
            message: 'Impossibile recuperare la prenotazione'
        });
    }
});

module.exports = router;
