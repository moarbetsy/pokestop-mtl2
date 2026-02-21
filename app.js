(function () {
  'use strict';

  // Constants
  const CART_KEY = 'pokestop-cart';
  const LANG_KEY = 'pokestop-lang';
  const THEME_KEY = 'pokestop-theme';
  const WISHLIST_KEY = 'pokestop-wishlist';
  const SEARCH_DEBOUNCE_MS = 300;
  const FREE_SHIPPING_THRESHOLD = 100;
  const SHIPPING_COST = 12.99;
  const TAX_RATE = 0.14975;
  const TOAST_DURATION = 3500;

  // State
  let lang = (localStorage.getItem(LANG_KEY) || (navigator.language && navigator.language.startsWith('fr') ? 'fr' : 'en'));
  let cart = [];
  let wishlist = [];
  let shopFilters = { game: '', rarity: '', condition: '' };
  let shopSort = 'newest';
  let searchQuery = '';
  let searchTimeout = null;
  let currentPopupProduct = null;
  
  // Initialize wishlist from localStorage
  try {
    wishlist = JSON.parse(localStorage.getItem(WISHLIST_KEY) || '[]');
  } catch (e) {
    if (isDevelopment()) {
      console.error('Error loading wishlist from localStorage:', e);
    }
    wishlist = [];
  }
  
  function saveWishlist() {
    try {
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
    } catch (e) {
      if (isDevelopment()) {
        console.error('Error saving wishlist to localStorage:', e);
      }
    }
  }
  
  function isInWishlist(productId) {
    return wishlist.some(item => item.id === productId);
  }
  
  function toggleWishlist(product) {
    if (!product || !product.id) return;
    const index = wishlist.findIndex(item => item.id === product.id);
    if (index >= 0) {
      wishlist.splice(index, 1);
    } else {
      wishlist.push({
        id: product.id,
        name: lang === 'fr' ? (product.nameFr || product.name) : product.name,
        price: product.price || 0,
        image: product.image || ''
      });
    }
    saveWishlist();
    updateWishlistIcons();
    // Update wishlist page if currently viewing it
    const currentPage = getPageFromHash();
    if (currentPage === 'wishlist') {
      renderWishlistPage();
    }
  }
  
  // Theme management
  function getTheme() {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored === 'dark' || stored === 'light') return stored;
    // Respect system preference
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  }
  
  function setTheme(theme) {
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch (e) {
      if (isDevelopment()) {
        console.error('Error saving theme to localStorage:', e);
      }
    }
    document.documentElement.setAttribute('data-theme', theme);
    updateThemeToggle(theme);
  }
  
  function updateThemeToggle(theme) {
    const themeToggle = safeGetElementById('theme-toggle');
    if (!themeToggle) return;
    const sunIcon = themeToggle.querySelector('.icon-sun');
    const moonIcon = themeToggle.querySelector('.icon-moon');
    if (sunIcon && moonIcon) {
      if (theme === 'dark') {
        sunIcon.style.display = 'block';
        moonIcon.style.display = 'none';
        themeToggle.setAttribute('aria-label', lang === 'fr' ? 'Activer le mode clair' : 'Switch to light mode');
      } else {
        sunIcon.style.display = 'none';
        moonIcon.style.display = 'block';
        themeToggle.setAttribute('aria-label', lang === 'fr' ? 'Activer le mode sombre' : 'Switch to dark mode');
      }
    }
  }
  
  // Initialize theme
  const initialTheme = getTheme();
  setTheme(initialTheme);

  // Initialize cart from localStorage with error handling
  try {
    cart = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
  } catch (e) {
    if (isDevelopment()) {
      console.error('Error loading cart from localStorage:', e);
    }
    cart = [];
  }

  // Utility functions
  function isDevelopment() {
    return window.location.hostname === 'localhost' || 
           window.location.hostname === '127.0.0.1' ||
           window.location.hostname.includes('dev') ||
           window.location.hostname.includes('localhost');
  }

  function t(key) {
    try {
      return (translations[lang] && translations[lang][key]) || (translations.en && translations.en[key]) || key;
    } catch (e) {
      if (isDevelopment()) {
        console.error('Translation error for key:', key, e);
      }
      return key;
    }
  }

  function formatPrice(price) {
    if (typeof price !== 'number' || isNaN(price)) return '$0.00';
    if (price === 0) return t('price.contact') || (lang === 'fr' ? 'Contact' : 'Contact');
    return '$' + price.toFixed(2);
  }

  function validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  function safeGetElementById(id) {
    const el = document.getElementById(id);
    if (!el) {
      if (isDevelopment()) {
        console.warn(`Element with id "${id}" not found`);
      }
    }
    return el;
  }

  function sanitizeText(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  // Form loading state management
  const formLoadingStates = new Map();
  
  function setFormLoading(formId, isLoading) {
    const form = document.getElementById(formId);
    if (!form) return;
    
    const submitBtn = form.querySelector('button[type="submit"]');
    if (!submitBtn) return;
    
    if (isLoading) {
      // Store original text if not already stored
      if (!formLoadingStates.has(formId)) {
        formLoadingStates.set(formId, {
          originalText: submitBtn.textContent,
          originalDisabled: submitBtn.disabled
        });
      }
      submitBtn.disabled = true;
      submitBtn.textContent = t('form.processing') || 'Processing...';
      submitBtn.setAttribute('aria-busy', 'true');
    } else {
      const state = formLoadingStates.get(formId);
      if (state) {
        submitBtn.textContent = state.originalText;
        submitBtn.disabled = state.originalDisabled;
        submitBtn.removeAttribute('aria-busy');
      }
    }
  }

  function setButtonLoading(button, isLoading) {
    if (!button) return;
    
    if (isLoading) {
      if (!button.dataset.originalText) {
        button.dataset.originalText = button.textContent;
      }
      button.disabled = true;
      button.textContent = t('form.processing') || 'Processing...';
      button.setAttribute('aria-busy', 'true');
    } else {
      if (button.dataset.originalText) {
        button.textContent = button.dataset.originalText;
        delete button.dataset.originalText;
      }
      button.disabled = false;
      button.removeAttribute('aria-busy');
    }
  }

  function setLang(newLang) {
    lang = newLang;
    try {
      localStorage.setItem(LANG_KEY, newLang);
    } catch (e) {
      if (isDevelopment()) {
        console.error('Error saving language to localStorage:', e);
      }
    }
    document.documentElement.lang = newLang;
    const langLabel = document.querySelector('.lang-label');
    if (langLabel) langLabel.textContent = lang === 'en' ? 'FR' : 'EN';
    const langBtn = safeGetElementById('lang-btn');
    if (langBtn) {
      const currentLang = lang === 'en' ? 'English' : 'Français';
      const targetLang = lang === 'en' ? 'French' : 'English';
      langBtn.setAttribute('aria-label', `Current language: ${currentLang}, switch to ${targetLang}`);
    }
    updateI18n();
    renderContactInfo();
    renderFAQ();
    renderCartSummary();
    renderAccountSections();
    renderNotFound();
    // Update breadcrumbs
    const currentPage = getPageFromHash();
    renderBreadcrumb(currentPage);
    updateWishlistIcons();
    // Render wishlist page if on wishlist page
    if (currentPage === 'wishlist') renderWishlistPage();
    const searchInput = safeGetElementById('search-input');
    if (searchInput) searchInput.placeholder = t('nav.search');
    const footerEmail = safeGetElementById('footer-email');
    if (footerEmail) footerEmail.placeholder = t('footer.email_placeholder');
    const passwordLabel = safeGetElementById('password-label');
    if (passwordLabel) passwordLabel.textContent = lang === 'fr' ? 'Mot de passe' : 'Password';
  }

  function updateI18n() {
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (key) el.textContent = t(key);
    });
    document.querySelectorAll('[data-i18n-opt]').forEach((el) => {
      const key = el.getAttribute('data-i18n-opt');
      if (key) el.textContent = t(key);
    });
  }

  function getPageFromHash() {
    const h = window.location.hash.slice(1) || 'home';
    const validPages = ['home', 'shop', 'about', 'contact', 'faq', 'cart', 'account', 'wishlist', 'privacy', 'terms', 'shipping'];
    if (validPages.indexOf(h) >= 0) return h;
    if (h === '') return 'home';
    return '404';
  }
  
  function renderWishlistPage() {
    const emptyEl = safeGetElementById('wishlist-empty');
    const gridEl = safeGetElementById('wishlist-grid');
    const countEl = safeGetElementById('wishlist-results-count');
    
    if (!gridEl) return;
    
    const wishlistProducts = products.filter(p => isInWishlist(p.id));
    
    if (countEl) {
      countEl.textContent = `${wishlistProducts.length} ${wishlistProducts.length === 1 ? (lang === 'fr' ? 'article' : 'item') : (lang === 'fr' ? 'articles' : 'items')}`;
    }
    
    if (wishlistProducts.length === 0) {
      if (emptyEl) emptyEl.style.display = 'block';
      gridEl.style.display = 'none';
      return;
    }
    
    if (emptyEl) emptyEl.style.display = 'none';
    gridEl.style.display = 'grid';
    renderProductGrid('wishlist-grid', wishlistProducts);
  }

  function renderBreadcrumb(pageId) {
    const breadcrumbMap = {
      'shop': { key: 'nav.shop', href: '#shop' },
      'about': { key: 'nav.about', href: '#about' },
      'contact': { key: 'nav.contact', href: '#contact' },
      'faq': { key: 'nav.faq', href: '#faq' },
      'wishlist': { key: 'wishlist.title', href: '#wishlist' },
      'account': { key: 'account.title', href: '#account' }
    };
    
    const breadcrumbEl = safeGetElementById('breadcrumb-' + pageId);
    if (!breadcrumbEl) return;
    
    const ol = breadcrumbEl.querySelector('ol');
    if (!ol) return;
    
    ol.textContent = '';
    
    // Current page only (no Home link)
    if (breadcrumbMap[pageId]) {
      const currentLi = document.createElement('li');
      currentLi.setAttribute('aria-current', 'page');
      currentLi.textContent = t(breadcrumbMap[pageId].key);
      ol.appendChild(currentLi);
    }
  }

  function showPage(pageId) {
    document.querySelectorAll('.page').forEach((p) => { p.classList.remove('active'); });
    const el = safeGetElementById('page-' + pageId);
    if (el) el.classList.add('active');

    document.querySelectorAll('header nav a, .mobile-menu a').forEach((a) => {
      const href = a.getAttribute('href');
      if (href === '#' + pageId || (pageId === 'home' && (href === '#' || href === ''))) {
        a.classList.add('active');
      } else {
        a.classList.remove('active');
      }
    });

    // Update breadcrumbs
    renderBreadcrumb(pageId);

    try {
      if (pageId === 'shop') {
        renderShopFilters();
        renderShopGrid();
      }
      if (pageId === 'cart') renderCartPage();
      if (pageId === 'wishlist') renderWishlistPage();
      if (pageId === 'faq') renderFAQ();
      if (pageId === 'account') renderAccountSections();
      if (pageId === 'privacy' || pageId === 'terms' || pageId === 'shipping') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch (e) {
      if (isDevelopment()) {
        console.error('Error rendering page:', pageId, e);
      }
    }
  }

  // Cart functions
  function addToCart(item) {
    if (!item || !item.id) {
      if (isDevelopment()) {
        console.error('Invalid item added to cart');
      }
      return;
    }
    const existing = cart.find((x) => x.id === item.id);
    if (existing) {
      existing.quantity = (existing.quantity || 1) + 1;
    } else {
      cart.push({
        id: item.id,
        name: item.name || '',
        price: item.price || 0,
        image: item.image || '',
        quantity: 1
      });
    }
    saveCart();
    updateCartBadge();
  }

  function removeFromCart(id) {
    cart = cart.filter((x) => x.id !== id);
    saveCart();
    updateCartBadge();
  }

  function updateCartQuantity(id, delta) {
    const item = cart.find((x) => x.id === id);
    if (!item) return;
    item.quantity = Math.max(0, (item.quantity || 1) + delta);
    if (item.quantity <= 0) {
      removeFromCart(id);
    } else {
      saveCart();
    }
    updateCartBadge();
    renderCartPage();
  }

  function saveCart() {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch (e) {
      if (isDevelopment()) {
        console.error('Error saving cart to localStorage:', e);
      }
    }
  }

  function totalCartItems() {
    return cart.reduce((sum, x) => sum + (x.quantity || 1), 0);
  }

  function updateCartBadge() {
    const badge = safeGetElementById('cart-badge');
    if (!badge) return;
    const n = totalCartItems();
    badge.textContent = n;
    badge.style.display = n > 0 ? 'flex' : 'none';
  }

  // Product popup with enhanced focus management
  let previousFocusElement = null;
  let popupFocusableElements = [];
  let popupFirstFocusable = null;
  let popupLastFocusable = null;

  function updatePopupFocusableElements() {
    const popup = safeGetElementById('product-popup');
    if (!popup) return;
    const focusableSelectors = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
    popupFocusableElements = Array.from(popup.querySelectorAll(focusableSelectors));
    popupFirstFocusable = popupFocusableElements[0];
    popupLastFocusable = popupFocusableElements[popupFocusableElements.length - 1];
  }

  function trapPopupFocus(e) {
    if (e.key !== 'Tab') return;
    const overlay = safeGetElementById('product-popup-overlay');
    if (!overlay || overlay.classList.contains('hidden')) return;
    
    updatePopupFocusableElements();
    if (popupFocusableElements.length === 0) return;

    if (e.shiftKey) {
      if (document.activeElement === popupFirstFocusable) {
        e.preventDefault();
        popupLastFocusable.focus();
      }
    } else {
      if (document.activeElement === popupLastFocusable) {
        e.preventDefault();
        popupFirstFocusable.focus();
      }
    }
  }

  function openProductPopup(product) {
    if (!product) return;
    currentPopupProduct = product;
    previousFocusElement = document.activeElement;
    const overlay = safeGetElementById('product-popup-overlay');
    const popup = safeGetElementById('product-popup');
    const imgEl = safeGetElementById('product-popup-image');
    const titleEl = safeGetElementById('product-popup-title');
    const priceEl = safeGetElementById('product-popup-price');
    const statusEl = safeGetElementById('product-popup-status');
    const buyBtn = safeGetElementById('product-popup-buy');
    if (!overlay || !popup || !imgEl || !titleEl || !priceEl || !statusEl || !buyBtn) return;
    const name = lang === 'fr' ? (product.nameFr || product.name) : product.name;
    const imageUrl = product.image || '';
    imgEl.src = imageUrl;
    imgEl.alt = name || '';
    imgEl.onload = function() {
      this.classList.add('loaded');
    };
    imgEl.onerror = function() {
      // Show placeholder if image fails to load
      this.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="300" height="300"%3E%3Crect width="300" height="300" fill="%23f0f0f0"/%3E%3Ctext x="50%25" y="50%25" text-anchor="middle" dy=".3em" fill="%23999" font-family="sans-serif" font-size="14"%3EImage not available%3C/text%3E%3C/svg%3E';
      this.classList.add('loaded');
    };
    titleEl.textContent = name || '';
    priceEl.textContent = formatPrice(product.price || 0);
    statusEl.textContent = (product.stock === 0) ? (lang === 'fr' ? 'Vendu' : 'Sold') : (lang === 'fr' ? 'Disponible' : 'Available');
    buyBtn.textContent = (product.stock === 0) ? (lang === 'fr' ? 'Indisponible' : 'Unavailable') : (lang === 'fr' ? 'Ajouter au panier' : 'Add to Cart');
    buyBtn.disabled = product.stock === 0;
    overlay.classList.remove('hidden');
    overlay.setAttribute('aria-hidden', 'false');
    
    // Announce modal opening
    const announcement = document.createElement('div');
    announcement.setAttribute('role', 'status');
    announcement.setAttribute('aria-live', 'polite');
    announcement.setAttribute('aria-atomic', 'true');
    announcement.className = 'sr-only';
    announcement.textContent = lang === 'fr' ? `Popup produit ouvert: ${name}` : `Product popup opened: ${name}`;
    document.body.appendChild(announcement);
    setTimeout(() => announcement.remove(), 1000);
    
    // Set focus to title (or first focusable element)
    updatePopupFocusableElements();
    setTimeout(() => {
      if (titleEl) {
        titleEl.setAttribute('tabindex', '-1');
        titleEl.focus();
      } else if (popupFirstFocusable) {
        popupFirstFocusable.focus();
      }
    }, 100);
    
    // Add focus trap
    document.addEventListener('keydown', trapPopupFocus);
  }

  function closeProductPopup() {
    const overlay = safeGetElementById('product-popup-overlay');
    if (overlay) {
      overlay.classList.add('hidden');
      overlay.setAttribute('aria-hidden', 'true');
    }
    
    // Announce modal closing
    const announcement = document.createElement('div');
    announcement.setAttribute('role', 'status');
    announcement.setAttribute('aria-live', 'polite');
    announcement.setAttribute('aria-atomic', 'true');
    announcement.className = 'sr-only';
    announcement.textContent = lang === 'fr' ? 'Popup produit fermé' : 'Product popup closed';
    document.body.appendChild(announcement);
    setTimeout(() => announcement.remove(), 1000);
    
    // Remove focus trap
    document.removeEventListener('keydown', trapPopupFocus);
    
    // Return focus to previous element
    if (previousFocusElement && typeof previousFocusElement.focus === 'function') {
      previousFocusElement.focus();
    }
    previousFocusElement = null;
    currentPopupProduct = null;
  }

  function updateWishlistIcons() {
    document.querySelectorAll('.wishlist-btn').forEach(btn => {
      const productId = parseInt(btn.getAttribute('data-product-id'), 10);
      const isWishlisted = isInWishlist(productId);
      btn.setAttribute('aria-pressed', isWishlisted.toString());
      btn.classList.toggle('active', isWishlisted);
      const icon = btn.querySelector('svg');
      if (icon) {
        icon.innerHTML = isWishlisted 
          ? '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>'
          : '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" fill="none" stroke="currentColor" stroke-width="2"/>';
      }
    });
  }

  // Image zoom/lightbox functionality
  function openImageZoom(imageUrl, imageAlt) {
    const zoomOverlay = document.createElement('div');
    zoomOverlay.className = 'image-zoom-overlay';
    zoomOverlay.setAttribute('role', 'dialog');
    zoomOverlay.setAttribute('aria-modal', 'true');
    zoomOverlay.setAttribute('aria-label', lang === 'fr' ? 'Image agrandie' : 'Zoomed image');
    zoomOverlay.innerHTML = `
      <button type="button" class="image-zoom-close" aria-label="${lang === 'fr' ? 'Fermer' : 'Close'}">&times;</button>
      <img src="${sanitizeText(imageUrl)}" alt="${sanitizeText(imageAlt)}" class="image-zoom-img" />
    `;
    document.body.appendChild(zoomOverlay);
    document.body.style.overflow = 'hidden';
    
    const closeBtn = zoomOverlay.querySelector('.image-zoom-close');
    const closeZoom = () => {
      zoomOverlay.remove();
      document.body.style.overflow = '';
    };
    
    closeBtn.addEventListener('click', closeZoom);
    zoomOverlay.addEventListener('click', (e) => {
      if (e.target === zoomOverlay) closeZoom();
    });
    document.addEventListener('keydown', function escHandler(e) {
      if (e.key === 'Escape') {
        closeZoom();
        document.removeEventListener('keydown', escHandler);
      }
    });
    
    setTimeout(() => closeBtn.focus(), 100);
  }

  // Product card rendering using DOM methods (XSS safe)
  function createProductCard(product, showAdded) {
    if (!product) return null;
    const name = lang === 'fr' ? (product.nameFr || product.name) : product.name;
    const price = product.price || 0;
    const stock = product.stock || 0;
    
    const card = document.createElement('div');
    card.className = 'group vault-card product-card holo-shimmer rounded-lg';
    card.setAttribute('data-product-id', product.id);
    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');
    card.setAttribute('aria-label', name);

    const imgWrap = document.createElement('div');
    imgWrap.className = 'img-wrap';

    const img = document.createElement('img');
    const imageUrl = product.image || '';
    img.src = imageUrl;
    img.alt = name || '';
    img.loading = 'lazy';
    img.style.cursor = 'zoom-in';
    img.onload = function() {
      this.classList.add('loaded');
    };
    img.onerror = function() {
      // Show placeholder if image fails to load
      this.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="300" height="400"%3E%3Crect width="300" height="400" fill="%23f0f0f0"/%3E%3Ctext x="50%25" y="50%25" text-anchor="middle" dy=".3em" fill="%23999" font-family="sans-serif" font-size="14"%3EImage not available%3C/text%3E%3C/svg%3E';
      this.classList.add('loaded');
    };
    img.addEventListener('click', (e) => {
      e.stopPropagation();
      if (imageUrl) openImageZoom(imageUrl, name);
    });
    imgWrap.appendChild(img);
    
    // Wishlist button
    const wishlistBtn = document.createElement('button');
    wishlistBtn.type = 'button';
    wishlistBtn.className = 'wishlist-btn';
    wishlistBtn.setAttribute('data-product-id', product.id);
    wishlistBtn.setAttribute('aria-label', lang === 'fr' ? 'Ajouter aux favoris' : 'Add to wishlist');
    wishlistBtn.setAttribute('aria-pressed', isInWishlist(product.id).toString());
    wishlistBtn.setAttribute('title', lang === 'fr' ? 'Ajouter aux favoris' : 'Add to wishlist');
    const wishlistSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    wishlistSvg.setAttribute('viewBox', '0 0 24 24');
    wishlistSvg.setAttribute('fill', 'none');
    wishlistSvg.setAttribute('stroke', 'currentColor');
    wishlistSvg.setAttribute('stroke-width', '2');
    wishlistSvg.setAttribute('width', '20');
    wishlistSvg.setAttribute('height', '20');
    const wishlistPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    wishlistPath.setAttribute('d', 'M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z');
    wishlistSvg.appendChild(wishlistPath);
    wishlistBtn.appendChild(wishlistSvg);
    wishlistBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleWishlist(product);
    });
    if (isInWishlist(product.id)) wishlistBtn.classList.add('active');
    imgWrap.appendChild(wishlistBtn);

    const overlay = document.createElement('div');
    overlay.className = 'overlay';
    imgWrap.appendChild(overlay);

    // Card info stripe
    const gradeMatch = name.match(/(?:PSA|Psa|BGS|CGC)\s*(\d+(?:\.\d+)?)/i);
    const rawGrade = product.grade || (gradeMatch ? gradeMatch[0] : '') || '';
    const grade = rawGrade.replace(/^Psa\s*/i, 'PSA ');
    const condition = product.condition ? t('condition.' + product.condition) : '';
    const rarity = product.rarity ? t('rarity.' + product.rarity) : '';
    const stripeParts = [grade, condition, rarity].filter(Boolean);
    
    if (stripeParts.length) {
      const stripe = document.createElement('div');
      stripe.className = 'card-info-stripe';
      stripe.textContent = stripeParts.join(' · ');
      imgWrap.appendChild(stripe);
    }

    // Badge
    if (product.badge) {
      const badge = document.createElement('span');
      badge.className = `badge ${product.badge}`;
      badge.setAttribute('data-i18n', `featured.${product.badge}`);
      badge.textContent = t(`featured.${product.badge}`);
      imgWrap.appendChild(badge);
    }

    // Add to cart button
    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'add-cart';
    addBtn.setAttribute('data-product-id', product.id);
    addBtn.setAttribute('aria-label', t('shop.added') || 'Add to cart');
    if (stock === 0) addBtn.disabled = true;
    
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('width', '16');
    svg.setAttribute('height', '16');
    const path1 = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path1.setAttribute('d', 'M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z');
    const line1 = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line1.setAttribute('x1', '3');
    line1.setAttribute('y1', '6');
    line1.setAttribute('x2', '21');
    line1.setAttribute('y2', '6');
    const path2 = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path2.setAttribute('d', 'M16 10a4 4 0 0 1-8 0');
    svg.appendChild(path1);
    svg.appendChild(line1);
    svg.appendChild(path2);
    addBtn.appendChild(svg);
    imgWrap.appendChild(addBtn);

    card.appendChild(imgWrap);

    const info = document.createElement('div');
    info.className = 'info';

    const h3 = document.createElement('h3');
    h3.textContent = name || '';
    info.appendChild(h3);

    const priceWrap = document.createElement('div');
    priceWrap.style.display = 'flex';
    priceWrap.style.alignItems = 'center';
    priceWrap.style.justifyContent = 'space-between';
    priceWrap.style.marginTop = 'auto';

    const priceSpan = document.createElement('span');
    priceSpan.className = 'price';
    priceSpan.textContent = formatPrice(price);
    priceWrap.appendChild(priceSpan);

    if (showAdded) {
      const addedMsg = document.createElement('span');
      addedMsg.className = 'added-msg';
      addedMsg.textContent = t('shop.added');
      priceWrap.appendChild(addedMsg);
    }

    info.appendChild(priceWrap);
    card.appendChild(info);

    return card;
  }

  function renderProductGrid(containerId, list) {
    const el = safeGetElementById(containerId);
    if (!el) return;
    
    // Clear existing content
    el.textContent = '';
    
    list.forEach((p) => {
      const card = createProductCard(p, false);
      if (card) el.appendChild(card);
    });

    // Update wishlist icons
    updateWishlistIcons();

    // Add event listeners
    el.querySelectorAll('.add-cart').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const id = parseInt(btn.getAttribute('data-product-id'), 10);
        const product = products.find((p) => p.id === id);
        if (product) {
          addToCart({
            id: product.id,
            name: lang === 'fr' ? (product.nameFr || product.name) : product.name,
            price: product.price || 0,
            image: product.image || ''
          });
          const card = btn.closest('.product-card');
          const wrap = card ? card.querySelector('.info > div') : null;
          if (wrap) {
            const addedSpan = wrap.querySelector('.added-msg');
            if (addedSpan) addedSpan.remove();
            const add = document.createElement('span');
            add.className = 'added-msg';
            add.textContent = t('shop.added');
            wrap.appendChild(add);
            setTimeout(() => { add.remove(); }, 1500);
          }
        }
      });
    });

    el.querySelectorAll('.product-card').forEach((card) => {
      const id = parseInt(card.getAttribute('data-product-id'), 10);
      const product = products.find((p) => p.id === id);
      if (!product) return;
      const openPopup = (e) => {
        if (e.target.closest('.add-cart')) return;
        e.preventDefault();
        openProductPopup(product);
      };
      card.addEventListener('click', openPopup);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openPopup(e);
        }
      });
    });
  }

  function renderHome() {
    // Compute featured and new arrivals lists dynamically
    const productsWithBadge = products.filter((p) => p.badge);
    const featuredList = productsWithBadge.length
      ? productsWithBadge.slice(0, 8)
      : products.slice(0, 8);
    const newArrivalsProducts = products.filter((p) => p.badge === 'new');
    const newArrivalsList = newArrivalsProducts.length
      ? newArrivalsProducts.slice(0, 4)
      : products.slice(0, 4);
    
    renderProductGrid('featured-products', featuredList);
    renderProductGrid('new-arrivals', newArrivalsList);
  }

  // Search functionality
  function performSearch() {
    if (window.location.hash.slice(1) === 'shop') {
      renderShopGrid();
    }
  }

  function handleSearchInput(e) {
    searchQuery = e.target.value.trim().toLowerCase();
    if (searchTimeout) clearTimeout(searchTimeout);
    searchTimeout = setTimeout(performSearch, SEARCH_DEBOUNCE_MS);
  }

  function getFilteredProducts() {
    let list = products.slice();
    
    // Apply search filter
    if (searchQuery) {
      list = list.filter((p) => {
        const name = (lang === 'fr' ? (p.nameFr || p.name) : p.name).toLowerCase();
        return name.includes(searchQuery);
      });
    }
    
    // Apply other filters
    if (shopFilters.game) list = list.filter((p) => p.category === shopFilters.game);
    if (shopFilters.rarity) list = list.filter((p) => p.rarity === shopFilters.rarity);
    if (shopFilters.condition) list = list.filter((p) => p.condition === shopFilters.condition);
    
    // Apply sorting
    if (shopSort === 'price_low') {
      list.sort((a, b) => (a.price || 0) - (b.price || 0));
    } else if (shopSort === 'price_high') {
      list.sort((a, b) => (b.price || 0) - (a.price || 0));
    } else if (shopSort === 'name') {
      list.sort((a, b) => {
        const nameA = (lang === 'fr' ? (a.nameFr || a.name) : a.name).toLowerCase();
        const nameB = (lang === 'fr' ? (b.nameFr || b.name) : b.name).toLowerCase();
        return nameA.localeCompare(nameB);
      });
    }
    
    return list;
  }

  function renderShopFilters() {
    const catMap = {
      'pokemon-cards': 'cat.pokemon_cards',
      'yugioh': 'cat.yugioh',
      'mtg': 'cat.mtg',
      'n64': 'cat.n64',
      'marketplace': 'cat.marketplace'
    };

    const createFilterSection = (titleKey, options, key, prefix) => {
      const section = document.createElement('div');
      section.className = 'filter-section';
      
      const h4 = document.createElement('h4');
      h4.textContent = t(titleKey);
      section.appendChild(h4);

      options.forEach((opt) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `filter-opt${shopFilters[key] === opt ? ' active' : ''}`;
        btn.setAttribute('data-filter', key);
        btn.setAttribute('data-value', opt);
        const labelKey = prefix === 'cat' ? (catMap[opt] || `${prefix}.${opt}`) : `${prefix}.${opt}`;
        btn.textContent = t(labelKey);
        btn.addEventListener('click', () => {
          shopFilters[key] = shopFilters[key] === opt ? '' : opt;
          renderShopFilters();
          renderShopGrid();
        });
        section.appendChild(btn);
      });

      return section;
    };

    const gameFilter = safeGetElementById('filter-game');
    const rarityFilter = safeGetElementById('filter-rarity');
    const conditionFilter = safeGetElementById('filter-condition');
    
    if (gameFilter) {
      gameFilter.textContent = '';
      gameFilter.appendChild(createFilterSection('shop.game', gameFilters, 'game', 'cat'));
    }
    if (rarityFilter) {
      rarityFilter.textContent = '';
      rarityFilter.appendChild(createFilterSection('shop.rarity', rarityFilters, 'rarity', 'rarity'));
    }
    if (conditionFilter) {
      conditionFilter.textContent = '';
      conditionFilter.appendChild(createFilterSection('shop.condition', conditionFilters, 'condition', 'condition'));
    }

    const clearBtn = safeGetElementById('clear-filters');
    const hasFilters = shopFilters.game || shopFilters.rarity || shopFilters.condition;
    if (clearBtn) {
      clearBtn.style.display = hasFilters ? 'block' : 'none';
      clearBtn.onclick = () => {
        shopFilters = { game: '', rarity: '', condition: '' };
        searchQuery = '';
        const searchInput = safeGetElementById('search-input');
        if (searchInput) searchInput.value = '';
        renderShopFilters();
        renderShopGrid();
      };
    }
  }

  function renderShopGrid() {
    const list = getFilteredProducts();
    const resultsCount = safeGetElementById('shop-results-count');
    const noResults = safeGetElementById('shop-no-results');
    const shopGrid = safeGetElementById('shop-grid');
    
    if (resultsCount) resultsCount.textContent = `${list.length} ${t('shop.results')}`;
    if (noResults) noResults.style.display = list.length ? 'none' : 'block';
    if (shopGrid) shopGrid.style.display = list.length ? 'grid' : 'none';
    
    renderProductGrid('shop-grid', list);
    
    const clearBtn = document.querySelector('#shop-no-results button');
    if (clearBtn) {
      clearBtn.onclick = () => {
        shopFilters = { game: '', rarity: '', condition: '' };
        searchQuery = '';
        const searchInput = safeGetElementById('search-input');
        if (searchInput) searchInput.value = '';
        renderShopFilters();
        renderShopGrid();
      };
    }
  }



  const valueKeys = ['auth', 'trust', 'community', 'quality'];
  const valueIcons = [
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>',
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>'
  ];

  function renderAboutValues() {
    const cont = safeGetElementById('about-values');
    if (!cont) return;
    cont.textContent = '';
    
    valueKeys.forEach((key, i) => {
      const card = document.createElement('div');
      card.className = 'vault-card value-card';
      
      const iconWrap = document.createElement('div');
      iconWrap.className = 'icon-wrap';
      // SVG icons are trusted (hardcoded), so innerHTML is safe here
      iconWrap.innerHTML = valueIcons[i];
      card.appendChild(iconWrap);
      
      const h3 = document.createElement('h3');
      h3.setAttribute('data-i18n', `about.${key}`);
      h3.textContent = t(`about.${key}`);
      card.appendChild(h3);
      
      const p = document.createElement('p');
      p.setAttribute('data-i18n', `about.${key}_desc`);
      p.textContent = t(`about.${key}_desc`);
      card.appendChild(p);
      
      cont.appendChild(card);
    });
  }

  function renderContactInfo() {
    const details = [
      { titleKey: 'contact.address', detail: '1234 Rue Sainte-Catherine O, Montréal, QC H3G 1P1' },
      { titleKey: 'contact.hours', detail: lang === 'fr' ? 'Lun-Ven: 10h - 18h HNE\nSam: 11h - 17h\nDim: Fermé' : 'Mon-Fri: 10am - 6pm EST\nSat: 11am - 5pm\nSun: Closed' },
      { titleKey: 'Email', detail: 'info@pokestopmtl.com\nsupport@pokestopmtl.com' }
    ];
    const icons = [
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>',
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>'
    ];
    
    const cont = safeGetElementById('contact-info-cards');
    if (!cont) return;
    cont.textContent = '';
    
    details.forEach((d, i) => {
      const card = document.createElement('div');
      card.className = 'vault-card contact-info-card';
      
      const iconWrap = document.createElement('div');
      iconWrap.className = 'icon-wrap';
      iconWrap.innerHTML = icons[i];
      card.appendChild(iconWrap);
      
      const div = document.createElement('div');
      const title = d.titleKey.indexOf('.') >= 0 ? t(d.titleKey) : d.titleKey;
      const h3 = document.createElement('h3');
      h3.textContent = title;
      div.appendChild(h3);
      
      const p = document.createElement('p');
      // Safely handle line breaks without innerHTML
      const lines = d.detail.split('\n');
      lines.forEach((line, idx) => {
        if (idx > 0) p.appendChild(document.createElement('br'));
        p.appendChild(document.createTextNode(line));
      });
      div.appendChild(p);
      
      card.appendChild(div);
      cont.appendChild(card);
    });
  }

  function renderFAQ() {
    const cont = safeGetElementById('faq-list');
    if (!cont) return;
    cont.textContent = '';
    
    faqItems.forEach((item, i) => {
      const faqItem = document.createElement('div');
      faqItem.className = 'faq-item vault-card rounded-lg';
      faqItem.setAttribute('data-faq-index', i);
      
      const btn = document.createElement('button');
      btn.type = 'button';
      
      const span = document.createElement('span');
      span.textContent = lang === 'fr' ? item.questionFr : item.question;
      btn.appendChild(span);
      
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('fill', 'none');
      svg.setAttribute('stroke', 'currentColor');
      svg.setAttribute('stroke-width', '2');
      svg.setAttribute('width', '20');
      svg.setAttribute('height', '20');
      const polyline = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
      polyline.setAttribute('points', '6 9 12 15 18 9');
      svg.appendChild(polyline);
      btn.appendChild(svg);
      
      const content = document.createElement('div');
      content.className = 'content';
      content.style.display = 'none';
      const p = document.createElement('p');
      p.textContent = lang === 'fr' ? item.answerFr : item.answer;
      content.appendChild(p);
      
      btn.addEventListener('click', () => {
        const open = content.style.display === 'block';
        cont.querySelectorAll('.faq-item').forEach((x) => {
          x.classList.remove('open');
          x.querySelector('.content').style.display = 'none';
        });
        if (!open) {
          faqItem.classList.add('open');
          content.style.display = 'block';
        }
      });
      
      faqItem.appendChild(btn);
      faqItem.appendChild(content);
      cont.appendChild(faqItem);
    });
  }

  function renderCartPage() {
    const emptyEl = safeGetElementById('cart-empty');
    const contentEl = safeGetElementById('cart-content');
    
    if (cart.length === 0) {
      if (emptyEl) emptyEl.style.display = 'block';
      if (contentEl) contentEl.style.display = 'none';
      return;
    }
    
    if (emptyEl) emptyEl.style.display = 'none';
    if (contentEl) contentEl.style.display = 'block';

    const itemsEl = safeGetElementById('cart-items');
    if (!itemsEl) return;
    itemsEl.textContent = '';
    
    cart.forEach((item) => {
      // Create article element for cart item
      const cartItem = document.createElement('article');
      cartItem.className = 'flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-6 p-4 md:p-5 bg-white rounded-2xl border border-gray-100 shadow-sm transition-shadow hover:shadow-md';
      cartItem.setAttribute('data-cart-id', item.id);

      // Product Image Container
      const imgContainer = document.createElement('div');
      imgContainer.className = 'w-full sm:w-32 sm:h-32 shrink-0 aspect-square rounded-xl overflow-hidden border border-gray-100 bg-gray-50';
      const img = document.createElement('img');
      img.src = item.image || '';
      img.alt = item.name || '';
      img.className = 'w-full h-full object-cover';
      imgContainer.appendChild(img);
      cartItem.appendChild(imgContainer);

      // Product Details & Controls Container
      const detailsContainer = document.createElement('div');
      detailsContainer.className = 'flex-1 flex flex-col w-full';

      // Top Row: Title, Unit Price, Total Price
      const topRow = document.createElement('div');
      topRow.className = 'flex justify-between items-start';

      const titlePriceContainer = document.createElement('div');
      const h3 = document.createElement('h3');
      h3.className = 'text-lg font-bold text-gray-900 line-clamp-2';
      h3.textContent = item.name || '';
      titlePriceContainer.appendChild(h3);

      const unitPrice = document.createElement('p');
      unitPrice.className = 'text-sm font-medium text-gray-500 mt-1';
      unitPrice.textContent = formatPrice(item.price || 0);
      titlePriceContainer.appendChild(unitPrice);
      topRow.appendChild(titlePriceContainer);

      // Total Price (hidden on mobile, shown on sm+)
      const totalPrice = document.createElement('div');
      totalPrice.className = 'text-lg font-bold text-gray-900 hidden sm:block';
      totalPrice.textContent = formatPrice((item.price || 0) * (item.quantity || 1));
      topRow.appendChild(totalPrice);

      detailsContainer.appendChild(topRow);

      // Action Bar: Quantity + Remove
      const actionBar = document.createElement('div');
      actionBar.className = 'flex items-center justify-between sm:justify-start gap-6 mt-4 md:mt-6';

      // Quantity Pill UI
      const qtyWrap = document.createElement('div');
      qtyWrap.className = 'flex items-center border border-gray-200 rounded-full bg-gray-50 shadow-sm';

      const minusBtn = document.createElement('button');
      minusBtn.type = 'button';
      minusBtn.className = 'qty-minus w-10 h-10 flex items-center justify-center text-gray-600 hover:text-red-600 hover:bg-gray-100 rounded-l-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500';
      minusBtn.setAttribute('aria-label', 'Decrease quantity');
      const minusIcon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      minusIcon.setAttribute('class', 'w-4 h-4');
      minusIcon.setAttribute('fill', 'none');
      minusIcon.setAttribute('stroke', 'currentColor');
      minusIcon.setAttribute('viewBox', '0 0 24 24');
      minusIcon.setAttribute('stroke-width', '2.5');
      const minusPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      minusPath.setAttribute('stroke-linecap', 'round');
      minusPath.setAttribute('stroke-linejoin', 'round');
      minusPath.setAttribute('d', 'M20 12H4');
      minusIcon.appendChild(minusPath);
      minusBtn.appendChild(minusIcon);
      minusBtn.onclick = () => updateCartQuantity(item.id, -1);
      qtyWrap.appendChild(minusBtn);

      const qty = document.createElement('span');
      qty.className = 'qty w-8 text-center font-semibold text-gray-900 font-mono text-sm';
      qty.setAttribute('aria-live', 'polite');
      qty.textContent = item.quantity || 1;
      qtyWrap.appendChild(qty);

      const plusBtn = document.createElement('button');
      plusBtn.type = 'button';
      plusBtn.className = 'qty-plus w-10 h-10 flex items-center justify-center text-gray-600 hover:text-red-600 hover:bg-gray-100 rounded-r-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500';
      plusBtn.setAttribute('aria-label', 'Increase quantity');
      const plusIcon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      plusIcon.setAttribute('class', 'w-4 h-4');
      plusIcon.setAttribute('fill', 'none');
      plusIcon.setAttribute('stroke', 'currentColor');
      plusIcon.setAttribute('viewBox', '0 0 24 24');
      plusIcon.setAttribute('stroke-width', '2.5');
      const plusPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      plusPath.setAttribute('stroke-linecap', 'round');
      plusPath.setAttribute('stroke-linejoin', 'round');
      plusPath.setAttribute('d', 'M12 4v16m8-8H4');
      plusIcon.appendChild(plusPath);
      plusBtn.appendChild(plusIcon);
      plusBtn.onclick = () => updateCartQuantity(item.id, 1);
      qtyWrap.appendChild(plusBtn);

      actionBar.appendChild(qtyWrap);

      // Remove Button
      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'cart-remove flex items-center gap-1.5 text-sm font-medium text-gray-400 hover:text-red-600 transition-colors p-2 rounded-lg hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500';
      removeBtn.setAttribute('aria-label', `${t('cart.remove') || 'Remove'} ${item.name || ''} from cart`);
      removeBtn.setAttribute('title', 'Remove item');
      const trashIcon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      trashIcon.setAttribute('viewBox', '0 0 24 24');
      trashIcon.setAttribute('fill', 'none');
      trashIcon.setAttribute('stroke', 'currentColor');
      trashIcon.setAttribute('stroke-width', '2');
      trashIcon.setAttribute('width', '18');
      trashIcon.setAttribute('height', '18');
      trashIcon.setAttribute('aria-hidden', 'true');
      trashIcon.setAttribute('stroke-linecap', 'round');
      trashIcon.setAttribute('stroke-linejoin', 'round');
      const path1 = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path1.setAttribute('d', 'M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2');
      const line1 = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line1.setAttribute('x1', '10');
      line1.setAttribute('y1', '11');
      line1.setAttribute('x2', '10');
      line1.setAttribute('y2', '17');
      const line2 = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line2.setAttribute('x1', '14');
      line2.setAttribute('y1', '11');
      line2.setAttribute('x2', '14');
      line2.setAttribute('y2', '17');
      trashIcon.appendChild(path1);
      trashIcon.appendChild(line1);
      trashIcon.appendChild(line2);
      removeBtn.appendChild(trashIcon);
      
      const removeText = document.createElement('span');
      removeText.className = 'hidden sm:inline';
      removeText.textContent = t('cart.remove') || 'Remove';
      removeBtn.appendChild(removeText);
      
      removeBtn.onclick = () => {
        removeFromCart(item.id);
        renderCartPage();
      };
      actionBar.appendChild(removeBtn);

      detailsContainer.appendChild(actionBar);
      cartItem.appendChild(detailsContainer);

      itemsEl.appendChild(cartItem);
    });

    renderCartSummary();
  }

  function renderCartSummary() {
    const subtotal = cart.reduce((s, x) => s + (x.price || 0) * (x.quantity || 1), 0);
    const shipping = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_COST;
    const tax = subtotal * TAX_RATE;
    const total = subtotal + shipping + tax;

    const titleEl = safeGetElementById('cart-summary-title');
    const linesEl = safeGetElementById('cart-summary-lines');
    if (!titleEl || !linesEl) return;

    titleEl.textContent = t('order_summary');
    linesEl.textContent = '';

    const createLine = (label, value, isFree = false, isTotal = false) => {
      const line = document.createElement('div');
      if (isTotal) {
        line.className = 'flex justify-between items-center text-lg md:text-xl font-bold text-gray-900 mb-2';
      } else {
        line.className = 'flex justify-between text-gray-600';
      }
      const labelSpan = document.createElement('span');
      labelSpan.textContent = label;
      const valueSpan = document.createElement('span');
      if (isTotal) {
        valueSpan.className = 'amount tracking-tight font-mono';
      } else if (isFree) {
        valueSpan.className = 'font-mono font-bold text-green-600 uppercase';
      } else {
        valueSpan.className = 'font-mono font-medium text-gray-900';
      }
      valueSpan.textContent = value;
      line.appendChild(labelSpan);
      line.appendChild(valueSpan);
      return line;
    };

    linesEl.appendChild(createLine(t('cart.subtotal'), formatPrice(subtotal)));
    linesEl.appendChild(createLine(t('cart.shipping'), shipping === 0 ? t('free') : formatPrice(shipping), shipping === 0));
    
    // Tax line with QST + GST note
    const taxLabel = document.createElement('span');
    taxLabel.textContent = `${t('cart.tax')} `;
    const taxNote = document.createElement('span');
    taxNote.className = 'text-xs text-gray-400';
    taxNote.textContent = '(QST + GST)';
    taxLabel.appendChild(taxNote);
    const taxLine = document.createElement('div');
    taxLine.className = 'flex justify-between text-gray-600';
    taxLine.appendChild(taxLabel);
    const taxValue = document.createElement('span');
    taxValue.className = 'font-mono font-medium text-gray-900';
    taxValue.textContent = formatPrice(tax);
    taxLine.appendChild(taxValue);
    linesEl.appendChild(taxLine);

    const divider = document.createElement('hr');
    divider.className = 'my-4 border-gray-200';
    linesEl.appendChild(divider);

    linesEl.appendChild(createLine(t('cart.total'), formatPrice(total), false, true));

    const checkoutBtn = safeGetElementById('cart-checkout');
    if (checkoutBtn) {
      checkoutBtn.onclick = () => { alert(t('general.coming_soon')); };
    }
  }

  function renderAccountSections() {
    const sections = [
      { key: 'account.orders', descKey: 'orders_desc' },
      { key: 'account.bids', descKey: 'bids_desc' },
      { key: 'account.settings', descKey: 'settings_desc' }
    ];
    const descs = {
      orders_desc: { en: 'View and track your orders', fr: "Voir et suivre vos commandes" },
      bids_desc: { en: 'Monitor your active bids', fr: "Suivre vos enchères actives" },
      settings_desc: { en: 'Manage your account settings', fr: "Gérer les paramètres de votre compte" }
    };
    const icons = [
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>',
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>',
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>'
    ];
    
    const cont = safeGetElementById('account-sections');
    if (!cont) return;
    cont.textContent = '';
    
    sections.forEach((s, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'vault-card account-section';
      
      const iconWrap = document.createElement('div');
      iconWrap.className = 'icon-wrap';
      iconWrap.innerHTML = icons[i];
      btn.appendChild(iconWrap);
      
      const div = document.createElement('div');
      const h3 = document.createElement('h3');
      h3.textContent = t(s.key);
      div.appendChild(h3);
      
      const p = document.createElement('p');
      const desc = descs[s.descKey] ? descs[s.descKey][lang] : '';
      p.textContent = desc;
      div.appendChild(p);
      
      btn.appendChild(div);
      btn.onclick = () => { alert(t('general.coming_soon')); };
      cont.appendChild(btn);
    });

    // Account tabs: switch between Sign In and Create Account
    const tabSignIn = document.getElementById('tab-signin');
    const tabRegister = document.getElementById('tab-register');
    const panelSignIn = document.getElementById('panel-signin');
    const panelRegister = document.getElementById('panel-register');
    function setAccountTab(activeTab) {
      const isSignIn = activeTab === 'signin';
      tabSignIn.classList.toggle('active', isSignIn);
      tabSignIn.setAttribute('aria-selected', isSignIn);
      tabRegister.classList.toggle('active', !isSignIn);
      tabRegister.setAttribute('aria-selected', !isSignIn);
      if (panelSignIn) {
        panelSignIn.classList.toggle('active', isSignIn);
        panelSignIn.hidden = !isSignIn;
      }
      if (panelRegister) {
        panelRegister.classList.toggle('active', !isSignIn);
        panelRegister.hidden = isSignIn;
      }
    }
    if (tabSignIn) tabSignIn.addEventListener('click', () => setAccountTab('signin'));
    if (tabRegister) tabRegister.addEventListener('click', () => setAccountTab('register'));

    // Forgot password link
    const forgotLink = document.querySelector('.account-forgot');
    if (forgotLink) forgotLink.addEventListener('click', (e) => { e.preventDefault(); alert(t('general.coming_soon')); });

    document.querySelectorAll('.account-form .account-submit').forEach((btn) => {
      btn.onclick = async () => {
        setButtonLoading(btn, true);
        try {
          await new Promise(resolve => setTimeout(resolve, 500));
          alert(t('general.coming_soon'));
        } catch (error) {
          alert(t('form.error') || 'An error occurred. Please try again.');
        } finally {
          setButtonLoading(btn, false);
        }
      };
    });
  }

  function renderNotFound() {
    const title = safeGetElementById('notfound-title');
    const desc = safeGetElementById('notfound-desc');
    const back = safeGetElementById('notfound-back');
    if (title) title.textContent = lang === 'fr' ? 'Page Non Trouvée' : 'Page Not Found';
    if (desc) desc.textContent = lang === 'fr' ? "La page que vous recherchez n'existe pas ou a été déplacée." : "The page you're looking for doesn't exist or has been moved.";
    if (back) back.textContent = lang === 'fr' ? 'Retour à l\'Accueil' : 'Back to Home';
  }

  // JSON-LD structured data generation
  function generateProductSchema(product) {
    const name = lang === 'fr' ? (product.nameFr || product.name) : product.name;
    return {
      "@context": "https://schema.org",
      "@type": "Product",
      "name": name,
      "image": product.image || "",
      "description": name,
      "offers": {
        "@type": "Offer",
        "price": product.price || 0,
        "priceCurrency": "CAD",
        "availability": product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        "url": window.location.origin + window.location.pathname + "#shop"
      },
      "category": product.category || "Trading Cards"
    };
  }

  function generateOrganizationSchema() {
    return {
      "@context": "https://schema.org",
      "@type": "Organization",
      "name": "PokéStop MTL",
      "url": window.location.origin + window.location.pathname,
      "logo": window.location.origin + window.location.pathname + "pokeball.svg",
      "description": lang === 'fr' 
        ? "Destination première de Montréal pour les cartes à collectionner rares, les produits scellés et les objets de collection premium."
        : "Montreal's premier destination for rare trading cards, sealed products, and premium collectibles.",
      "address": {
        "@type": "PostalAddress",
        "addressLocality": "Montreal",
        "addressRegion": "QC",
        "addressCountry": "CA"
      },
      "contactPoint": {
        "@type": "ContactPoint",
        "email": "info@pokestopmtl.com",
        "contactType": "Customer Service"
      }
    };
  }

  function generateWebSiteSchema() {
    return {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "name": "PokéStop MTL",
      "url": window.location.origin + window.location.pathname,
      "potentialAction": {
        "@type": "SearchAction",
        "target": {
          "@type": "EntryPoint",
          "urlTemplate": window.location.origin + window.location.pathname + "#shop?search={search_term_string}"
        },
        "query-input": "required name=search_term_string"
      }
    };
  }

  function injectStructuredData() {
    const container = document.getElementById('structured-data-container');
    if (!container) return;

    const schemas = [];

    // Add Organization schema
    schemas.push(generateOrganizationSchema());

    // Add WebSite schema
    schemas.push(generateWebSiteSchema());

    // Add Product schemas for featured products (limit to first 10 for performance)
    const featuredProducts = products.filter((p) => p.badge).slice(0, 10);
    if (featuredProducts.length === 0) {
      featuredProducts.push(...products.slice(0, 10));
    }
    featuredProducts.forEach(product => {
      schemas.push(generateProductSchema(product));
    });

    // Inject all schemas as a single JSON-LD script
    container.textContent = JSON.stringify(schemas, null, 2);
  }

  function renderFooter() {
    const yearEl = safeGetElementById('footer-year');
    if (yearEl) yearEl.textContent = new Date().getFullYear();
    
    const quickLinks = [
      { href: '#shop', key: 'nav.shop' },
      { href: '#about', key: 'nav.about' },
      { href: '#contact', key: 'nav.contact' },
      { href: '#faq', key: 'nav.faq' }
    ];
    
    const quickLinksEl = safeGetElementById('footer-quick-links');
    if (quickLinksEl) {
      quickLinksEl.textContent = '';
      quickLinks.forEach((l) => {
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = l.href;
        a.textContent = t(l.key);
        li.appendChild(a);
        quickLinksEl.appendChild(li);
      });
    }
    
    const categoriesEl = safeGetElementById('footer-categories');
    if (categoriesEl) {
      categoriesEl.textContent = '';
      categories.forEach((c) => {
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = '#shop';
        a.textContent = t(c.labelKey);
        li.appendChild(a);
        categoriesEl.appendChild(li);
      });
    }
  }

  // Event listeners setup
  function setupEventListeners() {
    const shopSortEl = safeGetElementById('shop-sort');
    if (shopSortEl) {
      shopSortEl.addEventListener('change', function() {
        shopSort = this.value;
        renderShopGrid();
      });
    }

    const filterToggleMobile = safeGetElementById('filter-toggle-mobile');
    if (filterToggleMobile) {
      filterToggleMobile.addEventListener('click', () => {
        const sidebar = safeGetElementById('shop-sidebar');
        if (sidebar) sidebar.classList.add('mobile-open');
      });
    }

    const closeSidebarMobile = safeGetElementById('close-sidebar-mobile');
    if (closeSidebarMobile) {
      closeSidebarMobile.addEventListener('click', () => {
        const sidebar = safeGetElementById('shop-sidebar');
        if (sidebar) sidebar.classList.remove('mobile-open');
      });
    }

    const searchToggle = safeGetElementById('search-toggle');
    if (searchToggle) {
      searchToggle.addEventListener('click', () => {
        const bar = safeGetElementById('search-bar');
        if (bar) {
          const isHidden = bar.classList.contains('hidden');
          bar.classList.toggle('hidden');
          const isExpanded = !isHidden;
          searchToggle.setAttribute('aria-expanded', isExpanded.toString());
          if (!bar.classList.contains('hidden')) {
            const searchInput = safeGetElementById('search-input');
            if (searchInput) searchInput.focus();
          }
        }
      });
    }

    const searchInput = safeGetElementById('search-input');
    if (searchInput) {
      searchInput.addEventListener('input', handleSearchInput);
      searchInput.placeholder = t('nav.search');
    }

    const themeToggle = safeGetElementById('theme-toggle');
    if (themeToggle) {
      const currentTheme = getTheme();
      updateThemeToggle(currentTheme);
      themeToggle.addEventListener('click', () => {
        const currentTheme = getTheme();
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        setTheme(newTheme);
      });
    }
    
    // Listen for system theme changes
    if (window.matchMedia) {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      mediaQuery.addEventListener('change', (e) => {
        // Only auto-switch if user hasn't manually set a preference
        if (!localStorage.getItem(THEME_KEY)) {
          setTheme(e.matches ? 'dark' : 'light');
        }
      });
    }

    const langBtn = safeGetElementById('lang-btn');
    if (langBtn) {
      const currentLang = lang === 'en' ? 'English' : 'Français';
      const targetLang = lang === 'en' ? 'French' : 'English';
      langBtn.setAttribute('aria-label', `Current language: ${currentLang}, switch to ${targetLang}`);
      langBtn.addEventListener('click', () => {
        setLang(lang === 'en' ? 'fr' : 'en');
      });
    }

    const langLabel = document.querySelector('.lang-label');
    if (langLabel) langLabel.textContent = lang === 'en' ? 'FR' : 'EN';

    // Mobile menu focus trap
    let menuFocusableElements = [];
    let menuFirstFocusable = null;
    let menuLastFocusable = null;

    function updateMenuFocusableElements() {
      const menu = safeGetElementById('mobile-menu');
      if (!menu) return;
      const focusableSelectors = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
      menuFocusableElements = Array.from(menu.querySelectorAll(focusableSelectors));
      menuFirstFocusable = menuFocusableElements[0];
      menuLastFocusable = menuFocusableElements[menuFocusableElements.length - 1];
    }

    function trapMenuFocus(e) {
      if (e.key !== 'Tab') return;
      const menu = safeGetElementById('mobile-menu');
      if (!menu || !menu.classList.contains('open')) return;
      
      updateMenuFocusableElements();
      if (menuFocusableElements.length === 0) return;

      if (e.shiftKey) {
        if (document.activeElement === menuFirstFocusable) {
          e.preventDefault();
          menuLastFocusable.focus();
        }
      } else {
        if (document.activeElement === menuLastFocusable) {
          e.preventDefault();
          menuFirstFocusable.focus();
        }
      }
    }

    const menuToggle = safeGetElementById('menu-toggle');
    if (menuToggle) {
      menuToggle.addEventListener('click', () => {
        const menu = safeGetElementById('mobile-menu');
        if (menu) {
          const wasOpen = menu.classList.contains('open');
          menu.classList.toggle('open');
          const isOpen = menu.classList.contains('open');
          
          menuToggle.setAttribute('aria-expanded', isOpen.toString());
          menu.setAttribute('aria-hidden', (!isOpen).toString());
          
          const openIcon = document.querySelector('.menu-icon-open');
          const closeIcon = document.querySelector('.menu-icon-close');
          if (openIcon && closeIcon) {
            openIcon.style.display = isOpen ? 'none' : '';
            closeIcon.style.display = isOpen ? '' : 'none';
          }
          
          if (isOpen) {
            updateMenuFocusableElements();
            const firstLink = menu.querySelector('a');
            if (firstLink) firstLink.focus();
            document.addEventListener('keydown', trapMenuFocus);
          } else {
            document.removeEventListener('keydown', trapMenuFocus);
            menuToggle.focus();
          }
        }
      });
    }

    const menuBackdrop = safeGetElementById('menu-backdrop');
    if (menuBackdrop) {
      menuBackdrop.addEventListener('click', () => {
        const menu = safeGetElementById('mobile-menu');
        const toggle = safeGetElementById('menu-toggle');
        if (menu) {
          menu.classList.remove('open');
          menu.setAttribute('aria-hidden', 'true');
          if (toggle) toggle.setAttribute('aria-expanded', 'false');
        }
        const openIcon = document.querySelector('.menu-icon-open');
        const closeIcon = document.querySelector('.menu-icon-close');
        if (openIcon && closeIcon) {
          openIcon.style.display = '';
          closeIcon.style.display = 'none';
        }
        document.removeEventListener('keydown', trapMenuFocus);
        if (toggle) toggle.focus();
      });
    }

    // Close mobile menu on Escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const menu = safeGetElementById('mobile-menu');
        const toggle = safeGetElementById('menu-toggle');
        if (menu && menu.classList.contains('open')) {
          menu.classList.remove('open');
          menu.setAttribute('aria-hidden', 'true');
          if (toggle) {
            toggle.setAttribute('aria-expanded', 'false');
            toggle.focus();
          }
          const openIcon = document.querySelector('.menu-icon-open');
          const closeIcon = document.querySelector('.menu-icon-close');
          if (openIcon && closeIcon) {
            openIcon.style.display = '';
            closeIcon.style.display = 'none';
          }
          document.removeEventListener('keydown', trapMenuFocus);
        }
      }
    });

    const newsletterBtn = document.querySelector('.newsletter-form button');
    if (newsletterBtn) {
      newsletterBtn.addEventListener('click', () => {
        const emailInput = safeGetElementById('footer-email');
        const toast = safeGetElementById('newsletter-toast');
        const toastText = safeGetElementById('newsletter-toast-text');
        if (!toast || !toastText) return;
        const email = (emailInput && emailInput.value) ? emailInput.value.trim() : '';
        if (!email) return;
        const isValid = validateEmail(email);
        toastText.textContent = isValid ? t('footer.subscribed') : t('footer.invalid_email');
        toast.classList.remove('toast-error');
        if (!isValid) toast.classList.add('toast-error');
        toast.classList.add('show');
        if (window._newsletterToastTimeout) clearTimeout(window._newsletterToastTimeout);
        window._newsletterToastTimeout = setTimeout(() => {
          toast.classList.remove('show');
        }, TOAST_DURATION);
      });
    }

    // Form validation helper
    function validateField(field, errorElement) {
      const value = field.value.trim();
      let isValid = true;
      let errorMessage = '';
      
      // Check required
      if (field.hasAttribute('required') && !value) {
        isValid = false;
        errorMessage = lang === 'fr' ? 'Ce champ est requis' : 'This field is required';
      }
      
      // Check email format
      if (field.type === 'email' && value && !validateEmail(value)) {
        isValid = false;
        errorMessage = lang === 'fr' ? 'Veuillez entrer une adresse email valide' : 'Please enter a valid email address';
      }
      
      // Update ARIA attributes
      field.setAttribute('aria-invalid', (!isValid).toString());
      
      // Update error message
      if (errorElement) {
        errorElement.textContent = errorMessage;
      }
      
      return isValid;
    }
    
    function clearFieldError(field, errorElement) {
      field.setAttribute('aria-invalid', 'false');
      if (errorElement) {
        errorElement.textContent = '';
      }
    }

    const contactForm = safeGetElementById('contact-form');
    if (contactForm) {
      // Real-time validation on blur
      const nameField = safeGetElementById('contact-name');
      const emailField = safeGetElementById('contact-email');
      const subjectField = safeGetElementById('contact-subject');
      const messageField = safeGetElementById('contact-message');
      
      if (nameField) {
        const nameError = safeGetElementById('contact-name-error');
        nameField.addEventListener('blur', () => validateField(nameField, nameError));
        nameField.addEventListener('input', () => {
          if (nameField.getAttribute('aria-invalid') === 'true') {
            validateField(nameField, nameError);
          }
        });
      }
      
      if (emailField) {
        const emailError = safeGetElementById('contact-email-error');
        emailField.addEventListener('blur', () => validateField(emailField, emailError));
        emailField.addEventListener('input', () => {
          if (emailField.getAttribute('aria-invalid') === 'true') {
            validateField(emailField, emailError);
          }
        });
      }
      
      if (subjectField) {
        const subjectError = safeGetElementById('contact-subject-error');
        subjectField.addEventListener('blur', () => validateField(subjectField, subjectError));
        subjectField.addEventListener('input', () => {
          if (subjectField.getAttribute('aria-invalid') === 'true') {
            validateField(subjectField, subjectError);
          }
        });
      }
      
      if (messageField) {
        const messageError = safeGetElementById('contact-message-error');
        messageField.addEventListener('blur', () => validateField(messageField, messageError));
        messageField.addEventListener('input', () => {
          if (messageField.getAttribute('aria-invalid') === 'true') {
            validateField(messageField, messageError);
          }
        });
      }
      
      contactForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        // Validate all fields
        const nameField = safeGetElementById('contact-name');
        const emailField = safeGetElementById('contact-email');
        const subjectField = safeGetElementById('contact-subject');
        const messageField = safeGetElementById('contact-message');
        const nameError = safeGetElementById('contact-name-error');
        const emailError = safeGetElementById('contact-email-error');
        const subjectError = safeGetElementById('contact-subject-error');
        const messageError = safeGetElementById('contact-message-error');
        
        const isValidName = validateField(nameField, nameError);
        const isValidEmail = validateField(emailField, emailError);
        const isValidSubject = validateField(subjectField, subjectError);
        const isValidMessage = validateField(messageField, messageError);
        
        if (!isValidName || !isValidEmail || !isValidSubject || !isValidMessage) {
          // Focus first invalid field
          if (!isValidName && nameField) nameField.focus();
          else if (!isValidEmail && emailField) emailField.focus();
          else if (!isValidSubject && subjectField) subjectField.focus();
          else if (!isValidMessage && messageField) messageField.focus();
          return;
        }
        
        setFormLoading('contact-form', true);
        
        try {
          // Simulate form submission delay
          await new Promise(resolve => setTimeout(resolve, 1000));
          alert(t('contact.sent'));
          contactForm.reset();
          // Clear all errors
          if (nameField) clearFieldError(nameField, nameError);
          if (emailField) clearFieldError(emailField, emailError);
          if (subjectField) clearFieldError(subjectField, subjectError);
          if (messageField) clearFieldError(messageField, messageError);
        } catch (error) {
          alert(t('form.error') || 'An error occurred. Please try again.');
        } finally {
          setFormLoading('contact-form', false);
        }
      });
    }

    const productPopupOverlay = safeGetElementById('product-popup-overlay');
    const productPopupClose = safeGetElementById('product-popup-close');
    const productPopupBuy = safeGetElementById('product-popup-buy');
    
    if (productPopupClose) {
      productPopupClose.addEventListener('click', closeProductPopup);
    }
    
    if (productPopupBuy) {
      productPopupBuy.addEventListener('click', () => {
        if (currentPopupProduct && currentPopupProduct.stock > 0) {
          addToCart({
            id: currentPopupProduct.id,
            name: lang === 'fr' ? (currentPopupProduct.nameFr || currentPopupProduct.name) : currentPopupProduct.name,
            price: currentPopupProduct.price || 0,
            image: currentPopupProduct.image || ''
          });
          updateCartBadge();
        }
        closeProductPopup();
      });
    }
    
    if (productPopupOverlay) {
      productPopupOverlay.addEventListener('click', (e) => {
        if (e.target === productPopupOverlay) closeProductPopup();
      });
    }
    
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const productPopupOverlay = safeGetElementById('product-popup-overlay');
        if (productPopupOverlay && !productPopupOverlay.classList.contains('hidden')) {
          closeProductPopup();
        }
      }
    });

    window.addEventListener('hashchange', () => { showPage(getPageFromHash()); });
  }

  // Global error handling
  function handleError(error, context) {
    // In production, you could send this to an error tracking service
    // For now, we'll just log if in development
    if (isDevelopment()) {
      console.error('Error in', context, ':', error);
    }
    
    // Show user-friendly error message
    // You could also show a toast notification here
    return true; // Prevent default error handling
  }

  // Handle uncaught JavaScript errors
  window.onerror = (message, source, lineno, colno, error) => {
    handleError({
      message,
      source,
      lineno,
      colno,
      error: error ? error.toString() : null,
      stack: error ? error.stack : null
    }, 'global');
    return true; // Prevent default error handling
  };

  // Handle unhandled promise rejections
  window.onunhandledrejection = (event) => {
    handleError({
      message: event.reason ? event.reason.toString() : 'Unhandled promise rejection',
      reason: event.reason,
      stack: event.reason && event.reason.stack ? event.reason.stack : null
    }, 'promise');
    // Prevent default handling
    event.preventDefault();
  };

  // Initialize on load
  window.addEventListener('load', () => {
    try {
      document.documentElement.lang = lang;
      
      // Initialize language button aria-label and text
      const langBtn = safeGetElementById('lang-btn');
      if (langBtn) {
        const currentLang = lang === 'en' ? 'English' : 'Français';
        const targetLang = lang === 'en' ? 'French' : 'English';
        langBtn.setAttribute('aria-label', `Current language: ${currentLang}, switch to ${targetLang}`);
        const langLabel = langBtn.querySelector('.lang-label');
        if (langLabel) {
          langLabel.textContent = lang === 'en' ? 'FR' : 'EN';
        }
      }
      
      // Initialize mobile menu aria-hidden
      const mobileMenu = safeGetElementById('mobile-menu');
      if (mobileMenu) {
        mobileMenu.setAttribute('aria-hidden', 'true');
      }
      
      updateI18n();
      const footerEmail = safeGetElementById('footer-email');
      if (footerEmail) footerEmail.placeholder = t('footer.email_placeholder');
      renderHome();
      renderAboutValues();
      renderContactInfo();
      renderFooter();
      renderAccountSections();
      renderNotFound();
      updateCartBadge();
      injectStructuredData();
      showPage(getPageFromHash());
      setupEventListeners();

      const closeMobileMenu = () => {
        const menu = safeGetElementById('mobile-menu');
        const toggle = safeGetElementById('menu-toggle');
        if (menu) {
          menu.classList.remove('open');
          menu.setAttribute('aria-hidden', 'true');
          if (toggle) toggle.setAttribute('aria-expanded', 'false');
        }
        const openIcon = document.querySelector('.menu-icon-open');
        const closeIcon = document.querySelector('.menu-icon-close');
        if (openIcon && closeIcon) {
          openIcon.style.display = '';
          closeIcon.style.display = 'none';
        }
        document.removeEventListener('keydown', trapMenuFocus);
      };

      document.querySelectorAll('a[href^="#"]').forEach((a) => {
        a.addEventListener('click', (e) => {
          const h = a.getAttribute('href');
          if (h === '#') {
            window.location.hash = '';
            closeMobileMenu();
            return;
          }
          window.location.hash = h.slice(1);
          closeMobileMenu();
        });
      });
    } catch (e) {
      if (isDevelopment()) {
        console.error('Error during initialization:', e);
      }
    }
  });
})();
