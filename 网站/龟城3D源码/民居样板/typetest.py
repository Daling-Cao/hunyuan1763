import sys, asyncio, base64, json, os
from playwright.async_api import async_playwright
KEYS = sys.argv[1].split(',') if len(sys.argv) > 1 and sys.argv[1] != 'all' else None
SHOT = '--shot' in sys.argv; GLB = '--glb' in sys.argv
async def main():
  async with async_playwright() as p:
    b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg = await b.new_page(viewport={'width': 640, 'height': 420})
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    keys = KEYS
    if keys is None:
      await pg.goto('file:///root/qing/dist/浑源民居样板_院落.html?type=zhengfang'); await pg.wait_for_function('window.__ready', timeout=90000)
      keys = await pg.evaluate("[...document.querySelectorAll('#types a')].map(a => a.href.split('type=')[1])")
    for k in keys:
      errs.clear()
      await pg.goto('file:///root/qing/dist/浑源民居样板_院落.html?' + (('lay=' + k[4:]) if k.startswith('lay:') else ('type=' + k)))
      try: await pg.wait_for_function('window.__ready', timeout=90000)
      except Exception as e: print(k, 'NOT READY', errs[:3], flush=True); continue
      st = await pg.evaluate('window.__stats()'); nm = await pg.evaluate('window.__name()')
      line = f'{k} {nm} tris={st["tris"]} meshes={st["meshes"]}'
      if GLB:
        b64 = await pg.evaluate('window.__glb()'); data = base64.b64decode(b64)
        open(f'/root/qing/glb/{k.replace(":","_")}.glb', 'wb').write(data); line += f' glb={len(data)//1024}KB'
      if SHOT:
        await pg.evaluate("document.getElementById('ui').style.display='none'")
        await pg.wait_for_timeout(300); await pg.screenshot(path=f'/root/qing/shots/types/{k.replace(":","_")}.png', timeout=180000)
      print(line, ('ERR ' + ' | '.join(errs[:3])) if errs else '', flush=True)
    await b.close()
asyncio.run(main())
