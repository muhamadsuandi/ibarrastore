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

# 1. Fetch official FOOM products from foom.id Shopify API
foom_online_products = []
page = 1
while page <= 5:
    url = f"https://foom.id/products.json?limit=250&page={page}"
    req = urllib.request.Request(url, headers={
        'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
    })
    try:
        with urllib.request.urlopen(req, context=ctx, timeout=8) as resp:
            data = json.loads(resp.read().decode('utf-8'))
            prods = data.get('products', [])
            if not prods:
                break
            foom_online_products.extend(prods)
            page += 1
    except Exception as e:
        print(f"Finished or error on page {page}: {e}")
        break

print(f"Retrieved {len(foom_online_products)} official products from foom.id!")

# Clean text function
def clean_tokens(text):
    text = re.sub(r'\[.*?\]', '', text) # Remove tags like [NEW], [PRE ORDER]
    text = re.sub(r'[^a-zA-Z0-9\s]', ' ', text).lower()
    tokens = set(text.split())
    # Remove generic words
    tokens.difference_update({'liquid', 'vape', 'salt', 'nic', 'salts', 'by', 'foom', 'ml', 'pack', 'pod', 'pods', 'kit', '15ml', '30ml'})
    return tokens

# Map FOOM online products
online_list = []
for p in foom_online_products:
    images = p.get('images', [])
    if images:
        img_url = images[0]['src']
        title = p['title']
        tokens = clean_tokens(title)
        if tokens:
            online_list.append({
                'title': title,
                'tokens': tokens,
                'img_url': img_url
            })

# 2. Match with local catalog data/products.json
with open(DATA_PATH, 'r', encoding='utf-8') as f:
    local_products = json.load(f)

foom_local = [p for p in local_products if (p.get('brand') or '').upper() == 'FOOM' or 'FOOM' in (p.get('name') or '').upper()]
print(f"Found {len(foom_local)} FOOM products in local catalog.")

matched_count = 0

for lp in foom_local:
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

    if best_match and best_score >= 0.4:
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

print(f"Finished matching! Downloaded {matched_count} official FOOM product photos to img/ directory.")
