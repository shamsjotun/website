/**
 * Shams Website - High-Performance Card Entrance & Scroll Animations
 * Cards appear alternately: first card from left to right, next card from right to left, and so on.
 */
document.addEventListener('DOMContentLoaded', () => {
  const animatedElements = document.querySelectorAll(
    '.product-card, .consultation-title-box, .contact-social-bar, .featured-item'
  );

  const isMobile = window.innerWidth <= 768;

  animatedElements.forEach((el, index) => {
    el.classList.add('animate-on-scroll');
    
    // First card (even index: 0, 2, 4...) appears from Left to Right
    // Second card (odd index: 1, 3, 5...) appears from Right to Left
    if (index % 2 === 0) {
      el.classList.add('animate-from-left');
    } else {
      el.classList.add('animate-from-right');
    }

    // Stagger delay for fluid waterfall reveal
    const staggerDelay = isMobile ? (index % 2) * 0.08 : (index % 3) * 0.12;
    el.style.transitionDelay = `${staggerDelay}s`;
  });

  const revealElement = (el) => {
    el.classList.add('is-visible');
  };

  // Immediate visibility check for elements near or in the viewport
  const checkInitialVisibility = () => {
    const triggerBottom = window.innerHeight + 120;
    animatedElements.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < triggerBottom && rect.bottom > -50) {
        revealElement(el);
      }
    });
  };

  // IntersectionObserver for smooth scroll detection
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          revealElement(entry.target);
          observer.unobserve(entry.target);
        }
      });
    }, {
      threshold: 0.02,
      rootMargin: '100px 0px 50px 0px'
    });

    animatedElements.forEach((el) => {
      if (!el.classList.contains('is-visible')) {
        observer.observe(el);
      }
    });
  }

  // Only browsers without IntersectionObserver need scroll polling.
  checkInitialVisibility();
  if (!('IntersectionObserver' in window)) {
    window.addEventListener('scroll', checkInitialVisibility, { passive: true });
  }

  // Initialize Shopping Cart System
  initCart();

  // Hydrate Dynamic Cards from data/cards.json
  loadDynamicCards();
});

/* ==========================================================================
   Shopping Cart Engine (سلة الطلبات)
   ========================================================================== */

const CART_KEY = 'shams_store_cart';

// Map only known shipped images; later catalog images keep their original paths.
const WEB_IMAGE_VARIANTS = Object.freeze({
  "assets/beautec.png": "assets/beautec-web.webp",
  "assets/chipboard-catalog.png": "assets/chipboard-catalog-web.webp",
  "assets/chipboard.png": "assets/chipboard-web.webp",
  "assets/decorations.png": "assets/decorations-web.webp",
  "assets/exterior-paints.png": "assets/exterior-paints-web.webp",
  "assets/file_00000000286882108d13134479db0b45-1794618649015.png": "assets/file_00000000286882108d13134479db0b45-1794618649015-web.webp",
  "assets/file_0000000097b88210b4846053bc7990f9-------2-1794616333301.png": "assets/file_0000000097b88210b4846053bc7990f9-------2-1794616333301-web.webp",
  "assets/file_00000000dc888210bb1e556ee90c43cf-------1794616750984.png": "assets/file_00000000dc888210bb1e556ee90c43cf-------1794616750984-web.webp",
  "assets/foam-tiles.png": "assets/foam-tiles-web.webp",
  "assets/foutec-main.png": "assets/foutec-main-web.webp",
  "assets/foutec.png": "assets/foutec-web.webp",
  "assets/glue.png": "assets/glue-web.webp",
  "assets/interior-paints.png": "assets/interior-paints-web.webp",
  "assets/jotun-card-mobile.png": "assets/jotun-card-mobile-web.webp",
  "assets/jotun-logo.png": "assets/jotun-logo-web.webp",
  "assets/lacquer-glossy.png": "assets/lacquer-glossy-web.webp",
  "assets/lacquer-matte.png": "assets/lacquer-matte-web.webp",
  "assets/lacquers.png": "assets/lacquers-web.webp",
  "assets/lady-design-paints.png": "assets/lady-design-paints-web.webp",
  "assets/malaysian-gypsum.png": "assets/malaysian-gypsum-web.webp",
  "assets/marble-alt.png": "assets/marble-alt-web.webp",
  "assets/marble-resin.png": "assets/marble-resin-web.webp",
  "assets/marble-standard.png": "assets/marble-standard-web.webp",
  "assets/plastic-finishing.png": "assets/plastic-finishing-web.webp",
  "assets/plastic-matte.png": "assets/plastic-matte-web.webp",
  "assets/plastics.png": "assets/plastics-web.webp",
  "assets/primer.png": "assets/primer-web.webp",
  "assets/primers.png": "assets/primers-web.webp",
  "assets/putty.png": "assets/putty-web.webp",
  "assets/sandpaper.png": "assets/sandpaper-web.webp",
  "assets/wallpaper-3d-main.png": "assets/wallpaper-3d-main-web.webp",
  "assets/wallpaper-3d.png": "assets/wallpaper-3d-web.webp",
  "assets/wood-17cm.png": "assets/wood-17cm-web.webp",
  "assets/wood-20cm.png": "assets/wood-20cm-web.webp",
  "assets/wood-alt.png": "assets/wood-alt-web.webp"
});
const ROUND_LOGO = 'assets/laura-shams-logo-round.webp';
function webImage(path) {
  return Object.prototype.hasOwnProperty.call(WEB_IMAGE_VARIANTS, path)
    ? WEB_IMAGE_VARIANTS[path]
    : path || ROUND_LOGO;
}


