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

window.addEventListener('popstate',e=>{
  if(e.state?.shamsCart)openCart(true);
  else closeCart(true);
});
window.addEventListener('pageshow',()=>{if(history.state?.shamsCart)openCart(true)});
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

let cartOrigin=null;
function openCart(fromHistory=false) {
  const drawer = document.getElementById('shams-cart-drawer');
  const overlay = document.getElementById('shams-cart-overlay');
  if (drawer && overlay) {
    if(cartOrigin)return;
    cartOrigin={y:scrollY,focus:document.activeElement};
    if(fromHistory!==true)history.pushState({shamsCart:true},'',location.href);
    drawer.classList.add('is-open');
    overlay.classList.add('is-visible');
    document.body.style.overflow = 'hidden';
  }
}

function closeCart(fromHistory=false) {
  if(!cartOrigin)return;
  const origin=cartOrigin;
  cartOrigin=null;
  if(!fromHistory&&history.state?.shamsCart)history.back();
  const drawer = document.getElementById('shams-cart-drawer');
  const overlay = document.getElementById('shams-cart-overlay');
  if (drawer && overlay) {
    drawer.classList.remove('is-open');
    overlay.classList.remove('is-visible');
    document.body.style.overflow = '';
    origin.focus?.focus({preventScroll:true});
    window.scrollTo({top:origin.y,behavior:'instant'});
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
            <span class="product-price-box" style="min-width: 50px; padding: 0.15rem 0.6rem; font-size: 0.8rem;">${item.price && item.price !== '---' ? item.price : 'استعلم عن السعر'}</span>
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

// Generated from the reviewed card snapshot. Never cache a quoted price here.
const reviewSnapshot = [{"id":"home-jotun","page":"index","grid":"main","order":1,"title":"يوتن | Jotun","desc":"الرائد العالمي في حلول الدهانات والتصميمات الابتكارية.","image":"assets/jotun-logo.png","type":"navigation","link":"jotun.html","linkText":"عرض التفاصيل ←","hasPrice":false,"price":"---","canAddToCart":false},{"id":"home-decorations","page":"index","grid":"main","order":2,"title":"ديكورات","desc":"دهانات ديكورية فنية وتأثيرات ملمسية ساحرة تمنح المساحات والجدران لمسات استثنائية من الفخامة المعمارية.","image":"assets/decorations.png","type":"navigation","link":"decorations.html","linkText":"عرض التفاصيل ←","hasPrice":false,"price":"---","canAddToCart":false},{"id":"home-plastics","page":"index","grid":"main","order":3,"title":"بلاستيكات","desc":"دهانات بلاستيكية داخلية فاخرة بقوة تغطية عالية وثبات ألوان استثنائي، متوفرة بدرجات مطفية ولامعة سهلة التنظيف.","image":"assets/file_0000000097b88210b4846053bc7990f9-------2-1794616333301.png","type":"navigation","link":"plastics.html","linkText":"عرض التفاصيل ←","hasPrice":false,"price":"---","canAddToCart":false},{"id":"home-lacquers","page":"index","grid":"main","order":4,"title":"لاكيهات","desc":"دهانات لاكيهات زيتية وسينثتيك عالية اللمعان والمتانة لحماية وتجميل الأبواب والأسطح الخشبية والمعدنية.","image":"assets/file_00000000dc888210bb1e556ee90c43cf-------1794616750984.png","type":"navigation","link":"lacquers.html","linkText":"عرض التفاصيل ←","hasPrice":false,"price":"---","canAddToCart":false},{"id":"home-primers","page":"index","grid":"main","order":5,"title":"تأسيسات","desc":"دهانات وأساسات متطورة لتجهيز وسد الجدران والأسطح قبل الطلاء لضمان أقصى درجات الثبات والمتانة.","image":"assets/file_00000000286882108d13134479db0b45-1794618649015.png","type":"navigation","link":"primers.html","linkText":"عرض التفاصيل ←","hasPrice":false,"price":"---","canAddToCart":false},{"id":"dec-wood-alt","page":"decorations","grid":"top","order":1,"title":"بديل خشب","desc":"شرائح وتكسيات بديل الخشب الفاخرة المقاومة للماء والرطوبة لإضافة لمسة دفء وعصرنة معمارية بالجدران.","image":"assets/wood-alt.png","type":"navigation","link":"wood-alternatives.html","linkText":"عرض التفاصيل ←","hasPrice":false,"price":"---","canAddToCart":false},{"id":"dec-marble-alt","page":"decorations","grid":"top","order":2,"title":"بديل رخام","desc":"ألواح وتكسيات بديل الرخام عالية اللمعان والمقاومة للخدش والحرارة لمنح المساحات مظهر الرخام الطبيعي الفاخر.","image":"assets/marble-alt.png","type":"navigation","link":"marble-alternatives.html","linkText":"عرض التفاصيل ←","hasPrice":false,"price":"---","canAddToCart":false},{"id":"dec-chipboard","page":"decorations","grid":"top","order":3,"title":"شيبورد","desc":"ألواح شيبورد ديكورية مضغوطة عالية الجودة لخلفيات الشاشات والديكورات الخشبية المعاصرة.","image":"assets/chipboard.png","type":"navigation","link":"chipboard.html","linkText":"عرض التفاصيل ←","hasPrice":false,"price":"---","canAddToCart":false},{"id":"dec-foutec","page":"decorations","grid":"bottom","order":4,"title":"فيوتيك","desc":"بانوهات وإطارات فيوتيك ديكورية خفيفة الوزن وعالية الدقة للكرانيش والأسقف والاطارات الجدارية.","image":"assets/foutec-main.png","type":"navigation","link":"foutec.html","linkText":"عرض التفاصيل ←","hasPrice":false,"price":"---","canAddToCart":false},{"id":"dec-wallpaper-3d","page":"decorations","grid":"bottom","order":5,"title":"ورق ثري دي","desc":"ورق حائط ثلاثي الأبعاد بتصاميم مجسمة فاخرة تمنح الغرف والمساحات عمقاً بصرياً وبُعداً جمالياً استثنائياً.","image":"assets/wallpaper-3d-main.png","type":"navigation","link":"wallpaper-3d.html","linkText":"عرض التفاصيل ←","hasPrice":false,"price":"---","canAddToCart":false},{"id":"dec-malaysian-gypsum","page":"decorations","grid":"bottom","order":6,"title":"جبس ماليزي","desc":"ألواح وكرانيش جبس ماليزي فاخر عالي الصلابة والنقاء لتصاميم الأسقف والجدران الكلاسيكية والمعاصرة.","image":"assets/malaysian-gypsum.png","type":"navigation","link":"malaysian-gypsum.html","linkText":"عرض التفاصيل ←","hasPrice":false,"price":"---","canAddToCart":false},{"id":"dec-foam-tiles","page":"decorations","grid":"bottom","order":7,"title":"بلاطات فوم","desc":"بلاطات فوم حائطية ذاتية التركيب بتصاميم بارزة متميزة وعازلة للصوت والحرارة وسهلة التنظيف.","image":"assets/foam-tiles.png","type":"navigation","link":"index.html#contact","linkText":"تواصل مع المعرض","hasPrice":false,"price":"---","canAddToCart":false},{"id":"wood-alt-17cm","page":"wood-alternatives","grid":"main","order":1,"title":"بديل خشب عرض 17 سم","desc":"مثال من صفحة 2 • MDW-301 | PVC | عرض 17 سم وارتفاع 280 سم. اذكر الكود عند طلب السعر.","image":"assets/wood-17cm.png","type":"product","link":"https://drive.google.com/file/d/1eHqcPHr5iRfkGZ-MdXXKY7A2UDsyf5kW/view?usp=drive_link","linkText":"كتالوج عرض 17 سم","hasPrice":true,"price":"استعلم عن السعر","canAddToCart":true},{"id":"wood-alt-20cm","page":"wood-alternatives","grid":"main","order":2,"title":"بديل خشب عرض 20 سم","desc":"مثال من صفحة 2 • MDW-201 | بديل خشب بلاستيك بعرض 20 سم. اسأل عن طول اللوح.","image":"assets/wood-20cm.png","type":"product","link":"https://drive.google.com/file/d/1J7l89A3WjMzYboGnFMRhpgSEBLV_RAWp/view?usp=drive_link","linkText":"كتالوج عرض 20 سم","hasPrice":true,"price":"استعلم عن السعر","canAddToCart":true},{"id":"marble-alt-resin","page":"marble-alternatives","grid":"main","order":1,"title":"بديل رخام ريزين","desc":"من أمثلة الملف 508 و510. تأكد من نوع الخامة قبل الاختيار.","image":"assets/marble-resin.png","type":"product","link":"https://drive.google.com/file/d/1bE8K1V67PoDEyxG5wCVs-jFwSfsBoQ1O/view?usp=drive_link","linkText":"ملف عينات الرخام","hasPrice":true,"price":"استعلم عن السعر","canAddToCart":true},{"id":"marble-alt-standard","page":"marble-alternatives","grid":"main","order":2,"title":"بديل رخام","desc":"تصفح نقوش بديل الرخام واذكر كود النقشة عند الاستفسار.","image":"assets/marble-standard.png","type":"product","link":"https://drive.google.com/file/d/1u3uPWEOmHjbCy_cxecsZ3XsMNRnKwncY/view?usp=drive_link","linkText":"كتالوج Bayer Plus","hasPrice":true,"price":"استعلم عن السعر","canAddToCart":true},{"id":"foutec-standard","page":"foutec","grid":"main","order":1,"title":"فيوتك","desc":"ملف كرانيش وإطارات. تطابق العلامة مع اسم الكارت قيد المراجعة.","image":"assets/foutec.png","type":"product","link":"https://drive.google.com/file/d/1TjdOZVMB0Aj3o74Qj-UvOdG-rgxQiF-1/view?usp=drive_link","linkText":"عرض ملف NEW TECH","hasPrice":true,"price":"استعلم عن السعر","canAddToCart":true},{"id":"foutec-beautec","page":"foutec","grid":"main","order":2,"title":"بيوتك","desc":"إطارات زخرفية من ملف بيوتك 2021. تأكد من توافر الكود قبل الاختيار.","image":"assets/beautec.png","type":"product","link":"https://drive.google.com/file/d/13NLRiC40ajlrX0r9xFM3O_0msM074qUc/view?usp=drive_link","linkText":"ملف إطارات بيوتك","hasPrice":true,"price":"استعلم عن السعر","canAddToCart":true},{"id":"chipboard-main","page":"chipboard","grid":"main","order":1,"title":"شيبورد","desc":"من أمثلة الملف 1071 و1010. اطلب تأكيد المقاس والسماكة لكل كود.","image":"assets/chipboard-catalog.png","type":"product","link":"https://drive.google.com/file/d/1Ws8VYPzMVruH9PDoujdGHmZ2Kfszudi0/view?usp=drive_link","linkText":"ملف عينات الشيبورد","hasPrice":true,"price":"استعلم عن السعر","canAddToCart":true},{"id":"wallpaper-3d-main","page":"wallpaper-3d","grid":"main","order":1,"title":"ورق ثري دي","desc":"كتالوج ورق حائط مطبوع. تأكد من نوع التصميم المطلوب وتوافره.","image":"assets/wallpaper-3d.png","type":"product","link":"https://drive.google.com/file/d/13UxWbGVMN7yZkNtTS794HVJslWAHRlb7/view?usp=drive_link","linkText":"ورق حائط الرمادي 2024","hasPrice":true,"price":"استعلم عن السعر","canAddToCart":true},{"id":"gypsum-malaysian-main","page":"malaysian-gypsum","grid":"main","order":1,"title":"جبس ماليزي","desc":"مثالان من الصفحتين 1 و2 • M120 وM118. عرض 17 سم وطول 2.5 م لكل منهما.","image":"assets/malaysian-gypsum.png","type":"product","link":"https://drive.google.com/file/d/1XeLz1HKBbCZU9lFPn4GynNnSndMGNuFx/view?usp=drive_link","linkText":"كتالوج GRP ماليزي","hasPrice":true,"price":"استعلم عن السعر","canAddToCart":true},{"id":"plastics-matte","page":"plastics","grid":"main","order":1,"title":"بلاستيك مط","desc":"دهان بلاستيكي داخلي مطفي فاخر يمنح الجدران مظهراً مخملياً راقياً وبدون أي انعكاسات ضوئية.","image":"assets/plastic-matte.png","type":"navigation","link":"index.html#contact","linkText":"تواصل مع المعرض","hasPrice":false,"price":"---","canAddToCart":false},{"id":"plastics-finishing","page":"plastics","grid":"main","order":2,"title":"بلاستيك تشطيب","desc":"دهان تشطيب بلاستيكي متطور للطبقات النهائية يمنح الأسطح حماية فائقة ولوناً غنياً يدوم طويلاً.","image":"assets/plastic-finishing.png","type":"navigation","link":"index.html#contact","linkText":"تواصل مع المعرض","hasPrice":false,"price":"---","canAddToCart":false},{"id":"lacquers-matte","page":"lacquers","grid":"main","order":1,"title":"لاكيه مطفي","desc":"دهان لاكيه زيتي مطفي فاخر للأبواب والأسطح الخشبية والمعدنية يمنح ملمساً حَريرياً بدون لمعة.","image":"assets/lacquer-matte.png","type":"navigation","link":"index.html#contact","linkText":"تواصل مع المعرض","hasPrice":false,"price":"---","canAddToCart":false},{"id":"lacquers-glossy","page":"lacquers","grid":"main","order":2,"title":"لاكيه لامع","desc":"دهان لاكيه زيتي عالي اللمعان والصلابة يمنح الأسطح والأبواب الخشبية والمعدنية بريقاً براقاً وحماية متكاملة.","image":"assets/lacquer-glossy.png","type":"navigation","link":"index.html#contact","linkText":"تواصل مع المعرض","hasPrice":false,"price":"---","canAddToCart":false},{"id":"primers-primer","page":"primers","grid":"main","order":1,"title":"برايمر","desc":"طلاء أساسي أولي عالي الجودة لتقوية وتجهيز الجدران وزيادة قوة التصاق طبقات الدهان النهائية.","image":"assets/primer.png","type":"navigation","link":"index.html#contact","linkText":"تواصل مع المعرض","hasPrice":false,"price":"---","canAddToCart":false},{"id":"primers-putty","page":"primers","grid":"main","order":2,"title":"معجون","desc":"معجون فاخر لتنظيم وتنعيم الأسطح والجدران ومعالجة الشقوق لضمان ملمس ناعم واستواء تام قبل الدهان.","image":"assets/putty.png","type":"navigation","link":"index.html#contact","linkText":"تواصل مع المعرض","hasPrice":false,"price":"---","canAddToCart":false},{"id":"primers-glue","page":"primers","grid":"main","order":3,"title":"غراء","desc":"غراء ومواد لاصقة فائقة القوة لتثبيت البلاط وورق الجدران ومواد التكسية المختلفة بدقة ومتانة.","image":"assets/glue.png","type":"navigation","link":"index.html#contact","linkText":"تواصل مع المعرض","hasPrice":false,"price":"---","canAddToCart":false},{"id":"primers-sandpaper","page":"primers","grid":"main","order":4,"title":"صنفرة","desc":"أوراق وأدوات صنفرة احترافية لتسوية وتجهيز المعجون والأسطح للوصول لنعومة ملساء مثالية قبل الدهان.","image":"assets/sandpaper.png","type":"navigation","link":"index.html#contact","linkText":"تواصل مع المعرض","hasPrice":false,"price":"---","canAddToCart":false},{"id":"jotun-interior","page":"jotun","grid":"main","order":1,"title":"دهانات داخلية","desc":"مجموعة الدهانات الداخلية الفاخرة من يوتن التي تمنح غرفك لمسات جمالية وألواناً دافئة تدوم طويلاً.","image":"assets/interior-paints.png","type":"navigation","link":"jotun-interior.html","linkText":"عرض التفاصيل ←","hasPrice":false,"price":"---","canAddToCart":false},{"id":"jotun-exterior","page":"jotun","grid":"main","order":2,"title":"دهانات خارجية","desc":"مجموعة دهانات يوتن الخارجية للواجهات. شوف تفاصيل المجموعة وألوان الواجهات، واسأل المعرض عن النوع المناسب لحالة السطح.","image":"assets/exterior-paints.png","type":"navigation","link":"jotashield.html","linkText":"عرض التفاصيل ←","hasPrice":false,"price":"---","canAddToCart":false},{"id":"jotun-int-family","page":"jotun-interior","grid":"main","order":1,"title":"عائلة جوتن","desc":"تعرّف على خيارات دهانات فينوماستيك الداخلية وتشطيباتها بالتواصل مع المعرض عبر واتساب.","image":"assets/interior-paints.png","type":"navigation","link":"https://wa.me/201017088288?text=%D8%A7%D9%84%D8%B3%D9%84%D8%A7%D9%85%20%D8%B9%D9%84%D9%8A%D9%83%D9%85%D8%8C%20%D8%A3%D9%88%D8%AF%20%D8%A7%D9%84%D8%A7%D8%B3%D8%AA%D9%81%D8%B3%D8%A7%D8%B1%20%D8%B9%D9%86%20%D8%AF%D9%87%D8%A7%D9%86%D8%A7%D8%AA%20%D8%B9%D8%A7%D8%A6%D9%84%D8%A9%20%D8%AC%D9%88%D8%AA%D9%86%20%D8%A7%D9%84%D8%AF%D8%A7%D8%AE%D9%84%D9%8A%D8%A9%20(%D9%81%D9%8A%D9%86%D9%88%D9%85%D8%A7%D8%B3%D8%AA%D9%8A%D9%83)%20%D9%84%D8%AF%D9%89%20%D8%B4%D8%B1%D9%83%D8%A9%20%D8%A7%D9%84%D8%B4%D9%85%D8%B3%20%D9%84%D9%84%D8%AF%D9%87%D8%A7%D9%86%D8%A7%D8%AA%20%D9%88%D8%A7%D9%84%D8%AF%D9%8A%D9%83%D9%88%D8%B1.","linkText":"استفسر على واتساب","hasPrice":false,"price":"---","canAddToCart":false},{"id":"jotun-int-durosan","page":"jotun-interior","grid":"main","order":2,"title":"عائلة دروسان","desc":"تعرّف على خيارات دروسان الداخلية وتشطيباتها بالتواصل مع المعرض عبر واتساب.","image":"assets/interior-paints.png","type":"navigation","link":"https://wa.me/201017088288?text=%D8%A7%D9%84%D8%B3%D9%84%D8%A7%D9%85%20%D8%B9%D9%84%D9%8A%D9%83%D9%85%D8%8C%20%D8%A3%D9%88%D8%AF%20%D8%A7%D9%84%D8%A7%D8%B3%D8%AA%D9%81%D8%B3%D8%A7%D8%B1%20%D8%B9%D9%86%20%D8%AF%D9%87%D8%A7%D9%86%D8%A7%D8%AA%20%D8%AF%D8%B1%D9%88%D8%B3%D8%A7%D9%86%20%D8%A7%D9%84%D8%AF%D8%A7%D8%AE%D9%84%D9%8A%D8%A9%20%D9%84%D8%AF%D9%89%20%D8%B4%D8%B1%D9%83%D8%A9%20%D8%A7%D9%84%D8%B4%D9%85%D8%B3%20%D9%84%D9%84%D8%AF%D9%87%D8%A7%D9%86%D8%A7%D8%AA%20%D9%88%D8%A7%D9%84%D8%AF%D9%8A%D9%83%D9%88%D8%B1.","linkText":"استفسر على واتساب","hasPrice":false,"price":"---","canAddToCart":false},{"id":"jotun-int-lady","page":"jotun-interior","grid":"main","order":3,"title":"عائلة ليدي","desc":"دهانات ديكورية داخلية من عائلة ليدي.","image":"assets/lady-design-paints-web.webp","type":"navigation","link":"index.html#contact","linkText":"تواصل مع المعرض","hasPrice":false,"price":"---","canAddToCart":false}];
async function loadDynamicCards() {
  const pageKey = getCurrentPageKey();
  const fallback = reviewSnapshot.filter(c => c.page === pageKey);
  if (!fallback.length) return;
  let selected = fallback;
  try {
    const res = await fetch('data/cards.json', {cache:'no-cache',signal:AbortSignal.timeout(5000)});
    if (!res.ok) throw Error('Missing cards');
    const rows = (await res.json()).filter(c => c.page === pageKey);
    if (rows.length === fallback.length && fallback.every(c => rows.some(row =>
      row.id === c.id && row.title && row.image && row.link === c.link))) selected = rows;
  } catch {
    // Keep the complete set when the network fails.
  }
  renderPageDynamicCards(pageKey,selected);
  const targetCard=document.getElementById(location.hash.slice(1));
  if(targetCard?.matches("[data-nova-card]")){
    const reveal=()=>requestAnimationFrame(()=>targetCard.scrollIntoView({block:"start",behavior:"instant"}));
    if(document.readyState==="complete")reveal();else window.addEventListener("load",reveal,{once:true});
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
    grid.innerHTML = cards.map((c,i)=>buildCardHTML(c,i)).join('');
    setupCardAnimations();
  }
}

function buildCardHTML(card, index) {
  const hasLink = !!card.link && card.link !== '#';
  const clickAttr = hasLink ? `onclick="if(!event.target.closest('a,button'))window.location.href='${card.link}'"` : '';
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

  if(isJotunHome) imageMarkup='<div class="product-image-container"><a href="jotun.html" style="background:linear-gradient(160deg,#194467,#031328)"><img alt="يوتن" src="assets/jotun-card-mobile-web.webp" style="position:absolute;top:7%;right:9%;width:82%;height:42%;object-fit:contain"></a></div>';
  const safeTitle = (card.title || '').replace(/'/g, "\\'");
  const safeImg = (card.image || '').replace(/'/g, "\\'");
  const safeId = (card.id || '').replace(/'/g, "\\'");
  const safePrice = (card.price || '---').replace(/'/g, "\\'");

  const cartBtn = card.canAddToCart
    ? `<button type="button" class="btn btn-add-to-cart" onclick="event.stopPropagation(); addToCart('${safeTitle}', '${safeImg}', '${safeId}', '${safePrice}')">
        <i class="fa-solid fa-cart-plus"></i> أضف للسلة
       </button>`
    : '';

  const inquiry = 'https://wa.me/201017088288?text=' + encodeURIComponent('السلام عليكم، أستفسر عن سعر وتوفر ' + card.title + ' ووحدة البيع.');
  const sku=card.type==='product', leaf=card.link==='index.html#contact'||card.link.includes('wa.me/');
  const kind=card.page==='index'?'cover':sku?'sku':'side';
  const ask='<a class="gold" target="_blank" rel="noopener" href="'+inquiry+'">استعلم عن السعر</a>';
  const contact='<a class="gold" href="index.html#contact">تواصل</a>';
  const choices='';
  const detail='<a class="quiet" href="'+card.link+'">'+(card.link.includes('wa.me')?'استفسر على واتساب':'عرض التفاصيل ←')+'</a>';
  const actions=sku?'<a class="quiet pdf" target="_blank" rel="noopener" href="'+card.link+'">استعرض الأشكال ←</a><div class="pair">'+ask+cartBtn+'</div>':leaf?'<button class="quiet" type="button" aria-haspopup="dialog">عرض التفاصيل ←</button>':detail;
  const footerMarkup='<div class="controls">'+actions+'</div>';
  if(leaf&&!document.getElementById('info-'+card.id)){
    const dlg=document.createElement('dialog');dlg.id='info-'+card.id;dlg.className='leaf-info';dlg.setAttribute('aria-label',card.title);
    dlg.innerHTML='<form method="dialog"><button aria-label="إغلاق">×</button></form><img src="'+webImage(card.image)+'" alt=""><h2></h2><p></p>'+choices;
    dlg.querySelector('h2').textContent=card.title;
    dlg.querySelector('p').textContent=card.id==='dec-foam-tiles'?'بلاطات حائط بتصميم بارز. ابعت مقاس الحائط وصورة للسطح عشان نساعدك تختار الشكل والكمية المناسبة.':card.desc;
    document.body.append(dlg);
  }
  const summaries={
   'home-jotun':'اكتشف دهانات يوتن للحوائط الداخلية والواجهات، واختار المجموعة المناسبة لمساحتك.',
   'home-decorations':'من بديل الخشب والرخام لورق الحائط، استكشف خامات تضيف طابعك الخاص لكل ركن.',
   'home-plastics':'اختار دهانات الحوائط الداخلية حسب التشطيب، من المظهر المط لخيارات التشطيب المختلفة.',
   'home-lacquers':'قارن بين اللاكيه المطفي واللامع، واختار المظهر المناسب للأبواب والأسطح الخشبية.',
   'home-primers':'جهّز السطح قبل الدهان. استكشف البرايمر والمعجون والغراء والصنفرة لكل مرحلة.',
   'wood-alt-17cm':'نموذج MDW-301 من PVC بارتفاع 280 سم.',
   'wood-alt-20cm':'نموذج MDW-201 من البلاستيك. اسأل عن طول اللوح.',
   'marble-alt-resin':'شاهد النقشتين 508 و510 وتأكد من نوع الخامة.',
   'marble-alt-standard':'اختار النقشة واذكر كودها عند طلب السعر.',
   'foutec-standard':'كتالوج NEW TECH. تأكد من مطابقة العلامة.',
   'foutec-beautec':'إطارات بيوتك 2021. اسأل عن توافر الكود.',
   'chipboard-main':'شاهد 1071 و1010 واسأل عن المقاس والسماكة.',
   'wallpaper-3d-main':'ورق حائط مطبوع. اختار نقشتك وتأكد من توافرها.',
   'gypsum-malaysian-main':'M120 وM118 بعرض 17 سم وطول 2.5 متر.',
   'jotun-interior':'تعرّف على عائلات دهانات يوتن الداخلية، واختار التشطيب المناسب لحوائط بيتك.',
   'jotun-exterior':'استكشف دهانات جوتاشيلد الخارجية واختار ما يناسب حالة الواجهة.',
   'jotun-int-lady':'اكتشف دهانات ليدي الديكورية للحوائط الداخلية واسأل عن التشطيبات المتاحة.',

   'dec-wood-alt':'شرائح بتأثير الخشب لتكسية الحوائط وخلفيات الشاشات. قارن بين عرض 17 و20 سم.',
   'dec-marble-alt':'ألواح بتأثير الرخام للجدران الداخلية. استعرض العروق والألوان في كتالوجات المجموعة.',
   'dec-chipboard':'ألواح ديكورية بتشطيبات خشبية لخلفيات الشاشات. اختار النقشة المناسبة لمساحتك.',
   'dec-foutec':'إطارات وبانوهات لتقسيم الحوائط وإبراز التفاصيل. قارن أشكال القطاعات المتاحة.',
   'dec-wallpaper-3d':'ورق حائط مطبوع بنقوش متنوعة. استعرض التصميمات واسأل عن مقاس كل تصميم.',
   'dec-malaysian-gypsum':'كرانيش وزخارف لتشطيب الأسقف والجدران. راجع أشكال القطاعات ومقاساتها.',
   'dec-foam-tiles':'بلاطات فوم بارزة لتجديد الحوائط الداخلية. اسأل عن المقاسات والأشكال المناسبة.'
  };
  const copy=(summaries[card.id]||card.desc||'').trim().replace(/ +([^ ]+)$/,' $1');
  const dest=leaf?'#info-'+card.id:card.link;
  if(leaf) imageMarkup=imageMarkup.replace(card.link,dest);
  const articleId = isJotunHome ? 'id="jotun-card"' : (card.id === 'home-decorations' ? 'id="other-companies"' : `id="${card.id}"`);

  return `
    <article class="product-card" data-kind="${kind}" data-nova-card="${card.id}" ${articleId} ${leaf?"":clickAttr} ${cursorStyle}>
      ${imageMarkup}
      <div class="product-info ${isJotunHome ? 'jotun-product-info' : ''}">
        ${isJotunHome ? '<div class="jotun-card-details">' : ''}
          <h3 class="product-title ${isJotunHome ? 'jotun-title' : ''}">
            ${hasLink ? `<a href="${dest}" style="color: inherit; text-decoration: none;">` : ''}
              ${card.title}
            ${hasLink ? `</a>` : ''}
          </h3>
          <p class="product-desc ${isJotunHome ? 'jotun-desc' : ''}">
            ${copy}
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
          <li><a href="jotun.html" data-testid="footer-link-jotun">يوتن | Jotun</a></li>
          <li><a href="decorations.html" data-testid="footer-link-decorations">ديكورات</a></li>
          <li><a href="plastics.html" data-testid="footer-link-plastics">بلاستيكات</a></li>
          <li><a href="lacquers.html" data-testid="footer-link-lacquers">لاكيهات</a></li>
          <li><a href="primers.html" data-testid="footer-link-primers">تأسيسات</a></li>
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

const finder=document.querySelector('#browse input');
if(finder){
 const norm=s=>s.toLowerCase().replace(/[أإآ]/g,'ا').replace(/ال|\s/g,'').replace(/[٠-٩]/g,x=>'٠١٢٣٤٥٦٧٨٩'.indexOf(x));
 function findCards(){
 const q=norm(finder.value),box=document.getElementById('matches');
 const hits=q?reviewSnapshot.filter(c=>norm(c.title+' '+c.desc).includes(q)):[];
 box.innerHTML=hits.map(c=>'<a href="'+(c.id==='dec-foam-tiles'?'decorations.html#dec-foam-tiles':c.type==='product'?c.page+'.html#'+c.id:c.link)+'">'+c.title+' ←</a>').join('')||(q?'جرّب اسم الخامة من غير المقاس':'')
 }
 finder.oninput=findCards;window.addEventListener('pageshow',findCards)
}

document.addEventListener('click',e=>{
 const card=e.target.closest('[data-nova-card]');
 const dialog=card&&document.getElementById('info-'+card.dataset.novaCard);
 if(dialog){e.preventDefault();dialog.showModal()}
})
function alignContact(){
 const row=document.querySelector('#contact .contact-header-top-row'), logo=document.querySelector('.nv-footer-logo img');
 if(!row||!logo||!document.querySelector('#browse'))return;
 const block=row.closest('#contact');
 block.style.removeProperty('padding-bottom');row.parentElement.style.removeProperty('margin-bottom');
 if(location.hash!=='#contact')return;
 const offset=Math.max(8,document.querySelector('.site-header').getBoundingClientRect().bottom+6);
 const height=window.visualViewport?.height||innerHeight;
 const gap=height-offset-3-(logo.getBoundingClientRect().bottom-row.getBoundingClientRect().top);
 const pad=parseFloat(getComputedStyle(block).paddingBottom)+gap;
 block.style.paddingBottom=Math.max(6,pad)+'px';
 if(pad<6) row.parentElement.style.marginBottom=Math.max(0,parseFloat(getComputedStyle(row.parentElement).marginBottom)+pad-6)+'px';
 window.scrollBy({top:row.getBoundingClientRect().top-offset,behavior:'instant'});
}
window.addEventListener('load',()=>document.fonts.ready.then(()=>requestAnimationFrame(alignContact)));
window.addEventListener('hashchange',alignContact);
window.visualViewport?.addEventListener('resize',()=>{
 const row=document.querySelector('#contact .contact-header-top-row');
 if(location.hash==='#contact'&&row&&Math.abs(row.getBoundingClientRect().top-document.querySelector('.site-header').getBoundingClientRect().bottom)<35)requestAnimationFrame(alignContact);
});

// A single pair of actions after the last group of cards on each page.
function sectionActions(){
 const page=getCurrentPageKey();
 if(page==='index'||page==='jotashield'||reviewSnapshot.some(c=>c.page===page&&c.type==='product'))return;
 const group=[...document.querySelectorAll('.product-grid, .jotashield-feature')].at(-1);
 if(!group||document.getElementById('section-actions'))return;
 const title=page==='index'?'أقسام المعرض':reviewSnapshot.find(c=>c.link===page+'.html')?.title;
 if(!title)return;
 const actions=document.createElement('div');
 actions.id='section-actions';actions.className='pair';
 actions.innerHTML='<a target="_blank" rel="noopener">استعلم</a><a href="index.html#contact">تواصل</a>';
 actions.firstElementChild.href='https://wa.me/201017088288?text='+encodeURIComponent('السلام عليكم، عندي استفسار عن '+title+'.');
 group.after(actions)
}
document.addEventListener('DOMContentLoaded',sectionActions);
