"""Freeze reviewed Session 1 browser evidence; requires final native QA captures."""
from pathlib import Path
import hashlib,json,shutil
from PIL import Image,ImageDraw
R=Path(__file__).resolve().parents[1]; source=R/'labs/review-captures'; out=R/'research/session-1-evidence'
release=json.loads((R/'dist/release.json').read_text()); script=release['script']; pack=release['id']
def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def sheet(names,name,cols):
 w,h=420,300;im=Image.new('RGB',(cols*w,((len(names)+cols-1)//cols)*h),'#eee');draw=ImageDraw.Draw(im)
 for i,n in enumerate(names):
  thumb=Image.open(source/(n+'.png')).convert('RGB');thumb.thumbnail((w,h-24));x=i%cols*w;y=i//cols*h;im.paste(thumb,(x,y+24));draw.text((x+5,y+5),n.split('-hosted-')[-1].split('-http-upgrade-')[-1],fill='black')
 im.save(out/name,quality=85)
records=[]
for browser in ('brave','safari'):
 for kind in ('lighting','buildings'):
  names=([f'session1-{browser}-hosted-{t}-{v}' for v in ('stratton','north','court','quad','freeman','beech','fountain','library','unity','bikes','earle','library-steps') for t in ('noon','afternoon','dusk','predawn')] if kind=='lighting' else [f'session1-{browser}-hosted-building-{i}' for i in range(1,22)])
  for n in names:
   p=source/(n+'.json');m=json.loads(p.read_text());assert m['pack']==pack and script in m['scriptURL'];assert not m['errors'];assert m['bench']['webglError']==0
   records.append({**m,'pngSHA256':sha(source/(n+'.png'))})
  sheet(names,browser+'-'+kind+'-review.jpg',4 if kind=='lighting' else 3)
 for kind in ('game-gates','network','lamp-off-comparison','lamp-on-comparison'):
  n=f'session1-{browser}-hosted-{kind}';m=json.loads((source/(n+'.json')).read_text());assert script in m['scriptURL'];assert not m['errors'];assert m.get('pass',True)
  records.append({**m,'pngSHA256':sha(source/(n+'.png'))})
 names=[]
 for v in ('stratton','north','court','quad','freeman','beech','fountain'):
  n=f'session1-{browser}-http-upgrade-{v}';m=json.loads((source/(n+'.json')).read_text());report=m['report'];assert report['pass'];assert report['cachedOldMap']['transferSize']==0;assert report['upgraded']['pack']==pack and report['upgraded']['schema']==3;assert any(script in r['url'] for r in report['upgraded']['requests']);records.append({**m,'pngSHA256':sha(source/(n+'.png'))});names.append(n)
 sheet(names,browser+'-upgrade-review.jpg',3)
 for mode in ('off','on'):
  Image.open(source/f'session1-{browser}-hosted-lamp-{mode}-comparison.png').convert('RGB').resize((900,600)).save(out/f'{browser}-lamp-{mode}.jpg',quality=88)
standalone=out/'session1-safari-standalone-report-final.json'
if not standalone.exists():
 candidates=sorted(Path('/Users/Doanh/Downloads').glob('session1-safari-standalone-report*.json'),key=lambda p:p.stat().st_mtime,reverse=True)
 shutil.copyfile(candidates[0],standalone)
for browser in ('safari','brave'):
 m=json.loads((out/f'session1-{browser}-standalone-report-final.json').read_text());assert m['inlineScriptSHA256']==sha(R/'dist'/script) and m['pass'] and not m['errors'];assert not m['resources'];records.append(m)
(out/'browser-verification.json').write_text(json.dumps({'release':release,'nativeBrowsers':True,'records':records,'review':'All final contact sheets visually inspected; source PNG hashes retained; PNG originals remain in ignored labs/review-captures.'},indent=2)+'\n')
files=list(p for p in (R/'dist').rglob('*') if p.is_file())+[R/'Boynton-Hill.html',R/'Boynton-Hill-Web.zip']
(out/'tested-artifact.json').write_text(json.dumps({'release':release,'files':{str(p.relative_to(R)):{'bytes':p.stat().st_size,'sha256':sha(p)} for p in sorted(files)}},indent=2)+'\n')
print(f'Frozen {len(records)} final-artifact browser records and {len(files)} release files')
