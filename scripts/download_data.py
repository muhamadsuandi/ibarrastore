import os
import json
import urllib.request
from concurrent.futures import ThreadPoolExecutor

BASE_URL = "https://mrvapeindo.com"
API_URL = f"{BASE_URL}/products_api.php"

WORKSPACE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(WORKSPACE_DIR, "data")
IMG_DIR = os.path.join(WORKSPACE_DIR, "img")

os.makedirs(DATA_DIR, exist_ok=True)
os.makedirs(IMG_DIR, exist_ok=True)

print("Fetching product data from API...")
req = urllib.request.Request(API_URL, headers={'User-Agent': 'Mozilla/5.0'})
try:
    with urllib.request.urlopen(req) as response:
        raw_json = json.loads(response.read().decode('utf-8'))
        raw_products = raw_json.get('data', [])
except Exception as e:
    print(f"Error fetching API: {e}")
    raw_products = []

print(f"Total raw products fetched: {len(raw_products)}")

processed_products = []
skus_to_download = set()

for p in raw_products:
    sku = p.get('sku', '').strip()
    if not sku:
        continue
    
    name = (p.get('name') or 'Tanpa Nama').strip()
    brand = (p.get('brand') or 'Lainnya').strip()
    category = (p.get('category') or 'UMUM').strip()
    price_mrsp = p.get('price_mrsp') or 0
    
    processed_products.append({
        'sku': sku,
        'name': name,
        'brand': brand,
        'category': category,
        'price_mrsp': price_mrsp
    })
    skus_to_download.add(sku)

# Save products.json
json_path = os.path.join(DATA_DIR, "products.json")
with open(json_path, "w", encoding="utf-8") as f:
    json.dump(processed_products, f, ensure_ascii=False, indent=2)

print(f"Saved {len(processed_products)} products to {json_path}")

# Function to download a single image
def download_image(sku):
    filename = f"{sku}.jpg"
    filepath = os.path.join(IMG_DIR, filename)
    
    if os.path.exists(filepath) and os.path.getsize(filepath) > 0:
        return True
    
    img_url = f"{BASE_URL}/img/{sku}.jpg"
    try:
        img_req = urllib.request.Request(img_url, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(img_req, timeout=10) as resp:
            if resp.status == 200:
                content = resp.read()
                if len(content) > 100: # Ensure valid image byte size
                    with open(filepath, "wb") as f:
                        f.write(content)
                    return True
    except Exception:
        pass
    return False

# Also download default fallback noimage.png
noimage_path = os.path.join(IMG_DIR, "noimage.png")
if not os.path.exists(noimage_path):
    try:
        noimage_req = urllib.request.Request(f"{BASE_URL}/img/noimage.png", headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(noimage_req) as resp:
            with open(noimage_path, "wb") as f:
                f.write(resp.read())
        print("Downloaded noimage.png fallback.")
    except Exception as e:
        print(f"Failed to download noimage.png: {e}")

print(f"Starting parallel download of {len(skus_to_download)} product images...")

success_count = 0
with ThreadPoolExecutor(max_workers=20) as executor:
    results = list(executor.map(download_image, skus_to_download))
    success_count = sum(1 for r in results if r)

print(f"Finished downloading images! Successfully obtained {success_count}/{len(skus_to_download)} images.")
