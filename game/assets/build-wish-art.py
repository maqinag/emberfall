"""Normalize the wish/wardrobe candidate art without changing source drafts.

Usage: python game/assets/build-wish-art.py [--source PATH] [--output PATH]
Requires Pillow. The source defaults to the read-only integration checkout used
to prepare the local art-drafts-processed/wish review set.
"""
from __future__ import annotations

import argparse
from pathlib import Path

from PIL import Image, ImageDraw, ImageEnhance, ImageFont, ImageOps


DEFAULT_SOURCE = Path(
    r"D:\Desktop\emberfall-worktrees\integration-20261105\game\assets\art-drafts\wish"
)
DEFAULT_OUTPUT = Path(__file__).resolve().parent / "art-drafts-processed" / "wish"


def load(path: Path) -> Image.Image:
    return Image.open(path).convert("RGBA")


def crop_grid(image: Image.Image, columns: int, rows: int, index: int) -> Image.Image:
    col, row = index % columns, index // columns
    x0, x1 = round(col * image.width / columns), round((col + 1) * image.width / columns)
    y0, y1 = round(row * image.height / rows), round((row + 1) * image.height / rows)
    return image.crop((x0, y0, x1, y1))


def suppress_haze(image: Image.Image, gamma: float = 3.7) -> Image.Image:
    """Reduce low-opacity gray fringe in the opening sheets, keeping bright FX."""
    r, g, b, alpha = image.split()
    alpha = alpha.point(lambda value: 0 if value < 32 else round(255 * ((value - 32) / 223) ** gamma))
    image.putalpha(alpha)
    return image


def remove_pale_halo(image: Image.Image) -> Image.Image:
    """Drop the near-white generated matte around the ornamental nameplates."""
    pixels = []
    for red, green, blue, alpha in image.getdata():
        luminance = (red * 54 + green * 183 + blue * 19) // 256
        saturation = max(red, green, blue) - min(red, green, blue)
        if luminance > 205 and saturation < 28:
            alpha = 0
        elif luminance > 220 and saturation < 42:
            alpha //= 3
        pixels.append((red, green, blue, alpha))
    image.putdata(pixels)
    return image


def feather_edges(image: Image.Image, width: int = 16) -> Image.Image:
    """Fade crop seams so a frame cut from a sheet cannot show a hard edge."""
    alpha = image.getchannel("A")
    feather = Image.new("L", image.size, 255)
    pixels = feather.load()
    for y in range(image.height):
        fy = min(1.0, y / width, (image.height - 1 - y) / width)
        for x in range(image.width):
            fx = min(1.0, x / width, (image.width - 1 - x) / width)
            pixels[x, y] = round(255 * max(0.0, min(fx, fy)))
    from PIL import ImageChops

    image.putalpha(ImageChops.multiply(alpha, feather))
    return image


