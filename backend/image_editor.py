from typing import Optional
import cv2
import numpy as np
from PIL import Image, ImageEnhance

from utils import cv2_to_pil, pil_to_cv2_bgr, pil_to_cv2_bgra


def apply_edits(
    img: Image.Image,
    brightness: float = 0.0,
    contrast: float = 0.0,
    saturation: float = 0.0,
    sharpness: float = 0.0,
    rotate: float = 0.0,
    flip_horizontal: bool = False,
    flip_vertical: bool = False,
    grayscale: bool = False,
    resize_width: Optional[int] = None,
    resize_height: Optional[int] = None,
    crop_x: Optional[int] = None,
    crop_y: Optional[int] = None,
    crop_width: Optional[int] = None,
    crop_height: Optional[int] = None,
) -> Image.Image:
    """Apply geometric and tonal edits using Pillow and OpenCV."""
    result = img.copy()

    # 1. Crop (clamped safely to image bounds)
    if (
        crop_x is not None
        and crop_y is not None
        and crop_width is not None
        and crop_height is not None
        and crop_width > 0
        and crop_height > 0
    ):
        left = max(0, min(crop_x, result.width - 1))
        top = max(0, min(crop_y, result.height - 1))
        right = max(left + 1, min(left + crop_width, result.width))
        bottom = max(top + 1, min(top + crop_height, result.height))
        result = result.crop((left, top, right, bottom))

    # 2. Flips
    if flip_horizontal:
        result = result.transpose(Image.FLIP_LEFT_RIGHT)
    if flip_vertical:
        result = result.transpose(Image.FLIP_TOP_BOTTOM)

    # 3. Rotation (preserve alpha if RGBA)
    if rotate != 0:
        if result.mode != "RGBA":
            result = result.convert("RGBA")
        result = result.rotate(-rotate, expand=True, resample=Image.BICUBIC, fillcolor=(0, 0, 0, 0))

    # 4. Resize
    if resize_width and resize_height:
        w = max(16, min(resize_width, 8000))
        h = max(16, min(resize_height, 8000))
        if (w, h) != result.size:
            result = result.resize((w, h), Image.Resampling.LANCZOS)

    # Separate alpha channel if present so tonal adjustments don't corrupt transparency
    alpha = result.split()[3] if result.mode == "RGBA" else None
    rgb_img = result.convert("RGB")

    # 5. Tonal adjustments (-100 to +100 mapped to factor 0.0 to 2.0)
    if brightness != 0:
        factor = max(0.05, 1.0 + brightness / 100.0)
        rgb_img = ImageEnhance.Brightness(rgb_img).enhance(factor)

    if contrast != 0:
        factor = max(0.05, 1.0 + contrast / 100.0)
        rgb_img = ImageEnhance.Contrast(rgb_img).enhance(factor)

    if saturation != 0:
        factor = max(0.0, 1.0 + saturation / 100.0)
        rgb_img = ImageEnhance.Color(rgb_img).enhance(factor)

    if sharpness != 0:
        factor = max(0.0, 1.0 + (sharpness / 100.0) * 2.0)
        rgb_img = ImageEnhance.Sharpness(rgb_img).enhance(factor)

    # 6. Grayscale via OpenCV
    if grayscale:
        bgr = pil_to_cv2_bgr(rgb_img)
        gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
        rgb_img = cv2_to_pil(gray)

    if alpha is not None:
        final = rgb_img.convert("RGBA")
        final.putalpha(alpha)
        return final

    return rgb_img


def apply_filter(img: Image.Image, filter_name: str, intensity: int = 50) -> Image.Image:
    """Apply creative OpenCV computer vision filters while preserving alpha if present."""
    bgra = pil_to_cv2_bgra(img)
    has_alpha = img.mode == "RGBA"
    bgr = bgra[:, :, :3]
    alpha = bgra[:, :, 3] if has_alpha else None

    # Normalize intensity 1..100
    strength = max(1, min(intensity, 100))
    name = filter_name.lower().strip()

    if name == "cartoon":
        # Smooth color regions while keeping edges sharp, then overlay dark ink edges
        color = bgr.copy()
        for _ in range(2):
            color = cv2.bilateralFilter(color, d=9, sigmaColor=75, sigmaSpace=75)
        gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
        gray_blur = cv2.medianBlur(gray, 7)
        edges = cv2.adaptiveThreshold(
            gray_blur,
            255,
            cv2.ADAPTIVE_THRESH_MEAN_C,
            cv2.THRESH_BINARY,
            blockSize=9,
            C=2,
        )
        out_bgr = cv2.bitwise_and(color, color, mask=edges)

    elif name == "pencil_sketch":
        gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
        inv = 255 - gray
        k = max(5, (strength // 4) * 2 + 1)
        blur = cv2.GaussianBlur(inv, (k, k), 0)
        sketch = cv2.divide(gray, 255 - blur, scale=256.0)
        out_bgr = cv2.cvtColor(sketch, cv2.COLOR_GRAY2BGR)

    elif name == "sepia":
        kernel = np.array(
            [
                [0.272, 0.534, 0.131],
                [0.349, 0.686, 0.168],
                [0.393, 0.769, 0.189],
            ],
            dtype=np.float32,
        )
        sepia = cv2.transform(bgr.astype(np.float32), kernel)
        out_bgr = np.clip(sepia, 0, 255).astype(np.uint8)

    elif name == "black_and_white":
        gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
        # Apply subtle CLAHE for crisp black-and-white contrast
        clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
        enhanced = clahe.apply(gray)
        out_bgr = cv2.cvtColor(enhanced, cv2.COLOR_GRAY2BGR)

    elif name == "gaussian_blur":
        k = max(3, (strength // 3) * 2 + 1)
        out_bgr = cv2.GaussianBlur(bgr, (k, k), 0)

    elif name == "sharpen":
        amount = 0.5 + (strength / 100.0) * 1.5
        blurred = cv2.GaussianBlur(bgr, (0, 0), sigmaX=2.0)
        out_bgr = cv2.addWeighted(bgr, 1.0 + amount, blurred, -amount, 0)

    elif name == "canny_edge":
        gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
        blurred = cv2.GaussianBlur(gray, (5, 5), 0)
        low = max(20, int(120 - strength))
        high = min(250, low * 2 + 40)
        edges = cv2.Canny(blurred, low, high)
        out_bgr = cv2.cvtColor(edges, cv2.COLOR_GRAY2BGR)

    else:
        raise ValueError(f"Unknown filter '{filter_name}'.")

    if has_alpha and alpha is not None:
        out_bgra = np.dstack((out_bgr, alpha))
        return cv2_to_pil(out_bgra)

    return cv2_to_pil(out_bgr)
