#!/usr/bin/env python3
"""Normalize approved Day 1/Day 2 standalone sprites for Phaser.

Original source files remain untouched. Outputs use a shared transparent canvas,
hard pixel edges, stable center pivots, and nearest-neighbor downscaling.
"""
from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "game/public/assets/images/sprites/clean"


@dataclass(frozen=True)
class Asset:
    day: int
    name: str
    source: str
    canvas: tuple[int, int]
    fit: tuple[int, int]
    y_offset: int = 0


ASSETS = (
    Asset(1, "mosquito", "Asset Day 1/Asset Sprites/Mosquito.png", (128, 128), (76, 84)),
    Asset(2, "crow", "Asset Day 2/Asset Sprites/Crow.png", (192, 192), (148, 146)),
    Asset(2, "drone", "Asset Day 2/Asset Sprites/Drone.png", (192, 160), (148, 88)),
    Asset(2, "fly", "Asset Day 2/Asset Sprites/Fly.png", (128, 128), (76, 66)),
    Asset(2, "phone", "Asset Day 2/Asset Sprites/Phone.png", (160, 128), (82, 58)),
    Asset(2, "shirt", "Asset Day 2/Asset Sprites/Shirt.png", (160, 160), (96, 86)),
    Asset(2, "textbook", "Asset Day 2/Asset Sprites/Text book.png", (160, 128), (106, 70)),
)

def harden_and_trim(source: Path) -> Image.Image:
    image = Image.open(source).convert("RGBA")
    alpha = image.getchannel("A")
    # Generated edge antialiasing contains pale matte RGB. Pixel-art runtime
    # assets use deliberate hard alpha so those matte fringes cannot reappear.
    alpha = alpha.point(lambda value: 255 if value >= 88 else 0)
    image.putalpha(alpha)
    bounds = alpha.getbbox()
    if bounds is None:
        raise ValueError(f"No visible pixels in {source}")
    return image.crop(bounds)


def fit_on_canvas(image: Image.Image, canvas_size: tuple[int, int], fit: tuple[int, int], y_offset: int) -> Image.Image:
    ratio = min(fit[0] / image.width, fit[1] / image.height)
    size = (max(1, round(image.width * ratio)), max(1, round(image.height * ratio)))
    image = image.resize(size, Image.Resampling.NEAREST)
    canvas = Image.new("RGBA", canvas_size, (0, 0, 0, 0))
    x = (canvas_size[0] - image.width) // 2
    y = (canvas_size[1] - image.height) // 2 + y_offset
    canvas.alpha_composite(image, (x, y))
    return canvas


def process(asset: Asset) -> Path:
    source = ROOT / asset.source
    if not source.exists():
        raise FileNotFoundError(source)
    image = fit_on_canvas(harden_and_trim(source), asset.canvas, asset.fit, asset.y_offset)
    destination = OUT / f"day{asset.day}" / f"{asset.name}.png"
    destination.parent.mkdir(parents=True, exist_ok=True)
    image.save(destination, optimize=True)
    return destination


def main() -> None:
    for asset in ASSETS:
        destination = process(asset)
        image = Image.open(destination)
        print(f"{destination.relative_to(ROOT)}: {image.width}x{image.height}")


if __name__ == "__main__":
    main()
