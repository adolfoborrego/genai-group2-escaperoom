"""Visual QA playthrough for AI Containment.

Runs the whole game at several viewports and checks: no page scroll, panels inside
the viewport, no overlaps between toasts, panels, hotspot markers and labels,
hotspot alignment against the rendered artwork, music track per game state, and
console errors. Screenshots go to the output folder.

Usage (backend in mock mode on :8000, `npm run dev` on :5173):
    pip install playwright && python -m playwright install chromium
    python frontend/qa/visual_qa.py <output-folder>
Set CHROMIUM_PATH to use a specific browser binary.

Hotspot coordinates in ART must match frontend/src/rooms/roomLayouts.ts.
"""
import os, sys
from playwright.sync_api import sync_playwright

OUT = sys.argv[1] if len(sys.argv) > 1 else 'qa-screenshots'
os.makedirs(OUT, exist_ok=True)
BASE = os.environ.get('GAME_URL', 'http://127.0.0.1:5173/')
SIZES = [(1920,1080),(1440,900),(1366,768),(1280,720),(1024,700),(600,800)]
ART = {
 'room_01': (1920,1072,{'r1_camera':(885,158),'r1_shift_board':(1185,297),'r1_drawer':(565,470),'r1_terminal':(695,485),'r1_door':(945,585)}),
 'room_02': (1920,1072,{'r2_diagnostic':(920,515),'r2_relay_panel':(577,598),'r2_manual':(1308,530),'r2_cabinet':(565,752),'r2_core_door':(1762,610)}),
 'room_03': (1600,893,{'r3_core_screen':(800,488),'r3_emergency_terminal':(800,622),'r3_manufacturer_plate':(497,575),'r3_shutdown_port':(1280,692),'r3_exit':(800,810)}),
}
CHECK = """
() => {
  const de = document.documentElement
  const vw = innerWidth, vh = innerHeight
  const r = s => { const e = document.querySelector(s); if (!e || e.closest('[hidden]')) return null; const b = e.getBoundingClientRect(); return {x:b.x,y:b.y,w:b.width,h:b.height,r:b.right,b:b.bottom} }
  const boxes = {hud:r('.hud'), stage:r('.stage'), frame:r('.scene-frame'), context:r('.context-bar'), inventory:r('.inventory'), comms:r('.comms'), toaster:r('.toast-list'), modal:r('.modal')}
  const out = []
  for (const [k,b] of Object.entries(boxes)) if (b && (b.x < -0.5 || b.y < -0.5 || b.r > vw+0.5 || b.b > vh+0.5)) out.push(k)
  const img = document.querySelector('.scene-background')
  const ib = img ? img.getBoundingClientRect() : null
  const hs = [...document.querySelectorAll('[data-hotspot]')].map(e => { const m = e.querySelector('.hotspot-marker').getBoundingClientRect(); const l = e.querySelector('.hotspot-label').getBoundingClientRect(); const f = document.querySelector('.scene-frame').getBoundingClientRect(); return {id:e.dataset.hotspot, marker:{x:m.x,y:m.y,r:m.right,b:m.bottom}, cx:m.x+m.width/2, cy:m.y+m.height/2, label:{x:l.x,y:l.y,r:l.right,b:l.bottom,visible:l.width>0}, frame:{x:f.x,y:f.y,r:f.right,b:f.bottom}} })
  return {scroll:{sh:de.scrollHeight, sw:de.scrollWidth, bh:document.body.scrollHeight, vw, vh}, outside:out, boxes, img: ib && {x:ib.x,y:ib.y,w:ib.width,h:ib.height, natural: img.naturalWidth}, hotspots:hs,
          audio: window.__aiContainmentAudio ? window.__aiContainmentAudio.getSnapshot() : null}
}
"""
def overlap(a,b):
    return a and b and not (a['r']<=b['x'] or b['r']<=a['x'] or a['b']<=b['y'] or b['b']<=a['y'])

