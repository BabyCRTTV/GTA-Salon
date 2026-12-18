"""Run against a local server on port 8102. No remote painter credentials needed."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.getenv("CHROMIUM"),
                          args=["--enable-unsafe-swiftshader", "--use-angle=swiftshader", "--ignore-gpu-blocklist"])
    page = b.new_page(viewport={"width": 1050, "height": 695}, reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.set_default_timeout(45000)
    page.goto("http://localhost:8102/?station=Character")
    ev = page.evaluate
    def fitted():
        page.wait_for_selector("#liveModel")
        page.wait_for_function("!$('mirrorStatus').offsetWidth && $('liveModel')?.width>300")
        ev("new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))")
        assert ev("!!$('liveModel') && !$('mirrorStatus').offsetWidth")
        assert not errors, errors
    def image():
        fitted()
        return page.locator("#liveModel").screenshot()

    start = image()
    page.locator("#liveModel").press("ArrowRight")
    assert image() != start
    ev("resetRotation();trait(0,2);trait(1,3);go('Hair');choose(3);go('Hair','Color');choose(19)")
    assert image() != start
    ev("compareStart({})")
    fitted()
    assert ev("!!beforeEdit && beforeEdit.people[0].Color!==current().Color")
    ev("compareEnd();go('Nails','Design');choose(2);choose(15)")
    nails = image()
    ev("switchMode(true,1);go('Accessories','Bags');choose(3);go('Scene','Pose');choose(1)")
    assert image() != nails
    assert ev("!state.people[0].Bags && !!state.people[1].Bags && !state.people[1].Design")
    ev("go('Scene','Weather');choose(2)")
    page.wait_for_selector(".weatherLayer")
    ev("mirrorMode(false)")
    assert not ev("!!$('liveModel')")
    ev("mirrorMode(true)")
    fitted()
    for width, height in [(345,500),(390,844),(760,360),(1280,720)]:
        page.set_viewport_size({"width":width,"height":height})
        assert ev("""()=>{
          const items=['draw','paint','saveLook','frame','modes'].map(id=>$(id).getBoundingClientRect())
          const clear=(a,b)=>a.bottom<=b.top||a.right<=b.left||b.bottom<=a.top||b.right<=a.left
          return items.every((a,i)=>a.width&&a.height&&a.left>=0&&a.right<=innerWidth+1&&
             a.bottom<=innerHeight&&items.slice(i+1).every(b=>clear(a,b))) &&
             document.documentElement.scrollWidth<=innerWidth
        }"""), (width,height)
    ev("enterRoom()")
    page.wait_for_function("floorController && $('loading').hidden")
    ev("explore();floorController.jump('Hair')")
    page.wait_for_function("stationIndex>=0 && floorData.stations[stationIndex].id==='Hair'")
    page.keyboard.press("e")
    page.wait_for_function("station==='Hair'&&!inRoom()")
    fitted()
    assert not errors, errors
    print("3D, rotation, per-character styling, manicure, compare, weather, layout and floor visit passed")
    b.close()
