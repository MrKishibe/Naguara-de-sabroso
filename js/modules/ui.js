window.Naguara = window.Naguara || {};

window.Naguara.ui = (function () {
  function hideSpinner() {
    const spinner = document.getElementById('spinner');
    if (!spinner || !spinner.classList.contains('show')) return;
    spinner.classList.remove('show');
  }

  function initSpinner() {
    const spinner = document.getElementById('spinner');
    if (!spinner) return;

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

  function init() {
    initSpinner();
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initImageSkeletons);
    } else {
      initImageSkeletons();
    }

    if (window.WOW) {
      new WOW().init();
    }
  }

  return { init: init };
})();
