import os
import json
import urllib.request
import urllib.parse
import re
import ssl

WORKSPACE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_PATH = os.path.join(WORKSPACE_DIR, "data", "products.json")
IMG_DIR = os.path.join(WORKSPACE_DIR, "img")

os.makedirs(IMG_DIR, exist_ok=True)

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

# 1. Fetch official Tetra media from tetraindonesia.co.id WordPress Media API
tetra_online_media = []
page = 1
while page <= 10:
    url = f"https://tetraindonesia.co.id/wp-json/wp/v2/media?per_page=100&page={page}"
    req = urllib.request.Request(url, headers={
        'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
    })
    try:
        with urllib.request.urlopen(req, context=ctx, timeout=8) as resp:
            items = json.loads(resp.read().decode('utf-8'))
            if not items:
                break
            tetra_online_media.extend(items)
            page += 1
    except Exception as e:
        print(f"Finished or error on page {page}: {e}")
        break

print(f"Retrieved {len(tetra_online_media)} official media items from tetraindonesia.co.id!")

# Clean text function
def clean_tokens(text):
    text = re.sub(r'[^a-zA-Z0-9\s]', ' ', text).lower()
    tokens = set(text.split())
    tokens.difference_update({'liquid', 'vape', 'salt', 'nic', 'salts', 'by', 'tetra', 'indonesia', 'ml', 'pack', 'pod', 'freebase', 'saltnic', '30ml', '60ml', 'webp', 'jpg', 'png'})
    return tokens

online_list = []
for item in tetra_online_media:
    src = item.get('source_url', '')
    title = item.get('title', {}).get('rendered', '')
    if src and title:
        # Also clean filename from URL
        filename = os.path.basename(src).split('.')[0]
        tokens = clean_tokens(title + " " + filename)
        if tokens:
            online_list.append({
                'title': title,
                'tokens': tokens,
                'img_url': src
            })

# Also scrape catalog HTML pages
for cat_page in range(1, 10):
    cat_url = f"https://tetraindonesia.co.id/katalog/page/{cat_page}/" if cat_page > 1 else "https://tetraindonesia.co.id/katalog/"
    req = urllib.request.Request(cat_url, headers={
        'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
    })
    try:
        with urllib.request.urlopen(req, context=ctx, timeout=8) as resp:
            html = resp.read().decode('utf-8', errors='ignore')
            # Extract product items with img src and title/alt
            matches = re.findall(r'<img[^>]+src=[\"\']([^\"\']+)[\"\'][^>]*alt=[\"\']([^\"\']+)[\"\']', html)
            for src, alt in matches:
                if 'wp-content/uploads' in src:
                    tokens = clean_tokens(alt + " " + os.path.basename(src))
                    if tokens:
                        online_list.append({
                            'title': alt,
                            'tokens': tokens,
                            'img_url': src
                        })
    except Exception:
        break

print(f"Total online candidate images collected: {len(online_list)}")

# 2. Match with local catalog data/products.json
with open(DATA_PATH, 'r', encoding='utf-8') as f:
    local_products = json.load(f)

tetra_local = [p for p in local_products if (p.get('brand') or '').upper() in ['TETRA', 'TETRA INDONESIA'] or 'TETRA' in (p.get('name') or '').upper()]
print(f"Found {len(tetra_local)} TETRA products in local catalog.")

matched_count = 0

for lp in tetra_local:
    sku = lp['sku']
    name = lp['name']
    local_tokens = clean_tokens(name)
    if not local_tokens:
        continue

    best_match = None
    best_score = 0.0

    for op in online_list:
        overlap = len(local_tokens.intersection(op['tokens']))
        if overlap > 0:
            score = overlap / max(len(local_tokens), 1)
            if score > best_score and overlap >= min(2, len(local_tokens)):
                best_score = score
                best_match = op

    if best_match and best_score >= 0.35:
        img_url = best_match['img_url']
        out_path = os.path.join(IMG_DIR, f"{sku}.jpg")
        try:
            img_req = urllib.request.Request(img_url, headers={'User-Agent': 'Mozilla/5.0'})
            with urllib.request.urlopen(img_req, context=ctx, timeout=6) as resp:
                img_data = resp.read()
                if len(img_data) > 3000:
                    with open(out_path, 'wb') as f_out:
                        f_out.write(img_data)
                    matched_count += 1
                    print(f"Matched [{sku}] '{name}'  <==>  '{best_match['title']}'")
        except Exception as e:
            pass

print(f"Finished matching! Downloaded {matched_count} official TETRA product photos to img/ directory.")
