"""Download a source-indexed WPI architectural reference library, not game assets.

References are kept locally; only their provenance manifest is committed. Website
chrome is excluded. Every saved image is decoded and hashed. Failures are retained
in the manifest instead of silently counted as downloaded references.
"""
import concurrent.futures as cf
import hashlib,json,pathlib,re,sys,urllib.parse
from html.parser import HTMLParser
ROOT=pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'tools'))
from acquire_geodata import fetch
from PIL import Image

OUT=ROOT/'research';(OUT/'photos').mkdir(parents=True,exist_ok=True);(OUT/'pages').mkdir(exist_ok=True)
sources={};pages=set()
def add(url,context):
    url=url.replace('&amp;','&').strip()
    if not url.startswith('http'):return
    if re.search(r'\.(?:jpe?g|png|webp)(?:\?|$)',url,re.I):sources.setdefault(url,set()).add(context)
    elif not any(x in url for x in ['youtu','wikipedia','upload.wikimedia','maps.google','google.com','s3.amazonaws']):pages.add(url)
def walk(obj,context='WPI campus'):
    if isinstance(obj,str):
        if obj.startswith('http'):add(obj,context)
    elif isinstance(obj,list):
        for v in obj:walk(v,context)
    elif isinstance(obj,dict):
        context=obj.get('building',obj.get('name',context))
        for v in obj.values():walk(v,context)
seed=ROOT/'research/reference-seeds.json'
if seed.exists():walk(json.loads(seed.read_text()))
else:
    for f in (ROOT/'labs').glob('*urls.json'):walk(json.loads(f.read_text()))
slugs=['boynton-hall','washburn-shops','salisbury-laboratories','atwater-kent-laboratories','stratton-hall','olin-hall','goddard-hall','fuller-laboratories','kaven-hall','higgins-laboratories','higgins-house','george-c-gordon-library','unity-hall','bartlett-center','innovation-studio','power-house','sports-recreation-center','harrington-auditorium','alden-memorial','rubin-campus-center']
pages.update('https://www.wpi.edu/about/locations/'+s for s in slugs)
pages.add('https://150.wpi.edu/explore/index.html')

class Images(HTMLParser):
    def __init__(self,base):super().__init__();self.base=base;self.urls=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag in ['img','source']:
            for k in ['src','data-src','srcset','data-srcset']:
                for v in a.get(k,'').split(','):
                    if v.strip():self.urls.append(urllib.parse.urljoin(self.base,v.strip().split()[0]))
        if tag=='a' and re.search(r'\.(?:jpe?g|png|webp)(?:\?|$)',a.get('href',''),re.I):
            self.urls.append(urllib.parse.urljoin(self.base,a['href']))

def page(url):
    p=OUT/'pages'/(hashlib.sha256(url.encode()).hexdigest()[:16]+'.html')
    try:
        fetch(url,p);html=p.read_text(errors='replace');parser=Images(url);parser.feed(html)
        # Architect galleries also store original image URLs in JSON attributes.
        for u in re.findall(r'https?[^\s"<>]+?\.(?:jpg|jpeg|png|webp)',html):parser.urls.append(u)
        urls=[]
        for u in parser.urls:
            if any(x in u.lower() for x in ['logo','icon','sprite','favicon','goat','social','wordmark','header-','seal-','anonymous']):continue
            if any(x in u for x in ['/sites/default/files/','150.wpi.edu/files/','gensler.com/uploads/image/','athletics.wpi.edu/images/','stantec.com/content/dam/']):urls.append(u)
        return url,urls,None
    except Exception as e:return url,[],str(e)

page_rows=[]
for url,urls,error in cf.ThreadPoolExecutor(8).map(page,sorted(pages)):
    for u in urls:add(u,url)
    page_rows.append(dict(url=url,imagesFound=len(urls),error=error))
print('Discovered',len(sources),'image URLs from',len(pages),'source pages',flush=True)

def download(item):
    url,contexts=item;key=hashlib.sha256(url.encode()).hexdigest()[:16]
    ext=pathlib.Path(urllib.parse.urlsplit(url).path).suffix.lower()
    p=OUT/'photos'/(key+ext);row=dict(url=url,contexts=sorted(contexts),file=str(p.relative_to(ROOT)))
    try:
        fetch(url,p)
        with Image.open(p) as im:im.verify()
        with Image.open(p) as im:row.update(width=im.width,height=im.height)
        if row['width']<180 or row['height']<100:
            row['status']='excluded-small';return row
        row.update(status='downloaded',bytes=p.stat().st_size,sha256=hashlib.sha256(p.read_bytes()).hexdigest())
    except Exception as e:row.update(status='failed',error=str(e))
    return row
rows=list(cf.ThreadPoolExecutor(8).map(download,sorted(sources.items())))
unique={r['sha256'] for r in rows if r['status']=='downloaded'}
manifest=dict(scope='WPI main-campus architectural reference library; photos are reference-only and retain source rights',
 collectionDate='2026-12-02',downloadedFiles=sum(r['status']=='downloaded' for r in rows),uniqueImageHashes=len(unique),
 sourcePages=page_rows,images=rows)
(OUT/'photo-manifest.json').write_text(json.dumps(manifest,indent=2))
print('Saved',manifest['downloadedFiles'],'decoded photos;',len(unique),'unique images; failures:',sum(r['status']=='failed' for r in rows),flush=True)
