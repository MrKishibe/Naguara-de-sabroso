(function () {
  'use strict';

  var N = window.Naguara || {};

  function init() {
    if (N.ui && typeof N.ui.init === 'function') N.ui.init();
    if (N.prices && typeof N.prices.init === 'function') N.prices.init();
    if (N.menuModal && typeof N.menuModal.init === 'function') N.menuModal.init();
    if (N.cart && typeof N.cart.init === 'function') N.cart.init();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
