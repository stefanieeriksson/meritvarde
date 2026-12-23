# tools/serve.py: runs the site locally with the same addresses as Netlify (/fragor, /design). Run: python3 tools/serve.py, then open http://localhost:8130
import http.server, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path):
        p = path.split('?')[0]
        if p == '/en' or p.startswith('/en/') or p.rstrip('/') in ('/design', '/truten', '/sa-raknas-det', '/meritpoang', '/fragor'): p = '/index.html'
        return super().translate_path(p)
if __name__ == '__main__':
    http.server.ThreadingHTTPServer(('127.0.0.1', 8130), lambda *a: H(*a, directory=ROOT)).serve_forever()
