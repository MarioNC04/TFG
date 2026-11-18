/**
 * Comprueba la versión de Node.js antes de cargar nada más. Con versiones
 * antiguas (por ejemplo la 16 de algunas Raspberry Pi) falta fetch y el
 * sistema fallaría con errores poco claros como "fetch is not defined".
 *
 * Se escribe con sintaxis antigua para que funcione en cualquier versión.
 */

function requireNode(minimum) {
    var major = Number(process.versions.node.split('.')[0]);
    if (major >= minimum) return;
    console.error('');
    console.error('Hace falta Node.js ' + minimum + ' o superior y esta es la ' + process.version + '.');
    console.error('Para instalar Node.js 20 en la Raspberry Pi:');
    console.error('  curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -');
    console.error('  sudo apt-get install -y nodejs');
    console.error('Despues, en la carpeta del proyecto: rm -rf node_modules && npm install');
    console.error('');
    process.exit(1);
}

module.exports = { requireNode: requireNode };
