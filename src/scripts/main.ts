type Lang = 'ru' | 'kk';

interface CartItem {
  id: number;
  slug: string;
  names: { ru: string; kk: string };
  price: number;
  image: string;
  qty: number;
}

interface SiteData {
  lang: Lang;
  whatsapp: string;
  partnerName: string;
  cart: Record<string, string>;
  a11y: Record<string, string>;
  product: Record<string, string>;
  paths: { catalog: string };
}

const CART_KEY = 'saad-cart-v1';

const parseSiteData = (): SiteData | null => {
  const node = document.getElementById('site-data');
  if (!node?.textContent) return null;
  try {
    return JSON.parse(node.textContent) as SiteData;
  } catch {
    return null;
  }
};

const site = parseSiteData();

if (site) {
  const $ = <T extends Element = Element>(selector: string, root: ParentNode = document) =>
    root.querySelector<T>(selector);
  const $$ = <T extends Element = Element>(selector: string, root: ParentNode = document) =>
    Array.from(root.querySelectorAll<T>(selector));

  const clamp = (value: number, min: number, max: number) =>
    Math.min(max, Math.max(min, value));

  const money = (amount: number) => {
    const formatted = new Intl.NumberFormat(site.lang === 'kk' ? 'kk-KZ' : 'ru-KZ', {
      maximumFractionDigits: 0,
    })
      .format(amount)
      .replace(/,/g, '\u00A0');
    return `${formatted} ₸`;
  };

  const displayName = (item: CartItem) => item.names[site.lang] || item.names.ru;

  /* ------------------------------------------------------------------ */
  /* Scroll lock for native dialogs                                     */
  /* ------------------------------------------------------------------ */
  const lockScroll = () => document.documentElement.classList.add('dialog-open');
  const unlockScroll = () => {
    if (!document.querySelector('dialog[open]')) {
      document.documentElement.classList.remove('dialog-open');
    }
  };

  /* ------------------------------------------------------------------ */
  /* Cart state                                                         */
  /* ------------------------------------------------------------------ */
  let cart: CartItem[] = [];

  const readCart = (): CartItem[] => {
    try {
      const raw = localStorage.getItem(CART_KEY);
      if (!raw) return [];
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];

      return parsed.flatMap((entry): CartItem[] => {
        if (!entry || typeof entry !== 'object') return [];
        const item = entry as Record<string, unknown>;
        const id = Number(item.id);
        const price = Number(item.price);
        const qty = clamp(Math.floor(Number(item.qty) || 0), 1, 99);
        const slug = typeof item.slug === 'string' ? item.slug : '';
        const image = typeof item.image === 'string' ? item.image : '';
        const namesSource =
          item.names && typeof item.names === 'object'
            ? (item.names as Record<string, unknown>)
            : {};
        const fallbackName = typeof item.name === 'string' ? item.name : '';
        const names = {
          ru: String(namesSource.ru || fallbackName || ''),
          kk: String(namesSource.kk || fallbackName || ''),
        };
        if (!Number.isFinite(id) || !Number.isFinite(price) || !slug || !names.ru || !names.kk) {
          return [];
        }
        return [{ id, slug, price, qty, image, names }];
      });
    } catch {
      return [];
    }
  };

  const saveCart = () => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      /* Cart remains usable in memory when storage is unavailable. */
    }
  };

  const totalQty = () => cart.reduce((sum, item) => sum + item.qty, 0);
  const totalPrice = () => cart.reduce((sum, item) => sum + item.price * item.qty, 0);

  /* ------------------------------------------------------------------ */
  /* Toast                                                              */
  /* ------------------------------------------------------------------ */
  const toast = $<HTMLElement>('[data-toast]');
  let toastTimer = 0;
  const showToast = (message: string) => {
    if (!toast) return;
    window.clearTimeout(toastTimer);
    toast.textContent = message;
    toast.classList.add('is-visible');
    toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 2400);
  };

  /* ------------------------------------------------------------------ */
  /* Cart drawer                                                        */
  /* ------------------------------------------------------------------ */
  const cartDialog = $<HTMLDialogElement>('#cart-dialog');
  const cartList = $<HTMLUListElement>('[data-cart-items]');
  const cartEmpty = $<HTMLElement>('[data-cart-empty]');
  const cartFooter = $<HTMLElement>('[data-cart-footer]');
  const cartTotal = $<HTMLElement>('[data-cart-total]');
  const cartOrder = $<HTMLAnchorElement>('[data-cart-order]');
  const cartClear = $<HTMLButtonElement>('[data-cart-clear]');
  const cartName = $<HTMLInputElement>('[data-cart-name]');
  const cartCity = $<HTMLInputElement>('[data-cart-city]');
  const cartComment = $<HTMLInputElement>('[data-cart-comment]');
  let clearArmed = false;
  let clearTimer = 0;
  let lastCartTrigger: HTMLElement | null = null;

  const buildOrderMessage = () => {
    const lines = cart.map(
      (item, index) =>
        `${index + 1}. ${displayName(item)} — ${item.qty} × ${money(item.price)} = ${money(item.price * item.qty)}`,
    );
    const parts = [
      site.cart.orderIntro,
      lines.join('\n'),
      `${site.cart.orderTotal} ${money(totalPrice())}`,
    ];
    const name = cartName?.value.trim();
    const city = cartCity?.value.trim();
    const comment = cartComment?.value.trim();
    if (name) parts.push(`${site.cart.orderName} ${name}`);
    if (city) parts.push(`${site.cart.orderCity} ${city}`);
    if (comment) parts.push(`${site.cart.orderComment} ${comment}`);
    return parts.join('\n');
  };

  const updateOrderLink = () => {
    if (!cartOrder) return;
    if (!cart.length) {
      cartOrder.setAttribute('href', '#');
      return;
    }
    const digits = site.whatsapp.replace(/\D/g, '');
    cartOrder.setAttribute(
      'href',
      digits ? `https://wa.me/${digits}?text=${encodeURIComponent(buildOrderMessage())}` : '#',
    );
  };

  const resetClearButton = () => {
    clearArmed = false;
    window.clearTimeout(clearTimer);
    if (cartClear) cartClear.textContent = site.cart.clear;
  };

  const updateCounts = () => {
    const count = totalQty();
    $$<HTMLElement>('[data-cart-count]').forEach((badge) => {
      if (badge.textContent !== String(count)) badge.textContent = String(count);
      if (badge.hidden !== (count === 0)) badge.hidden = count === 0;
    });
    const cartLabel =
      count > 0
        ? (site.a11y.openCartCount || site.a11y.openCart || '').replace('{count}', String(count))
        : site.a11y.openCart || '';
    $$<HTMLElement>('[data-cart-open]').forEach((button) => {
      if (cartLabel && button.getAttribute('aria-label') !== cartLabel) {
        button.setAttribute('aria-label', cartLabel);
      }
    });
  };

  const makeCartRow = (item: CartItem): HTMLLIElement => {
    const row = document.createElement('li');
    row.className = 'cart-item';

    const media = document.createElement('div');
    media.className = 'cart-item__media';
    if (item.image) {
      const image = document.createElement('img');
      image.src = item.image;
      image.alt = '';
      image.width = 74;
      image.height = 74;
      image.loading = 'lazy';
      image.decoding = 'async';
      media.append(image);
    }

    const body = document.createElement('div');
    const name = document.createElement('p');
    name.className = 'cart-item__name';
    name.textContent = displayName(item);

    const price = document.createElement('p');
    price.className = 'cart-item__price';
    price.textContent = money(item.price);

    const links = document.createElement('div');
    links.className = 'cart-item__links';
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'cart-item__remove';
    remove.dataset.cartRemove = String(item.id);
    remove.textContent = site.a11y.remove;
    links.append(remove);

    body.append(name, price, links);

    const side = document.createElement('div');
    side.className = 'cart-item__side';
    const sum = document.createElement('span');
    sum.className = 'cart-item__sum';
    sum.textContent = money(item.price * item.qty);

    const qty = document.createElement('div');
    qty.className = 'mini-qty';
    const dec = document.createElement('button');
    dec.type = 'button';
    dec.dataset.cartDec = String(item.id);
    dec.setAttribute('aria-label', site.a11y.decrease);
    dec.textContent = '−';
    const value = document.createElement('span');
    value.textContent = String(item.qty);
    const inc = document.createElement('button');
    inc.type = 'button';
    inc.dataset.cartInc = String(item.id);
    inc.setAttribute('aria-label', site.a11y.increase);
    inc.textContent = '+';
    qty.append(dec, value, inc);
    side.append(sum, qty);

    row.append(media, body, side);
    return row;
  };

  const renderCart = () => {
    updateCounts();
    if (!cartList || !cartEmpty || !cartFooter) return;

    cartList.replaceChildren(...cart.map(makeCartRow));
    cartEmpty.hidden = cart.length > 0;
    cartFooter.hidden = cart.length === 0;
    if (cartTotal) cartTotal.textContent = money(totalPrice());
    updateOrderLink();
  };

  const openCart = (trigger?: HTMLElement) => {
    if (!cartDialog) return;
    lastCartTrigger = trigger ?? (document.activeElement as HTMLElement | null);
    renderCart();
    if (!cartDialog.open) {
      cartDialog.showModal();
      lockScroll();
      window.requestAnimationFrame(() => {
        (cartDialog.querySelector('[data-cart-close]') as HTMLButtonElement | null)?.focus();
      });
    }
  };

  if (cartDialog) {
    if (cartDialog.open) unlockScroll();
    $$<HTMLElement>('[data-cart-open]').forEach((button) => {
      button.addEventListener('click', () => openCart(button));
    });

    cartDialog.addEventListener('click', (event) => {
      if (event.target === cartDialog) cartDialog.close();
    });

    cartDialog.addEventListener('close', () => {
      unlockScroll();
      resetClearButton();
      lastCartTrigger?.focus();
    });
  }

  $$<HTMLElement>('[data-cart-close]').forEach((button) => {
    button.addEventListener('click', () => cartDialog?.close());
  });

  cartClear?.addEventListener('click', () => {
    if (!clearArmed) {
      clearArmed = true;
      cartClear.textContent = site.cart.clearConfirm;
      clearTimer = window.setTimeout(resetClearButton, 4000);
      return;
    }
    cart = [];
    saveCart();
    renderCart();
    resetClearButton();
  });

  [cartName, cartCity, cartComment].forEach((input) => {
    input?.addEventListener('input', updateOrderLink);
  });

  document.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const action = target.closest<HTMLElement>('[data-cart-inc], [data-cart-dec], [data-cart-remove]');
    if (!action) return;

    const id = Number(
      action.dataset.cartInc ?? action.dataset.cartDec ?? action.dataset.cartRemove,
    );
    const item = cart.find((entry) => entry.id === id);
    if (!item) return;

    if (action.dataset.cartInc) {
      item.qty = clamp(item.qty + 1, 1, 99);
    } else if (action.dataset.cartDec) {
      if (item.qty <= 1) {
        cart = cart.filter((entry) => entry.id !== id);
      } else {
        item.qty -= 1;
      }
    } else {
      cart = cart.filter((entry) => entry.id !== id);
    }
    saveCart();
    renderCart();
    resetClearButton();
  });

  document.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const button = target.closest<HTMLElement>('[data-add]');
    if (!button) return;

    const id = Number(button.dataset.id);
    const price = Number(button.dataset.price);
    const slug = button.dataset.slug || '';
    const names = {
      ru: button.dataset.nameRu || button.dataset.name || '',
      kk: button.dataset.nameKk || button.dataset.name || '',
    };
    const image = button.dataset.image || '';
    if (!Number.isFinite(id) || !Number.isFinite(price) || !slug || !names.ru || !names.kk) {
      return;
    }

    let qty = 1;
    const qtySelector = button.dataset.qtySource;
    if (qtySelector) {
      const source = document.querySelector(qtySelector);
      qty = clamp(parseInt(source?.textContent || '1', 10) || 1, 1, 99);
    }

    const existing = cart.find((item) => item.id === id);
    if (existing) {
      existing.qty = clamp(existing.qty + qty, 1, 99);
    } else {
      cart.push({ id, slug, names, price, image, qty });
    }

    saveCart();
    renderCart();
    showToast(site.cart.added);

    button.classList.add('is-added');
    window.setTimeout(() => button.classList.remove('is-added'), 1200);

    if (button.closest('#product-dialog')) {
      const dialog = button.closest<HTMLDialogElement>('dialog');
      dialog?.close();
    }

  });

  window.addEventListener('storage', (event) => {
    if (event.key === CART_KEY) {
      cart = readCart();
      renderCart();
    }
  });

  /* ------------------------------------------------------------------ */
  /* Mobile menu                                                        */
  /* ------------------------------------------------------------------ */
  const menuDialog = $<HTMLDialogElement>('#menu-dialog');
  if (menuDialog) {
    const openMenu = () => {
      if (!menuDialog.open) {
        menuDialog.showModal();
        lockScroll();
        window.requestAnimationFrame(() => {
          (menuDialog.querySelector('.menu-close') as HTMLButtonElement | null)?.focus();
        });
      }
    };

    $$<HTMLElement>('[data-menu-open]').forEach((button) => {
      button.addEventListener('click', () => openMenu());
    });

    $$<HTMLElement>('[data-menu-close]').forEach((button) => {
      button.addEventListener('click', () => menuDialog.close());
    });

    menuDialog.addEventListener('click', (event) => {
      if (event.target === menuDialog) menuDialog.close();
    });

    menuDialog.addEventListener('close', unlockScroll);
  }

  /* ------------------------------------------------------------------ */
  /* Video modal                                                        */
  /* ------------------------------------------------------------------ */
  const videoDialog = $<HTMLDialogElement>('#video-dialog');
  const videoPlayer = $<HTMLVideoElement>('[data-video-player]');
  const videoTitle = $<HTMLElement>('[data-video-title]');

  const closeVideo = () => {
    if (!videoDialog?.open) return;
    videoDialog.close();
  };

  if (videoDialog && videoPlayer) {
    $$<HTMLElement>('[data-video-open]').forEach((button) => {
      button.addEventListener('click', () => {
        const src = button.dataset.src;
        if (!src) return;
        videoPlayer.poster = button.dataset.poster || '';
        videoPlayer.src = src;
        if (videoTitle) videoTitle.textContent = button.dataset.title || '';
        videoDialog.showModal();
        lockScroll();
        videoPlayer.load();
        videoPlayer.play().catch(() => {
          /* Autoplay can be blocked; controls remain available. */
        });
      });
    });

    videoDialog.addEventListener('click', (event) => {
      if (event.target === videoDialog) closeVideo();
    });

    videoDialog.addEventListener('close', () => {
      videoPlayer.pause();
      videoPlayer.removeAttribute('src');
      videoPlayer.load();
      unlockScroll();
    });
  }

  $$<HTMLElement>('[data-video-close]').forEach((button) => {
    button.addEventListener('click', closeVideo);
  });

  /* ------------------------------------------------------------------ */
  /* Header scroll state                                                */
  /* ------------------------------------------------------------------ */
  const header = $<HTMLElement>('[data-header]');
  let scrollTicking = false;
  const updateHeader = () => {
    header?.classList.toggle('is-scrolled', window.scrollY > 8);
    scrollTicking = false;
  };
  window.addEventListener(
    'scroll',
    () => {
      if (!scrollTicking) {
        scrollTicking = true;
        window.requestAnimationFrame(updateHeader);
      }
    },
    { passive: true },
  );
  updateHeader();

  /* ------------------------------------------------------------------ */
  /* Catalog search and filters                                         */
  /* ------------------------------------------------------------------ */
  const catalogRoot = $<HTMLElement>('[data-catalog]');
  if (catalogRoot) {
    let cards = $$<HTMLElement>('[data-product]', catalogRoot);
    const filterButtons = $$<HTMLButtonElement>('[data-filter]', catalogRoot);
    const searchInput = $<HTMLInputElement>('[data-catalog-search]', catalogRoot);
    const result = $<HTMLElement>('[data-catalog-count]', catalogRoot);
    const empty = $<HTMLElement>('[data-catalog-empty]', catalogRoot);
    const grid = $<HTMLElement>('[data-catalog-grid]', catalogRoot);
    const moreButton = $<HTMLButtonElement>('[data-catalog-more]', catalogRoot);
    const moreCardsTemplate = $<HTMLTemplateElement>('template[data-more-cards]', catalogRoot);
    const foundTemplate = catalogRoot.dataset.foundTemplate || 'Найдено: {count}';
    const moreTemplate = catalogRoot.dataset.showMoreTemplate || 'Показать ещё ({count})';
    const initialLimit = clamp(
      parseInt(catalogRoot.dataset.initialLimit || '12', 10) || 12,
      1,
      999,
    );

    let activeFilter = 'all';
    let query = '';
    let limit = initialLimit;
    let hydrated = !moreCardsTemplate;

    const hydrateCards = () => {
      if (hydrated || !moreCardsTemplate || !grid) return;
      grid.append(moreCardsTemplate.content.cloneNode(true));
      moreCardsTemplate.remove();
      hydrated = true;
      cards = $$<HTMLElement>('[data-product]', catalogRoot);
    };

    const allowedFilters = new Set(filterButtons.map((button) => button.dataset.filter || 'all'));

    const params = new URLSearchParams(window.location.search);
    const requestedCategory = params.get('category');
    if (requestedCategory && allowedFilters.has(requestedCategory)) {
      activeFilter = requestedCategory;
    }
    const requestedQuery = params.get('q') || '';
    if (requestedQuery) {
      query = requestedQuery;
      if (searchInput) searchInput.value = requestedQuery;
    }

    const isFiltering = () => activeFilter !== 'all' || Boolean(query.trim());

    const applyFilters = (resetLimit = false) => {
      if (resetLimit) limit = initialLimit;
      const needle = query.trim().toLocaleLowerCase();
      const filtering = isFiltering();
      let matches = 0;

      cards.forEach((card) => {
        const category = card.dataset.category || '';
        const haystack = (card.dataset.search || '').toLocaleLowerCase();
        const index = parseInt(card.dataset.index || '0', 10) || 0;
        const matchesCategory = activeFilter === 'all' || category === activeFilter;
        const matchesQuery = !needle || haystack.includes(needle);
        const isMatch = matchesCategory && matchesQuery;
        if (isMatch) matches += 1;
        const show = isMatch && (filtering || index < limit);
        const shouldHide = !show;
        if (card.hidden !== shouldHide) card.hidden = shouldHide;
      });

      filterButtons.forEach((button) => {
        const pressed = String((button.dataset.filter || 'all') === activeFilter);
        if (button.getAttribute('aria-pressed') !== pressed) {
          button.setAttribute('aria-pressed', pressed);
        }
      });

      if (result) {
        const label = foundTemplate.replace('{count}', String(matches));
        if (result.textContent !== label) result.textContent = label;
      }
      if (empty && empty.hidden !== (matches !== 0)) empty.hidden = matches !== 0;
      if (grid && grid.hidden !== (matches === 0)) grid.hidden = matches === 0;

      if (moreButton) {
        const showMore = !filtering && limit < matches;
        if (moreButton.hidden !== !showMore) moreButton.hidden = !showMore;
        if (showMore) {
          const label = moreTemplate.replace('{count}', String(matches - limit));
          if (moreButton.textContent !== label) moreButton.textContent = label;
        }
      }

      const url = new URL(window.location.href);
      if (activeFilter === 'all') {
        url.searchParams.delete('category');
      } else {
        url.searchParams.set('category', activeFilter);
      }
      if (query.trim()) {
        url.searchParams.set('q', query.trim());
      } else {
        url.searchParams.delete('q');
      }
      window.history.replaceState({}, '', url);
    };

    filterButtons.forEach((button) => {
      button.addEventListener('click', () => {
        hydrateCards();
        activeFilter = button.dataset.filter || 'all';
        applyFilters(true);
      });
    });

    searchInput?.addEventListener('input', () => {
      hydrateCards();
      query = searchInput.value;
      if (query.trim() && activeFilter !== 'all') {
        activeFilter = 'all';
      }
      applyFilters(true);
    });

    $$<HTMLElement>('[data-catalog-reset]', catalogRoot).forEach((button) => {
      button.addEventListener('click', () => {
        hydrateCards();
        activeFilter = 'all';
        query = '';
        if (searchInput) searchInput.value = '';
        applyFilters(true);
        searchInput?.focus();
      });
    });

    moreButton?.addEventListener('click', () => {
      hydrateCards();
      limit += initialLimit;
      applyFilters(false);
    });

    if (requestedCategory || requestedQuery) {
      hydrateCards();
      applyFilters(true);
    } else {
      const total = parseInt(catalogRoot.dataset.total || '0', 10) || cards.length;
      if (result) result.textContent = foundTemplate.replace('{count}', String(total));
      if (moreButton) {
        const remaining = Math.max(0, total - initialLimit);
        moreButton.hidden = remaining === 0;
        moreButton.textContent = moreTemplate.replace('{count}', String(remaining));
      }
    }
  }

  /* ------------------------------------------------------------------ */
  /* Product quick-view dialog                                          */
  /* ------------------------------------------------------------------ */
  interface ProductPayload {
    id: number;
    slug: string;
    name: string;
    names: { ru: string; kk: string };
    price: number;
    category: string;
    description: string;
    usage: string;
    image: string;
    image600: string;
    alt: string;
  }

  let modalProducts: ProductPayload[] = [];
  try {
    const raw = document.getElementById('product-data')?.textContent;
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) modalProducts = parsed as ProductPayload[];
  } catch {
    modalProducts = [];
  }

  const productDialog = $<HTMLDialogElement>('#product-dialog');
  if (productDialog) {
    const modalImage = $<HTMLImageElement>('[data-product-image]', productDialog);
    const modalCategory = $<HTMLElement>('[data-product-category]', productDialog);
    const modalName = $<HTMLElement>('[data-product-name]', productDialog);
    const modalPrice = $<HTMLElement>('[data-product-price]', productDialog);
    const modalDesc = $<HTMLElement>('[data-product-desc]', productDialog);
    const modalUsage = $<HTMLElement>('[data-product-usage]', productDialog);
    const modalAdd = $<HTMLButtonElement>('[data-product-add]', productDialog);
    const modalAsk = $<HTMLAnchorElement>('[data-product-ask]', productDialog);
    const modalQtyValue = $<HTMLElement>('[data-dialog-qty] [data-qty-value]', productDialog);
    let lastProductTrigger: HTMLElement | null = null;

    const openProduct = (id: number, trigger?: HTMLElement) => {
      const product = modalProducts.find((item) => item.id === id);
      if (!product) return;

      lastProductTrigger = trigger ?? (document.activeElement as HTMLElement | null);
      if (modalImage) {
        modalImage.src = product.image;
        modalImage.alt = product.alt;
      }
      if (modalCategory) modalCategory.textContent = product.category;
      if (modalName) modalName.textContent = product.name;
      if (modalPrice) modalPrice.textContent = money(product.price);
      if (modalDesc) modalDesc.textContent = product.description;
      if (modalUsage) modalUsage.textContent = product.usage;

      if (modalAdd) {
        modalAdd.dataset.id = String(product.id);
        modalAdd.dataset.slug = product.slug;
        modalAdd.dataset.name = product.name;
        modalAdd.dataset.nameRu = product.names.ru;
        modalAdd.dataset.nameKk = product.names.kk;
        modalAdd.dataset.price = String(product.price);
        modalAdd.dataset.image = product.image600;
      }

      if (modalAsk) {
        const template = productDialog.dataset.consultTemplate || '{product}';
        const digits = (productDialog.dataset.whatsapp || '').replace(/\D/g, '');
        const message = template.split('{product}').join(product.name);
        modalAsk.href = digits
          ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
          : '#';
      }

      if (modalQtyValue) modalQtyValue.textContent = '1';
      const modalDec = $<HTMLButtonElement>('[data-qty-dec]', productDialog);
      const modalInc = $<HTMLButtonElement>('[data-qty-inc]', productDialog);
      if (modalDec) modalDec.disabled = true;
      if (modalInc) modalInc.disabled = false;

      if (!productDialog.open) {
        productDialog.showModal();
        lockScroll();
        window.requestAnimationFrame(() => {
          (productDialog.querySelector('[data-product-close]') as HTMLElement | null)?.focus();
        });
      }
    };

    document.addEventListener('click', (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const trigger = target.closest<HTMLElement>('[data-product-open]');
      if (!trigger) return;
      const id = Number(trigger.dataset.productId);
      if (Number.isFinite(id)) openProduct(id, trigger);
    });

    $$<HTMLElement>('[data-product-close]', productDialog).forEach((button) => {
      button.addEventListener('click', () => productDialog.close());
    });

    productDialog.addEventListener('click', (event) => {
      if (event.target === productDialog) productDialog.close();
    });

    productDialog.addEventListener('close', () => {
      unlockScroll();
      lastProductTrigger?.focus();
    });
  }

  /* ------------------------------------------------------------------ */
  /* Product quantity                                                   */
  /* ------------------------------------------------------------------ */
  $$<HTMLElement>('[data-qty]').forEach((stepper) => {
    const value = $<HTMLElement>('[data-qty-value]', stepper);
    const dec = $<HTMLButtonElement>('[data-qty-dec]', stepper);
    const inc = $<HTMLButtonElement>('[data-qty-inc]', stepper);
    if (!value) return;

    const update = (next: number) => {
      const clamped = clamp(next, 1, 99);
      value.textContent = String(clamped);
      if (dec) dec.disabled = clamped <= 1;
      if (inc) inc.disabled = clamped >= 99;
    };

    update(parseInt(value.textContent || '1', 10) || 1);
    dec?.addEventListener('click', () => update((parseInt(value.textContent || '1', 10) || 1) - 1));
    inc?.addEventListener('click', () => update((parseInt(value.textContent || '1', 10) || 1) + 1));
  });

  /* ------------------------------------------------------------------ */
  /* Reveal on scroll                                                   */
  /* ------------------------------------------------------------------ */
  const revealNodes = $$<HTMLElement>('.reveal');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!('IntersectionObserver' in window) || reducedMotion) {
    revealNodes.forEach((node) => node.classList.add('is-visible'));
  } else {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -7% 0px', threshold: 0.01 },
    );
    revealNodes.forEach((node) => observer.observe(node));
  }

  /* ------------------------------------------------------------------ */
  /* Initial paint                                                      */
  /* ------------------------------------------------------------------ */
  cart = readCart();
  renderCart();
}
