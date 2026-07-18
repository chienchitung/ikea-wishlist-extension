#!/usr/bin/env python3
"""Capture and compose Chrome Web Store artwork from the public landing site."""

from __future__ import annotations

import base64
import shutil
import subprocess
import tempfile
from pathlib import Path

from playwright.sync_api import Browser, sync_playwright


ROOT = Path(__file__).resolve().parents[1]
OUTPUT_DIR = ROOT / "docs" / "google-web-store-assets"
SITE_URL = "https://ikea-shopping-list-helper.vercel.app/"
DEMO_VIDEO = ROOT / "docs" / "assets" / "ikea-shopping-list-helper.mp4"


def as_data_uri(path: Path) -> str:
    encoded = base64.b64encode(path.read_bytes()).decode("ascii")
    return f"data:image/png;base64,{encoded}"


def heart_mark(size: int = 36) -> str:
    icon_size = round(size * 0.52)
    return f"""
      <span class="mark" style="width:{size}px;height:{size}px">
        <svg width="{icon_size}" height="{icon_size}" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12.336 5.52C14.23 3.62 17.31 3.62 19.2 5.52c1 1 1.47 2.33 1.42 3.63-.01 3.06-2.2 5.72-4.13 7.5-1 .91-2 1.65-2.75 2.16l-1.24.83-1.24-.83c-.75-.51-1.75-1.25-2.75-2.16-1.93-1.78-4.12-4.44-4.13-7.5-.05-1.3.42-2.63 1.42-3.63 1.9-1.9 4.97-1.9 6.87 0l.34.34.33-.34z"/>
        </svg>
      </span>
    """


def render_html(browser: Browser, html: str, width: int, height: int, output: Path) -> None:
    context = browser.new_context(
        viewport={"width": width, "height": height},
        device_scale_factor=1,
        color_scheme="light",
        locale="en-US",
    )
    page = context.new_page()
    page.set_content(html, wait_until="load")
    page.evaluate("document.fonts.ready")
    page.screenshot(path=str(output))
    context.close()


def capture_landing_mockup(browser: Browser, mockup_path: Path) -> None:
    context = browser.new_context(
        viewport={"width": 1280, "height": 800},
        device_scale_factor=1,
        color_scheme="light",
        locale="en-US",
    )
    page = context.new_page()
    page.goto(SITE_URL, wait_until="networkidle", timeout=90_000)
    page.evaluate("document.fonts.ready")

    language = page.locator("#langSelect")
    if language.count():
        language.select_option("en")
        page.wait_for_timeout(300)

    page.locator(".mockup").screenshot(path=str(mockup_path))
    context.close()


def capture_actual_extension_screenshots() -> None:
    """Extract real IKEA Sweden extension and PDF frames from the demo video."""
    if shutil.which("ffmpeg") is None:
        raise RuntimeError("Missing ffmpeg. Install it before generating store assets.")
    if not DEMO_VIDEO.exists():
        raise RuntimeError(f"Missing demo video: {DEMO_VIDEO}")

    product_output = OUTPUT_DIR / "screenshot-product-page-extension-1280x800.png"
    pdf_output = OUTPUT_DIR / "screenshot-pdf-export-1280x800.png"

    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-ss",
            "10.000",
            "-i",
            str(DEMO_VIDEO),
            "-frames:v",
            "1",
            "-vf",
            "scale=1280:800:flags=lanczos",
            "-update",
            "1",
            str(product_output),
        ],
        check=True,
        cwd=ROOT,
    )
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-ss",
            "21.000",
            "-i",
            str(DEMO_VIDEO),
            "-frames:v",
            "1",
            "-vf",
            "crop=900:562:0:0,scale=1280:800:flags=lanczos",
            "-update",
            "1",
            str(pdf_output),
        ],
        check=True,
        cwd=ROOT,
    )

    # This landing-page capture was used in the first draft and is superseded
    # by the two real extension screenshots above.
    (OUTPUT_DIR / "screenshot-1280x800.png").unlink(missing_ok=True)


