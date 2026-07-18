#!/usr/bin/env python3
"""Record the IKEA Shopping List Helper demo on IKEA Sweden in English.

Outputs:
  docs/assets/ikea-shopping-list-helper.mp4
  docs/assets/ikea-shopping-list-helper.gif
  docs/assets/ikea-shopping-list-helper-poster.png

The recorder follows the RoomList demo workflow: it loads a temporary copy of
the unpacked extension, records the product page and printable list in separate
tabs, then joins them with ffmpeg. Production extension files are not modified
during capture.
"""

from __future__ import annotations

import json
import shutil
import subprocess
import tempfile
import time
from pathlib import Path

from playwright.sync_api import Locator, Page, sync_playwright


ROOT = Path(__file__).resolve().parents[1]
ASSETS_DIR = ROOT / "docs" / "assets"
SITE_URL = "https://www.ikea.com/se/en/"
PRODUCT_URL = "https://www.ikea.com/se/en/p/billy-bookcase-white-00263850/"
VIEWPORT = {"width": 1440, "height": 900}
TRANSITION_SECONDS = 0.4


def run(command: list[str]) -> None:
    subprocess.run(command, check=True, cwd=ROOT)


def require_command(name: str) -> None:
    if shutil.which(name) is None:
        raise RuntimeError(f"Missing {name}. Install it before recording the demo.")


def media_duration(path: Path) -> float:
    result = subprocess.run(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "json",
            str(path),
        ],
        check=True,
        capture_output=True,
        text=True,
    )
    return float(json.loads(result.stdout)["format"]["duration"])


def make_recording_extension(destination: Path) -> Path:
    """Copy the extension and replace print() only in the temporary copy."""
    extension_dir = destination / "extension"
    shutil.copytree(
        ROOT,
        extension_dir,
        ignore=shutil.ignore_patterns(".git", ".DS_Store", "docs", "scripts"),
    )

    panel_path = extension_dir / "content" / "panel.js"
    panel_source = panel_path.read_text(encoding="utf-8")
    print_call = "        w.print();"
    if panel_source.count(print_call) != 1:
        raise RuntimeError(
            "Could not find the single w.print() call; update the recording hook."
        )

    recording_note = """        const note = w.document.createElement(\"div\");
        note.textContent = \"Choose Save as PDF in Chrome to finish exporting\";
        Object.assign(note.style, {
          position: \"fixed\", left: \"50%\", bottom: \"30px\", transform: \"translateX(-50%)\",
          zIndex: \"2147483647\", padding: \"13px 22px\", borderRadius: \"999px\",
          background: \"rgba(17,17,17,.9)\", color: \"#fff\", font: \"600 17px/1.35 system-ui\",
          boxShadow: \"0 8px 28px rgba(0,0,0,.28)\"
        });
        w.document.body.appendChild(note);"""
    panel_path.write_text(
        panel_source.replace(print_call, recording_note), encoding="utf-8"
    )
    return extension_dir


def pause(page: Page, milliseconds: int = 900) -> None:
    page.wait_for_timeout(milliseconds)


def caption(page: Page, text: str) -> None:
    page.evaluate(
        """text => {
          let el = document.getElementById('__demo_caption__');
          if (!el) {
            el = document.createElement('div');
            el.id = '__demo_caption__';
            Object.assign(el.style, {
              position:'fixed', left:'50%', bottom:'28px', transform:'translate(-50%, 8px)',
              opacity:'0', zIndex:'2147483647', padding:'12px 21px', borderRadius:'999px',
              background:'rgba(17,17,17,.88)', color:'#fff', font:'600 17px/1.35 system-ui',
              boxShadow:'0 8px 28px rgba(0,0,0,.3)', pointerEvents:'none',
              transition:'opacity .25s ease, transform .25s ease', whiteSpace:'nowrap'
            });
            document.documentElement.appendChild(el);
            requestAnimationFrame(() => {
              el.style.opacity = '1';
              el.style.transform = 'translate(-50%, 0)';
            });
          }
          el.textContent = text;
        }""",
        text,
    )


