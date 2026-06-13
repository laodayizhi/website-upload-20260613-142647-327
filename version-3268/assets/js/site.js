(function () {
    function selectAll(selector, root) {
        return Array.prototype.slice.call((root || document).querySelectorAll(selector));
    }

    function setupMenu() {
        var toggle = document.querySelector('[data-menu-toggle]');
        var links = document.querySelector('[data-nav-links]');
        var search = document.querySelector('.nav-search');
        if (!toggle || !links) {
            return;
        }
        toggle.addEventListener('click', function () {
            links.classList.toggle('is-open');
            if (search) {
                search.classList.toggle('is-open');
            }
        });
    }

    function setupHero() {
        var hero = document.querySelector('[data-hero]');
        if (!hero) {
            return;
        }
        var slides = selectAll('[data-hero-slide]', hero);
        var dots = selectAll('[data-hero-dot]', hero);
        var prev = hero.querySelector('[data-hero-prev]');
        var next = hero.querySelector('[data-hero-next]');
        var index = 0;
        var timer = null;

        function show(nextIndex) {
            index = (nextIndex + slides.length) % slides.length;
            slides.forEach(function (slide, slideIndex) {
                slide.classList.toggle('is-active', slideIndex === index);
            });
            dots.forEach(function (dot, dotIndex) {
                dot.classList.toggle('is-active', dotIndex === index);
            });
        }

        function start() {
            stop();
            timer = window.setInterval(function () {
                show(index + 1);
            }, 5200);
        }

        function stop() {
            if (timer) {
                window.clearInterval(timer);
            }
        }

        dots.forEach(function (dot, dotIndex) {
            dot.addEventListener('click', function () {
                show(dotIndex);
                start();
            });
        });
        if (prev) {
            prev.addEventListener('click', function () {
                show(index - 1);
                start();
            });
        }
        if (next) {
            next.addEventListener('click', function () {
                show(index + 1);
                start();
            });
        }
        hero.addEventListener('mouseenter', stop);
        hero.addEventListener('mouseleave', start);
        show(0);
        start();
    }

    function setupFilters() {
        selectAll('[data-filter-bar]').forEach(function (bar) {
            var section = bar.closest('section');
            if (!section) {
                return;
            }
            var cards = selectAll('[data-card]', section);
            selectAll('[data-filter-button]', bar).forEach(function (button) {
                button.addEventListener('click', function () {
                    var keyword = button.getAttribute('data-filter-button') || 'all';
                    selectAll('[data-filter-button]', bar).forEach(function (other) {
                        other.classList.toggle('active', other === button);
                    });
                    cards.forEach(function (card) {
                        var haystack = [
                            card.getAttribute('data-title') || '',
                            card.getAttribute('data-region') || '',
                            card.getAttribute('data-type') || '',
                            card.getAttribute('data-genre') || '',
                            card.getAttribute('data-tags') || ''
                        ].join(' ');
                        var matched = keyword === 'all' || haystack.indexOf(keyword) !== -1;
                        card.classList.toggle('is-hidden', !matched);
                    });
                });
            });
        });
    }

    function createCard(movie) {
        var tags = (movie.tags || []).slice(0, 3).map(function (tag) {
            return '<span>' + escapeHtml(tag) + '</span>';
        }).join('');
        return [
            '<article class="movie-card" data-card>',
            '<a class="poster" href="./' + escapeHtml(movie.file) + '" aria-label="观看' + escapeHtml(movie.title) + '">',
            '<img src="' + escapeHtml(movie.cover) + '" alt="' + escapeHtml(movie.title) + '" loading="lazy">',
            '<span class="play-icon">▶</span>',
            '<span class="poster-region">' + escapeHtml(movie.region) + '</span>',
            '<span class="poster-year">' + escapeHtml(movie.year) + '</span>',
            '</a>',
            '<div class="movie-card-body">',
            '<h2><a href="./' + escapeHtml(movie.file) + '">' + escapeHtml(movie.title) + '</a></h2>',
            '<p>' + escapeHtml(movie.oneLine) + '</p>',
            '<div class="meta-line"><span>' + escapeHtml(movie.type) + '</span><span>' + escapeHtml(movie.genre) + '</span></div>',
            '<div class="tag-row">' + tags + '</div>',
            '</div>',
            '</article>'
        ].join('');
    }

    function escapeHtml(value) {
        return String(value || '').replace(/[&<>"]/g, function (char) {
            return {
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;'
            }[char];
        });
    }

    function setupSearchPage() {
        var results = document.querySelector('[data-search-results]');
        if (!results || !window.MOVIES) {
            return;
        }
        var params = new URLSearchParams(window.location.search);
        var query = (params.get('q') || '').trim();
        var title = document.querySelector('[data-search-title]');
        var summary = document.querySelector('[data-search-summary]');
        var input = document.querySelector('.page-search input[name="q"]');
        if (input) {
            input.value = query;
        }
        if (!query) {
            return;
        }
        var lower = query.toLowerCase();
        var matched = window.MOVIES.filter(function (movie) {
            return [
                movie.title,
                movie.region,
                movie.type,
                movie.year,
                movie.genre,
                movie.oneLine,
                (movie.tags || []).join(' ')
            ].join(' ').toLowerCase().indexOf(lower) !== -1;
        });
        if (title) {
            title.textContent = '“' + query + '”的搜索结果';
        }
        if (summary) {
            summary.textContent = matched.length ? '已为你筛选出相关影剧。' : '未找到匹配内容，可以尝试更换关键词。';
        }
        results.innerHTML = matched.slice(0, 300).map(createCard).join('') || '<div class="detail-main-card"><h2>未找到相关内容</h2><p>可以尝试输入地区、年份、类型或题材关键词。</p></div>';
    }

    window.initPlayer = function (source) {
        var video = document.querySelector('.video-player');
        var overlay = document.querySelector('.player-overlay');
        if (!video || !source) {
            return;
        }
        var hls = null;
        var attached = false;

        function attach() {
            if (attached) {
                return;
            }
            attached = true;
            if (video.canPlayType('application/vnd.apple.mpegurl')) {
                video.src = source;
            } else if (window.Hls && window.Hls.isSupported()) {
                hls = new window.Hls({
                    enableWorker: true,
                    lowLatencyMode: true
                });
                hls.loadSource(source);
                hls.attachMedia(video);
            } else {
                video.src = source;
            }
        }

        function play() {
            attach();
            video.setAttribute('controls', 'controls');
            if (overlay) {
                overlay.classList.add('is-hidden');
            }
            var promise = video.play();
            if (promise && typeof promise.catch === 'function') {
                promise.catch(function () {});
            }
        }

        if (overlay) {
            overlay.addEventListener('click', play);
        }
        video.addEventListener('click', function () {
            if (video.paused) {
                play();
            }
        });
        window.addEventListener('beforeunload', function () {
            if (hls) {
                hls.destroy();
            }
        });
    };

    document.addEventListener('DOMContentLoaded', function () {
        setupMenu();
        setupHero();
        setupFilters();
        setupSearchPage();
    });
})();
