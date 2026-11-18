/**
 * La consola de texto de Linux (la de la Raspberry Pi sin escritorio, tty1)
 * no tiene emojis en su tipo de letra y los muestra como rombos o cuadrados.
 * En esa consola se quitan de todo lo que se escribe; en el resto de
 * terminales (Windows, escritorio, SSH) se dejan.
 */

const EMOJI = /(?:\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}]|️|‍)+ */gu;

function stripEmoji(text) {
    return String(text).replace(EMOJI, '');
}

/** Devuelve true si ha activado el modo sin emojis. */
function usePlainConsoleIfNeeded(env = process.env, stream = process.stdout) {
    if (env.TERM !== 'linux' && env.PLAIN_CONSOLE !== '1') return false;
    for (const out of [stream, process.stderr]) {
        const write = out.write.bind(out);
        out.write = (chunk, ...rest) => write(typeof chunk === 'string' ? stripEmoji(chunk) : chunk, ...rest);
    }
    return true;
}

module.exports = { stripEmoji, usePlainConsoleIfNeeded };