def smooth_click(page: Page, locator: Locator) -> None:
    locator.scroll_into_view_if_needed()
    box = locator.bounding_box()
    if box:
        page.mouse.move(
            box["x"] + box["width"] / 2,
            box["y"] + box["height"] / 2,
            steps=28,
        )
        pause(page, 350)
    locator.click(force=True)


def dismiss_site_overlays(page: Page) -> None:
    """Dismiss common IKEA cookie, market and campaign overlays if present."""
    selectors = (
        "#onetrust-accept-btn-handler",
        "button[aria-label='Close']",
        "button[aria-label='Close modal']",
        "button[data-testid='close-button']",
    )
    for selector in selectors:
        try:
            page.locator(selector).first.click(timeout=900)
        except Exception:
            pass

    for label in (
        "Accept all cookies",
        "Accept all",
        "Continue to IKEA Sweden",
        "No thanks",
        "Not now",
        "Close",
    ):
        try:
            page.get_by_text(label, exact=True).first.click(timeout=700)
        except Exception:
            pass


def set_extension_language_to_english(page: Page) -> None:
    """Explicitly save English in extension settings before the final take."""
    host = "#__ikea_wishlist_host__"
    smooth_click(page, page.locator(f"{host} #tab"))
    pause(page, 450)
    smooth_click(page, page.locator(f"{host} #btnSettings"))
    locale_select = page.locator(f"{host} #settingsLocale")
    locale_select.wait_for(state="visible", timeout=10_000)
    locale_select.select_option("en")
    pause(page, 350)
    smooth_click(page, page.locator(f"{host} #btnSaveSettings"))
    pause(page, 900)
    smooth_click(page, page.locator(f"{host} #btnClose"))
    pause(page, 700)


def record(extension_dir: Path, work_dir: Path) -> tuple[Path, Path, float]:
    """Record adding a Swedish product, opening the list, and PDF export."""
    profile_dir = work_dir / "chrome-profile"
    video_dir = work_dir / "video"
    video_dir.mkdir()

    with sync_playwright() as playwright:
        context = playwright.chromium.launch_persistent_context(
            str(profile_dir),
            headless=False,
            viewport=VIEWPORT,
            record_video_dir=str(video_dir),
            record_video_size=VIEWPORT,
            args=[
                f"--disable-extensions-except={extension_dir}",
                f"--load-extension={extension_dir}",
                "--no-first-run",
            ],
        )
        recording_started = time.monotonic()
        page = context.pages[0] if context.pages else context.new_page()

        # Visit the requested site root first, then use a stable product URL on
        # the same IKEA Sweden English site for the actual demo.
        page.goto(SITE_URL, wait_until="domcontentloaded", timeout=90_000)
        pause(page, 2_000)
        dismiss_site_overlays(page)
        page.goto(PRODUCT_URL, wait_until="domcontentloaded", timeout=90_000)
        page.wait_for_selector("#__ikea_wishlist_host__", state="attached", timeout=30_000)
        pause(page, 6_500)
        dismiss_site_overlays(page)

        page.locator("#__ikea_wishlist_host__ #tab").wait_for(
            state="visible", timeout=30_000
        )
        set_extension_language_to_english(page)

        quick_add = page.locator("#__ikea_wishlist_host__ #plannerQuickAdd")
        quick_add.wait_for(state="visible", timeout=30_000)
        trim_start = max(0.0, time.monotonic() - recording_started - 0.35)

        caption(page, "Save IKEA products without signing in")
        pause(page, 1_250)

        caption(page, "1. Add this product to your shopping list")
        smooth_click(page, quick_add)
        modal = page.locator("#__ikea_wishlist_host__ #plannerAddScrim")
        modal.wait_for(state="visible", timeout=10_000)
        pause(page, 850)

        caption(page, "2. Review the details and choose a room")
        page.locator("#__ikea_wishlist_host__ #plannerAddRoom").select_option(
            label="Living room"
        )
        pause(page, 900)
        smooth_click(
            page, page.locator("#__ikea_wishlist_host__ #btnConfirmPlannerAdd")
        )
        pause(page, 1_350)

        caption(page, "3. Open your organized shopping list")
        smooth_click(page, page.locator("#__ikea_wishlist_host__ #tab"))
        pause(page, 2_000)

        caption(page, "Prices and room totals are calculated automatically")
        pause(page, 2_200)

        caption(page, "4. Export the list as a PDF")
        pdf_button = page.locator("#__ikea_wishlist_host__ #btnPdf")
        pdf_button.scroll_into_view_if_needed()
        pause(page, 650)
        with context.expect_page(timeout=10_000) as popup_info:
            smooth_click(page, pdf_button)
        export_page = popup_info.value
        pause(page, 900)

        export_page.bring_to_front()
        export_page.wait_for_load_state("domcontentloaded")
        pause(export_page, 4_800)

        main_video_object = page.video
        export_video_object = export_page.video
        context.close()
        return (
            Path(main_video_object.path()),
            Path(export_video_object.path()),
            trim_start,
        )


