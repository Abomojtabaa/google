"""End-to-end checks for the packaged WebView UI and actual encoded bytes.
The Android-only MediaStore bridge is replaced by a byte collector.
"""
import base64
from io import BytesIO
from pathlib import Path
import random
import shutil
from PIL import Image
from playwright.sync_api import sync_playwright

ASSETS = Path(__file__).resolve().parents[1] / 'app' / 'src' / 'main' / 'assets'
ORIGIN = 'https://appassets.androidplatform.net/'


def fixture(image, name='test.png', kind='PNG', **kw):
    stream = BytesIO()
    image.save(stream, kind, **kw)
    return {'name': name, 'mimeType': Image.MIME[kind], 'buffer': stream.getvalue()}


def load(page, images, selector='#start'):
    page.click(selector)
    with page.expect_file_chooser() as chooser:
        page.click('#content .primary')
    chooser.value.set_files(images)
    page.wait_for_selector('#preview[style]')


def save(page):
    page.evaluate("saved=[]")
    page.click('#save')
    page.wait_for_selector('#sheet')
    assert page.inner_text('#title') == 'Saved', page.inner_text('#content')
    results = []
    for name, encoded in page.evaluate("saved"):
        assert name.startswith('GPC-StoreFit-Image-Resizer_')
        data = base64.b64decode(encoded)
        image = Image.open(BytesIO(data))
        image.load()
        assert len(data) <= (1048576 if '_icon_' in name else 8000000)
        assert image.mode == ('RGBA' if '_icon_' in name else 'RGB')
        assert (image.format == 'JPEG') == name.endswith('.jpg')
        print(name.split('_')[1], image.size, image.format, image.mode, len(data))
        results.append(image)
    return results


def run(page):
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.route(ORIGIN+'**', lambda route: route.fulfill(path=ASSETS / route.request.url.split('/')[-1]))
    page.add_init_script("window.saved=[];window.Gallery={beginBatch(){saved=[];},save(n,b){saved.push([n,b]);return true;},share(){window.shared=saved.length;}}")
    page.goto(ORIGIN+'index.html')
    page.evaluate('document.fonts.ready')
    assert page.title() == 'GPC StoreFit:Image Resizer'
    assert page.locator('.wordmark').text_content() == 'GPC StoreFit:Image Resizer'
    assert page.locator('html').get_attribute('lang') == 'en'
    page.click('#settings')
    page.select_option('#themeChoice', 'dark')
    assert page.locator('html').get_attribute('data-theme') == 'dark'
    page.select_option('#themeChoice', 'light')
    page.click('#content .batch')
    assert 'Privacy policy' in page.inner_text('#content')
    page.click('#content .batch')
    assert 'سياسة الخصوصية' in page.inner_text('#content')
    page.click('#close')
    page.click('#settings')
    page.select_option('#languageChoice', 'ar')
    page.wait_for_function("document.documentElement.lang === 'ar'")
    assert page.locator('html').get_attribute('dir') == 'rtl'
    page.click('#settings')
    page.select_option('#languageChoice', 'en')
    page.wait_for_function("document.documentElement.lang === 'en'")
    page.click('#guide')
    page.click('#close')
    icon = fixture(Image.new('RGBA', (390, 390), (25, 95, 62, 188)))
    feature = fixture(Image.new('RGB', (1024, 500), '#0b2943'))
    phone = fixture(Image.new('RGB', (600, 1200), '#ff0000'))
    load(page, [icon, feature, phone])
    assert page.locator('#thumbs button').count() == 3
    assert page.is_disabled('#format')
    page.click('#thumbs button:nth-child(3)')
    page.select_option('#format', 'jpg')
    images = save(page)
    assert [i.size for i in images] == [(512, 512), (1024, 500), (1080, 1920)]
    page.click('#content .share')
    assert page.evaluate('shared') == 3
    assert images[0].getpixel((22, 32))[3] == 188
    assert images[1].getpixel((50, 10)) == (11, 41, 67)
    assert images[2].getpixel((0, 240))[1] > 250
    page.click('#close')
    page.click('#target')
    page.locator('.option').nth(1).click()
    page.click('#crop')
    page.click('#batch')
    page.click('#content .primary')
    page.click('#remove')
    assert page.evaluate('items.every(a=>a.type==="feature" && a.mode==="crop")')
    assert len(save(page)) == 2
    page.click('#content .primary')
    # Edge case: highly entropic RGBA input near the 1 MiB cap.
    noise = random.Random(7).randbytes(512*512*4)
    load(page, [fixture(Image.frombytes('RGBA', (512,512), noise))], '[data-pick=icon]')
    assert save(page)[0].size == (512,512)
    page.click('#content .primary')
    # Pan the wide red/blue source so that the right side fills a square crop.
    split = Image.new('RGB', (1024,512), '#ff0000')
    split.paste('#0000ff', (512, 0, 1024, 512))
    load(page, [fixture(split)], '[data-pick=icon]')
    page.click('#crop')
    box = page.locator('#preview').bounding_box()
    page.mouse.move(box['x']+.9*box['width'],box['y']+25)
    page.mouse.down()
    page.mouse.move(1,box['y']+25,steps=4)
    page.mouse.up()
    assert save(page)[0].getpixel((25, 250)) == (0,0,255,255)
    page.click('#content .primary')
    # Preserve the source size when valid, or enter a custom phone size.
    load(page, [phone,phone])
    page.click('#original')
    page.click('#content .primary')
    assert page.inner_text('#desc') == '600 × 1200 px'
    page.click('#target')
    page.click('#content .batch')
    page.fill('#cw', '٠٣١٩')
    page.fill('#ch', '700')
    assert page.is_disabled('#content .primary')
    page.fill('#cw', '1000')
    page.fill('#ch', '2301')
    assert page.is_disabled('#content .primary')
    page.fill('#ch', '2300')
    assert page.is_enabled('#content .primary')
    page.fill('#cw', '١٠٨٠')
    page.fill('#ch', '٢٤٠٠')
    page.click('#content .primary')
    page.click('#batch')
    page.click('#content .primary')
    assert [im.size for im in save(page)] == [(1080,2400),(1080,2400)]
    page.click('#content .primary')
    # EXIF rotation should change which phone orientation is proposed.
    exif = Image.Exif()
    exif[274] = 6
    rotated = fixture(split,'rotated.jpg','JPEG',exif=exif)
    load(page, [rotated] * 9)
    assert page.locator('#thumbs button').count() == 8
    assert page.inner_text('#desc') == '1080 × 1920 px'
    assert page.is_disabled('#add')
    for width in (320, 360, 412, 800):
        page.set_viewport_size(dict(width=width, height=720))
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    # Simulate MediaStore failure and verify editor can recover.
    page.evaluate('Gallery.save=()=>false')
    page.click('#save')
    page.wait_for_selector('#sheet')
    assert page.inner_text('#title') == 'Save results'
    assert page.locator('.file').count() == 0
    page.click('#close')
    page.click('#back')
    page.click('#content .primary')
    assert page.is_visible('#home')
    assert not errors, errors
    print('All checks passed')


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
        run(browser.new_page(viewport={'width':390,'height':844}, is_mobile=True))
        browser.close()
