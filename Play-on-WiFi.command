#!/bin/zsh
cd -- "${0:A:h}" || exit 1
python3 - <<'PY'
import http.server
import pathlib
import subprocess
from urllib.parse import urlsplit

page = pathlib.Path('index.html').read_bytes()
class Game(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        if urlsplit(self.path).path not in ('/', '/index.html'):
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.send_header('Content-Length', str(len(page)))
        self.end_headers()
        self.wfile.write(page)

server = http.server.ThreadingHTTPServer(('0.0.0.0', 0), Game)
print('Use only on trusted Wi-Fi. Connect your phone or iPad to the same network as this Mac.')
for device in ('en0', 'en1', 'en2'):
    address = subprocess.run(['/usr/sbin/ipconfig', 'getifaddr', device], capture_output=True, text=True).stdout.strip()
    if address:
        print(f'On your phone or iPad, open http://{address}:{server.server_port}/')
print(f'On this Mac, open http://localhost:{server.server_port}/\nClose this window or press Ctrl+C to stop sharing.', flush=True)
try:
    server.serve_forever()
except KeyboardInterrupt:
    pass
finally:
    server.server_close()
PY
