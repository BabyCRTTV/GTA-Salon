"""Bundle the desktop room as cacheable chunks after running build_salon.py."""
import gzip,json
from pathlib import Path
root=Path(__file__).resolve().parents[2]
packed=gzip.compress((root/'Unreal/SourceArt/Salon.glb').read_bytes(),compresslevel=6,mtime=0)
path=root/'ui'
names=[]
for i,offset in enumerate(range(0,len(packed),540000)):
    names.append('ui/salon%02d.bin'%i)
    (root/names[-1]).write_bytes(packed[offset:offset+540000])
(path/'room.json').write_text(json.dumps(names)+'\n')
print(len(packed),'bytes',len(names),'chunks')
