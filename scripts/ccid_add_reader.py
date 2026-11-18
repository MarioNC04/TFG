#!/usr/bin/env python3
"""
Añade un lector a la lista de lectores del controlador CCID de Linux.

El lector NFC del proyecto (GHI NC001, USB ae68:8001) cumple el estándar CCID,
pero no está en la lista de libccid, así que pcscd lo ignora. En Windows sí
funciona porque usa el controlador CCID genérico de Microsoft.

Uso (con sudo):  python3 scripts/ccid_add_reader.py [VID PID "Nombre"]
Por defecto añade el GHI NC001. Guarda una copia del fichero original y no
hace nada si el lector ya está en la lista.
"""

import re
import shutil
import sys

PLIST = '/etc/libccid_Info.plist'


def add_reader(path, vendor, product, name):
    text = open(path, encoding='utf-8').read()
    vendors = array_items(text, 'ifdVendorID')
    products = array_items(text, 'ifdProductID')
    for v, p in zip(vendors, products):
        if v.lower() == vendor.lower() and p.lower() == product.lower():
            return False

    shutil.copy2(path, path + '.antes-de-' + product.lower())
    for key, value in (('ifdVendorID', vendor), ('ifdProductID', product), ('ifdFriendlyName', name)):
        text = append_to_array(text, key, value)
    open(path, 'w', encoding='utf-8').write(text)
    return True


def array_items(text, key):
    match = re.search(r'<key>%s</key>\s*<array>(.*?)</array>' % key, text, re.S)
    if not match:
        raise SystemExit('No se encuentra %s en %s' % (key, PLIST))
    return re.findall(r'<string>(.*?)</string>', match.group(1))


def append_to_array(text, key, value):
    pattern = re.compile(r'(<key>%s</key>\s*<array>.*?)(\s*</array>)' % key, re.S)
    return pattern.sub(lambda m: m.group(1) + '\n\t\t<string>%s</string>' % value + m.group(2), text, count=1)


if __name__ == '__main__':
    vendor, product, name = (sys.argv[1:4] if len(sys.argv) >= 4 else ('0xAE68', '0x8001', 'GHI NC001'))
    if add_reader(PLIST, vendor, product, name):
        print('Lector %s añadido a %s (reinicia pcscd: sudo systemctl restart pcscd)' % (name, PLIST))
    else:
        print('El lector %s ya estaba en %s' % (name, PLIST))
