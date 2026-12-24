from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
import os,re
os.chdir('_site')
class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path!='/assets/editoriale/auguri.mp4' or 'Range' not in self.headers:
            return super().do_GET()
        data=Path('assets/editoriale/auguri.mp4').read_bytes()
        match=re.fullmatch(r'bytes=(\d+)-(\d*)',self.headers['Range'])
        if not match:return self.send_error(416)
        lo=int(match[1]); hi=min(int(match[2] or len(data)-1),len(data)-1)
        if lo>hi:return self.send_error(416)
        self.send_response(206)
        self.send_header('Content-Type','video/mp4')
        self.send_header('Content-Length',str(hi-lo+1))
        self.send_header('Content-Range',f'bytes {lo}-{hi}/{len(data)}')
        self.send_header('Accept-Ranges','bytes')
        self.end_headers()
        self.wfile.write(data[lo:hi+1])
ThreadingHTTPServer(('127.0.0.1',8883),Handler).serve_forever()
