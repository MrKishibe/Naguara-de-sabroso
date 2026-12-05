(function () {
    "use strict";

    const spinner = document.getElementById('spinner');

    function hideSpinner() {
        if (!spinner || !spinner.classList.contains('show')) return;
        spinner.classList.remove('show');
    }

    if (spinner) {
        if (document.readyState === 'complete') {
            window.setTimeout(hideSpinner, 250);
        } else {
            window.addEventListener('load', function () {
                window.setTimeout(hideSpinner, 250);
            }, { once: true });
        }

        // Fallback por si algún recurso externo tarda demasiado.
        window.setTimeout(hideSpinner, 3500);
    }

    function markImageLoading(img) {
        if (!img || img.dataset.skeletonBound === 'true') return;
        img.dataset.skeletonBound = 'true';
        if (img.closest('#spinner')) return;

        const show = function () {
            if (!img.classList.contains('is-loaded')) img.classList.add('is-loading');
        };
        const done = function () {
            img.classList.remove('is-loading');
            img.classList.add('is-loaded');
        };

        if (img.complete) {
            if (img.naturalWidth > 0) {
                done();
            } else {
                img.classList.remove('is-loading');
            }
            return;
        }

        show();
        img.addEventListener('load', done, { once: true });
        img.addEventListener('error', function () {
            img.classList.remove('is-loading');
        }, { once: true });
    }

    function initImageSkeletons() {
        document.querySelectorAll('img').forEach(markImageLoading);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initImageSkeletons);
    } else {
        initImageSkeletons();
    }

    if (window.WOW) {
        new WOW().init();
    }
})();


// Menu image modal
document.addEventListener('DOMContentLoaded', function () {
    const modal = document.getElementById('menuImageModal');
    if (!modal) return;

    modal.addEventListener('show.bs.modal', function (event) {
        const trigger = event.relatedTarget;
        if (!trigger) return;

        const item = trigger.closest('.menu-item');
        if (!item) return;

        function text(selector) {
            const element = item.querySelector(selector);
            return element ? element.textContent.trim() : '';
        }

        const priceElement = item.querySelector('.menu-price');
        const name = text('.menu-name');
        const price = priceElement ? priceElement.textContent.trim() : '';
        const priceUsd = priceElement ? (priceElement.dataset.priceUsd || price) : '';
        const description = text('.menu-desc');
        const itemImage = item.querySelector('img');
        const modalImage = modal.querySelector('#menuImageModalImg');
        const modalPrice = modal.querySelector('#menuImageModalPrice');

        modal.querySelector('#menuImageModalName').textContent = name;
        modalPrice.textContent = price;
        modalPrice.dataset.priceUsd = priceUsd;
        modal.querySelector('#menuImageModalDesc').textContent = description;
        modalImage.src = itemImage ? itemImage.getAttribute('src') : '';
        modalImage.alt = name;

        if (window.naguaraPrices) {
            window.naguaraPrices.refresh();
        }
    });

    document.querySelectorAll('.menu-item[data-bs-toggle="modal"]').forEach(function (item) {
        item.addEventListener('keydown', function (event) {
            if (event.target !== item) return;
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                item.click();
            }
        });
    });
});