function getCart() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

function saveCart(cart) {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  } catch (e) {}
  renderCartUI();
}

function addToCart(title, image, id, price = '---') {
  const cart = getCart();
  const existing = cart.find(item => item.id === id);
  if (existing) {
    existing.quantity = (existing.quantity || 1) + 1;
  } else {
    cart.push({
      id: id || title,
      title,
      image,
      price,
      quantity: 1
    });
  }
  saveCart(cart);
  showCartToast(`تمت إضافة "${title}" إلى السلة ✓`);
  openCart();
}

function removeFromCart(id) {
  let cart = getCart();
  cart = cart.filter(item => item.id !== id);
  saveCart(cart);
}

function updateCartQty(id, delta) {
  const cart = getCart();
  const item = cart.find(i => i.id === id);
  if (item) {
    item.quantity = (item.quantity || 1) + delta;
    if (item.quantity <= 0) {
      removeFromCart(id);
      return;
    }
    saveCart(cart);
  }
}

function clearCart() {
  if (!confirm('هل أنت متأكد من رغبتك في تفريغ سلة الطلبات؟')) return;
  saveCart([]);
}

function openCart() {
  const drawer = document.getElementById('shams-cart-drawer');
  const overlay = document.getElementById('shams-cart-overlay');
  if (drawer && overlay) {
    drawer.classList.add('is-open');
    overlay.classList.add('is-visible');
    document.body.style.overflow = 'hidden';
  }
}

function closeCart() {
  const drawer = document.getElementById('shams-cart-drawer');
  const overlay = document.getElementById('shams-cart-overlay');
  if (drawer && overlay) {
    drawer.classList.remove('is-open');
    overlay.classList.remove('is-visible');
    document.body.style.overflow = '';
  }
}

function sendWhatsAppOrder() {
  const cart = getCart();
  if (!cart.length) return;

  let message = 'السلام عليكم شركة الشمس للدهانات والديكور، أود الاستفسار وطلب المنتجات التالية من الموقع:\n\n';
  cart.forEach((item, index) => {
    message += `${index + 1}. *${item.title}* (الكمية: ${item.quantity})\n`;
  });
  message += '\nيرجى التواصل معي لتأكيد الأسعار وتفاصيل الاستلام. شكراً لكم!';

  const encoded = encodeURIComponent(message);
  window.open(`https://wa.me/201017088288?text=${encoded}`, '_blank');
}

let toastTimer = null;
function showCartToast(text) {
  let toast = document.getElementById('shams-cart-toast');
  if (!toast) return;
  toast.innerHTML = `<i class="fa-solid fa-circle-check"></i><span>${text}</span>`;
  toast.classList.add('is-shown');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove('is-shown');
  }, 2800);
}

