#!/usr/bin/env python3
"""Screenshot di una pagina del progetto, con log di console ed errori.

Utile per verificare il rendering WebGL in automatico (Chromium headless).

    python3 tools/shot.py http://localhost:8080/lab.html /tmp/lab.png
    python3 tools/shot.py URL out.png --w 1920 --h 1080 --wait 8 --click "#enter"
"""
import argparse

from playwright.sync_api import sync_playwright

ap = argparse.ArgumentParser()
ap.add_argument('url')
ap.add_argument('out')
ap.add_argument('--w', type=int, default=1600)
ap.add_argument('--h', type=int, default=900)
ap.add_argument('--wait', type=float, default=6.0, help='secondi di attesa prima dello screenshot')
ap.add_argument('--click', action='append', default=[], help='selettore da cliccare (ripetibile)')
ap.add_argument('--key', action='append', default=[], help='tasto da premere dopo i click (ripetibile)')
ap.add_argument('--settle', type=float, default=2.5, help='attesa dopo click/tasti')
ap.add_argument('--timeout', type=float, default=120, help='secondi massimi per lo screenshot')
a = ap.parse_args()

with sync_playwright() as p:
    browser = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    page = browser.new_page(viewport={'width': a.w, 'height': a.h})
    logs = []
    page.on('console', lambda m: logs.append(f'[{m.type}] {m.text}'))
    page.on('pageerror', lambda e: logs.append(f'[pageerror] {e}'))
    page.on('response', lambda r: logs.append(f'[http {r.status}] {r.url}') if r.status >= 400 else None)
    page.goto(a.url)
    page.wait_for_timeout(a.wait * 1000)
    for selector in a.click:
        page.click(selector)
        page.wait_for_timeout(a.settle * 1000)
    for key in a.key:
        page.keyboard.press(key)
        page.wait_for_timeout(a.settle * 1000)
    try:
        page.screenshot(path=a.out, timeout=a.timeout * 1000)
        status = 'ok'
    except Exception as e:  # screenshot troppo lento: riporta comunque i log
        status = f'SCREENSHOT FALLITO: {type(e).__name__}'
    print(status)
    print('\n'.join(logs) if logs else '(nessun output in console)')
    browser.close()
