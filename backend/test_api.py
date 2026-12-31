import base64
import io
import os
import sys
from fastapi.testclient import TestClient
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(__file__))
from main import app  # noqa: E402

client = TestClient(app)
SAMPLE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "sample_images"))
os.makedirs(SAMPLE_DIR, exist_ok=True)


def create_sample_images():
    # 1. Sample product/object image on colored background (great for bg removal & filters)
    img1 = Image.new("RGB", (640, 480), (225, 235, 250))
    draw = ImageDraw.Draw(img1)
    # Sky/floor gradient-like bands
    draw.rectangle([0, 320, 640, 480], fill=(195, 205, 220))
    # Distinct foreground object (camera-like icon / cup)
    draw.rounded_rectangle([200, 130, 440, 330], radius=28, fill=(37, 99, 235), outline=(15, 23, 42), width=4)
    draw.ellipse([260, 170, 380, 290], fill=(248, 250, 252), outline=(15, 23, 42), width=4)
    draw.ellipse([290, 200, 350, 260], fill=(124, 58, 237))
    draw.rectangle([280, 105, 360, 130], fill=(30, 41, 59))
    path1 = os.path.join(SAMPLE_DIR, "sample_object.png")
    img1.save(path1, "PNG")

    # 2. Sample vibrant landscape image
    img2 = Image.new("RGB", (640, 480), (135, 206, 235))
    d2 = ImageDraw.Draw(img2)
    d2.ellipse([480, 40, 580, 140], fill=(253, 224, 71))
    d2.polygon([(0, 400), (180, 180), (360, 400)], fill=(71, 85, 105))
    d2.polygon([(220, 400), (430, 140), (640, 400)], fill=(51, 65, 85))
    d2.rectangle([0, 380, 640, 480], fill=(34, 197, 94))
    path2 = os.path.join(SAMPLE_DIR, "sample_landscape.jpg")
    img2.save(path2, "JPEG", quality=95)
    return path1, path2


def decode_data_url(data_url: str) -> Image.Image:
    _, b64 = data_url.split(",", 1)
    return Image.open(io.BytesIO(base64.b64decode(b64)))


def run_tests():
    path1, path2 = create_sample_images()
    print(f"Created sample images: {path1}, {path2}")

    # 1. Health check
    r = client.get("/api/health")
    assert r.status_code == 200, r.text
    assert r.json()["status"] == "ok"
    print("[PASS] GET /api/health")

    # 2. Upload
    with open(path1, "rb") as f:
        r = client.post("/api/upload", files={"file": ("sample_object.png", f, "image/png")})
    assert r.status_code == 200, r.text
    up = r.json()
    assert up["width"] == 640 and up["height"] == 480
    print("[PASS] POST /api/upload")

    # 3. Edit (brightness, contrast, rotate, flip, grayscale, resize, crop)
    with open(path2, "rb") as f:
        r = client.post(
            "/api/edit",
            files={"file": ("sample_landscape.jpg", f, "image/jpeg")},
            data={
                "brightness": "20",
                "contrast": "15",
                "saturation": "10",
                "sharpness": "10",
                "rotate": "90",
                "flip_horizontal": "true",
                "flip_vertical": "false",
                "grayscale": "false",
            },
        )
    assert r.status_code == 200, r.text
    ed = r.json()
    assert ed["width"] == 480 and ed["height"] == 640
    print("[PASS] POST /api/edit")

    # 4. Creative filters (all 7)
    for fname in [
        "cartoon",
        "pencil_sketch",
        "sepia",
        "black_and_white",
        "gaussian_blur",
        "sharpen",
        "canny_edge",
    ]:
        with open(path2, "rb") as f:
            r = client.post(
                "/api/filter",
                files={"file": ("sample_landscape.jpg", f, "image/jpeg")},
                data={"filter_name": fname, "intensity": "50"},
            )
        assert r.status_code == 200, f"{fname} failed: {r.text}"
        out_img = decode_data_url(r.json()["image"])
        assert out_img.size == (640, 480)
    print("[PASS] POST /api/filter (all 7 OpenCV filters)")

    # 5. Face detect & face blur/pixelate
    with open(path1, "rb") as f:
        r = client.post("/api/face-detect", files={"file": ("sample_object.png", f, "image/png")})
    assert r.status_code == 200, r.text
    assert "face_count" in r.json()
    print(f"[PASS] POST /api/face-detect (face_count={r.json()['face_count']})")

    for mode in ("blur", "pixelate"):
        with open(path1, "rb") as f:
            r = client.post(
                "/api/face-blur",
                files={"file": ("sample_object.png", f, "image/png")},
                data={"mode": mode, "strength": "45"},
            )
        assert r.status_code == 200, r.text
    print("[PASS] POST /api/face-blur (blur & pixelate)")

    # 6. Background removal (transparent & solid) - downloads u2net on first run
    with open(path1, "rb") as f:
        r = client.post(
            "/api/background-remove",
            files={"file": ("sample_object.png", f, "image/png")},
            data={"mode": "transparent"},
        )
    assert r.status_code == 200, r.text
    bg_out = decode_data_url(r.json()["image"])
    assert bg_out.mode == "RGBA"
    print("[PASS] POST /api/background-remove (transparent PNG)")

    with open(path1, "rb") as f:
        r = client.post(
            "/api/background-remove",
            files={"file": ("sample_object.png", f, "image/png")},
            data={"mode": "solid", "bg_color": "#3b82f6"},
        )
    assert r.status_code == 200, r.text
    print("[PASS] POST /api/background-remove (solid color)")

    # 7. Export (PNG & JPG)
    for fmt in ("png", "jpg"):
        with open(path1, "rb") as f:
            r = client.post(
                "/api/export",
                files={"file": ("sample_object.png", f, "image/png")},
                data={"format": fmt, "quality": "90"},
            )
        assert r.status_code == 200, r.text
        assert len(r.content) > 100
    print("[PASS] POST /api/export (PNG & JPG)")

    # 8. Validation error test (invalid file)
    r = client.post("/api/upload", files={"file": ("bad.txt", b"not an image", "text/plain")})
    assert r.status_code == 400
    print("[PASS] Validation rejects non-image uploads (400)")


if __name__ == "__main__":
    run_tests()