function renderCartUI() {
  const cart = getCart();
  const totalCount = cart.reduce((sum, item) => sum + (item.quantity || 1), 0);

  // Update Badges
  const badges = document.querySelectorAll('.cart-badge');
  badges.forEach(b => {
    b.textContent = totalCount;
    b.classList.remove('bump');
    void b.offsetWidth; // trigger reflow
    b.classList.add('bump');
  });

  // Update Drawer Title Count
  const countTag = document.getElementById('cart-items-count-tag');
  if (countTag) {
    countTag.textContent = `${totalCount} منتج`;
  }

  // Render Items List
  const listEl = document.getElementById('cart-items-container');
  const footerEl = document.getElementById('cart-drawer-footer');
  if (!listEl) return;

  if (cart.length === 0) {
    listEl.innerHTML = `
      <div class="cart-empty-state">
        <div class="cart-empty-icon"><svg class="showroom-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M2.5 4h3l2.2 10.5h11.1L21 7.3H6.2"/><circle cx="9.4" cy="19" r="1.2"/><circle cx="17.8" cy="19" r="1.2"/></svg></div>
        <h4 class="cart-empty-title">سلة الطلبات فارغة</h4>
        <p class="cart-empty-desc">تصفح منتجاتنا وأضف ما يناسبك إلى سلة الطلبات للاستفسار عنها مباشرة عبر الواتساب.</p>
      </div>
    `;
    if (footerEl) footerEl.style.display = 'none';
  } else {
    if (footerEl) footerEl.style.display = 'block';
    listEl.innerHTML = cart.map(item => `
      <div class="cart-item-card" data-id="${item.id}">
        <img src="${webImage(item.image)}" alt="${item.title}" class="cart-item-img" width="64" height="64" decoding="async" onerror="this.onerror=null;this.src='${ROUND_LOGO}'">
        <div class="cart-item-info">
          <div class="cart-item-title" title="${item.title}">${item.title}</div>
          <div class="cart-item-price-row">
            <span>السعر:</span>
            <span class="product-price-box" style="min-width: 50px; padding: 0.15rem 0.6rem; font-size: 0.8rem;">${item.price || '---'}</span>
          </div>
          <div class="cart-item-qty-row">
            <button type="button" class="qty-btn" onclick="updateCartQty('${item.id}', 1)" aria-label="زيادة الكمية">+</button>
            <span class="qty-val">${item.quantity}</span>
            <button type="button" class="qty-btn" onclick="updateCartQty('${item.id}', -1)" aria-label="تقليل الكمية">−</button>
          </div>
        </div>
        <button type="button" class="cart-item-remove-btn" onclick="removeFromCart('${item.id}')" title="حذف من السلة" aria-label="حذف">
          <i class="fa-solid fa-trash-can"></i>
        </button>
      </div>
    `).join('');
  }
}

function initCart() {
  // Inject Header Cart Button if not present
  const headerActions = document.querySelector('.header-actions');
  if (headerActions && !document.getElementById('header-cart-btn')) {
    const btn = document.createElement('button');
    btn.id = 'header-cart-btn';
    btn.type = 'button';
    btn.className = 'cart-trigger-btn';
    btn.setAttribute('aria-label', 'سلة الطلبات');
    btn.setAttribute('title', 'عرض سلة الطلبات');
    btn.innerHTML = `<svg class="showroom-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M2.5 4h3l2.2 10.5h11.1L21 7.3H6.2"/><circle cx="9.4" cy="19" r="1.2"/><circle cx="17.8" cy="19" r="1.2"/></svg><span class="cart-badge">0</span>`;
    btn.onclick = openCart;
    headerActions.prepend(btn);
  }

  // Inject Overlay & Drawer Markup
  if (!document.getElementById('shams-cart-drawer')) {
    const cartWrapper = document.createElement('div');
    cartWrapper.innerHTML = `
      <div id="shams-cart-overlay" class="shams-cart-overlay" onclick="closeCart()"></div>
      <aside id="shams-cart-drawer" class="shams-cart-drawer" role="dialog" aria-modal="true" aria-labelledby="cart-title">
        <div class="cart-drawer-header">
          <div class="cart-drawer-title" id="cart-title">
            <svg class="showroom-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M2.5 4h3l2.2 10.5h11.1L21 7.3H6.2"/><circle cx="9.4" cy="19" r="1.2"/><circle cx="17.8" cy="19" r="1.2"/></svg>
            <span>سلة الطلبات</span>
            <span class="cart-items-count-tag" id="cart-items-count-tag">0 منتج</span>
          </div>
          <button type="button" class="cart-drawer-close" onclick="closeCart()" aria-label="إغلاق السلة">
            <svg class="showroom-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="m6 6 12 12M18 6 6 18"/></svg>
          </button>
        </div>
        <div class="cart-drawer-body" id="cart-items-container"></div>
        <div class="cart-drawer-footer" id="cart-drawer-footer">
          <div class="cart-summary-note">
            <i class="fa-solid fa-circle-info" style="color: #eca908; margin-left: 4px;"></i>
            تأكيد التكلفة والكميات بدقة يتم مباشرة من خلال الاستفسار مع خدمة العملاء.
          </div>
          <div class="cart-footer-actions">
            <button type="button" class="btn-whatsapp-order" onclick="sendWhatsAppOrder()">
              <i class="fa-brands fa-whatsapp" style="font-size: 1.25rem;"></i>
              <span>إرسال الطلب عبر واتساب</span>
            </button>
            <button type="button" class="btn-clear-cart" onclick="clearCart()">تفريغ السلة</button>
          </div>
        </div>
      </aside>
      <div id="shams-cart-toast" class="shams-cart-toast" role="status" aria-live="polite"></div>
    `;
    document.body.appendChild(cartWrapper);
  }

  // Close on Escape Key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeCart();
  });

  // Render on load
  renderCartUI();
}

