/**
 * IBARRA STORE - PRODUCT CATALOG ENGINE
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
    // Categories
    const categories = [...new Set(allProducts.map(p => p.category).filter(Boolean))].sort();
    categoryFilter.innerHTML = '<option value="">Semua Kategori (All)</option>';
    
    // Clear dynamic pills except 'Semua'
    categoryPills.innerHTML = '<button class="pill-btn active" data-category="">Semua</button>';

    categories.forEach(cat => {
      // Dropdown option
      const opt = document.createElement('option');
      opt.value = cat;
      opt.textContent = cat;
      categoryFilter.appendChild(opt);

      // Pill Button
      const pill = document.createElement('button');
      pill.className = 'pill-btn';
      pill.dataset.category = cat;
      pill.textContent = cat;
      categoryPills.appendChild(pill);
    });

    // Brands (Sorted by popularity / count)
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

    // Show/Hide Clear Search Button
    if (query) {
      clearSearchBtn.classList.remove('hidden');
    } else {
      clearSearchBtn.classList.add('hidden');
    }

    // Filter
    filteredProducts = allProducts.filter(p => {
      const matchQuery = !query || 
        (p.name && p.name.toLowerCase().includes(query)) ||
        (p.sku && p.sku.toLowerCase().includes(query)) ||
        (p.brand && p.brand.toLowerCase().includes(query));

      const matchCategory = !selectedCategory || p.category === selectedCategory;
      const matchBrand = !selectedBrand || p.brand === selectedBrand;

      return matchQuery && matchCategory && matchBrand;
    });

    // Sort
    if (sortVal === 'price-asc') {
      filteredProducts.sort((a, b) => (a.price_mrsp || 0) - (b.price_mrsp || 0));
    } else if (sortVal === 'price-desc') {
      filteredProducts.sort((a, b) => (b.price_mrsp || 0) - (a.price_mrsp || 0));
    } else if (sortVal === 'name-asc') {
      filteredProducts.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    } else if (sortVal === 'name-desc') {
      filteredProducts.sort((a, b) => (b.name || '').localeCompare(a.name || ''));
    }

    // Reset pagination window
    visibleCount = perLoad;
    renderGrid(true);
  }

  // Render Product Grid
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
      
      card.innerHTML = `
        <div class="card-image-box">
          <span class="category-tag">${categoryText}</span>
          <img src="img/${p.sku}.jpg" alt="${p.name}" loading="lazy" onerror="if(!this.dataset.triedOnline){this.dataset.triedOnline=true;this.src='https://mrvapeindo.com/img/${p.sku}.jpg';}else{this.onerror=null;this.src='img/noimage.png';}">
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
    modalImg.dataset.triedOnline = '';
    modalImg.src = `img/${product.sku}.jpg`;
    modalImg.onerror = function() {
      if (!this.dataset.triedOnline) {
        this.dataset.triedOnline = 'true';
        this.src = `https://mrvapeindo.com/img/${product.sku}.jpg`;
      } else {
        this.onerror = null;
        this.src = 'img/noimage.png';
      }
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
    // Highlight category pill
    document.querySelectorAll('.pill-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.category === selected);
    });
    applyFilters();
  });

  brandFilter.addEventListener('change', applyFilters);
  sortFilter.addEventListener('change', applyFilters);

  // Pill Clicks
  categoryPills.addEventListener('click', (e) => {
    if (e.target.classList.contains('pill-btn')) {
      const selectedCategory = e.target.dataset.category;
      categoryFilter.value = selectedCategory;
      
      document.querySelectorAll('.pill-btn').forEach(btn => btn.classList.remove('active'));
      e.target.classList.add('active');

      applyFilters();
    }
  });

  // Reset Filters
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

  // Load More Button & Infinite Scroll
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

  // Modal Events
  closeModalBtn.addEventListener('click', closeModal);
  productModal.addEventListener('click', (e) => {
    if (e.target === productModal) closeModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !productModal.classList.contains('hidden')) {
      closeModal();
    }
  });

  // Initialize
  loadData();
});
