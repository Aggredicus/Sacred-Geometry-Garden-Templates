"""Offline browser checks for the garden, Studio and the embedded Scene Lab."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

url=Path(os.getenv('STUDIO',Path(__file__).resolve().parents[1]/'index.html')).resolve().as_uri()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None)
    errors=[]
    for w,h in [(320,640),(390,810),(740,360),(1366,850)]:
        p=browser.new_page(viewport=dict(width=w,height=h),offline=True,has_touch=True)
        p.set_default_timeout(3500)
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto(url+'#garden')
        assert p.is_visible('#templates') and not p.is_visible('#addressQuery')
        p.fill('#cropFilter','Julia')
        assert p.locator('.template:visible').count()>=2
        p.locator('.template:visible').first.click()
        p.click('[data-pane=adjust]')
        p.fill('#size','35')
        p.locator('#size').blur()
        p.click('#placeMobile')
        assert p.evaluate('project.stencils.length===1 && project.stencils[0].size===35 && previewHidden')
        p.click('#quickUndo')
        assert p.evaluate('!project.stencils.length')
        p.click('#quickRedo')
        p.click('[data-pane=layers]')
        p.click('.layer button:first-child')
        assert p.is_visible('#size')
        p.click('#placeMobile')
        assert p.evaluate('project.stencils.length===1')
        p.click('#export')
        assert p.is_enabled('[data-export=svg]') and p.is_disabled('[data-export=kml]')
        p.click('#closeExport')
        p.click('#mapMode')
        p.wait_for_selector('#map button')
        assert p.is_visible('#addressQuery')
        p.click('#designMode')
        p.click('#sceneOpen')
        f=p.frame_locator('#sceneFrame')
        for name in ['construct','research','agents','discover']:
            f.locator('[data-tab='+name+']').click()
            assert f.locator('#'+name).is_visible()
            assert f.locator('html').evaluate('el=>el.scrollWidth<=el.clientWidth+1')
        p.click('#sceneClose')
        p.click('#studioHome')
        assert p.inner_text('#stName')=='Night bloom'
        p.locator('#stCards button').nth(1).click()
        p.click('#stUndo')
        assert p.inner_text('#stName')=='Night bloom'
        p.click('#stRedo')
        assert p.inner_text('#stName')=='Porcelain lace'
        p.click('#stExpand')
        p.click('#stZoomTools button:last-child')
        assert p.inner_text('#stZoomTools button:nth-child(2)')=='150%'
        p.keyboard.press('Escape')
        assert p.is_visible('#studio') and not p.is_visible('#stZoomTools')
        if w<=900:p.click('#stMobile button:last-child')
        p.check('#stClear')
        p.select_option('#stRes','1024')
        if w<=900:p.click('#stMobile button:first-child')
        p.locator('#stCards button').nth(2).click()
        if w<=900:p.click('#stMobile button:last-child')
        assert p.is_checked('#stClear') and p.input_value('#stRes')=='1024'
        assert p.locator('#studio').evaluate('el=>el.scrollWidth<=el.clientWidth')
        p.click('#stClose')
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        print('PASS',w,h,flush=True)
        p.close()
    assert not errors,errors
    browser.close()