problems = []
drift = []
def check(pg, tag, room=None):
    m = pg.evaluate(CHECK)
    s = m['scroll']
    if s['sh'] > s['vh'] or s['sw'] > s['vw'] or s['bh'] > s['vh']: problems.append(f'{tag}: page scroll {s}')
    if m['outside']: problems.append(f'{tag}: outside viewport {m["outside"]}')
    b = m['boxes']
    for x,y in [('toaster','inventory')] + ([('toaster','comms')] if s['vw'] > 600 else []) + [('context','inventory'),('stage','inventory'),('hud','stage')]:
        if overlap(b.get(x),b.get(y)): problems.append(f'{tag}: {x} overlaps {y}')
    if room and m['img']:
        W,H,pts = ART[room]; im = m['img']; worst = 0
        for h in m['hotspots']:
            if h['id'] not in pts: continue
            ex = im['x'] + pts[h['id']][0]/W*im['w']; ey = im['y'] + pts[h['id']][1]/H*im['h']
            d = ((ex-h['cx'])**2 + (ey-h['cy'])**2) ** .5; worst = max(worst, d)
            L = h['label']; F = h['frame']
            if L['visible'] and (L['x'] < F['x']-1 or L['r'] > F['r']+1 or L['y'] < F['y']-1 or L['b'] > F['b']+1): problems.append(f'{tag}: label {h["id"]} clipped by frame')
        for h in m['hotspots']:
            if overlap(b.get('toaster'), h['marker']): problems.append(f'{tag}: toast covers hotspot {h["id"]}')
        drift.append((tag, round(worst,2)))
        if worst > 1.5: problems.append(f'{tag}: hotspot misaligned by {worst:.1f}px')
        labels = [h for h in m['hotspots'] if h['label']['visible']]
        for i in range(len(labels)):
            for j in range(i+1,len(labels)):
                if overlap(labels[i]['label'], labels[j]['label']): problems.append(f'{tag}: labels {labels[i]["id"]}/{labels[j]["id"]} overlap')
    return m

