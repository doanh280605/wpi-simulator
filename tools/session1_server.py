"""Local browser QA only. Reproduce real HTTP-cache upgrades on one origin."""
from review_server import Handler as CaptureHandler,ROOT
import re,json,mimetypes
class Handler(CaptureHandler):
 stages={};requests=[]
 def end_headers(self):
  if '/app/data/' in self.path or '/app/assets/' in self.path or self.path.endswith('/old.js'):
   self.send_header('Cache-Control','public, max-age=86400')
  else:self.send_header('Cache-Control','no-store')
  super(CaptureHandler,self).end_headers()
 def do_POST(self):
  if self.path=='/qa-stage':
   item=json.loads(self.rfile.read(int(self.headers['Content-Length'])));self.stages[item['browser']]=item['stage'];self.send_response(200);self.end_headers();self.wfile.write(b'ok');return
  super().do_POST()
 def do_GET(self):
  match=re.fullmatch(r'/session1/([a-z-]+)/app/(.*)',self.path.split('?')[0])
  if not match:return super().do_GET()
  browser,relative=match.groups();stage=self.stages.get(browser,'old');self.requests.append(dict(browser=browser,stage=stage,path=relative))
  if relative=='requests.json':return self.reply(json.dumps([r for r in self.requests if r['browser']==browser]).encode(),'application/json')
  if relative in ['','index.html']:
   p=ROOT/('labs/session1-upgrade/old-index.html' if stage=='old' else 'dist/index.html')
  elif relative=='old.js':p=ROOT/'labs/session1-upgrade/old.js'
  elif relative in ['data/world.json','data/terrain.json']:p=ROOT/'labs/session1-upgrade'/relative.split('/')[-1]
  else:p=ROOT/'dist'/relative
  if not p.resolve().is_relative_to(ROOT) or not p.is_file():return self.send_error(404)
  self.reply(p.read_bytes(),mimetypes.guess_type(p)[0] or 'application/octet-stream')
 def reply(self,data,content_type):
  self.send_response(200);self.send_header('Content-Type',content_type);self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
