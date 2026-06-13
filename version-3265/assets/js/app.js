(function () {
    function all(selector, root) {
        return Array.prototype.slice.call((root || document).querySelectorAll(selector));
    }

    function one(selector, root) {
        return (root || document).querySelector(selector);
    }

    function ready(fn) {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', fn);
            return;
        }
        fn();
    }

    function initMenu() {
        var toggle = one('.menu-toggle');
        var menu = one('.mobile-menu');
        if (!toggle || !menu) {
            return;
        }
        toggle.addEventListener('click', function () {
            var open = menu.classList.toggle('is-open');
            toggle.classList.toggle('is-open', open);
            toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        });
    }

    function initHero() {
        var root = one('.hero-carousel');
        if (!root) {
            return;
        }
        var slides = all('.hero-slide', root);
        var dots = all('.hero-dot', root);
        var prev = one('[data-hero-prev]', root);
        var next = one('[data-hero-next]', root);
        var current = 0;
        var timer = null;

        function show(index) {
            if (!slides.length) {
                return;
            }
            current = (index + slides.length) % slides.length;
            slides.forEach(function (slide, i) {
                slide.classList.toggle('is-active', i === current);
            });
            dots.forEach(function (dot, i) {
                dot.classList.toggle('is-active', i === current);
            });
        }

        function start() {
            stop();
            timer = window.setInterval(function () {
                show(current + 1);
            }, 5200);
        }

        function stop() {
            if (timer) {
                window.clearInterval(timer);
                timer = null;
            }
        }

        dots.forEach(function (dot) {
            dot.addEventListener('click', function () {
                show(Number(dot.getAttribute('data-slide')) || 0);
                start();
            });
        });
        if (prev) {
            prev.addEventListener('click', function () {
                show(current - 1);
                start();
            });
        }
        if (next) {
            next.addEventListener('click', function () {
                show(current + 1);
                start();
            });
        }
        root.addEventListener('mouseenter', stop);
        root.addEventListener('mouseleave', start);
        show(0);
        start();
    }

    function getCardText(card) {
        return String(card.getAttribute('data-search') || '').toLowerCase();
    }

    function initFilters() {
        all('[data-search-scope]').forEach(function (scope) {
            var cards = all('[data-movie-card]', scope);
            var grid = one('[data-movie-grid]', scope);
            var empty = one('.empty-state', scope);
            var queryInput = one('[data-filter="query"]', scope);
            var filters = all('[data-filter]', scope).filter(function (item) {
                return item.getAttribute('data-filter') !== 'query';
            });
            var sort = one('[data-sort="movie"]', scope);

            function matches(card) {
                var query = queryInput ? queryInput.value.trim().toLowerCase() : '';
                if (query && getCardText(card).indexOf(query) === -1) {
                    return false;
                }
                for (var i = 0; i < filters.length; i += 1) {
                    var field = filters[i].getAttribute('data-filter');
                    var value = filters[i].value;
                    if (value && value !== 'all' && String(card.getAttribute('data-' + field) || '') !== value) {
                        return false;
                    }
                }
                return true;
            }

            function sortCards() {
                if (!grid || !sort) {
                    return;
                }
                var mode = sort.value;
                var sorted = cards.slice().sort(function (a, b) {
                    if (mode === 'latest') {
                        return Number(b.getAttribute('data-year') || 0) - Number(a.getAttribute('data-year') || 0) || Number(b.getAttribute('data-index') || 0) - Number(a.getAttribute('data-index') || 0);
                    }
                    if (mode === 'title') {
                        return String(a.getAttribute('data-title') || '').localeCompare(String(b.getAttribute('data-title') || ''), 'zh-CN');
                    }
                    return Number(b.getAttribute('data-hot') || 0) - Number(a.getAttribute('data-hot') || 0);
                });
                sorted.forEach(function (card) {
                    grid.appendChild(card);
                });
            }

            function apply() {
                var visible = 0;
                cards.forEach(function (card) {
                    var ok = matches(card);
                    card.hidden = !ok;
                    if (ok) {
                        visible += 1;
                    }
                });
                if (empty) {
                    empty.hidden = visible > 0;
                }
                sortCards();
            }

            if (queryInput) {
                queryInput.addEventListener('input', apply);
            }
            filters.forEach(function (filter) {
                filter.addEventListener('change', apply);
            });
            if (sort) {
                sort.addEventListener('change', apply);
            }
            apply();
        });
    }

    function initPlayer() {
        var shell = one('.player-shell');
        if (!shell) {
            return;
        }
        var video = one('video', shell);
        var overlay = one('.player-overlay', shell);
        var hlsUrl = shell.getAttribute('data-hls');
        var prepared = false;
        var hls = null;

        function prepare() {
            if (prepared || !video || !hlsUrl) {
                return;
            }
            if (video.canPlayType('application/vnd.apple.mpegurl')) {
                video.src = hlsUrl;
            } else if (window.Hls && window.Hls.isSupported()) {
                hls = new window.Hls({ enableWorker: true, lowLatencyMode: true });
                hls.loadSource(hlsUrl);
                hls.attachMedia(video);
            } else {
                video.src = hlsUrl;
            }
            prepared = true;
        }

        function play() {
            prepare();
            shell.classList.add('is-playing');
            if (video && video.play) {
                video.play().catch(function () {});
            }
        }

        if (overlay) {
            overlay.addEventListener('click', play);
        }
        if (video) {
            video.addEventListener('play', function () {
                shell.classList.add('is-playing');
            });
            video.addEventListener('pause', function () {
                if (!video.ended) {
                    shell.classList.remove('is-playing');
                }
            });
            video.addEventListener('ended', function () {
                shell.classList.remove('is-playing');
            });
        }
        window.addEventListener('pagehide', function () {
            if (hls && hls.destroy) {
                hls.destroy();
            }
        });
    }

    ready(function () {
        initMenu();
        initHero();
        initFilters();
        initPlayer();
    });
})();
