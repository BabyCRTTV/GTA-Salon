from playwright.sync_api import sync_playwright
p=sync_playwright().start()
b=p.chromium.launch(executable_path=__import__('os').getenv('CHROMIUM'),args=['--no-sandbox'])
page=b.new_page(viewport={'width':1350,'height':860})
page.on('pageerror',lambda e:print(e))
page.goto("http://localhost:8102/?station=Character")
page.wait_for_selector('#mirror canvas',timeout=5000)
page.set_viewport_size({'width':390,'height':844})
page.set_default_timeout(4000)
page.on('dialog',lambda d:print(d.message) or d.accept('Test' if d.type=='prompt' else None))
ev=page.evaluate
print(ev("Object.values(menus).map(x=>Object.values(x).map(y=>Array.isArray(y)?y.length:Object.values(y).flat().length))"))
ev("""()=>{pinBrief(36);go('Hair');choose(3);go('Hair','Color');choose(18);customShade('#ff00aa');go('Tattoos');choose(26);go('Outfit','Main');choose(18);switchMode(true,1);go('Outfit');choose(2);go('Scene','Weather');choose(2);go('Makeup','Brows');choose(3);go('Facial hair');choose(1)}""")
ev("void saveLook()")
page.locator('#ask input').fill('Sunset')
page.locator('#ask .primary').click()
page.wait_for_function("document.querySelector('#notice').textContent.includes('saved')")
ev('paint()')
page.wait_for_selector('dialog img')
h=ev('hash(rows[0].image)')
ev('send(0)')
page.wait_for_selector('dialog h2:has-text("Lookbook Album")')
assert ev("hash(rows[0].image)")==h
ev('modal.close();paint()')
page.wait_for_selector('dialog img')
ev("send(0)")
assert ev("all('album').then(r=>r.length)") == 1
ev('void clearRun()')
page.locator('#ask .primary').click()
page.wait_for_selector('dialog .collectionBlank')
page.reload()
page.wait_for_selector('#mirror canvas')
assert ev("all('run').then(r=>r.length)") == 0
assert ev("all('album').then(r=>hash(r[0].image))")==h
assert ev("all('history').then(r=>r[0].id)")==36
assert ev("all('looks').then(r=>r[0].state.people[0].ColorHex)")=='#ff00aa'
with page.expect_download() as d: ev('backup()')
d.value.save_as('backup-test.json')
ev("tx(stores,o=>{for(let k of stores)o(k).clear()})")
ev("settings()")
page.locator('input[accept=".json"]').set_input_files('backup-test.json')
page.locator('#ask .primary').click()
for _ in range(100):
 if ev("all('album').then(r=>r.length)") == 1: break
 page.wait_for_timeout(50)
assert ev("all('album').then(r=>hash(r[0].image))")==h
print('restore, hash, history, duplicate, isolation OK')
b.close();p.stop()
