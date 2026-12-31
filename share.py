"""Serve only the selected gift on a private Wi-Fi address until stopped."""
import ipaddress
import json
import re
import secrets
import subprocess
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlencode
import webbrowser

ROOT = Path(__file__).resolve().parent


def wifi_ip():
    for interface in ['en0','en1']:
        result = subprocess.run(['/usr/sbin/ipconfig','getifaddr',interface],
                                capture_output=True,text=True)
        if result.returncode or not result.stdout.strip():
            continue
        addr = ipaddress.IPv4Address(result.stdout.strip())
        if any(addr in ipaddress.ip_network(r) for r in ('192.168.0.0/16','10.0.0.0/8','172.16.0.0/12')):
            return str(addr)
    sys.exit('Connect your Mac to private Wi-Fi and open Share.command again.')


def gift_handler(data,route):
    class Gift(BaseHTTPRequestHandler):
        def do_GET(self):
            if self.path != route:
                self.send_error(404)
                return
            self.send_response(200)
            self.send_header('Content-Type','text/html; charset=utf-8')
            self.send_header('Content-Length',str(len(data)))
            self.send_header('Cache-Control','private, no-store')
            self.send_header('Referrer-Policy','no-referrer')
            self.send_header('X-Robots-Tag','noindex, nofollow')
            self.end_headers()
            self.wfile.write(data)

        def log_message(self,*_args):
            pass
    return Gift


def main():
    file = ROOT/'gift.html'
    if not file.exists():
        file = ROOT/'index.html'
    data = file.read_bytes()
    settings = re.search(rb'<script type="application/json" id="settings">(.*?)</script>', data, re.S)
    if not settings:
        sys.exit('The gift file is missing its settings. Please export it again.')
    name = json.loads(settings[1])['recipient']
    address = wifi_ip()
    route = '/' + secrets.token_urlsafe(20)
    with ThreadingHTTPServer((address,0),gift_handler(data,route)) as server:
        url = f'http://{address}:{server.server_port}{route}'
        qr = (ROOT/'QR.html').as_uri() + '#' + urlencode({'gift':url,'name':name})
        print(f'Sharing {file.name} on this Wi-Fi. Anyone with this link on your network can see the gift.')
        print(url)
        print('Leave this window open. Press Control-C to stop sharing. The QR expires when this stops.')
        webbrowser.open(qr)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print('Sharing stopped.')


if __name__=='__main__':
    main()
