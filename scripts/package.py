"""Build the local review packages with only the Python standard library."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import hashlib
import json
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'downloads'
PKG = json.loads((ROOT / 'package.json').read_text(encoding='utf-8'))
NAME, VERSION = PKG['name'], PKG['version']
OUT.mkdir(exist_ok=True)


def write_zip(dest, entries):
    with ZipFile(dest, 'w', compression=ZIP_DEFLATED) as z:
        for name, data in sorted(entries.items()):
            info = ZipInfo(name, date_time=(2026, 1, 1, 0, 0, 0))
            info.compress_type = ZIP_DEFLATED
            info.external_attr = 0o100644 << 16
            z.writestr(info, data)


files = {}
for f in ROOT.rglob('*'):
    if not f.is_file():
        continue
    rel = f.relative_to(ROOT)
    if any(part in {'.git', 'downloads', 'node_modules', '__pycache__'} for part in rel.parts) or f.suffix in {'.vsix', '.zip', '.pyc'}:
        continue
    data = f.read_bytes()
    if f.suffix != '.png' and '\u2014'.encode() in data:
        raise ValueError(f'Forbidden punctuation in {rel}')
    files[rel.as_posix()] = data

source = OUT / f'{NAME}-source-{VERSION}.zip'
write_zip(source, {f'{NAME}/{k}': v for k, v in files.items()})

ns = 'http://schemas.microsoft.com/developer/vsx-schema/2011'
ET.register_namespace('', ns)
manifest = ET.Element(f'{{{ns}}}PackageManifest', Version='2.0.0')
def child(parent, tag, **attrs):
    return ET.SubElement(parent, f'{{{ns}}}{tag}', attrs)
meta = child(manifest, 'Metadata')
child(meta, 'Identity', Language='en-US', Id=NAME, Version=VERSION, Publisher=PKG['publisher'])
child(meta, 'DisplayName').text = PKG['displayName']
child(meta, 'Description').text = PKG['description']
child(meta, 'Categories').text = ','.join(PKG['categories'])
child(meta, 'GalleryFlags').text = 'Public'
child(meta, 'Icon').text = 'extension/media/icon.png'
child(meta, 'License').text = 'extension/LICENSE'
props = child(meta, 'Properties')
child(props, 'Property', Id='Microsoft.VisualStudio.Code.Engine', Value=PKG['engines']['vscode'])
child(props, 'Property', Id='Microsoft.VisualStudio.Code.ExtensionKind', Value='ui')
child(child(manifest, 'Installation'), 'InstallationTarget', Id='Microsoft.VisualStudio.Code')
child(manifest, 'Dependencies')
assets = child(manifest, 'Assets')
for typ, path in [('Microsoft.VisualStudio.Code.Manifest', 'package.json'), ('Microsoft.VisualStudio.Services.Content.Details', 'README.md'), ('Microsoft.VisualStudio.Services.Content.Changelog', 'CHANGELOG.md'), ('Microsoft.VisualStudio.Services.Icons.Default', 'media/icon.png'), ('Microsoft.VisualStudio.Services.Content.License', 'LICENSE')]:
    child(assets, 'Asset', Type=typ, Path='extension/'+path, Addressable='true')
ctns = 'http://schemas.openxmlformats.org/package/2006/content-types'
ET.register_namespace('', ctns)
ct = ET.Element(f'{{{ctns}}}Types')
for ext, mime in [('json','application/json'),('js','application/javascript'),('md','text/markdown'),('svg','image/svg+xml'),('png','image/png'),('vsixmanifest','text/xml')]:
    ET.SubElement(ct, f'{{{ctns}}}Default', Extension=ext, ContentType=mime)
ET.SubElement(ct, f'{{{ctns}}}Override', PartName='/extension/LICENSE', ContentType='text/plain')
entries = {'extension.vsixmanifest': ET.tostring(manifest, encoding='utf-8', xml_declaration=True), '[Content_Types].xml': ET.tostring(ct, encoding='utf-8', xml_declaration=True)}
for k,v in files.items():
    if k in {'package.json','README.md','CHANGELOG.md','LICENSE'} or k.startswith(('src/','media/','docs/assets/')):
        entries['extension/'+k] = v
vsix = OUT / f'{NAME}-{VERSION}.vsix'
write_zip(vsix, entries)
(OUT/'SHA256SUMS.txt').write_text(''.join(f'{hashlib.sha256(f.read_bytes()).hexdigest()}  {f.name}\n' for f in (vsix,source)), encoding='utf-8')
print(f'Built {vsix.name}, {source.name}, and SHA256SUMS.txt')