/* ==========================================================================
   Dynamic Card Hydration Engine (from data/cards.json)
   ========================================================================== */

function getCurrentPageKey() {
  const pathname = window.location.pathname;
  let filename = pathname.split('/').pop().replace('.html', '');
  if (!filename || filename === '') filename = 'index';
  return filename;
}

async function loadDynamicCards() {
  const pageKey = getCurrentPageKey();

  try {
    const res = await fetch('data/cards.json', { cache: 'no-cache' });
    if (!res.ok) return;

    const cards = await res.json();
    if (!Array.isArray(cards)) return;

    const pageCards = cards.filter(c => c.page === pageKey);
    if (!pageCards.length) return;

    renderPageDynamicCards(pageKey, pageCards);
  } catch (err) {
    // Graceful offline fallback: static HTML cards remain untouched
    console.debug('Dynamic cards offline or local fallback:', err);
  }
}

function renderPageDynamicCards(pageKey, cards) {
  // Sort cards by order if specified
  cards.sort((a, b) => (a.order || 0) - (b.order || 0));

  if (pageKey === 'decorations') {
    const topGrid = document.querySelector('[data-testid="decorations-grid-top"]');
    const bottomGrid = document.querySelector('[data-testid="decorations-grid-bottom"]');
    
    if (topGrid && bottomGrid) {
      const topCards = cards.filter(c => c.grid === 'top');
      const bottomCards = cards.filter(c => c.grid !== 'top');
      
      if (topCards.length) topGrid.innerHTML = topCards.map((c, i) => buildCardHTML(c, i)).join('');
      if (bottomCards.length) bottomGrid.innerHTML = bottomCards.map((c, i) => buildCardHTML(c, i + topCards.length)).join('');
      setupCardAnimations();
      return;
    }
  }

  // General pages with a single product-grid
  const grid = document.querySelector('.product-grid');
  if (grid) {
    // Keep this routing rule limited to the Jotashield pilot.
    const pilot = pageKey === 'jotun' ? grid.querySelector('[data-jotashield-pilot]') : null;
    const exterior = pilot && cards.find(card => card.id === 'jotun-exterior');
    if (exterior) {
      const link = pilot.querySelector('a');
      const label = link.querySelector('[data-jotashield-label]');
      if (exterior.link === 'jotashield.html') {
        link.setAttribute('href', exterior.link);
      } else {
        const inquiry = new URL('https://wa.me/201017088288');
        inquiry.searchParams.set('text', 'السلام عليكم، بسأل عن دهانات جوتاشيلد للواجهات والسعر والتوفر.');
        link.href = inquiry.href;
        link.target = '_blank';
        link.rel = 'noopener';
        link.querySelector('p').textContent = 'اسأل المعرض عن النوع المناسب لواجهتك والسعر والتوفر.';
        label.textContent = 'استفسر على واتساب ←';
      }
      grid.innerHTML = cards.map((c, i) => c === exterior
        ? '<template data-jotashield-slot></template>'
        : buildCardHTML(c, i)).join('');
      grid.querySelector('[data-jotashield-slot]').replaceWith(pilot);
    } else {
      grid.innerHTML = cards.map((c, i) => buildCardHTML(c, i)).join('');
    }
    setupCardAnimations();
  }
}

