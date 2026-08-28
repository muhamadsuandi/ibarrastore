import os
import json
import urllib.request
from concurrent.futures import ThreadPoolExecutor

WORKSPACE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_PATH = os.path.join(WORKSPACE_DIR, "data", "products.json")
IMG_DIR = os.path.join(WORKSPACE_DIR, "img")

os.makedirs(IMG_DIR, exist_ok=True)

with open(DATA_PATH, "r", encoding="utf-8") as f:
    products = json.load(f)

print(f"Total products to process: {len(products)}")

def download_image_for_sku(p):
    sku = p.get('sku')
    if not sku:
        return False
    
    filepath = os.path.join(IMG_DIR, f"{sku}.jpg")
    if os.path.exists(filepath) and os.path.getsize(filepath) > 1000:
        return True
    
    url = f"https://mrvapeindo.com/img/{sku}.jpg"
    req = urllib.request.Request(url, headers={
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
    })
    
    try:
        with urllib.request.urlopen(req, timeout=4) as resp:
            if resp.status == 200:
                content = resp.read()
                if len(content) > 1000: # Ensure valid image size
                    with open(filepath, "wb") as img_file:
                        img_file.write(content)
                    return True
    except Exception:
        pass
    return False

print("Downloading available product images from mrvapeindo server in parallel...")

downloaded_count = 0
with ThreadPoolExecutor(max_workers=25) as executor:
    results = list(executor.map(download_image_for_sku, products))
    downloaded_count = sum(1 for r in results if r)

print(f"Completed! Downloaded {downloaded_count} / {len(products)} product images locally to img/ folder.")
