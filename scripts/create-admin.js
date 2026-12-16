
const readline = require('readline');
const bcrypt = require('bcrypt');
const pool = require('../src/db');

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

function ask(question) {
    return new Promise(resolve => {
        rl.question(question, resolve);
    });
}

async function createAdmin() {
    try {
        const username = (await ask('Username gestore: ')).trim();
        const password = await ask('Password gestore: ');

        if (!username || !password) {
            throw new Error('Username e password sono obbligatori');
        }

        if (password.length < 12) {
            throw new Error('La password deve contenere almeno 12 caratteri');
        }

        const passwordHash = await bcrypt.hash(password, 12);

        await pool.query(
            `INSERT INTO users (username, password_hash)
             VALUES ($1, $2)`,
            [username, passwordHash]
        );

        console.log('Utente gestore creato correttamente.');

    } catch (error) {
        if (error.code === '23505') {
            console.error('Questo username esiste già.');
        } else {
            console.error('Errore:', error.message);
        }
    } finally {
        rl.close();
        await pool.end();
    }
}

createAdmin();
