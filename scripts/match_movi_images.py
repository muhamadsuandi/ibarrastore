import os
import json
import urllib.request
import re
import ssl

WORKSPACE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_PATH = os.path.join(WORKSPACE_DIR, "data", "products.json")
IMG_DIR = os.path.join(WORKSPACE_DIR, "img")

os.makedirs(IMG_DIR, exist_ok=True)

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

# Fetch official MOVI products from movi.id Shopify API
movi_online_products = []
page = 1
while page <= 10:
    url = f"https://movi.id/products.json?limit=250&page={page}"
    req = urllib.request.Request(url, headers={
        'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
    })
    try:
        with urllib.request.urlopen(req, context=ctx, timeout=8) as resp:
            data = json.loads(resp.read().decode('utf-8'))
            prods = data.get('products', [])
            if not prods:
                break
            movi_online_products.extend(prods)
            page += 1
    except Exception as e:
        break

print(f"Total retrieved from movi.id: {len(movi_online_products)} official products!")

IGNORE_WORDS = {
    'liquid', 'vape', 'salt', 'nic', 'salts', 'by', 'movi', 'ml', 'pack', 'pod', 'pods', 
    'freebase', 'saltnic', '30ml', '60ml', '15ml', '10ml', 'nicsal99', 'cartridge', 
    'bundling', '0.3', '0.4', '0.5', '0.6', '0.7', '0.8', '1.0', '0,3', '0,4', '0,6', '0,8', '1,0', 'ohm', 
    'v1', 'v2', 'v3', 'kit', 'authentic', 'random', 'pcs', 'promo', 'series'
}

def clean_tokens(text):
    text = re.sub(r'\[.*?\]', '', text)
    text = re.sub(r'[^a-zA-Z0-9\s]', ' ', text).lower()
    tokens = set(text.split())
    tokens.difference_update(IGNORE_WORDS)
    return tokens

online_list = []
for p in movi_online_products:
    title = p['title']
    # Skip bundling bundles that match everything
    if title.lower().startswith('bundling'):
        continue
    images = p.get('images', [])
    if images:
        img_url = images[0]['src']
        tokens = clean_tokens(title)
        if tokens:
            online_list.append({
                'title': title,
                'tokens': tokens,
                'img_url': img_url
            })

with open(DATA_PATH, 'r', encoding='utf-8') as f:
    local_products = json.load(f)

# Filter for MOVI brand or MOVI series
movi_local = [p for p in local_products if (p.get('brand') or '').upper() == 'MOVI' or 'MOVI' in (p.get('name') or '').upper() or any(k in (p.get('name') or '').upper() for k in ['SKCUB', 'AFLO', 'NICSAL99', 'NOT SO LAZY', 'MARK ZERO', 'LOKAAL', 'PUBLIC'])]
print(f"Found {len(movi_local)} MOVI local products in catalog.")

matched_count = 0

for lp in movi_local:
    sku = lp['sku']
    name = lp['name']
    
    local_tokens = clean_tokens(name)
    if not local_tokens or len(local_tokens) < 1:
        continue

    best_match = None
    best_score = 0.0

    for op in online_list:
        overlap = len(local_tokens.intersection(op['tokens']))
        if overlap > 0:
            score = overlap / max(len(local_tokens), 1)
            min_overlap = 2 if len(local_tokens) >= 2 else 1
            if score > best_score and overlap >= min_overlap:
                best_score = score
                best_match = op

    if best_match and best_score >= 0.5:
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

print(f"Finished strict matching! Downloaded {matched_count} official MOVI product photos to img/ directory.")