def hs(pg, hid): pg.click(f'[data-hotspot="{hid}"]')
def act(pg, name): pg.click(f'.action-buttons button:has-text("{name}")')
def wait_idle(pg): pg.wait_for_timeout(450)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None, args=['--autoplay-policy=user-gesture-required'])
    for (w,h) in SIZES:
        tag = f'{w}x{h}'
        ctx = b.new_context(viewport={'width':w,'height':h})
        pg = ctx.new_page(); errors = []
        pg.on('console', lambda msg: errors.append(msg.text) if msg.type in ('error',) else None)
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.goto(BASE)
        pg.wait_for_selector('.title-screen'); check(pg, tag+' title')
        pg.screenshot(path=f'{OUT}/{tag}-00-title.png')
        pg.click('.title-start'); pg.wait_for_selector('.game-shell'); pg.wait_for_timeout(700)
        check(pg, tag+' room1-entry', 'room_01'); pg.screenshot(path=f'{OUT}/{tag}-01-room1-cinematic.png')
        pg.wait_for_timeout(3000)
        m = check(pg, tag+' room1', 'room_01'); pg.screenshot(path=f'{OUT}/{tag}-02-room1.png')
        # Room 1
        hs(pg,'r1_shift_board'); wait_idle(pg)
        hs(pg,'r1_terminal'); wait_idle(pg)  # locked -> warning toast
        hs(pg,'r1_drawer'); wait_idle(pg); act(pg,'Collect'); wait_idle(pg)
        check(pg, tag+' room1-toasts', 'room_01'); pg.screenshot(path=f'{OUT}/{tag}-03-room1-toasts.png')
        hs(pg,'r1_terminal'); pg.wait_for_selector('.puzzle-modal')
        pg.fill('#puzzle-answer','1111'); pg.click('.puzzle-modal button[type=submit]'); wait_idle(pg)
        check(pg, tag+' puzzle-wrong'); pg.screenshot(path=f'{OUT}/{tag}-04-puzzle-wrong.png')
        pg.fill('#puzzle-answer','4729'); pg.click('.puzzle-modal button[type=submit]'); wait_idle(pg)
        pg.click('.journal-button'); pg.wait_for_selector('.document-modal'); check(pg, tag+' journal'); pg.screenshot(path=f'{OUT}/{tag}-05-journal.png'); pg.keyboard.press('Escape')
        hs(pg,'r1_door'); pg.wait_for_function("document.querySelector('.game-shell').dataset.room==='room_02'"); pg.wait_for_timeout(3400)
        m = check(pg, tag+' room2', 'room_02'); pg.screenshot(path=f'{OUT}/{tag}-06-room2.png')
        a1 = m['audio']
        hs(pg,'r2_cabinet'); wait_idle(pg); act(pg,'Collect'); pg.wait_for_timeout(300)
        a2 = pg.evaluate(CHECK)['audio']
        hs(pg,'r2_relay_panel'); pg.wait_for_selector('.puzzle-modal')
        for k in 'BDAC': pg.click(f'.relay-option:has-text("{k}")')
        check(pg, tag+' relay'); pg.screenshot(path=f'{OUT}/{tag}-07-relay.png')
        pg.click('.puzzle-modal button[type=submit]'); wait_idle(pg)
        hs(pg,'r2_core_door'); pg.wait_for_function("document.querySelector('.game-shell').dataset.room==='room_03'"); pg.wait_for_timeout(3400)
        m = check(pg, tag+' room3', 'room_03'); a3 = m['audio']; pg.screenshot(path=f'{OUT}/{tag}-08-room3.png')
        # comms closed + victor toast
        if pg.is_visible('.comms'): pg.click('.hud-comms')
        pg.fill('#chat-input','x') if pg.is_visible('#chat-input') else None
        hs(pg,'r3_emergency_terminal'); pg.wait_for_selector('.puzzle-modal')
        pg.fill('#puzzle-answer','ORION-ECHO-NOVA'); pg.click('.puzzle-modal button[type=submit]'); wait_idle(pg)
        a4 = pg.evaluate(CHECK)['audio']
        check(pg, tag+' room3-solved','room_03'); pg.screenshot(path=f'{OUT}/{tag}-09-room3-commsclosed.png')
        pg.click('.hud-comms'); pg.wait_for_timeout(300)
        pg.fill('#chat-input','What is this room?'); pg.click('.send-button'); pg.wait_for_timeout(900)
        check(pg, tag+' chat','room_03'); pg.screenshot(path=f'{OUT}/{tag}-10-chat.png')
        if w <= 1100: pg.click('.channel-close')
        pg.click('.hud-button[aria-label="Settings"]'); pg.wait_for_selector('.settings-modal'); check(pg, tag+' settings'); pg.screenshot(path=f'{OUT}/{tag}-11-settings.png'); pg.keyboard.press('Escape')
        hs(pg,'r3_exit'); pg.wait_for_selector('.decision-modal'); check(pg, tag+' decision'); pg.screenshot(path=f'{OUT}/{tag}-12-decision.png')
        a5 = pg.evaluate(CHECK)['audio']
        pg.click('.choice-list li:first-child button'); pg.wait_for_timeout(300)
        if pg.is_visible('.danger-button:has-text("Confirm")'): pg.click('.danger-button:has-text("Confirm")')
        pg.wait_for_selector('.ending-screen'); pg.wait_for_timeout(600)
        check(pg, tag+' ending'); pg.screenshot(path=f'{OUT}/{tag}-13-ending.png')
        a6 = pg.evaluate(CHECK)['audio']
        print(tag, 'audio tracks:', [x and x['track'] for x in (a1,a2,a3,a4,a5,a6)], 'blocked', a1 and a1['blocked'])
        if errors: problems.append(f'{tag}: console errors {errors[:4]}')
        ctx.close()
    b.close()
print('max drift', max(d for _,d in drift), 'checks', len(drift))
print('\n'.join(problems) or 'NO PROBLEMS')
