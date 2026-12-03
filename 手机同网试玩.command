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
print('仅在信任的家庭 Wi-Fi 中使用。手机、iPad 与此电脑连接同一 Wi-Fi。')
for device in ('en0', 'en1', 'en2'):
    address = subprocess.run(['/usr/sbin/ipconfig', 'getifaddr', device], capture_output=True, text=True).stdout.strip()
    if address:
        print(f'在手机或 iPad 的浏览器打开：http://{address}:{server.server_port}/')
print(f'电脑本机：http://localhost:{server.server_port}/\n关闭窗口或按 Ctrl+C 停止共享。', flush=True)
try:
    server.serve_forever()
except KeyboardInterrupt:
    pass
finally:
    server.server_close()
PY
