window.Naguara = window.Naguara || {};

window.Naguara.prices = (function () {
  const cfg = window.Naguara.config;
  const API_URL = cfg.rateApiUrl;
  const STORAGE_KEY = cfg.storageKeys.rate;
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

  function getRate() {
    return Number.isFinite(rate) && rate > 0 ? rate : 0;
  }

  function getCurrency() {
    return currency === 'bs' && getRate() > 0 ? 'bs' : 'usd';
  }

  function init() {
    const toggleButtons = document.querySelectorAll('[data-price-currency]');
    const priceElements = document.querySelectorAll('.menu-price');
    if (!toggleButtons.length) return;

    const noteElement = document.querySelector('[data-price-note]');
    const rateElement = document.querySelector('.price-rate');
    const modalPrice = document.getElementById('menuImageModalPrice');
    const bsButton = document.querySelector('[data-price-currency="bs"]');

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
      getRate: getRate,
      getCurrency: getCurrency
    };
  }

  return { init: init, getRate: getRate, getCurrency: getCurrency };
})();
