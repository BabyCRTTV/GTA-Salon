"""Pack HumanForge v0.9.0 CC0 assets as on-demand groups.
Pass the path to the tag's assets/human folder as the only argument.
No player data or network access required.
"""
import sys,json,io,zipfile
from pathlib import Path
root=Path(sys.argv[1])
dest=Path(__file__).resolve().parents[1]/'models'
dest.mkdir(exist_ok=True)
manifest=json.loads((root/'manifest.json').read_text())
catalog={}
def pack(name,files):
    buf=io.BytesIO()
    with zipfile.ZipFile(buf,'w',compression=zipfile.ZIP_STORED) as z:
        for key in files:
            if key and key not in catalog:
                data=(root/key).read_bytes()
                z.writestr(zipfile.ZipInfo(key),data)
                catalog[key]=name
    if len(buf.getvalue())>22:
        (dest/(name+'.bin')).write_bytes(buf.getvalue())
def files(p):
    return [p.get(k) for k in ('file','texture','normalTexture')]
face=[p for p in manifest['proxies'] if p['kind'] not in ['clothes','hair']]
pack('rig',['manifest.json',manifest['body']['file'],manifest['shapes']['file']]+[k for p in face for k in files(p)]+['eyes/'+n+'.webp' for n in manifest['eyes']])
for sex in ('male','female'):
    pack('skin-'+sex,['skins/young_'+prefix+'_'+sex+'_2k.webp' for prefix in ('caucasian','african')])
for i,p in enumerate(manifest['proxies']):
    if p['kind'] in ('clothes','hair') and not p['id'].startswith(('fedora','hijab','abaya','amira','jalabiya')):
        pack('style%02d'%i,files(p))
(dest/'index.json').write_text(json.dumps(catalog,sort_keys=True,indent=1)+'\n')
print(len(set(catalog.values())),'packs')
