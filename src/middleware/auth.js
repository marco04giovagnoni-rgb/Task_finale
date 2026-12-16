
const jwt = require('jsonwebtoken');

function authenticateToken(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
            status: 'error',
            message: 'Autenticazione richiesta'
        });
    }

    const token = authHeader.split(' ')[1];

    if (!process.env.JWT_SECRET) {
        console.error('JWT_SECRET non configurato');

        return res.status(500).json({
            status: 'error',
            message: 'Errore di configurazione del server'
        });
    }

    jwt.verify(token, process.env.JWT_SECRET, (error, decoded) => {
        if (error) {
            return res.status(401).json({
                status: 'error',
                message: 'Token non valido o scaduto'
            });
        }

        req.user = {
            id: decoded.sub,
            username: decoded.username
        };

        next();
    });
}

module.exports = authenticateToken;