def contain(image: Image.Image, size: tuple[int, int], pad: int = 0) -> Image.Image:
    width, height = size
    inner = (max(1, width - 2 * pad), max(1, height - 2 * pad))
    image.thumbnail(inner, Image.Resampling.LANCZOS)
    result = Image.new("RGBA", size, (0, 0, 0, 0))
    result.alpha_composite(image, ((width - image.width) // 2, (height - image.height) // 2))
    return result


def alpha_crop(image: Image.Image, threshold: int = 16, pad: int = 2) -> Image.Image:
    alpha = image.getchannel("A").point(lambda value: 255 if value > threshold else 0)
    bbox = alpha.getbbox()
    if bbox is None:
        return image.copy()
    left, top, right, bottom = bbox
    return image.crop((max(0, left - pad), max(0, top - pad), min(image.width, right + pad), min(image.height, bottom + pad)))


def normalize_alpha(source: Path, target: Path, size: tuple[int, int], *, threshold: int = 16, pad: int = 3) -> None:
    image = alpha_crop(load(source), threshold, pad)
    contain(image, size, 3).save(target)


def opening_frames(source: Path, output: Path) -> None:
    specs = {
        "common": ("open-common-sheet.png", 4, 2, 8),
        "rare": ("open-rare-sheet.png", 4, 2, 8),
        "epic": ("open-epic-sheet.png", 4, 2, 8),
        "legendary": ("open-legendary-transparent-attempt.png", 4, 4, 16),
    }
    for tier, (filename, columns, rows, count) in specs.items():
        sheet = load(source / filename)
        for index in range(count):
            tile = feather_edges(suppress_haze(crop_grid(sheet, columns, rows, index)), 16)
            contain(tile, (1280, 720)).save(output / f"open_{tier}_{index + 1:02}.png")


def shine_frames(source: Path, output: Path) -> None:
    """Extract only the animated gold light from the complete card frames."""
    sheet = load(source / "legendary-card-shine-sheet.png")
    frames = []
    for index in range(8):
        tile = crop_grid(sheet, 4, 2, index)
        # The art cell is square while the card itself is portrait. Crop to the
        # card ratio first so all frames share the same card bounds and anchor.
        card_height = tile.height
        card_width = round(card_height * 256 / 360)
        left = (tile.width - card_width) // 2
        tile = tile.crop((left, 0, left + card_width, card_height)).resize((256, 360), Image.Resampling.LANCZOS)
        frames.append(tile)

    lumas = [list(frame.convert("L").getdata()) for frame in frames]
    alphas = [list(frame.getchannel("A").getdata()) for frame in frames]
    source_pixels = [list(frame.getdata()) for frame in frames]
    baseline = [sorted(luma[i] for luma in lumas)[len(frames) // 2] for i in range(256 * 360)]
    for index, frame in enumerate(frames):
        pixels = []
        for pixel_index, (r, g, b, _) in enumerate(source_pixels[index]):
            delta = lumas[index][pixel_index] - baseline[pixel_index]
            alpha = 0 if delta < 11 else min(255, (delta - 10) * 8) * alphas[index][pixel_index] // 255
            pixels.append((r, g, b, alpha))
        frame.putdata(pixels)
        frame.save(output / f"legendary_card_shine_{index + 1:02}.png")


def pity_assets(source: Path, output: Path) -> None:
    normalize_alpha(source / "pity-bar-attempt.png", output / "pity_bar.png", (480, 48), threshold=18, pad=4)
    bar = load(output / "pity_bar.png")
    bar_bbox = bar.getchannel("A").point(lambda value: 255 if value > 12 else 0).getbbox()
    assert bar_bbox is not None
    sheet = load(source / "pity-flash-sheet.png")
    for index in range(5):
        tile = alpha_crop(crop_grid(sheet, 1, 5, index), 16, 3)
        # Both source illustrations depict the entire rail, but their source
        # canvases use different aspect ratios. Match the visible rail bounds
        # exactly so each flash overlays the bar without drifting or shrinking.
        x0, y0, x1, y1 = bar_bbox
        tile = tile.resize((x1 - x0, y1 - y0), Image.Resampling.LANCZOS)
        frame = Image.new("RGBA", (480, 48), (0, 0, 0, 0))
        frame.alpha_composite(tile, (x0, y0))
        frame.save(output / f"pity_flash_{index + 1:02}.png")


def ten_pull_layout(source: Path, output: Path) -> None:
    background_path = source / "ten-pull-background-v2.png"
    if not background_path.is_file():
        background_path = output / "ten_pull_background_v2.png"
    background = ImageOps.fit(load(background_path), (1280, 720), method=Image.Resampling.LANCZOS)
    background = ImageEnhance.Brightness(background).enhance(0.86)
    veil = Image.new("RGBA", (1280, 720), (10, 12, 18, 72))
    background.alpha_composite(veil)

    frame_names = ["legendary", "epic", "rare", "rare", "common", "common", "rare", "epic", "common", "rare"]
    rewards = ["焚环", "传世皮甲", "霜符", "精良兜帽", "苔叶 ×3", "残料 ×5", "珍藏护符", "残芯 ×1", "强心药", "烬符"]
    tiers = ["传奇", "史诗", "稀有", "稀有", "普通", "普通", "稀有", "史诗", "普通", "稀有"]
    font_path = Path(r"C:\Windows\Fonts\msyh.ttc")
    label_font = ImageFont.truetype(str(font_path), 19)
    tier_font = ImageFont.truetype(str(font_path), 14)
    card_width, card_height = 198, 279
    gap_x, gap_y = 34, 26
    start_x, start_y = (1280 - (5 * card_width + 4 * gap_x)) // 2, (720 - (2 * card_height + gap_y)) // 2
    for index, (frame_name, reward, tier) in enumerate(zip(frame_names, rewards, tiers)):
        card = load(output / f"card_{frame_name}.png").resize((card_width, card_height), Image.Resampling.LANCZOS)
        x = start_x + (index % 5) * (card_width + gap_x)
        y = start_y + (index // 5) * (card_height + gap_y)
        background.alpha_composite(card, (x, y))
        draw = ImageDraw.Draw(background)
        fill = (255, 226, 169, 255) if tier == "传奇" else (237, 214, 183, 255)
        draw.text((x + card_width // 2, y + card_height - 39), reward, font=label_font, fill=fill, anchor="mm", stroke_width=1, stroke_fill=(24, 16, 12, 230))
        draw.text((x + card_width // 2, y + card_height - 17), tier, font=tier_font, fill=(215, 191, 151, 255), anchor="mm", stroke_width=1, stroke_fill=(24, 16, 12, 230))
    background.convert("RGB").save(output / "ten_pull_layout.png")


def build(source: Path, output: Path) -> None:
    output.mkdir(parents=True, exist_ok=True)
    opening_frames(source, output)
    shine_frames(source, output)
    pity_assets(source, output)

    for tier in ("common", "rare", "epic", "legendary"):
        normalize_alpha(source / f"card-{tier}.png", output / f"card_{tier}.png", (256, 360), threshold=12)
        plate = remove_pale_halo(suppress_haze(load(source / f"nameplate-{tier}.png"), gamma=2.0))
        contain(alpha_crop(plate, 16, 4), (720, 240), 3).save(output / f"nameplate_{tier}.png")
        normalize_alpha(source / f"wardrobe-slot-{tier}.png", output / f"wardrobe_slot_{tier}.png", (256, 256), threshold=16, pad=4)
        normalize_alpha(source / f"toast-{tier}.png", output / f"toast_{tier}.png", (480, 160), threshold=16, pad=4)
        ImageOps.fit(load(source / f"reveal-{tier}.png"), (1280, 720), method=Image.Resampling.LANCZOS).save(output / f"reveal_{tier}.png")

    normalize_alpha(source / "card-back.png", output / "card_back.png", (256, 360), threshold=12)
    normalize_alpha(source / "wardrobe-equipped.png", output / "wardrobe_equipped.png", (96, 96), threshold=16, pad=8)
    normalize_alpha(source / "wardrobe-lock.png", output / "wardrobe_lock.png", (96, 96), threshold=16, pad=8)
    normalize_alpha(source / "new-badge.png", output / "new_badge.png", (96, 96), threshold=16, pad=4)
    ImageOps.fit(load(source / "wardrobe-stage.png"), (1280, 720), method=Image.Resampling.LANCZOS).save(output / "wardrobe_stage.png")
    ten_pull_layout(source, output)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, default=DEFAULT_SOURCE)
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    args = parser.parse_args()
    build(args.source, args.output)
    print(f"Wish/wardrobe candidates rebuilt: {args.output}")


if __name__ == "__main__":
    main()
