#!/usr/bin/env python3
"""Avvia MoESlides in locale.

    python3 serve.py            # http://localhost:8080
    python3 serve.py 9000       # porta a scelta

I moduli ES del browser non partono da file://, quindi serve un server HTTP statico.
Nessuna dipendenza: solo la libreria standard.
"""
import http.server
import os
import socket
import socketserver
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8080


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def end_headers(self):
        # durante lo sviluppo i file cambiano spesso: niente cache
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def log_message(self, fmt, *args):
        if str(args[1] if len(args) > 1 else '') >= '400':
            super().log_message(fmt, *args)


def lan_ip():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(('10.255.255.255', 1))
        return s.getsockname()[0]
    except OSError:
        return None
    finally:
        s.close()


if __name__ == '__main__':
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.ThreadingTCPServer(('', PORT), Handler) as httpd:
        print(f'MoESlides in ascolto su http://localhost:{PORT}')
        ip = lan_ip()
        if ip:
            print(f'                  (dalla rete: http://{ip}:{PORT})')
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print('\nServer fermato.')