// Menu prices in dollars or bolivars
document.addEventListener('DOMContentLoaded', function () {
    const toggleButtons = document.querySelectorAll('[data-price-currency]');
    const priceElements = document.querySelectorAll('.menu-price');
    if (!toggleButtons.length) return;

    const noteElement = document.querySelector('[data-price-note]');
    const rateElement = document.querySelector('.price-rate');
    const modalPrice = document.getElementById('menuImageModalPrice');
    const bsButton = document.querySelector('[data-price-currency="bs"]');
    const API_URL = 'https://ve.dolarapi.com/v1/dolares/oficial';
    const STORAGE_KEY = 'naguara.dolar.oficial';
    const numberFormat = new Intl.NumberFormat('es-VE', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

    let currency = 'usd';
    let rate = null;
    let rateState = 'loading';

    function parsePrice(value) {
        const cleaned = String(value).replace(/[^\d.,]/g, '').replace(',', '.');
        const parsed = Number.parseFloat(cleaned);
        return Number.isFinite(parsed) ? parsed : 0;
    }

    function formatBs(value) {
        return 'Bs ' + numberFormat.format(value);
    }

    function updateRateMessage() {
        if (!rateElement) return;
        if (rate) {
            rateElement.textContent = 'Tasa oficial del día: Bs ' + numberFormat.format(rate) + ' por $';
        } else if (rateState === 'error') {
            rateElement.textContent = 'No se pudo cargar la tasa del dólar. Los precios se muestran en $.';
        } else {
            rateElement.textContent = 'Consultando tasa oficial del dólar...';
        }
    }

    function render() {
        priceElements.forEach(function (element) {
            if (!element.dataset.priceUsd) {
                element.dataset.priceUsd = element.textContent.trim();
            }

            const usdText = element.dataset.priceUsd;
            element.textContent = (currency === 'bs' && rate)
                ? formatBs(parsePrice(usdText) * rate)
                : usdText;
        });

        if (modalPrice && modalPrice.dataset.priceUsd) {
            const usdText = modalPrice.dataset.priceUsd;
            modalPrice.textContent = (currency === 'bs' && rate)
                ? formatBs(parsePrice(usdText) * rate)
                : usdText;
        }

        if (noteElement) {
            noteElement.textContent = 'Todos nuestros precios en ' + (currency === 'bs' ? 'Bs' : '$');
        }

        toggleButtons.forEach(function (button) {
            const isActive = button.dataset.priceCurrency === currency;
            button.classList.toggle('active', isActive);
            button.setAttribute('aria-pressed', isActive ? 'true' : 'false');
        });

        if (bsButton) {
            bsButton.disabled = !rate;
        }

        updateRateMessage();

        document.dispatchEvent(new CustomEvent('naguara:currency', {
            detail: { currency: currency, rate: rate }
        }));
    }

    toggleButtons.forEach(function (button) {
        button.addEventListener('click', function () {
            if (button.dataset.priceCurrency === 'bs' && !rate) return;
            currency = button.dataset.priceCurrency;
            render();
        });
    });

    try {
        const cached = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
        const cachedRate = cached ? Number(cached.rate) : 0;
        if (Number.isFinite(cachedRate) && cachedRate > 0) {
            rate = cachedRate;
            rateState = 'ok';
        }
    } catch (error) {
        // Ignore an invalid stored value.
    }

    render();

    fetch(API_URL, { headers: { Accept: 'application/json' } })
        .then(function (response) {
            if (!response.ok) throw new Error('HTTP ' + response.status);
            return response.json();
        })
        .then(function (data) {
            const nextRate = Number(data.promedio || data.venta || data.compra);
            if (!Number.isFinite(nextRate) || nextRate <= 0) throw new Error('Tasa inválida');

            rate = nextRate;
            rateState = 'ok';

            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify({
                    rate: rate,
                    updatedAt: data.fechaActualizacion || new Date().toISOString()
                }));
            } catch (error) {
                // Storage may be unavailable.
            }

            render();
        })
        .catch(function () {
            rateState = 'error';
            if (!rate && currency === 'bs') {
                currency = 'usd';
            }
            render();
        });

    window.naguaraPrices = {
        refresh: render,
        getRate: function () {
            return rate;
        },
        getCurrency: function () {
            return currency;
        }
    };
});


