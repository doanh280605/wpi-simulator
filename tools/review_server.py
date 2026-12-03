"""Local-only visual QA: serve the app and save its own canvas comparisons."""
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path
import base64,json,os,re
ROOT=Path(__file__).resolve().parents[1]
os.chdir(ROOT)
OUT=ROOT/'labs/review-captures';OUT.mkdir(parents=True,exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):self.send_header('Cache-Control','no-store');super().end_headers()
    def do_POST(self):
        if self.path!='/review-capture':self.send_error(404);return
        n=int(self.headers.get('Content-Length','0'))
        if n>10_000_000:self.send_error(413);return
        try:
            item=json.loads(self.rfile.read(n));name=item['name']
            if not re.fullmatch(r'[a-zA-Z0-9_-]{1,80}',name):raise ValueError('Bad name')
            png=item.pop('png');data=base64.b64decode(png.split(',',1)[1]);assert data.startswith(b'\x89PNG')
            (OUT/(name+'.png')).write_bytes(data);(OUT/(name+'.json')).write_text(json.dumps(item,indent=2))
            self.send_response(200);self.end_headers();self.wfile.write(b'ok')
        except Exception as e:self.send_error(400,str(e))
if __name__=='__main__':ThreadingHTTPServer(('127.0.0.1',4173),Handler).serve_forever()
