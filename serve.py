from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from urllib.parse import urlsplit
import re, json
from live import compute


class Demo(SimpleHTTPRequestHandler):
    def parse_request(self):
        if not super().parse_request():
            return False
        host = self.headers.get("Host")
        if host not in ("localhost:8742", "127.0.0.1:8742") or self.headers.get("Origin", "http://"+host) != "http://"+host:
            self.send_error(403)
            return False
        return True

    def do_POST(self):
        if self.path != '/preview' or self.headers.get('Content-Type') != 'application/json':
            return self.send_error(404)
        try:
            length = int(self.headers['Content-Length'])
            if not 0 < length <= 150000:
                raise ValueError()
            result = json.dumps(compute(json.loads(self.rfile.read(length)))).encode()
            self.send_response(200)
            self.send_header('Content-Type','application/json')
            self.send_header('Content-Length',str(len(result)))
            self.end_headers()
            self.wfile.write(result)
        except (BrokenPipeError, ConnectionResetError):
            pass
        except (ValueError, TypeError, KeyError, OverflowError):
            self.send_error(400)

    def send_head(self):
        if not re.fullmatch(r'/(?:(?:canon|voice|snare|strings|jazz)\.flac|index\.html|repeat\.js|pro\.js|quick\.js|floor\.js|studio\.js|first\.js|ja\.js|editor\.js|spatial\.js|design\.js|listening\.js|scene\.js|three\.min\.js|favicon\.(?:ico|svg)|apple-touch-icon\.png|output/(?:dry-(?:guitar|clap)\.f32|map\.json|(?:guitar|clap|ir)\d+\.wav))?', urlsplit(self.path).path):
            self.send_error(404)
            return
        return super().send_head()

    def end_headers(self):
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Cross-Origin-Resource-Policy','same-origin')
        super().end_headers()


ThreadingHTTPServer(('127.0.0.1',8742),Demo).serve_forever()
