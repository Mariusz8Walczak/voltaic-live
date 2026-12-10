"""Turn the PNG frames from scripts/demo-gif.mjs into docs/screenshots/checkout-demo.gif.

Each frame name is "NN__caption.png"; the caption is drawn in a bar under the frame together with a
"simulated payment" note, so the GIF never passes for a real Stripe payment.
Usage: python scripts/frames_to_gif.py [framesDir] [out.gif]   (needs Pillow)
"""

import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

FRAMES = Path(sys.argv[1] if len(sys.argv) > 1 else "test-results/demo-frames")
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else "docs/screenshots/checkout-demo.gif")
WIDTH = 960
BAR = 56
NOTE = "Demo store - payment via the payments app's Stripe simulator (test mode, no real charge)"


def font(size: int) -> ImageFont.ImageFont:
    for name in ("arial.ttf", "DejaVuSans.ttf"):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            continue
    return ImageFont.load_default()


def main() -> None:
    files = sorted(FRAMES.glob("*.png"))
    if not files:
        raise SystemExit(f"no frames in {FRAMES}; run scripts/demo-gif.mjs first")
    big, small = font(20), font(14)
    frames = []
    for f in files:
        shot = Image.open(f).convert("RGB")
        shot = shot.resize((WIDTH, round(shot.height * WIDTH / shot.width)), Image.LANCZOS)
        canvas = Image.new("RGB", (WIDTH, shot.height + BAR), (17, 24, 39))
        canvas.paste(shot, (0, 0))
        d = ImageDraw.Draw(canvas)
        caption = f.stem.split("__", 1)[-1]
        d.text((16, shot.height + 8), caption, fill=(255, 255, 255), font=big)
        d.text((16, shot.height + 34), NOTE, fill=(156, 163, 175), font=small)
        frames.append(canvas.quantize(colors=128, method=Image.Quantize.MEDIANCUT))
    durations = [1800] * len(frames)
    durations[-1] = 4000
    OUT.parent.mkdir(parents=True, exist_ok=True)
    frames[0].save(OUT, save_all=True, append_images=frames[1:], duration=durations, loop=0, optimize=True)
    print(f"{OUT} ({OUT.stat().st_size // 1024} KB, {len(frames)} frames)")


if __name__ == "__main__":
    main()
