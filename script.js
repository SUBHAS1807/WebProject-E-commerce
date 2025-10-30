// script.js
// RadhaKrishna Bhander — interactivity: add to cart, search, cart sidebar, localStorage persistence

document.addEventListener('DOMContentLoaded', () => {
  // ---- Helpers ----
  const q = sel => document.querySelector(sel);
  const qa = sel => Array.from(document.querySelectorAll(sel));

  // Parse price from option text like "₹146(₹0.17 / g)" or "₹100.7(₹100.7 / kg)" or "₹95"
  function parsePrice(optionText) {
    const m = optionText.match(/₹\s*([\d,.]+)/);
    if (!m) return 0;
    return parseFloat(m[1].replace(/,/g, '')) || 0;
  }

  // Format number to currency-like string (no locale magic to avoid extra chars)
  function formatPrice(num) {
    return '₹' + (Math.round(num * 100) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  }

  // ---- Cart State ----
  const STORAGE_KEY = 'rk_cart_v1';
  let cart = [];

  function loadCart() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      cart = raw ? JSON.parse(raw) : [];
    } catch (e) {
      cart = [];
    }
  }

  function saveCart() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    updateCartBadge();
  }

  function cartTotalQuantity() {
    return cart.reduce((s, it) => s + (it.qty || 1), 0);
  }

  function cartSubtotal() {
    return cart.reduce((s, it) => s + (it.price * (it.qty || 1)), 0);
  }

  // ---- UI Elements ----
  const cartIcon = q('.fa-cart-shopping');
  const searchInput = q('.search input[type="text"]');
  const basketItems = qa('.basketitem');

  // Create badge on cart icon
  function ensureCartBadge() {
    if (!cartIcon) return null;
    let badge = cartIcon.parentElement.querySelector('.cart-badge');
    if (!badge) {
      badge = document.createElement('span');
      badge.className = 'cart-badge';
      // minimal inline styles (optionally move to CSS)
      badge.style.cssText = 'position:relative;display:inline-block;margin-left:6px;background:#FF0B55;color:white;border-radius:50%;min-width:20px;height:20px;font-size:12px;line-height:20px;text-align:center;padding:0 6px;';
      cartIcon.parentElement.appendChild(badge);
    }
    return badge;
  }

  function updateCartBadge() {
    const badge = ensureCartBadge();
    if (!badge) return;
    const count = cartTotalQuantity();
    badge.textContent = count > 0 ? count : '';
    badge.style.display = count > 0 ? 'inline-block' : 'none';
  }

  // ---- Cart Sidebar ----
  let cartSidebar = null;
  function createCartSidebar() {
    if (cartSidebar) return cartSidebar;

    cartSidebar = document.createElement('aside');
    cartSidebar.id = 'rk-cart-sidebar';
    cartSidebar.style.cssText = `
      position:fixed; top:0; right:-420px; width:380px; height:100%; background:#fff; box-shadow:-6px 0 30px rgba(0,0,0,0.2);
      transition: right 0.25s ease; z-index:9999; padding:16px; overflow:auto;
      display:flex; flex-direction:column;
    `;

    cartSidebar.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <h3 style="margin:0;">Your Cart</h3>
        <button id="rk-close-cart" style="background:transparent;border:none;font-size:20px;cursor:pointer;">✕</button>
      </div>
      <div id="rk-cart-items" style="flex:1 1 auto; overflow:auto; padding-right:4px;"></div>
      <div style="border-top:1px solid #eee;padding-top:12px;margin-top:12px;">
        <div style="display:flex;justify-content:space-between;margin-bottom:8px;">
          <strong>Subtotal</strong><strong id="rk-cart-subtotal">₹0</strong>
        </div>
        <button id="rk-checkout" style="width:100%;padding:10px;border:none;background:#FF0B55;color:white;border-radius:6px;cursor:pointer;">Checkout</button>
      </div>
    `;

    document.body.appendChild(cartSidebar);

    // Close handler
    q('#rk-close-cart').addEventListener('click', () => toggleCart(false));
    q('#rk-checkout').addEventListener('click', () => {
      alert('Checkout not implemented — cart saved in your browser. Subtotal: ' + formatPrice(cartSubtotal()));
    });

    return cartSidebar;
  }

  function toggleCart(show = null) {
    createCartSidebar();
    const sidebar = cartSidebar;
    const isVisible = sidebar.style.right === '0px';
    const shouldShow = show === null ? !isVisible : !!show;
    sidebar.style.right = shouldShow ? '0px' : '-420px';
    if (shouldShow) renderCartItems();
  }

  function renderCartItems() {
    createCartSidebar();
    const container = q('#rk-cart-items');
    container.innerHTML = '';

    if (cart.length === 0) {
      container.innerHTML = '<p style="color:#666;">Your cart is empty.</p>';
    } else {
      cart.forEach((it, idx) => {
        const row = document.createElement('div');
        row.style.cssText = 'display:flex;gap:8px;padding:8px 0;border-bottom:1px solid #f1f1f1;align-items:center;';
        row.innerHTML = `
          <div style="flex:0 0 60px;">
            <img src="${it.image || ''}" alt="" style="width:60px;height:60px;object-fit:cover;border-radius:4px;border:1px solid #eee;">
          </div>
          <div style="flex:1 1 auto;">
            <div style="font-size:13px;font-weight:600;">${it.name}</div>
            <div style="font-size:12px;color:#666;margin-top:4px;">${it.variant || ''}</div>
            <div style="font-size:13px;margin-top:6px;">
              <strong>${formatPrice(it.price)}</strong>
            </div>
            <div style="margin-top:6px;display:flex;gap:8px;align-items:center;">
              <button class="qty-decrease" data-idx="${idx}" style="width:26px;height:26px;border-radius:4px;border:1px solid #ddd;background:transparent;cursor:pointer;">−</button>
              <span style="min-width:22px;text-align:center;">${it.qty}</span>
              <button class="qty-increase" data-idx="${idx}" style="width:26px;height:26px;border-radius:4px;border:1px solid #ddd;background:transparent;cursor:pointer;">+</button>
              <button class="remove-item" data-idx="${idx}" style="margin-left:8px;background:transparent;border:1px solid #FF0B55;color:#FF0B55;border-radius:4px;padding:4px 8px;cursor:pointer;">Remove</button>
            </div>
          </div>
        `;
        container.appendChild(row);
      });

      // attach handlers
      qa('#rk-cart-items .qty-increase').forEach(btn =>
        btn.addEventListener('click', e => {
          const idx = +btn.dataset.idx;
          cart[idx].qty = (cart[idx].qty || 1) + 1;
          saveCart();
          renderCartItems();
        })
      );
      qa('#rk-cart-items .qty-decrease').forEach(btn =>
        btn.addEventListener('click', e => {
          const idx = +btn.dataset.idx;
          cart[idx].qty = Math.max(1, (cart[idx].qty || 1) - 1);
          saveCart();
          renderCartItems();
        })
      );
      qa('#rk-cart-items .remove-item').forEach(btn =>
        btn.addEventListener('click', e => {
          const idx = +btn.dataset.idx;
          cart.splice(idx, 1);
          saveCart();
          renderCartItems();
        })
      );
    }

    q('#rk-cart-subtotal').textContent = formatPrice(cartSubtotal());
  }

  // ---- Add to Cart buttons ----
  function attachAddToCart() {
    // find all "Add to Cart" buttons inside .btn1
    const addButtons = qa('.btn1 button');
    addButtons.forEach((btn, index) => {
      btn.addEventListener('click', (e) => {
        // find product container
        const basket = btn.closest('.basketitem');
        if (!basket) return;
        const nameEl = basket.querySelector('.details p');
        const selectEl = basket.querySelector('select');
        const imgEl = basket.querySelector('.item img');

        const name = nameEl ? nameEl.textContent.trim() : 'Product';
        const variantText = selectEl ? selectEl.options[selectEl.selectedIndex].text : '';
        const price = selectEl ? parsePrice(selectEl.options[selectEl.selectedIndex].text) : 0;
        const image = imgEl ? imgEl.src : '';

        // If a product with same name+variant exists, increase qty
        const existingIndex = cart.findIndex(c => c.name === name && c.variant === variantText);
        if (existingIndex >= 0) {
          cart[existingIndex].qty = (cart[existingIndex].qty || 1) + 1;
        } else {
          cart.push({
            id: Date.now() + Math.random().toString(36).slice(2,6),
            name,
            variant: variantText,
            price,
            qty: 1,
            image
          });
        }
        saveCart();

        // small feedback
        btn.textContent = 'Added ✓';
        btn.disabled = true;
        setTimeout(() => { btn.textContent = 'Add to Cart'; btn.disabled = false; }, 900);

        // auto-open cart briefly (optional)
        // toggleCart(true);
      });
    });
  }

  // ---- Search filter ----
  function attachSearch() {
    if (!searchInput) return;
    searchInput.addEventListener('input', () => {
      const qv = (searchInput.value || '').toLowerCase().trim();
      basketItems.forEach(item => {
        const titleEl = item.querySelector('.details p');
        const txt = titleEl ? titleEl.textContent.toLowerCase() : '';
        if (!qv || txt.includes(qv)) {
          item.style.display = '';
        } else {
          item.style.display = 'none';
        }
      });
    });

    // Also handle the search button inside form (prevent reload)
    const form = searchInput.closest('form');
    if (form) {
      form.addEventListener('submit', (ev) => { ev.preventDefault(); });
    }
  }

  // ---- Cart icon open ----
  function attachCartIcon() {
    if (!cartIcon) return;
    cartIcon.addEventListener('click', () => toggleCart());
  }

  // ---- Init ----
  function init() {
    loadCart();
    ensureCartBadge();
    updateCartBadge();
    attachAddToCart();
    attachSearch();
    attachCartIcon();
    createCartSidebar(); // create but keep hidden
  }

  init();

  // Expose some helpers on window for debugging (optional)
  window.rkCart = {
    getCart: () => cart,
    clearCart: () => { cart = []; saveCart(); renderCartItems(); },
    openCart: () => toggleCart(true),
    closeCart: () => toggleCart(false)
  };

});