function buildCardHTML(card, index) {
  const hasLink = !!card.link && card.link !== '#';
  const clickAttr = hasLink ? `onclick="window.location.href='${card.link}'"` : '';
  const cursorStyle = hasLink ? '' : 'style="cursor: default;"';
  const isJotunHome = card.id === 'home-jotun';

  let imageMarkup = '';
  if (isJotunHome) {
    imageMarkup = `
      <div class="product-image-container" data-testid="product-image-container-jotun">
        <a href="${card.link || '#'}" class="product-image-placeholder color-featured jotun-featured-placeholder" data-testid="product-image-placeholder-jotun">
          <div class="jotun-logo-wrapper">
            <picture class="jotun-card-picture">
              <source media="(max-width: 768px)" srcset="assets/jotun-card-mobile-web.webp">
              <img src="${webImage(card.image)}" id="img-jotun-logo" alt="${card.title}" class="jotun-image-logo" data-testid="jotun-image-logo" loading="lazy" decoding="async">
            </picture>
          </div>
        </a>
      </div>
    `;
  } else {
    imageMarkup = `
      <div class="product-image-container">
        ${hasLink ? `<a href="${card.link}">` : ''}
          <img src="${webImage(card.image)}" alt="${card.title}" class="product-card-image" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='${ROUND_LOGO}'">
        ${hasLink ? `</a>` : ''}
      </div>
    `;
  }

  const safeTitle = (card.title || '').replace(/'/g, "\\'");
  const safeImg = (card.image || '').replace(/'/g, "\\'");
  const safeId = (card.id || '').replace(/'/g, "\\'");
  const safePrice = (card.price || '---').replace(/'/g, "\\'");

  const cartBtn = card.canAddToCart
    ? `<button type="button" class="btn btn-add-to-cart" onclick="event.stopPropagation(); addToCart('${safeTitle}', '${safeImg}', '${safeId}', '${safePrice}')">
        <i class="fa-solid fa-cart-plus"></i> أضف للسلة
       </button>`
    : '';

  const priceBox = card.hasPrice
    ? `<span class="product-price-box" ${card.canAddToCart ? `onclick="event.stopPropagation(); addToCart('${safeTitle}', '${safeImg}', '${safeId}', '${safePrice}')" style="cursor: pointer;" title="أضف للسلة"` : ''}>${card.price || '---'}</span>`
    : '';

  const linkBtn = hasLink
    ? `<a href="${card.link}" class="btn btn-text">${card.linkText || 'عرض التفاصيل ←'}</a>`
    : '';

  let footerMarkup = '';
  if (card.hasPrice || card.canAddToCart || hasLink) {
    footerMarkup = `
      <div class="product-footer">
        ${priceBox}
        <div class="product-footer-actions">
          ${cartBtn}
          ${linkBtn}
        </div>
      </div>
    `;
  }

  const articleId = isJotunHome ? 'id="jotun-card"' : (card.id === 'home-decorations' ? 'id="other-companies"' : `id="${card.id}"`);

  return `
    <article class="product-card" ${articleId} ${clickAttr} ${cursorStyle}>
      ${imageMarkup}
      <div class="product-info ${isJotunHome ? 'jotun-product-info' : ''}">
        ${isJotunHome ? '<div class="jotun-card-details">' : ''}
          <h3 class="product-title ${isJotunHome ? 'jotun-title' : ''}">
            ${hasLink ? `<a href="${card.link}" style="color: inherit; text-decoration: none;">` : ''}
              ${card.title}
            ${hasLink ? `</a>` : ''}
          </h3>
          <p class="product-desc ${isJotunHome ? 'jotun-desc' : ''}">
            ${card.desc || ''}
          </p>
        ${isJotunHome ? '</div>' : ''}
        ${footerMarkup}
      </div>
    </article>
  `;
}

function setupCardAnimations() {
  const cards = document.querySelectorAll('.product-card');
  const isMobile = window.innerWidth <= 768;

  cards.forEach((el, index) => {
    el.classList.add('animate-on-scroll');
    if (index % 2 === 0) {
      el.classList.add('animate-from-left');
    } else {
      el.classList.add('animate-from-right');
    }
    const delay = isMobile ? (index % 2) * 0.08 : (index % 3) * 0.12;
    el.style.transitionDelay = `${delay}s`;
    // Animate into view
    requestAnimationFrame(() => el.classList.add('is-visible'));
  });
}


// Shared public footer. Retain the original navigation if dialogs are unavailable.
document.addEventListener('DOMContentLoaded', () => {
  // Product cards can be replaced asynchronously after initial rendering.
  const timers = new WeakMap();
  function logoFeedback(event) {
    const trigger = event.target.closest('a.logo, .hero-company-logo, .jotun-hero-logo, a.jotun-featured-placeholder');
    if (!trigger) return;
    const image = trigger.matches('img') ? trigger : trigger.querySelector('.header-company-logo, .jotun-image-logo');
    if (!image) return;
    clearTimeout(timers.get(image));
    image.classList.toggle('glowing', event.type !== 'pointercancel');
    timers.set(image, setTimeout(() => image.classList.remove('glowing'), 650));
    if (event.type !== 'click' || !trigger.matches('a') || trigger.getAttribute('href') === '#' ||
        event.defaultPrevented || event.button !== 0 || event.metaKey ||
        event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (trigger.closest("#jotun-card")) event.stopPropagation();
    setTimeout(() => location.assign(trigger.href), 650);
  }
  for (const type of ['pointerdown', 'pointercancel', 'click']) {
    document.addEventListener(type, logoFeedback, true);
  }
  const oldFooter = document.querySelector('footer.site-footer');
  if (!oldFooter || typeof HTMLDialogElement === 'undefined' ||
      !HTMLDialogElement.prototype.showModal) return;
  const info = document.createElement('div');
  info.id = 'shams-info';
  info.dir = 'rtl';
  info.innerHTML = `<footer id="sunfoot" class="nv-site-footer" data-testid="footer">
    <div class="nv-footer-container">
      <div class="nv-footer-brand">
        <a href="./" class="nv-footer-logo" data-testid="footer-logo"><img width="76" height="76" alt="" src="assets/laura-shams-logo-round.webp">شركة الشمس للدهانات والديكور</a><div class="nv-footer-phone-row" data-testid="footer-phone-row">
            <a href="tel:+201017088288" class="nv-footer-phone-text" data-testid="footer-phone-text-only" aria-label="اتصل بالمعرض على 01017088288"><svg class="nv-showroom-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M7.2 3.7 4.4 5a1.6 1.6 0 0 0-.9 1.8c1.1 7.1 6.6 12.6 13.7 13.7a1.6 1.6 0 0 0 1.8-.9l1.5-2.8-4.5-2.2-2.7 1.8a12.1 12.1 0 0 1-6.3-6.3l1.8-2.7-2.2-4.5Z"></path></svg><span>01017088288</span></a>
          </div>
        <p class="nv-footer-tagline">نرتقي بالمساحات من خلال ألوان مدروسة، وخامات فاخرة، وقطع تصميمية مميزة.</p>
      </div>
      
      <div class="nv-footer-links-group">
        <h4 class="nv-footer-heading">المجموعات</h4>
        <ul class="nv-footer-links">
          <li><a href="jotun.html" data-testid="footer-link-jotun">منتجات يوتن</a></li>
          <li><a href="decorations.html" data-testid="footer-link-decorations">الديكورات</a></li>
          <li><a href="plastics.html" data-testid="footer-link-plastics">البلاستيكات</a></li>
          <li><a href="lacquers.html" data-testid="footer-link-lacquers">اللاكيهات</a></li>
          <li><a href="primers.html" data-testid="footer-link-primers">التأسيسات</a></li>
        </ul>
      </div>

      <div class="nv-footer-links-group">
        <h4 class="nv-footer-heading">الشركة</h4>
        <ul class="nv-footer-links">
          
          
          
        <li><button type="button" data-panel="about" aria-haspopup="dialog">قصتنا</button></li><li><button type="button" data-panel="contact" aria-haspopup="dialog">اتصل بنا</button></li><li><button type="button" data-panel="terms" aria-haspopup="dialog">شروط الخدمة</button></li><li><button type="button" data-panel="privacy" aria-haspopup="dialog">سياسة الخصوصية</button></li><li><button type="button" data-panel="sustainability" aria-haspopup="dialog">الاستدامة والبيئة</button></li></ul>
      </div>

      <div class="nv-footer-links-group">
        <h4 class="nv-footer-heading">التواصل</h4>
        <div class="nv-footer-social-icons-list" data-testid="footer-social-icons-list">
          <div class="nv-footer-icons-row">
            <a href="tel:+201017088288" class="nv-social-icon-btn phone" title="اتصال تلفوني" data-testid="footer-social-phone" aria-label="اتصال">
              <i aria-hidden="true" class="fa-solid fa-phone"></i><span>اتصال</span></a>
            <a href="https://wa.me/201017088288" target="_blank" rel="noopener" class="nv-social-icon-btn whatsapp" title="واتساب" data-testid="footer-social-whatsapp" aria-label="واتساب">
              <i aria-hidden="true" class="fa-brands fa-whatsapp"></i><span>واتساب</span></a>
            <a href="https://www.facebook.com/shams.jotun" target="_blank" rel="noopener" class="nv-social-icon-btn facebook" title="فيسبوك" data-testid="footer-social-facebook" aria-label="فيسبوك">
              <i aria-hidden="true" class="fa-brands fa-facebook-f"></i><span>فيسبوك</span></a>
            <a href="https://www.instagram.com/shamsjotun/" target="_blank" rel="noopener" class="nv-social-icon-btn instagram" title="إنستغرام" data-testid="footer-social-instagram" aria-label="إنستجرام">
              <i aria-hidden="true" class="fa-brands fa-instagram"></i><span>إنستجرام</span></a>
            <a href="https://www.tiktok.com/@shams.jotun?_r=1&amp;_t=ZS-98oRNRjD4mS" target="_blank" rel="noopener" class="nv-social-icon-btn tiktok" title="تيك توك" data-testid="footer-social-tiktok" aria-label="تيك توك">
              <i aria-hidden="true" class="fa-brands fa-tiktok"></i><span>تيك توك</span></a>
            <a href="https://maps.app.goo.gl/JhyrButeCdhpLR7B8?g_st=ac" target="_blank" rel="noopener" class="nv-social-icon-btn maps" title="خرائط جوجل" data-testid="footer-social-maps" aria-label="الاتجاهات">
              <i aria-hidden="true" class="fa-solid fa-location-dot"></i><span>الاتجاهات</span></a>
          </div>
          
        </div>
      </div>
    </div>
    
    <div class="nv-footer-bottom">
      <div class="nv-footer-bottom-container">
        <p class="nv-copyright" data-testid="footer-copyright">© 2026 شركة الشمس للدهانات والديكور. جميع الحقوق محفوظة.</p>
        
      </div>
    </div>
  </footer>
<dialog id="sun-about" aria-labelledby="title-about"><form method="dialog"><button aria-label="إغلاق">×</button></form><h2 id="title-about">قصتنا</h2><div>شركة الشمس للدهانات والديكور، وكيل معتمد لدهانات يوتن. نساعد عملاءنا وفناني الدهانات على اختيار الألوان والخامات المناسبة، من خلال توفير منتجات متنوعة وخدمة تركيب الألوان والاستشارات. نسعى دائمًا إلى تطوير تجربة عملائنا، ونجمع بين الخبرة العملية والأدوات الرقمية الذكية لتسهيل الاختيار والتخطيط قبل التنفيذ.</div></dialog>
<dialog id="sun-sustainability" aria-labelledby="title-sustainability"><form method="dialog"><button aria-label="إغلاق">×</button></form><h2 id="title-sustainability">الاستدامة والبيئة</h2><div>نؤمن بأن اختيار الدهان المناسب والتخطيط الجيد يساعدان على تقليل الهدر والاستفادة من الخامات بصورة أفضل. ننصح بحساب الكميات قبل الشراء، واتباع تعليمات الاستخدام والتهوية والتخزين الموضحة على عبوة كل منتج، والتعامل المسؤول مع بقايا الدهانات وعبواتها وفق الإرشادات المحلية.</div></dialog>
<dialog id="sun-contact" aria-labelledby="title-contact"><form method="dialog"><button aria-label="إغلاق">×</button></form><h2 id="title-contact">اتصل بنا</h2><div>يسعدنا تواصلك معنا لاستفسارات المنتجات والألوان والديكورات وخدمات المعرض.<br>المحمول وواتساب <bdi>01017088288</bdi><br>الأرضي <a href="tel:+20472588686">0472588686</a><br>كفر الشيخ – دسوق – سنهور المدينة – أول طريق المحطة – أمام مسجد فيصل – بجوار موقف السيارات.<div class="nv-footer-icons-row"><a href="tel:+201017088288" class="nv-social-icon-btn phone" title="اتصال تلفوني" data-testid="footer-social-phone" aria-label="اتصال">
              <i aria-hidden="true" class="fa-solid fa-phone"></i><span>اتصال</span></a><a href="https://wa.me/201017088288" target="_blank" rel="noopener" class="nv-social-icon-btn whatsapp" title="واتساب" data-testid="footer-social-whatsapp" aria-label="واتساب">
              <i aria-hidden="true" class="fa-brands fa-whatsapp"></i><span>واتساب</span></a><a href="https://maps.app.goo.gl/JhyrButeCdhpLR7B8?g_st=ac" target="_blank" rel="noopener" class="nv-social-icon-btn maps" title="خرائط جوجل" data-testid="footer-social-maps" aria-label="الاتجاهات">
              <i aria-hidden="true" class="fa-solid fa-location-dot"></i><span>الاتجاهات</span></a></div></div></dialog>
<dialog id="sun-privacy" aria-labelledby="title-privacy"><form method="dialog"><button aria-label="إغلاق">×</button></form><h2 id="title-privacy">سياسة الخصوصية</h2><div>نحترم خصوصية زوار موقعنا. تُعالَج صورة الغرفة داخل المتصفح. عند الحفظ، يخزّن دفتر ألوان بيتك اختياراتك محليًا في المتصفح، مع صورة مصغّرة إذا اخترت ذلك. يمكنك حذف غرفة من الدفتر أو مسح الدفتر بالكامل. الصور التي نزّلتها تُحذف منفصلةً من جهازك.<br><br>تُحفظ سلة المنتجات محليًا، وعند طلبها يفتح واتساب برسالة مُعدّة فيها تفاصيل الطلب. تستعين الصفحة بخدمات خارجية للخطوط والأيقونات. عند فتح الخرائط أو الحاسبة أو منصات التواصل تسري سياسات تلك الخدمات. عند مراسلتنا يصل للمعرض محتوى رسالتك وبيانات التواصل التي تظهرها المنصة.</div></dialog>
<dialog id="sun-terms" aria-labelledby="title-terms"><form method="dialog"><button aria-label="إغلاق">×</button></form><h2 id="title-terms">شروط الخدمة</h2><div>الموقع وأدواته تساعدك على تصفح المنتجات والتخطيط للدهانات. نتائج الحاسبة تقديرية، ودرجات الألوان على الشاشة تقريبية وتتأثر بالإضاءة والشاشة؛ يُرجى مراجعة عينة فعلية ومواصفات المنتج والسعر والتوافر مع المعرض قبل الشراء.</div></dialog>`;
  info.querySelectorAll('[data-panel]').forEach(button => {
    const dialog = info.querySelector('#sun-' + button.dataset.panel);
    button.setAttribute('aria-controls', dialog.id);
    button.addEventListener('click', () => dialog.showModal());
  });
  info.querySelectorAll(".nv-footer-brand a").forEach(link => {
    link.addEventListener("pointerdown", event => {
      if (event.pointerType === "touch") link.classList.add("touching");
      if (event.pointerType === "touch" && link.matches(".nv-footer-logo")) link.classList.add("logo-pressed");
    });
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
      link.addEventListener(type, () => link.classList.remove("touching", "logo-pressed"));
    }
  });
  // Let a quick tap on the emblem render before navigating home.
  const homeLink = info.querySelector(".nv-footer-logo");
  homeLink.addEventListener("click", event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey ||
        event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (homeLink.classList.contains("logo-flash")) return;
    homeLink.classList.add("logo-flash");
    setTimeout(() => {
      homeLink.classList.remove("logo-flash");
      location.assign(homeLink.href);
    }, 650);
  });
  oldFooter.replaceWith(info);
});
