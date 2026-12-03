(function ($) {
    "use strict";

    // Spinner
    var spinner = function () {
        setTimeout(function () {
            if ($('#spinner').length > 0) {
                $('#spinner').removeClass('show');
            }
        }, 1);
    };
    spinner();
    
    
    // Initiate the wowjs
    new WOW().init();


    // Dropdown on mouse hover
    const $dropdown = $(".dropdown");
    const $dropdownToggle = $(".dropdown-toggle");
    const $dropdownMenu = $(".dropdown-menu");
    const showClass = "show";
    
    $(window).on("load resize", function() {
        if (this.matchMedia("(min-width: 992px)").matches) {
            $dropdown.hover(
            function() {
                const $this = $(this);
                $this.addClass(showClass);
                $this.find($dropdownToggle).attr("aria-expanded", "true");
                $this.find($dropdownMenu).addClass(showClass);
            },
            function() {
                const $this = $(this);
                $this.removeClass(showClass);
                $this.find($dropdownToggle).attr("aria-expanded", "false");
                $this.find($dropdownMenu).removeClass(showClass);
            }
            );
        } else {
            $dropdown.off("mouseenter mouseleave");
        }
    });
    
    
    // Facts counter
    $('[data-toggle="counter-up"]').counterUp({
        delay: 10,
        time: 2000
    });


    // Modal Video
    $(document).ready(function () {
        var $videoSrc;
        $('.btn-play').click(function () {
            $videoSrc = $(this).data("src");
        });
        console.log($videoSrc);

        $('#videoModal').on('shown.bs.modal', function (e) {
            $("#video").attr('src', $videoSrc + "?autoplay=1&amp;modestbranding=1&amp;showinfo=0");
        })

        $('#videoModal').on('hide.bs.modal', function (e) {
            $("#video").attr('src', $videoSrc);
        })
    });


    // Testimonials carousel
    $(".testimonial-carousel").owlCarousel({
        autoplay: true,
        smartSpeed: 1000,
        center: true,
        margin: 24,
        dots: true,
        loop: true,
        nav : false,
        responsive: {
            0:{
                items:1
            },
            768:{
                items:2
            },
            992:{
                items:3
            }
        }
    });
    
})(jQuery);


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
    if (!toggleButtons.length || !priceElements.length) return;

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