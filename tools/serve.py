from http.server import ThreadingHTTPServer
from session1_server import Handler
import os, pathlib
os.chdir(pathlib.Path(__file__).resolve().parents[1])
print('Local: http://127.0.0.1:4173',flush=True)
ThreadingHTTPServer(('127.0.0.1',4173),Handler).serve_forever()