def small_tile_html(mockup_uri: str) -> str:
    return f"""<!doctype html>
<html><head><meta charset="utf-8"><style>
* {{ box-sizing:border-box; }}
html,body {{ width:440px;height:280px;margin:0;overflow:hidden; }}
body {{ font-family:Inter,"Noto Sans",Arial,sans-serif;background:linear-gradient(135deg,#003e72 0%,#0058a3 60%,#0878bd 100%);color:#fff; }}
.tile {{ position:relative;width:100%;height:100%;padding:25px 27px;overflow:hidden; }}
.glow {{ position:absolute;width:260px;height:260px;border-radius:50%;background:#ffdb00;opacity:.12;right:-72px;top:-96px; }}
.brand {{ position:relative;z-index:2;display:flex;align-items:center;gap:10px;font-size:13px;font-weight:800;letter-spacing:.01em; }}
.mark {{ border-radius:999px;background:#ffdb00;display:flex;align-items:center;justify-content:center;flex:none; }}
.mark svg {{ fill:#0058a3; }}
h1 {{ position:relative;z-index:2;width:230px;margin:39px 0 0;font-size:25.5px;line-height:1.08;letter-spacing:-.025em; }}
h1 span {{ display:block;white-space:nowrap; }}
.badge {{ position:absolute;z-index:3;left:27px;bottom:23px;padding:7px 11px;border-radius:999px;background:#ffdb00;color:#003e72;font-size:11px;font-weight:800; }}
.panel {{ position:absolute;z-index:1;width:250px;right:-64px;top:60px;border-radius:14px;box-shadow:0 20px 45px rgba(0,25,55,.36);transform:rotate(-1.5deg); }}
</style></head><body><div class="tile">
  <div class="glow"></div>
  <div class="brand">{heart_mark(32)}<span>IKEA Shopping List Helper</span></div>
  <h1><span>Your shopping list,</span><span>without the login.</span></h1>
  <div class="badge">UNOFFICIAL • FREE</div>
  <img class="panel" src="{mockup_uri}" alt="">
</div></body></html>"""


def marquee_tile_html(mockup_uri: str) -> str:
    return f"""<!doctype html>
<html><head><meta charset="utf-8"><style>
* {{ box-sizing:border-box; }}
html,body {{ width:1400px;height:560px;margin:0;overflow:hidden; }}
body {{ font-family:Inter,"Noto Sans",Arial,sans-serif;background:#f7f8fa;color:#111; }}
.tile {{ position:relative;width:100%;height:100%;overflow:hidden;background:linear-gradient(112deg,#fff 0%,#f7f8fa 56%,#eaf3fb 100%); }}
.blue-shape {{ position:absolute;right:-180px;top:-260px;width:820px;height:820px;border-radius:50%;background:#0058a3; }}
.yellow-shape {{ position:absolute;right:515px;bottom:-128px;width:260px;height:260px;border-radius:50%;background:#ffdb00;opacity:.9; }}
.copy {{ position:absolute;left:76px;top:58px;width:640px;z-index:3; }}
.brand {{ display:flex;align-items:center;gap:13px;font-size:18px;font-weight:800; }}
.mark {{ border-radius:999px;background:#0058a3;display:flex;align-items:center;justify-content:center;flex:none; }}
.mark svg {{ fill:#ffdb00; }}
.eyebrow {{ display:inline-flex;margin-top:54px;padding:9px 14px;border-radius:999px;background:#e3eff9;color:#0058a3;font-size:14px;font-weight:800; }}
h1 {{ margin:20px 0 18px;font-size:50px;line-height:1.04;letter-spacing:-.035em; }}
h1 span {{ display:block;white-space:nowrap; }}
.lead {{ margin:0;color:#484848;font-size:21px;line-height:1.45;max-width:570px; }}
.features {{ display:flex;gap:12px;margin-top:32px; }}
.feature {{ padding:10px 15px;border-radius:999px;background:#fff;box-shadow:0 2px 10px rgba(17,17,17,.08);font-size:14px;font-weight:750; }}
.panel-wrap {{ position:absolute;z-index:3;right:64px;top:50px;width:590px;border-radius:22px;padding:14px;background:rgba(255,255,255,.94);box-shadow:0 28px 70px rgba(0,35,70,.28);transform:rotate(-1deg); }}
.panel-wrap::before {{ content:"";display:block;height:20px;border-radius:12px 12px 0 0;background:linear-gradient(90deg,#ffdb00 0 30%,#0058a3 30% 100%);margin-bottom:10px; }}
.panel {{ width:100%;border-radius:13px;display:block; }}
.unofficial {{ position:absolute;right:78px;bottom:28px;z-index:4;color:#fff;font-size:12px;font-weight:700;letter-spacing:.02em; }}
</style></head><body><div class="tile">
  <div class="blue-shape"></div><div class="yellow-shape"></div>
  <div class="copy">
    <div class="brand">{heart_mark(42)}<span>IKEA Shopping List Helper</span></div>
    <div class="eyebrow">UNOFFICIAL CHROME EXTENSION</div>
    <h1><span>Your IKEA shopping list,</span><span>without the login.</span></h1>
    <p class="lead">Save products across IKEA sites, organize every room, and export your list in one click.</p>
    <div class="features"><span class="feature">No login</span><span class="feature">Automatic totals</span><span class="feature">PDF export</span></div>
  </div>
  <div class="panel-wrap"><img class="panel" src="{mockup_uri}" alt=""></div>
  <div class="unofficial">Free • Private • Stored in your browser</div>
</div></body></html>"""


