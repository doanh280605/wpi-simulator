from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import os, pathlib
os.chdir(pathlib.Path(__file__).resolve().parents[1])
class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control','no-store')
        super().end_headers()
print('Local: http://127.0.0.1:4173',flush=True)
ThreadingHTTPServer(('127.0.0.1',4173),Handler).serve_forever()
