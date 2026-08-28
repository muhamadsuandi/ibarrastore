/**
 * IBARRA STORE - PRODUCT CATALOG ENGINE (100% OFFLINE-FIRST INSTANT PERFORMANCE)
 */

document.addEventListener('DOMContentLoaded', () => {
  // State
  let allProducts = [];
  let filteredProducts = [];
  let visibleCount = 24;
  const perLoad = 24;

  // DOM Elements
  const searchInput = document.getElementById('searchInput');
  const quickSearch = document.getElementById('quickSearch');
  const clearSearchBtn = document.getElementById('clearSearch');
  const categoryFilter = document.getElementById('categoryFilter');
  const brandFilter = document.getElementById('brandFilter');
  const sortFilter = document.getElementById('sortFilter');
  const categoryPills = document.getElementById('categoryPills');
  
  const productGrid = document.getElementById('productGrid');
  const emptyState = document.getElementById('emptyState');
  const resetFiltersBtn = document.getElementById('resetFilters');
  const loadMoreContainer = document.getElementById('loadMoreContainer');
  const loadMoreBtn = document.getElementById('loadMoreBtn');
  
  const showingCount = document.getElementById('showingCount');
  const totalCount = document.getElementById('totalCount');
  const totalProductsCountBadge = document.getElementById('totalProductsCount');

  // Modal Elements
  const productModal = document.getElementById('productModal');
  const closeModalBtn = document.getElementById('closeModal');
  const modalImg = document.getElementById('modalImg');
  const modalCategory = document.getElementById('modalCategory');
  const modalName = document.getElementById('modalName');
  const modalBrand = document.getElementById('modalBrand');
  const modalSku = document.getElementById('modalSku');
  const modalPrice = document.getElementById('modalPrice');

  // Theme Toggle
  const themeToggle = document.getElementById('themeToggle');
  const currentTheme = localStorage.getItem('ibarra_theme') || 'dark';
  document.documentElement.setAttribute('data-theme', currentTheme);

  themeToggle.addEventListener('click', () => {
    const nextTheme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', nextTheme);
    localStorage.setItem('ibarra_theme', nextTheme);
  });

  // Rupiah Formatter
  function formatRupiah(amount) {
    if (!amount || isNaN(amount)) return 'Rp 0';
    return 'Rp ' + Number(amount).toLocaleString('id-ID');
  }

  // Pre-computed SVG Cache for Instant 0ms Memory Access
  const svgCache = new Map();

  function getCategoryPlaceholderSvg(category, brand) {
    const cat = (category || 'UMUM').toUpperCase();
    const brandName = (brand || 'IBARRA STORE').toUpperCase();
    const cacheKey = `${cat}_${brandName}`;

    if (svgCache.has(cacheKey)) {
      return svgCache.get(cacheKey);
    }

    let bgStart = '#1e293b';
    let bgEnd = '#0f172a';
    let accentColor = '#10b981';
    let iconPath = `<circle cx="150" cy="70" r="30" fill="none" stroke="${accentColor}" stroke-width="2.5" opacity="0.6"/>
                    <path d="M140 70h20M150 60v20" stroke="${accentColor}" stroke-width="2.5"/>`;

    if (cat.includes('SALT') || cat.includes('SALTNIC')) {
      bgStart = '#064e3b';
      bgEnd = '#022c22';
      accentColor = '#34d399';
      iconPath = `<path d="M138 45h24v8h-24zM134 53h32v45a6 6 0 01-6 6h-20a6 6 0 01-6-6V53z" fill="none" stroke="${accentColor}" stroke-width="2.5"/>
                  <path d="M144 68h12M150 62v12" stroke="${accentColor}" stroke-width="2.5"/>`;
    } else if (cat.includes('LIQUID')) {
      bgStart = '#311b92';
      bgEnd = '#1a237e';
      accentColor = '#a78bfa';
      iconPath = `<path d="M150 42c-15 22-22 34-22 45a22 22 0 0044 0c0-11-7-23-22-45z" fill="none" stroke="${accentColor}" stroke-width="2.5"/>`;
    } else if (cat.includes('POD')) {
      bgStart = '#0c4a6e';
      bgEnd = '#082f49';
      accentColor = '#38bdf8';
      iconPath = `<rect x="134" y="42" width="32" height="60" rx="8" fill="none" stroke="${accentColor}" stroke-width="2.5"/>
                  <circle cx="150" cy="85" r="4" fill="${accentColor}"/>
                  <line x1="142" y1="54" x2="158" y2="54" stroke="${accentColor}" stroke-width="2"/>`;
    } else if (cat.includes('CARTRIDGE')) {
      bgStart = '#78350f';
      bgEnd = '#451a03';
      accentColor = '#fbbf24';
      iconPath = `<path d="M132 45h36v20h-36zM138 65v35h24V65" fill="none" stroke="${accentColor}" stroke-width="2.5"/>`;
    } else if (cat.includes('BATTERY') || cat.includes('MOD') || cat.includes('AIO')) {
      bgStart = '#831843';
      bgEnd = '#500724';
      accentColor = '#f472b6';
      iconPath = `<rect x="134" y="46" width="32" height="52" rx="4" fill="none" stroke="${accentColor}" stroke-width="2.5"/>
                  <line x1="150" y1="38" x2="150" y2="46" stroke="${accentColor}" stroke-width="3"/>`;
    }

    const svgStr = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200" viewBox="0 0 300 200">
      <defs>
        <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${bgStart}"/>
          <stop offset="100%" stop-color="${bgEnd}"/>
        </linearGradient>
      </defs>
      <rect width="100%" height="100%" fill="url(#bg)"/>
      <g>${iconPath}</g>
      <text x="150" y="132" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="13" font-weight="800" fill="${accentColor}" text-anchor="middle" letter-spacing="1.5">${cat}</text>
      <text x="150" y="154" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="11" font-weight="600" fill="#94a3b8" text-anchor="middle">${brandName.slice(0, 24)}</text>
    </svg>`;

    let result = 'img/noimage.png';
    try {
      result = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgStr)));
    } catch (e) {}

    svgCache.set(cacheKey, result);
    return result;
  }

  // Load Data
  async function loadData() {
    try {
      const response = await fetch('data/products.json');
      if (!response.ok) throw new Error('Gagal memuat data produk');
      
      allProducts = await response.json();
      filteredProducts = [...allProducts];

      if (totalProductsCountBadge) {
        totalProductsCountBadge.textContent = allProducts.length.toLocaleString('id-ID');
      }

      initFilters();
      applyFilters();
    } catch (err) {
      console.error('Error loading data:', err);
      productGrid.innerHTML = `<div class="empty-state">
        <div class="empty-icon"><i class="bi bi-exclamation-triangle"></i></div>
        <h3>Gagal Memuat Katalog Data</h3>
        <p>Terjadi kesalahan saat memuat file data/products.json. Pastikan file tersedia.</p>
      </div>`;
    }
  }

  // Populate Filter Dropdowns
  function initFilters() {
    const categories = [...new Set(allProducts.map(p => p.category).filter(Boolean))].sort();
    categoryFilter.innerHTML = '<option value="">Semua Kategori (All)</option>';
    categoryPills.innerHTML = '<button class="pill-btn active" data-category="">Semua</button>';

    categories.forEach(cat => {
      const opt = document.createElement('option');
      opt.value = cat;
      opt.textContent = cat;
      categoryFilter.appendChild(opt);

      const pill = document.createElement('button');
      pill.className = 'pill-btn';
      pill.dataset.category = cat;
      pill.textContent = cat;
      categoryPills.appendChild(pill);
    });

    const brandCounts = {};
    allProducts.forEach(p => {
      const b = p.brand || 'Lainnya';
      brandCounts[b] = (brandCounts[b] || 0) + 1;
    });

    const sortedBrands = Object.keys(brandCounts).sort((a, b) => brandCounts[b] - brandCounts[a]);
    brandFilter.innerHTML = '<option value="">Semua Brand (All)</option>';
    sortedBrands.forEach(b => {
      const opt = document.createElement('option');
      opt.value = b;
      opt.textContent = `${b} (${brandCounts[b]})`;
      brandFilter.appendChild(opt);
    });
  }

  // Filter & Sort Logic
  function applyFilters() {
    const query = (searchInput.value || quickSearch.value || '').trim().toLowerCase();
    const selectedCategory = categoryFilter.value;
    const selectedBrand = brandFilter.value;
    const sortVal = sortFilter.value;

    if (query) {
      clearSearchBtn.classList.remove('hidden');
    } else {
      clearSearchBtn.classList.add('hidden');
    }

    filteredProducts = allProducts.filter(p => {
      const matchQuery = !query || 
        (p.name && p.name.toLowerCase().includes(query)) ||
        (p.sku && p.sku.toLowerCase().includes(query)) ||
        (p.brand && p.brand.toLowerCase().includes(query));

      const matchCategory = !selectedCategory || p.category === selectedCategory;
      const matchBrand = !selectedBrand || p.brand === selectedBrand;

      return matchQuery && matchCategory && matchBrand;
    });

    if (sortVal === 'price-asc') {
      filteredProducts.sort((a, b) => (a.price_mrsp || 0) - (b.price_mrsp || 0));
    } else if (sortVal === 'price-desc') {
      filteredProducts.sort((a, b) => (b.price_mrsp || 0) - (a.price_mrsp || 0));
    } else if (sortVal === 'name-asc') {
      filteredProducts.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    } else if (sortVal === 'name-desc') {
      filteredProducts.sort((a, b) => (b.name || '').localeCompare(a.name || ''));
    }

    visibleCount = perLoad;
    renderGrid(true);
  }

  // Render Product Grid (100% OFFLINE Instant Fallback)
  function renderGrid(reset = false) {
    if (reset) {
      productGrid.innerHTML = '';
    }

    const currentShowing = Math.min(visibleCount, filteredProducts.length);
    showingCount.textContent = currentShowing.toLocaleString('id-ID');
    totalCount.textContent = filteredProducts.length.toLocaleString('id-ID');

    if (filteredProducts.length === 0) {
      emptyState.classList.remove('hidden');
      loadMoreContainer.classList.add('hidden');
      return;
    } else {
      emptyState.classList.add('hidden');
    }

    const startIndex = reset ? 0 : productGrid.children.length;
    const slice = filteredProducts.slice(startIndex, currentShowing);

    const fragment = document.createDocumentFragment();

    slice.forEach(p => {
      const card = document.createElement('div');
      card.className = 'product-card';
      card.dataset.sku = p.sku;

      const categoryText = p.category || 'UMUM';
      const brandText = p.brand || 'Lainnya';
      const mrspFormatted = formatRupiah(p.price_mrsp);
      const b64Svg = getCategoryPlaceholderSvg(p.category, p.brand);
      
      card.innerHTML = `
        <div class="card-image-box">
          <span class="category-tag">${categoryText}</span>
          <img src="img/${p.sku}.jpg" alt="${p.name}" loading="lazy" 
               onerror="this.onerror=null; this.parentElement.classList.add('is-svg'); this.src='${b64Svg}';">
        </div>
        <div class="card-body">
          <div class="card-brand">${brandText}</div>
          <h4 class="card-title" title="${p.name}">${p.name}</h4>
          <div class="card-footer">
            <span class="mrsp-label">MRSP (Harga Eceran)</span>
            <span class="mrsp-price">${mrspFormatted}</span>
            <span class="card-sku">SKU: ${p.sku}</span>
          </div>
        </div>
      `;

      card.addEventListener('click', () => openModal(p));
      fragment.appendChild(card);
    });

    productGrid.appendChild(fragment);

    if (visibleCount < filteredProducts.length) {
      loadMoreContainer.classList.remove('hidden');
    } else {
      loadMoreContainer.classList.add('hidden');
    }
  }

  // Modal Detail Logic
  function openModal(product) {
    const b64Svg = getCategoryPlaceholderSvg(product.category, product.brand);
    modalImg.parentElement.classList.remove('is-svg');
    modalImg.src = `img/${product.sku}.jpg`;
    
    modalImg.onerror = function() {
      this.onerror = null;
      this.parentElement.classList.add('is-svg');
      this.src = b64Svg;
    };

    modalCategory.textContent = product.category || 'UMUM';
    modalName.textContent = product.name;
    modalBrand.textContent = product.brand || 'Lainnya';
    modalSku.textContent = product.sku;
    modalPrice.textContent = formatRupiah(product.price_mrsp);

    productModal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    productModal.classList.add('hidden');
    document.body.style.overflow = '';
  }

  // Event Listeners for Search & Filter
  searchInput.addEventListener('input', () => {
    quickSearch.value = searchInput.value;
    applyFilters();
  });

  quickSearch.addEventListener('input', () => {
    searchInput.value = quickSearch.value;
    applyFilters();
  });

  clearSearchBtn.addEventListener('click', () => {
    searchInput.value = '';
    quickSearch.value = '';
    applyFilters();
  });

  categoryFilter.addEventListener('change', () => {
    const selected = categoryFilter.value;
    document.querySelectorAll('.pill-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.category === selected);
    });
    applyFilters();
  });

  brandFilter.addEventListener('change', applyFilters);
  sortFilter.addEventListener('change', applyFilters);

  categoryPills.addEventListener('click', (e) => {
    if (e.target.classList.contains('pill-btn')) {
      const selectedCategory = e.target.dataset.category;
      categoryFilter.value = selectedCategory;
      
      document.querySelectorAll('.pill-btn').forEach(btn => btn.classList.remove('active'));
      e.target.classList.add('active');

      applyFilters();
    }
  });

  resetFiltersBtn.addEventListener('click', () => {
    searchInput.value = '';
    quickSearch.value = '';
    categoryFilter.value = '';
    brandFilter.value = '';
    sortFilter.value = 'default';
    document.querySelectorAll('.pill-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.category === '');
    });
    applyFilters();
  });

  loadMoreBtn.addEventListener('click', () => {
    visibleCount += perLoad;
    renderGrid();
  });

  window.addEventListener('scroll', () => {
    if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 400) {
      if (visibleCount < filteredProducts.length) {
        visibleCount += perLoad;
        renderGrid();
      }
    }
  });

  closeModalBtn.addEventListener('click', closeModal);
  productModal.addEventListener('click', (e) => {
    if (e.target === productModal) closeModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !productModal.classList.contains('hidden')) {
      closeModal();
    }
  });

  loadData();
});
