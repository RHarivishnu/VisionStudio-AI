import io
import os
from typing import Optional
from PIL import Image, ImageOps

# Lazily initialized u2net session so startup is instant and model is cached
_REMBG_SESSION = None


def _get_session():
    global _REMBG_SESSION
    if _REMBG_SESSION is None:
        from rembg import new_session

        model_name = os.environ.get("REMBG_MODEL", "u2net")
        # Uses CPUExecutionProvider automatically when no GPU is present
        _REMBG_SESSION = new_session(model_name)
    return _REMBG_SESSION


def _parse_hex_color(hex_color: str) -> tuple[int, int, int, int]:
    """Convert #RRGGBB or #RGB to an RGBA tuple."""
    clean = hex_color.strip().lstrip("#")
    if len(clean) == 3:
        clean = "".join(c * 2 for c in clean)
    if len(clean) != 6:
        return (255, 255, 255, 255)
    r = int(clean[0:2], 16)
    g = int(clean[2:4], 16)
    b = int(clean[4:6], 16)
    return (r, g, b, 255)


def remove_background(
    img: Image.Image,
    mode: str = "transparent",
    bg_color: str = "#ffffff",
    bg_image_bytes: Optional[bytes] = None,
) -> Image.Image:
    """
    Remove image background using rembg (U2-Net) and optionally composite onto
    a solid color or a custom background image.
    """
    from rembg import remove

    session = _get_session()
    foreground = remove(img.convert("RGBA"), session=session)

    if mode == "solid":
        rgba_color = _parse_hex_color(bg_color)
        background = Image.new("RGBA", foreground.size, rgba_color)
        return Image.alpha_composite(background, foreground)

    if mode == "custom_image" and bg_image_bytes:
        bg_img = Image.open(io.BytesIO(bg_image_bytes))
        bg_img = ImageOps.exif_transpose(bg_img).convert("RGBA")
        # Resize & center-crop background to match foreground dimensions
        bg_fitted = ImageOps.fit(bg_img, foreground.size, method=Image.Resampling.LANCZOS)
        return Image.alpha_composite(bg_fitted, foreground)

    return foreground
