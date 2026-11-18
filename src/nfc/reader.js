/**
 * Lector de tarjetas NFC. Emite 'card' con el UID de la tarjeta y 'status'
 * con los cambios del lector (conectado, desconectado, errores).
 *
 *  - keyboard: lectores USB que se comportan como teclado (escriben el UID y
 *    pulsan ENTER). También sirve para simular tarjetas escribiendo el UID en
 *    la consola. La consola entrega esas líneas con feed().
 *  - pcsc: lectores PC/SC (el del proyecto, p. ej. ACR122U) mediante el
 *    paquete opcional nfc-pcsc. Si no está instalado (por ejemplo en Windows),
 *    se usa el modo teclado.
 */

const EventEmitter = require('events');

class NfcReader extends EventEmitter {
    constructor(mode = 'keyboard') {
        super();
        this.mode = mode;
        this.status = mode === 'keyboard' ? 'teclado (escribe el UID en la consola)' : mode;
    }

    start() {
        if (this.mode !== 'pcsc') return;
        let NFC;
        try {
            ({ NFC } = require('nfc-pcsc'));
        } catch (error) {
            this.status = 'PC/SC no disponible (falta el paquete nfc-pcsc); escribe el UID en la consola';
            this.mode = 'keyboard';
            return;
        }
        this.status = 'PC/SC, esperando a que se conecte el lector';
        const nfc = new NFC();
        nfc.on('reader', (reader) => {
            this.status = `PC/SC, conectado: ${reader.name}`;
            this.emit('status', `Lector NFC conectado: ${reader.name}`);
            reader.on('card', (card) => {
                if (card.uid) this.emit('card', String(card.uid).toUpperCase());
                else this.emit('status', 'No se ha podido leer el UID de la tarjeta; vuelve a pasarla');
            });
            reader.on('error', (error) => this.emit('status', `Error del lector NFC: ${error.message}`));
            reader.on('end', () => {
                this.status = 'PC/SC, esperando a que se conecte el lector';
                this.emit('status', `Lector NFC desconectado: ${reader.name}`);
            });
        });
        nfc.on('error', (error) => this.emit('status', `Error NFC: ${error.message}`));
    }

    /** Entrada desde la consola (modo teclado). */
    feed(uid) {
        this.emit('card', uid.trim().toUpperCase());
    }
}

module.exports = { NfcReader };
