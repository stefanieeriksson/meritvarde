# tools/serve.py: builds the site and runs it locally with the same addresses as Netlify. Run: python3 tools/serve.py, then open http://localhost:8130
import http.server, os, subprocess
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); DIST = os.path.join(ROOT, 'dist')
subprocess.run(['node', os.path.join(ROOT, 'tools', 'build.js')], check=True)
MAP = dict(line.split()[:2] for line in open(os.path.join(DIST, '_redirects')))
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path):
        p = path.split('?')[0]
        return super().translate_path(MAP.get(p.rstrip('/') or '/', p))
if __name__ == '__main__':
    http.server.ThreadingHTTPServer(('127.0.0.1', 8130), lambda *a: H(*a, directory=DIST)).serve_forever()
