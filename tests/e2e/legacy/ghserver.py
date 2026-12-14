# Serves a folder like GitHub Pages does: browsers may keep files for 10 minutes.
import http.server, functools, sys
class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'max-age=600'); super().end_headers()
    def log_message(self, *a): pass
http.server.ThreadingHTTPServer(('127.0.0.1', 8777), functools.partial(H, directory=sys.argv[1])).serve_forever()