def build_assets(main_video: Path, export_video: Path, trim_start: float) -> None:
    ASSETS_DIR.mkdir(parents=True, exist_ok=True)
    mp4_path = ASSETS_DIR / "ikea-shopping-list-helper.mp4"
    gif_path = ASSETS_DIR / "ikea-shopping-list-helper.gif"
    poster_path = ASSETS_DIR / "ikea-shopping-list-helper-poster.png"

    main_duration = media_duration(main_video)
    trimmed_main_duration = main_duration - trim_start
    if trimmed_main_duration <= TRANSITION_SECONDS:
        raise RuntimeError("The main recording is too short to edit.")
    transition_offset = trimmed_main_duration - TRANSITION_SECONDS

    run(
        [
            "ffmpeg",
            "-y",
            "-i",
            str(main_video),
            "-i",
            str(export_video),
            "-filter_complex",
            (
                f"[0:v]trim=start={trim_start:.3f},setpts=PTS-STARTPTS,"
                "fps=25,format=yuv420p[v0];"
                "[1:v]setpts=PTS-STARTPTS,fps=25,format=yuv420p[v1];"
                f"[v0][v1]xfade=transition=fade:duration={TRANSITION_SECONDS}:"
                f"offset={transition_offset:.3f}[outv]"
            ),
            "-map",
            "[outv]",
            "-c:v",
            "libx264",
            "-preset",
            "medium",
            "-crf",
            "22",
            "-pix_fmt",
            "yuv420p",
            "-movflags",
            "+faststart",
            str(mp4_path),
        ]
    )

    run(
        [
            "ffmpeg",
            "-y",
            "-i",
            str(mp4_path),
            "-filter_complex",
            (
                "fps=10,scale=960:-1:flags=lanczos,split[s0][s1];"
                "[s0]palettegen=max_colors=128[p];"
                "[s1][p]paletteuse=dither=bayer"
            ),
            str(gif_path),
        ]
    )

    final_duration = media_duration(mp4_path)
    poster_time = min(11.5, max(0.5, final_duration / 2))
    run(
        [
            "ffmpeg",
            "-y",
            "-ss",
            f"{poster_time:.3f}",
            "-i",
            str(mp4_path),
            "-frames:v",
            "1",
            "-update",
            "1",
            str(poster_path),
        ]
    )

    print("\nRecording complete:")
    print(f"- {mp4_path.relative_to(ROOT)}")
    print(f"- {gif_path.relative_to(ROOT)}")
    print(f"- {poster_path.relative_to(ROOT)}")


def main() -> None:
    require_command("ffmpeg")
    require_command("ffprobe")
    with tempfile.TemporaryDirectory(prefix="ikea-shopping-list-helper-") as temp:
        work_dir = Path(temp)
        extension_dir = make_recording_extension(work_dir)
        main_video, export_video, trim_start = record(extension_dir, work_dir)
        build_assets(main_video, export_video, trim_start)


if __name__ == "__main__":
    main()