// Shopping cart and WhatsApp order
document.addEventListener('DOMContentLoaded', function () {
    const root = document.querySelector('[data-cart-root]');
    const itemsContainer = root ? root.querySelector('[data-cart-items]') : null;
    const fab = document.querySelector('.cart-fab');
    const countBadges = document.querySelectorAll('[data-cart-count]');
    const emptyState = root ? root.querySelector('[data-cart-empty]') : null;
    const content = root ? root.querySelector('[data-cart-content]') : null;
    const totalElement = root ? root.querySelector('[data-cart-total]') : null;
    const secondaryTotal = root ? root.querySelector('[data-cart-total-secondary]') : null;
    const rateNote = root ? root.querySelector('[data-cart-rate-note]') : null;
    const whatsappButton = root ? root.querySelector('[data-cart-whatsapp]') : null;
    const clearButton = root ? root.querySelector('[data-cart-clear]') : null;
    const noteInput = root ? root.querySelector('[data-cart-note]') : null;
    const nameInput = root ? root.querySelector('[data-cart-name]') : null;
    const atLocalBox = root ? root.querySelector('[data-cart-local-box]') : null;
    const atLocalInput = root ? root.querySelector('[data-cart-at-local]') : null;
    const tableWrap = root ? root.querySelector('[data-cart-table-wrap]') : null;
    const tableInput = root ? root.querySelector('[data-cart-table]') : null;
    const referenceInput = root ? root.querySelector('[data-cart-reference]') : null;
    const proofWrap = root ? root.querySelector('[data-cart-proof-wrap]') : null;
    const paymentDetails = root ? root.querySelector('[data-payment-details]') : null;
    const paymentDetailsText = root ? root.querySelector('[data-payment-details-text]') : null;
    const paymentToggleBtn = root ? root.querySelector('[data-toggle-payment-details]') : null;
    const modalElement = document.getElementById('menuImageModal');
    const modalAdd = document.querySelector('[data-modal-add]');
    let showPaymentDetails = false;
    const STORAGE_KEY = 'naguara.cart.v1';
    const DELIVERY_KEY = 'naguara.cart.delivery';
    const WHATSAPP_NUMBER = '584264519849';
    let cart = loadCart();
    let deliveryMode = loadDeliveryMode();

    const usdFormat = new Intl.NumberFormat('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
    const bsFormat = new Intl.NumberFormat('es-VE', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

    function parsePrice(value) {
        const cleaned = String(value).replace(/[^\d.,]/g, '').replace(',', '.');
        const parsed = Number.parseFloat(cleaned);
        return Number.isFinite(parsed) ? parsed : 0;
    }

    function formatUsd(value) {
        return '$' + usdFormat.format(value);
    }

    function formatBs(value) {
        return 'Bs ' + bsFormat.format(value);
    }

    function getRate() {
        const rate = window.naguaraPrices ? Number(window.naguaraPrices.getRate()) : 0;
        return Number.isFinite(rate) && rate > 0 ? rate : 0;
    }

    function getCurrency() {
        const currency = window.naguaraPrices ? window.naguaraPrices.getCurrency() : 'usd';
        return currency === 'bs' && getRate() > 0 ? 'bs' : 'usd';
    }

    function formatMoney(value, currency, rate) {
        return currency === 'bs' && rate > 0 ? formatBs(value * rate) : formatUsd(value);
    }

    function loadCart() {
        try {
            const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
            if (!Array.isArray(stored)) return [];

            return stored
                .filter(function (item) {
                    return item && typeof item.name === 'string' && item.name.trim() &&
                        Number.isFinite(Number(item.priceUsd)) && Number(item.priceUsd) > 0 &&
                        Number.isFinite(Number(item.qty)) && Number(item.qty) > 0;
                })
                .map(function (item) {
                    return {
                        name: item.name.trim(),
                        priceUsd: Number(item.priceUsd),
                        qty: Math.min(99, Math.max(1, Math.round(Number(item.qty)))),
                        desc: typeof item.desc === 'string' ? item.desc : '',
                        image: typeof item.image === 'string' ? item.image : ''
                    };
                });
        } catch (error) {
            return [];
        }
    }

    function saveCart() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
        } catch (error) {
            // Storage may be unavailable.
        }
    }

    function loadDeliveryMode() {
        try {
            const stored = localStorage.getItem(DELIVERY_KEY);
            return stored === 'pickup' ? 'pickup' : 'delivery';
        } catch (error) {
            return 'delivery';
        }
    }

    function saveDeliveryMode() {
        try {
            localStorage.setItem(DELIVERY_KEY, deliveryMode);
        } catch (error) {
            // Storage may be unavailable.
        }
    }

    function getTotalUsd() {
        return cart.reduce(function (sum, item) {
            return sum + item.priceUsd * item.qty;
        }, 0);
    }

    function getTotalQty() {
        return cart.reduce(function (sum, item) {
            return sum + item.qty;
        }, 0);
    }

    function pulseCart() {
        if (!fab) return;
        fab.classList.remove('cart-fab-pulse');
        void fab.offsetWidth;
        fab.classList.add('cart-fab-pulse');
    }

    function createCartRow(item, currency, rate) {
        const row = document.createElement('div');
        row.className = 'cart-item';
        row.dataset.name = item.name;

        const image = document.createElement('img');
        image.src = item.image || 'img/naguara-e-sabroso-logo.png';
        image.alt = item.name;
        image.loading = 'lazy';

        const info = document.createElement('div');
        info.className = 'cart-item-info';

        const name = document.createElement('div');
        name.className = 'cart-item-name';
        name.textContent = item.name;

        const unit = document.createElement('div');
        unit.className = 'cart-item-price';
        unit.textContent = formatMoney(item.priceUsd, currency, rate) + ' c/u';

        const controls = document.createElement('div');
        controls.className = 'cart-qty';

        const decrease = document.createElement('button');
        decrease.type = 'button';
        decrease.className = 'cart-qty-btn';
        decrease.dataset.cartAction = 'decrease';
        decrease.setAttribute('aria-label', 'Quitar una unidad de ' + item.name);
        decrease.textContent = '−';

        const count = document.createElement('span');
        count.className = 'cart-qty-count';
        count.textContent = String(item.qty);

        const increase = document.createElement('button');
        increase.type = 'button';
        increase.className = 'cart-qty-btn';
        increase.dataset.cartAction = 'increase';
        increase.setAttribute('aria-label', 'Agregar una unidad de ' + item.name);
        increase.textContent = '+';

        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'cart-remove';
        remove.dataset.cartAction = 'remove';
        remove.setAttribute('aria-label', 'Quitar ' + item.name + ' del carrito');
        remove.innerHTML = '<i class="fa fa-trash" aria-hidden="true"></i>';

        controls.appendChild(decrease);
        controls.appendChild(count);
        controls.appendChild(increase);
        controls.appendChild(remove);
        info.appendChild(name);
        info.appendChild(unit);
        info.appendChild(controls);

        const lineTotal = document.createElement('div');
        lineTotal.className = 'cart-item-total';
        lineTotal.textContent = formatMoney(item.priceUsd * item.qty, currency, rate);

        row.appendChild(image);
        row.appendChild(info);
        row.appendChild(lineTotal);
        return row;
    }

    function renderCart() {
        const rate = getRate();
        const currency = getCurrency();
        const totalQty = getTotalQty();
        const totalUsd = getTotalUsd();

        countBadges.forEach(function (badge) {
            badge.textContent = totalQty > 99 ? '99+' : String(totalQty);
            badge.hidden = totalQty === 0;
        });

        if (fab) {
            fab.setAttribute('aria-label', totalQty
                ? 'Abrir carrito, ' + totalQty + (totalQty === 1 ? ' producto' : ' productos')
                : 'Abrir carrito de compras');
        }

        if (!root) return;

        if (itemsContainer) {
            itemsContainer.replaceChildren();
            cart.forEach(function (item) {
                itemsContainer.appendChild(createCartRow(item, currency, rate));
            });
        }

        const isEmpty = cart.length === 0;
        if (emptyState) emptyState.classList.toggle('d-none', !isEmpty);
        if (content) content.classList.toggle('d-none', isEmpty);

        if (totalElement) {
            totalElement.textContent = formatMoney(totalUsd, currency, rate);
        }

        if (secondaryTotal) {
            if (rate > 0) {
                secondaryTotal.textContent = currency === 'bs'
                    ? 'Equivalente: ' + formatUsd(totalUsd)
                    : 'Equivalente: ' + formatBs(totalUsd * rate);
            } else {
                secondaryTotal.textContent = '';
            }
        }

        if (rateNote) {
            rateNote.textContent = rate > 0
                ? 'Tasa oficial: ' + formatBs(rate) + ' por $'
                : 'La tasa del dólar no está disponible en este momento.';
        }

        if (whatsappButton) whatsappButton.disabled = isEmpty;
        if (clearButton) clearButton.disabled = isEmpty;

        document.querySelectorAll('[data-cart-delivery]').forEach(function (button) {
            const isActive = button.dataset.cartDelivery === deliveryMode;
            button.classList.toggle('active', isActive);
            button.setAttribute('aria-pressed', isActive ? 'true' : 'false');
        });

        document.querySelectorAll('[data-cart-delivery-note]').forEach(function (note) {
            note.hidden = deliveryMode !== 'delivery';
        });

        syncCheckoutFields();
    }

    function addProduct(product) {
        if (!product || !product.name || !Number.isFinite(product.priceUsd) || product.priceUsd <= 0) return;

        const existing = cart.find(function (item) {
            return item.name === product.name;
        });

        if (existing) {
            existing.qty = Math.min(99, existing.qty + 1);
            if (product.image) existing.image = product.image;
            if (product.desc) existing.desc = product.desc;
        } else {
            cart.push({
                name: product.name,
                priceUsd: product.priceUsd,
                qty: 1,
                desc: product.desc || '',
                image: product.image || ''
            });
        }

        saveCart();
        renderCart();
        pulseCart();
    }

    function productFromCard(item) {
        const nameElement = item.querySelector('.menu-name');
        const priceElement = item.querySelector('.menu-price');
        if (!nameElement || !priceElement) return null;

        const description = item.querySelector('.menu-desc');
        const image = item.querySelector('img');
        return {
            name: nameElement.textContent.trim(),
            priceUsd: parsePrice(priceElement.dataset.priceUsd || priceElement.textContent),
            desc: description ? description.textContent.trim() : '',
            image: image ? image.getAttribute('src') : ''
        };
    }

    function setupAddButtons() {
        document.querySelectorAll('.menu-item').forEach(function (item) {
            if (item.querySelector('.menu-add-btn')) return;

            const product = productFromCard(item);
            if (!product) return;

            const holder = item.querySelector('.w-100') || item;
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'menu-add-btn';
            button.setAttribute('aria-label', 'Agregar ' + product.name + ' al carrito');
            button.innerHTML = '<i class="fa fa-cart-plus" aria-hidden="true"></i><span>Agregar</span>';

            button.addEventListener('click', function (event) {
                event.preventDefault();
                event.stopPropagation();
                addProduct(product);
                button.classList.add('is-added');
                button.innerHTML = '<i class="fa fa-check" aria-hidden="true"></i><span>Agregado</span>';
                window.setTimeout(function () {
                    button.classList.remove('is-added');
                    button.innerHTML = '<i class="fa fa-cart-plus" aria-hidden="true"></i><span>Agregar</span>';
                }, 1400);
            });

            holder.appendChild(button);
        });
    }

    function setupProductModals() {
        if (!modalElement || !window.bootstrap || !window.bootstrap.Modal) return;

        const modalInstance = window.bootstrap.Modal.getInstance(modalElement) || new window.bootstrap.Modal(modalElement);

        document.querySelectorAll('.menu-item[data-bs-toggle="modal"]').forEach(function (item) {
            item.removeAttribute('data-bs-toggle');
            item.removeAttribute('data-bs-target');

            item.addEventListener('click', function (event) {
                if (event.target.closest('.menu-add-btn')) return;
                modalInstance.show(item);
            });
        });
    }

    function setupModalAdd() {
        if (!modalAdd || !modalElement) return;

        modalAdd.addEventListener('click', function () {
            const nameElement = document.getElementById('menuImageModalName');
            const priceElement = document.getElementById('menuImageModalPrice');
            const description = document.getElementById('menuImageModalDesc');
            const image = document.getElementById('menuImageModalImg');
            if (!nameElement || !priceElement) return;

            const name = nameElement.textContent.trim();
            const priceUsd = parsePrice(priceElement.dataset.priceUsd || priceElement.textContent);
            if (!name || !priceUsd) return;

            addProduct({
                name: name,
                priceUsd: priceUsd,
                desc: description ? description.textContent.trim() : '',
                image: image ? image.getAttribute('src') : ''
            });

            if (window.bootstrap && window.bootstrap.Modal) {
                const instance = window.bootstrap.Modal.getInstance(modalElement);
                if (instance) instance.hide();
            }
        });
    }

    function getPaymentMethod() {
        const checked = root ? root.querySelector('[data-cart-payment]:checked') : null;
        return checked ? checked.value : 'Pago móvil';
    }

    function getPaymentCopyText(payment) {
        if (payment === 'Transferencia') {
            return [
                'Pagos en Bs (transferencia)',
                'Banco: Bancamiga',
                'Número de cuenta: 01720301163015442662',
                'CI: 30529022'
            ].join('\n');
        }

        return [
            'Pagos en Bs (pago móvil)',
            'Banco: Bancamiga',
            'Teléfono: 04264519849',
            'CI: 30529022'
        ].join('\n');
    }

    function syncCheckoutFields() {
        const isDelivery = deliveryMode === 'delivery';
        if (atLocalBox) atLocalBox.hidden = isDelivery;
        if (isDelivery && atLocalInput) atLocalInput.checked = false;

        const atLocal = !!(atLocalInput && atLocalInput.checked && !isDelivery);
        if (tableWrap) tableWrap.hidden = !atLocal;
        if (tableInput) tableInput.disabled = !atLocal;

        const payment = getPaymentMethod();
        if (proofWrap) proofWrap.hidden = false;
        if (referenceInput) referenceInput.disabled = false;

        if (paymentDetailsText) {
            paymentDetailsText.textContent = getPaymentCopyText(payment);
        }

        if (paymentDetails) {
            paymentDetails.hidden = !showPaymentDetails;
        }
        if (paymentToggleBtn) {
            paymentToggleBtn.hidden = false;
            paymentToggleBtn.innerHTML = showPaymentDetails
                ? '<i class="fa fa-eye-slash me-2" aria-hidden="true"></i>Ocultar datos de pago'
                : '<i class="fa fa-credit-card me-2" aria-hidden="true"></i>Pagar desde la página web';
            paymentToggleBtn.setAttribute('aria-expanded', showPaymentDetails ? 'true' : 'false');
        }
    }

    function buildWhatsAppMessage() {
        const lines = ['¡Hola, Naguara de Sabroso! Quiero hacer este pedido:', ''];

        cart.forEach(function (item) {
            lines.push('• ' + item.qty + ' x ' + item.name);
        });

        const customerName = nameInput ? nameInput.value.trim() : '';
        if (customerName) {
            lines.push('', 'Cliente: ' + customerName);
        }

        const atLocal = !!(atLocalInput && atLocalInput.checked);
        const table = tableInput ? tableInput.value.trim() : '';
        if (atLocal) {
            lines.push('Estoy en el local: Sí');
            if (table) lines.push('Mesa: ' + table);
        }

        lines.push('Tipo de pedido: ' + (deliveryMode === 'pickup' ? 'Para recoger' : 'Delivery'));

        const payment = getPaymentMethod();
        lines.push('Método de pago: ' + payment);

        const reference = referenceInput ? referenceInput.value.trim() : '';
        if (reference) lines.push('Comprobante/Referencia: ' + reference);

        const note = noteInput ? noteInput.value.trim() : '';
        if (note) {
            lines.push('', 'Nota: ' + note);
        }

        lines.push('', 'Pedido enviado desde la página web.');
        return lines.join('\n');
    }

    if (itemsContainer) {
        itemsContainer.addEventListener('click', function (event) {
            const actionButton = event.target.closest('[data-cart-action]');
            if (!actionButton) return;

            const row = actionButton.closest('.cart-item');
            if (!row) return;

            const name = row.dataset.name;
            const item = cart.find(function (cartItem) {
                return cartItem.name === name;
            });
            if (!item) return;

            const action = actionButton.dataset.cartAction;
            if (action === 'increase') {
                item.qty = Math.min(99, item.qty + 1);
            } else if (action === 'decrease') {
                item.qty -= 1;
                if (item.qty <= 0) {
                    cart = cart.filter(function (cartItem) {
                        return cartItem.name !== name;
                    });
                }
            } else if (action === 'remove') {
                cart = cart.filter(function (cartItem) {
                    return cartItem.name !== name;
                });
            } else {
                return;
            }

            saveCart();
            renderCart();
        });
    }

    if (clearButton) {
        clearButton.addEventListener('click', function () {
            if (!cart.length) return;
            if (!window.confirm('¿Quieres vaciar el carrito?')) return;
            cart = [];
            saveCart();
            renderCart();
        });
    }

    if (whatsappButton) {
        whatsappButton.addEventListener('click', function () {
            if (!cart.length) return;
            const url = 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(buildWhatsAppMessage());
            window.open(url, '_blank', 'noopener');
            cart = [];
            if (noteInput) noteInput.value = '';
            if (nameInput) nameInput.value = '';
            if (atLocalInput) atLocalInput.checked = false;
            if (tableInput) tableInput.value = '';
            if (referenceInput) referenceInput.value = '';
            const defaultPayment = root ? root.querySelector('[data-cart-payment][value="Pago móvil"]') : null;
            if (defaultPayment) defaultPayment.checked = true;
            showPaymentDetails = false;
            syncCheckoutFields();
            saveCart();
            renderCart();
        });
    }

    document.querySelectorAll('[data-cart-delivery]').forEach(function (button) {
        button.addEventListener('click', function () {
            const mode = button.dataset.cartDelivery;
            if (mode !== 'delivery' && mode !== 'pickup') return;
            deliveryMode = mode;
            saveDeliveryMode();
            renderCart();
        });
    });

    if (atLocalInput) {
        atLocalInput.addEventListener('change', syncCheckoutFields);
    }

    document.querySelectorAll('[data-cart-payment]').forEach(function (input) {
        input.addEventListener('change', function () {
            syncCheckoutFields();
        });
    });

    if (paymentToggleBtn) {
        paymentToggleBtn.addEventListener('click', function () {
            showPaymentDetails = !showPaymentDetails;
            syncCheckoutFields();
        });
    }

    document.querySelectorAll('[data-copy-payment]').forEach(function (button) {
        button.addEventListener('click', async function () {
            const value = getPaymentCopyText(getPaymentMethod());
            if (!value) return;
            let copied = false;
            try {
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    await navigator.clipboard.writeText(value);
                    copied = true;
                }
            } catch (error) {
                copied = false;
            }

            if (!copied) {
                const temp = document.createElement('textarea');
                temp.value = value;
                temp.setAttribute('readonly', '');
                temp.style.position = 'absolute';
                temp.style.left = '-9999px';
                document.body.appendChild(temp);
                temp.select();
                try {
                    copied = document.execCommand('copy');
                } catch (error) {
                    copied = false;
                }
                document.body.removeChild(temp);
            }

            const original = button.textContent;
            button.textContent = copied ? 'Copiado' : 'No se pudo';
            window.setTimeout(function () {
                button.textContent = original;
            }, 1400);
        });
    });

    syncCheckoutFields();

    setupAddButtons();
    setupProductModals();
    setupModalAdd();
    renderCart();
    document.addEventListener('naguara:currency', renderCart);
});
