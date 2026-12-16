
const countries = require('i18n-iso-countries');
const it = require('i18n-iso-countries/langs/it.json');

countries.registerLocale(it);

// Nomi usati dal frontend che richiedono una conversione alternativa.
const aliases = {
    'Ceca, Repubblica': 'Czech Republic'
};

// Kosovo non ha un codice ISO 3166-1 ufficialmente assegnato.
// XK è il codice d'uso comune adottato per rappresentarlo.
const specialCodes = {
    'Kosovo': 'XK'
};

function countryToISO(countryName) {
    if (!countryName || typeof countryName !== 'string') {
        throw new Error('Nome del Paese non valido');
    }

    const name = countryName.trim();

    if (name === 'Altro Stato') {
        throw new Error('Specificare un Paese valido');
    }

        // Se arriva già un codice ISO alpha-2, lo restituisce.
    const upperCode = name.toUpperCase();

    if (upperCode === 'XK' || countries.alpha2ToAlpha3(upperCode)) {
        return upperCode;
    }

    if (specialCodes[name]) {
        return specialCodes[name];
    }

    const normalizedName = aliases[name] || name;

    const code =
        countries.getAlpha2Code(normalizedName, 'it') ||
        countries.getAlpha2Code(normalizedName, 'en');

    if (!code) {
        throw new Error(`Paese non riconosciuto: ${countryName}`);
    }

    return code;
}

module.exports = { countryToISO };
