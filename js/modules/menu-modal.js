window.Naguara = window.Naguara || {};

window.Naguara.menuModal = (function () {
  function init() {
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
  }

  return { init: init };
})();
