#!/usr/bin/env python3
"""Percorso di prova del gioco, con screenshot lungo il cammino.

    python3 tools/play_test.py http://localhost:8080/index.html /tmp/shots

Simula: titolo, ingresso, dialogo con la Guida, camminata, tappa con slide e cambio
pagina, pausa, dialogo con la Guida, uscita. Per non dipendere dalla velocità dei
fotogrammi (in headless è bassa), dopo la camminata il personaggio viene teletrasportato
vicino alle interazioni. Stampa lo stato del gioco dopo ogni passo ed errori di console.
"""
import os
import sys

from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8080/index.html'
out = sys.argv[2] if len(sys.argv) > 2 else '/tmp/moe_shots'
W = int(os.environ.get('W', '960'))
H = int(os.environ.get('H', '540'))
os.makedirs(out, exist_ok=True)

STATE = "() => window.__moe?.game?.state ?? 'none'"
POSITION = "() => { const p = window.__moe.game.player.position; return [Math.round(p.x * 10) / 10, Math.round(p.z * 10) / 10]; }"

with sync_playwright() as p:
    browser = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    page = browser.new_page(viewport={'width': W, 'height': H})
    logs = []
    page.on('console', lambda m: logs.append(f'[{m.type}] {m.text}') if m.type in ('error', 'warning', 'log') else None)
    page.on('pageerror', lambda e: logs.append(f'[pageerror] {e}'))
    page.on('response', lambda r: logs.append(f'[http {r.status}] {r.url}') if r.status >= 400 else None)

    def report(name):
        info = page.evaluate("""() => { const g = window.__moe.game; const p = g.player.position;
          return `stato=${g.state} pos=(${p.x.toFixed(1)}, ${p.z.toFixed(1)}) vicino=${g.near?.kind ?? '-'} slide=${g.deck.index} viste=${[...g.visited].join(',')} risoluzione=${g.engine.ratio}`; }""")
        page.screenshot(path=os.path.join(out, name + '.png'))
        print(f'{name:16s} {info}', flush=True)

    def wait_state(target, timeout=240):
        page.wait_for_function(f"() => ({STATE}) === '{target}'", timeout=timeout * 1000)

    def tap_until(key, target, limit=30):
        for _ in range(limit * 4):
            if page.evaluate(STATE) == target:
                return
            page.keyboard.press(key)
            page.wait_for_timeout(800)
        raise RuntimeError(f'{key} non ha portato a "{target}"')

    def teleport(x, z):
        page.evaluate(f"() => {{ const g = window.__moe.game; g.player.position.set({x}, 0, {z}); g.player.velocity.set(0, 0, 0); }}")
        page.wait_for_timeout(2500)

    page.goto(url + '?quality=low')
    page.wait_for_function("() => !!window.__moe", timeout=120 * 1000)
    page.wait_for_timeout(3000)
    report('01_titolo')

    page.click('#btn-start')
    wait_state('dialogue')
    page.wait_for_timeout(2500)
    report('02_dialogo')

    tap_until('KeyE', 'play')
    page.wait_for_timeout(1500)
    report('03_gioco')

    before = page.evaluate(POSITION)
    page.keyboard.down('KeyW'); page.wait_for_timeout(3000); page.keyboard.up('KeyW')
    page.wait_for_timeout(1500)
    after = page.evaluate(POSITION)
    print('camminata: avanti di', round(after[1] - before[1], 2), 'unità (atteso > 0)', flush=True)

    teleport(5.4, -19.2)            # davanti alla prima tappa (1991)
    report('04_vicino_tappa')
    page.keyboard.press('KeyE')
    wait_state('slide')
    page.wait_for_timeout(2500)
    report('05_slide')
    page.keyboard.press('ArrowRight'); page.wait_for_timeout(1500)
    page.keyboard.press('ArrowRight'); page.wait_for_timeout(1500)
    report('06_slide_avanti')
    page.keyboard.press('Escape')
    wait_state('play')

    page.keyboard.press('Escape')
    wait_state('pause')
    page.wait_for_timeout(1200)
    report('07_pausa')
    page.keyboard.press('Escape')
    wait_state('play')

    teleport(-1.4, -22.2)           # dalla Guida
    page.keyboard.press('KeyE')
    wait_state('dialogue')
    page.wait_for_timeout(2000)
    report('08_guida')
    tap_until('KeyE', 'play')

    teleport(0.0, 33.4)             # porta in fondo
    page.keyboard.press('KeyE')
    wait_state('exit')
    page.wait_for_timeout(1200)
    report('09_uscita')
    page.click('#btn-exit-back')
    wait_state('play')

    print('\n'.join(logs) if logs else '(console pulita)')
    browser.close()
