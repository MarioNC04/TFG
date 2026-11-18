const test = require('node:test');
const assert = require('node:assert/strict');
const { stripEmoji } = require('../src/plain-console');

test('en la consola de la Raspberry se quitan los emojis sin dejar espacios sueltos', () => {
    assert.equal(stripEmoji('🦊 SISTEMA DE AVATAR PERVASIVO · AULA'), 'SISTEMA DE AVATAR PERVASIVO · AULA');
    assert.equal(stripEmoji('⚠️  API no disponible'), 'API no disponible');
    assert.equal(stripEmoji('👩‍🏫 Sesión iniciada: Ana · Matemáticas'), 'Sesión iniciada: Ana · Matemáticas');
    assert.equal(stripEmoji('   ⭐ Hugo la ha completado'), '   Hugo la ha completado');
    assert.equal(stripEmoji('¡Lucía consigue el logro «Voluntario Valiente»!'), '¡Lucía consigue el logro «Voluntario Valiente»!');
});
