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

# 1. Parse sitemap.xml from vapertize.id
sitemap_url = 'https://vapertize.id/sitemap.xml'
req = urllib.request.Request(sitemap_url, headers={
    'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
})

product_urls = []
try:
    with urllib.request.urlopen(req, context=ctx, timeout=12) as resp:
        content = resp.read().decode('utf-8', errors='ignore')
        locs = re.findall(r'<loc>(https://vapertize\.id/p/[^<]+)</loc>', content)
        product_urls = list(set(locs))
        print(f"Found {len(product_urls)} product URLs in vapertize.id sitemap!")
except Exception as e:
    print("Error reading sitemap:", e)

IGNORE_WORDS = {
    'liquid', 'vape', 'salt', 'nic', 'salts', 'by', 'ml', 'pack', 'pod', 'pods', 
    'freebase', 'saltnic', '30ml', '60ml', '15ml', '10ml', 'cartridge', 
    'bundling', '0.3', '0.4', '0.5', '0.6', '0.7', '0.8', '1.0', '0,3', '0,4', '0,6', '0,8', '1,0', 'ohm', 
    'v1', 'v2', 'v3', 'v4', 'v5', 'v6', 'v7', 'v8', 'v9', 'v10', 'kit', 'authentic', '3mg', '6mg', '9mg', '12mg', '25mg', '30mg', '50mg'
}

def clean_tokens(text):
    text = re.sub(r'[^a-zA-Z0-9\s]', ' ', text).lower()
    tokens = set(text.split())
    tokens.difference_update(IGNORE_WORDS)
    return tokens

# Extract product items from slug or HTML
online_list = []
print("Processing Vapertize product URLs...")

for url in product_urls:
    # URL slug format: https://vapertize.id/p/liquid-bobon-60ml-cream-mango-cheese-6mg
    slug = url.split('/p/')[-1]
    title = slug.replace('-', ' ')
    tokens = clean_tokens(title)
    if tokens:
        online_list.append({
            'url': url,
            'title': title,
            'slug': slug,
            'tokens': tokens
        })

print(f"Prepared {len(online_list)} candidate products from Vapertize.")

with open(DATA_PATH, 'r', encoding='utf-8') as f:
    local_products = json.load(f)

# Find missing images or check all local products
missing_local = [p for p in local_products if not os.path.exists(os.path.join(IMG_DIR, f"{p['sku']}.jpg"))]
print(f"Local products total: {len(local_products)} | Currently without photos: {len(missing_local)}")

matched_count = 0

for lp in local_products:
    sku = lp['sku']
    out_path = os.path.join(IMG_DIR, f"{sku}.jpg")
    
    # If image already exists, skip unless overwriting
    if os.path.exists(out_path):
        continue

    name = lp['name']
    brand = lp.get('brand', '')
    
    local_tokens = clean_tokens(name + " " + brand)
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

    if best_match and best_score >= 0.45:
        # Fetch the product HTML page to get high-res image URL from cdn.vapertize.id
        prod_url = best_match['url']
        try:
            p_req = urllib.request.Request(prod_url, headers={'User-Agent': 'Mozilla/5.0'})
            with urllib.request.urlopen(p_req, context=ctx, timeout=5) as p_resp:
                p_html = p_resp.read().decode('utf-8', errors='ignore')
                img_match = re.search(r'https://cdn\.vapertize\.id/products/[a-zA-Z0-9\-\.]+\.webp', p_html)
                if img_match:
                    img_url = img_match.group(0)
                    i_req = urllib.request.Request(img_url, headers={'User-Agent': 'Mozilla/5.0'})
                    with urllib.request.urlopen(i_req, context=ctx, timeout=5) as i_resp:
                        img_data = i_resp.read()
                        if len(img_data) > 3000:
                            with open(out_path, 'wb') as f_out:
                                f_out.write(img_data)
                            matched_count += 1
                            print(f"Matched [{sku}] '{name}'  <==>  '{best_match['title']}'")
        except Exception:
            pass

print(f"Finished Vapertize matching! Downloaded {matched_count} new official product photos to img/ directory.")
