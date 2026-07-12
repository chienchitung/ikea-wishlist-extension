#!/usr/bin/env python3
"""錄製 IKEA 採購清單小幫手的 README 操作示範。

輸出：
  docs/assets/ikea-wishlist-demo.mp4
  docs/assets/ikea-wishlist-demo.gif
  docs/assets/ikea-wishlist-demo-poster.png

腳本會建立一份暫存擴充功能副本，並只在該副本中將 window.print()
換成可錄製的提示訊息。正式擴充功能原始碼不會被修改。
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
PRODUCT_URL = (
    "https://www.ikea.com.tw/zh/products/media-furniture/"
    "tv-benches/brimnes-art-90337700"
)
VIEWPORT = {"width": 1440, "height": 900}
TRANSITION_SECONDS = 0.4


def run(command: list[str]) -> None:
    """執行外部指令，失敗時直接顯示原始錯誤。"""
    subprocess.run(command, check=True, cwd=ROOT)


def require_command(name: str) -> None:
    if shutil.which(name) is None:
        raise RuntimeError(f"找不到 {name}，請先安裝後再執行。")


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
    """複製正式擴充功能，並讓 PDF 預覽不叫出系統列印視窗。"""
    extension_dir = destination / "extension"
    shutil.copytree(
        ROOT,
        extension_dir,
        ignore=shutil.ignore_patterns(".git", ".DS_Store", "docs", "scripts"),
    )

    panel_path = extension_dir / "content" / "panel.js"
    panel_source = panel_path.read_text(encoding="utf-8")
    print_call = "      w.print();"
    if panel_source.count(print_call) != 1:
        raise RuntimeError("找不到唯一的 w.print()，請更新錄影腳本的 PDF 攔截邏輯。")

    recording_note = """      const note = w.document.createElement(\"div\");
      note.textContent = \"在 Chrome 列印視窗選擇「另存為 PDF」即可完成匯出\";
      Object.assign(note.style, {
        position: \"fixed\", left: \"50%\", bottom: \"30px\", transform: \"translateX(-50%)\",
        zIndex: \"2147483647\", padding: \"13px 22px\", borderRadius: \"999px\",
        background: \"rgba(17,17,17,.9)\", color: \"#fff\", font: \"600 17px/1.35 system-ui\",
        boxShadow: \"0 8px 28px rgba(0,0,0,.28)\"
      });
      w.document.body.appendChild(note);"""
    panel_path.write_text(panel_source.replace(print_call, recording_note), encoding="utf-8")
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


def record(extension_dir: Path, work_dir: Path) -> tuple[Path, Path, float]:
    """錄製主頁與 PDF 預覽，回傳兩段影片及主片裁切起點。"""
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
        page.goto(PRODUCT_URL, wait_until="domcontentloaded", timeout=90_000)
        page.wait_for_selector("#__ikea_wishlist_host__", state="attached", timeout=30_000)
        pause(page, 6_500)

        # IKEA 活動彈窗目前沒有穩定 selector，關閉鈕位於此固定內容卡片右上角。
        page.mouse.click(1108, 251)
        for label in ("我明白", "接受所有", "同意"):
            try:
                page.get_by_text(label, exact=True).click(timeout=1_000)
                break
            except Exception:
                pass
        pause(page, 700)

        # 後製從這個時間點稍早開始，移除網站載入與大型活動彈窗。
        trim_start = max(0.0, time.monotonic() - recording_started - 0.35)

        caption(page, "用 IKEA 原生愛心，快速建立採購清單")
        pause(page, 1_300)

        caption(page, "1. 點選商品旁的愛心")
        smooth_click(page, page.locator("button.addFavorites").first)
        pause(page, 900)

        caption(page, "2. 選擇商品所屬空間")
        smooth_click(
            page,
            page.locator("#__ikea_wishlist_host__ .pop button", has_text="客廳"),
        )
        pause(page, 1_100)

        caption(page, "3. 開啟右側採購清單")
        smooth_click(page, page.locator("#__ikea_wishlist_host__ #tab"))
        pause(page, 1_500)

        caption(page, "商品已分類，金額也會自動加總")
        pause(page, 1_700)

        caption(page, "4. 點選「匯出 PDF」")
        pdf_button = page.locator("#__ikea_wishlist_host__ #btnPdf")
        pdf_button.scroll_into_view_if_needed()
        box = pdf_button.bounding_box()
        if box:
            page.mouse.move(
                box["x"] + box["width"] / 2,
                box["y"] + box["height"] / 2,
                steps=28,
            )
        pause(page, 450)
        with context.expect_page(timeout=10_000) as popup_info:
            pdf_button.click(force=True)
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
    mp4_path = ASSETS_DIR / "ikea-wishlist-demo.mp4"
    gif_path = ASSETS_DIR / "ikea-wishlist-demo.gif"
    poster_path = ASSETS_DIR / "ikea-wishlist-demo-poster.png"

    main_duration = media_duration(main_video)
    trimmed_main_duration = main_duration - trim_start
    if trimmed_main_duration <= TRANSITION_SECONDS:
        raise RuntimeError("主影片太短，無法進行剪輯。")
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

    print("\n錄影完成：")
    print(f"- {mp4_path.relative_to(ROOT)}")
    print(f"- {gif_path.relative_to(ROOT)}")
    print(f"- {poster_path.relative_to(ROOT)}")


def main() -> None:
    require_command("ffmpeg")
    require_command("ffprobe")
    with tempfile.TemporaryDirectory(prefix="ikea-wishlist-demo-") as temp:
        work_dir = Path(temp)
        extension_dir = make_recording_extension(work_dir)
        main_video, export_video, trim_start = record(extension_dir, work_dir)
        build_assets(main_video, export_video, trim_start)


if __name__ == "__main__":
    main()
