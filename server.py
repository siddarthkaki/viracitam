#!/usr/bin/env python3
"""
Viracitam (विरचितम्) — Lightweight Local Static Server (Zero Dependencies)
Serves the 100% client-side Sanskrit & Telugu composition studio locally.
"""

import os
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT_DIR = os.path.dirname(os.path.abspath(__file__))


class StaticNoCacheHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT_DIR, **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, must-revalidate")
        super().end_headers()

    def log_message(self, format, *args):
        sys.stdout.write("[Viracitam] " + (format % args) + "\n")
        sys.stdout.flush()


def main():
    port = int(os.environ.get("PORT", "8080"))
    host = os.environ.get("HOST", "127.0.0.1")
    server = ThreadingHTTPServer((host, port), StaticNoCacheHandler)
    print(f"[Viracitam] Serving 100% local static studio on http://{host}:{port}", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n[Viracitam] Shutting down.")
        server.server_close()


if __name__ == "__main__":
    main()