def marquee_1280x800_html(mockup_uri: str) -> str:
    return f"""<!doctype html>
<html><head><meta charset="utf-8"><style>
* {{ box-sizing:border-box; }}
html,body {{ width:1280px;height:800px;margin:0;overflow:hidden; }}
body {{ font-family:Inter,"Noto Sans",Arial,sans-serif;background:#f7f8fa;color:#111; }}
.tile {{ position:relative;width:100%;height:100%;overflow:hidden;background:linear-gradient(122deg,#fff 0%,#f7f8fa 54%,#eaf3fb 100%); }}
.blue-shape {{ position:absolute;right:-235px;top:62px;width:850px;height:850px;border-radius:50%;background:#0058a3; }}
.yellow-shape {{ position:absolute;right:505px;bottom:-175px;width:310px;height:310px;border-radius:50%;background:#ffdb00;opacity:.94; }}
.copy {{ position:absolute;left:70px;top:62px;width:570px;z-index:3; }}
.brand {{ display:flex;align-items:center;gap:13px;font-size:19px;font-weight:800; }}
.mark {{ border-radius:999px;background:#0058a3;display:flex;align-items:center;justify-content:center;flex:none; }}
.mark svg {{ fill:#ffdb00; }}
.eyebrow {{ display:inline-flex;margin-top:104px;padding:10px 15px;border-radius:999px;background:#e3eff9;color:#0058a3;font-size:14px;font-weight:800; }}
h1 {{ margin:22px 0 21px;font-size:48px;line-height:1.05;letter-spacing:-.035em; }}
h1 span {{ display:block;white-space:nowrap; }}
.lead {{ margin:0;color:#484848;font-size:21px;line-height:1.48;max-width:535px; }}
.features {{ display:flex;flex-wrap:wrap;gap:12px;margin-top:36px;width:530px; }}
.feature {{ padding:11px 16px;border-radius:999px;background:#fff;box-shadow:0 2px 10px rgba(17,17,17,.08);font-size:14px;font-weight:750; }}
.panel-wrap {{ position:absolute;z-index:3;right:48px;top:164px;width:562px;border-radius:22px;padding:14px;background:rgba(255,255,255,.96);box-shadow:0 28px 70px rgba(0,35,70,.3);transform:rotate(-1deg); }}
.panel-wrap::before {{ content:"";display:block;height:20px;border-radius:12px 12px 0 0;background:linear-gradient(90deg,#ffdb00 0 30%,#0058a3 30% 100%);margin-bottom:10px; }}
.panel {{ width:100%;border-radius:13px;display:block; }}
.unofficial {{ position:absolute;right:60px;bottom:43px;z-index:4;color:#fff;font-size:13px;font-weight:700;letter-spacing:.02em; }}
</style></head><body><div class="tile">
  <div class="blue-shape"></div><div class="yellow-shape"></div>
  <div class="copy">
    <div class="brand">{heart_mark(44)}<span>IKEA Shopping List Helper</span></div>
    <div class="eyebrow">UNOFFICIAL CHROME EXTENSION</div>
    <h1><span>Your IKEA shopping list,</span><span>without the login.</span></h1>
    <p class="lead">Save products across IKEA sites, organize every room, and export your list in one click.</p>
    <div class="features"><span class="feature">No login</span><span class="feature">Automatic totals</span><span class="feature">PDF export</span></div>
  </div>
  <div class="panel-wrap"><img class="panel" src="{mockup_uri}" alt=""></div>
  <div class="unofficial">Free • Private • Stored in your browser</div>
</div></body></html>"""


def main() -> None:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    capture_actual_extension_screenshots()
    with tempfile.TemporaryDirectory(prefix="ikea-web-store-assets-") as temp:
        mockup_path = Path(temp) / "landing-page-mockup.png"
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(headless=True)
            capture_landing_mockup(browser, mockup_path)
            mockup_uri = as_data_uri(mockup_path)
            render_html(
                browser,
                small_tile_html(mockup_uri),
                440,
                280,
                OUTPUT_DIR / "promo-small-440x280.png",
            )
            render_html(
                browser,
                marquee_tile_html(mockup_uri),
                1400,
                560,
                OUTPUT_DIR / "promo-marquee-1400x560.png",
            )
            render_html(
                browser,
                marquee_1280x800_html(mockup_uri),
                1280,
                800,
                OUTPUT_DIR / "promo-marquee-1280x800.png",
            )
            browser.close()

    print("Chrome Web Store assets created:")
    for path in sorted(OUTPUT_DIR.glob("*.png")):
        print(f"- {path.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
