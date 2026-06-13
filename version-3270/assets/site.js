(function () {
    var header = document.querySelector('[data-site-header]');
    var mobileToggle = document.querySelector('[data-mobile-toggle]');
    var mobilePanel = document.querySelector('[data-mobile-panel]');

    function updateHeader() {
        if (!header) {
            return;
        }
        if (window.scrollY > 42) {
            header.classList.add('is-scrolled');
        } else {
            header.classList.remove('is-scrolled');
        }
    }

    updateHeader();
    window.addEventListener('scroll', updateHeader, { passive: true });

    if (mobileToggle && mobilePanel) {
        mobileToggle.addEventListener('click', function () {
            mobilePanel.classList.toggle('is-open');
        });
    }

    document.querySelectorAll('[data-cover-image]').forEach(function (image) {
        image.addEventListener('error', function () {
            image.classList.add('image-error');
        });
    });

    document.querySelectorAll('[data-hero-carousel]').forEach(function (carousel) {
        var slides = Array.prototype.slice.call(carousel.querySelectorAll('.hero-slide'));
        var dots = Array.prototype.slice.call(carousel.querySelectorAll('.hero-dot'));
        var previous = carousel.querySelector('[data-hero-prev]');
        var next = carousel.querySelector('[data-hero-next]');
        var current = 0;
        var timer;

        function show(index) {
            if (!slides.length) {
                return;
            }
            current = (index + slides.length) % slides.length;
            slides.forEach(function (slide, slideIndex) {
                slide.classList.toggle('is-active', slideIndex === current);
            });
            dots.forEach(function (dot, dotIndex) {
                dot.classList.toggle('is-active', dotIndex === current);
            });
        }

        function start() {
            if (slides.length <= 1) {
                return;
            }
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

        if (previous) {
            previous.addEventListener('click', function () {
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
        dots.forEach(function (dot, index) {
            dot.addEventListener('click', function () {
                show(index);
                start();
            });
        });
        carousel.addEventListener('mouseenter', stop);
        carousel.addEventListener('mouseleave', start);
        show(0);
        start();
    });

    document.querySelectorAll('[data-filter-scope]').forEach(function (scope) {
        var input = scope.querySelector('[data-local-search]');
        var sort = scope.querySelector('[data-local-sort]');
        var cards = Array.prototype.slice.call(scope.querySelectorAll('.movie-card'));
        var count = scope.querySelector('[data-result-count]');
        var grid = scope.querySelector('[data-card-grid]');

        function apply() {
            var keyword = input ? input.value.trim().toLowerCase() : '';
            var visibleCards = [];
            cards.forEach(function (card) {
                var text = (card.getAttribute('data-search') || '').toLowerCase();
                var matched = !keyword || text.indexOf(keyword) !== -1;
                card.style.display = matched ? '' : 'none';
                if (matched) {
                    visibleCards.push(card);
                }
            });

            if (sort && grid) {
                var sorted = visibleCards.slice();
                if (sort.value === 'year') {
                    sorted.sort(function (a, b) {
                        return Number(b.getAttribute('data-year')) - Number(a.getAttribute('data-year'));
                    });
                }
                if (sort.value === 'title') {
                    sorted.sort(function (a, b) {
                        return (a.getAttribute('data-title') || '').localeCompare(b.getAttribute('data-title') || '', 'zh-CN');
                    });
                }
                sorted.forEach(function (card) {
                    grid.appendChild(card);
                });
            }

            if (count) {
                count.textContent = visibleCards.length + ' 个视频';
            }
        }

        if (input) {
            input.addEventListener('input', apply);
        }
        if (sort) {
            sort.addEventListener('change', apply);
        }
        apply();
    });

    var searchRoot = document.querySelector('[data-search-root]');
    if (searchRoot && typeof MOVIE_SEARCH_INDEX !== 'undefined') {
        var searchInput = searchRoot.querySelector('[data-search-input]');
        var searchResults = searchRoot.querySelector('[data-search-results]');
        var searchStatus = searchRoot.querySelector('[data-search-status]');
        var params = new URLSearchParams(window.location.search);
        var initialQuery = params.get('q') || '';
        if (searchInput) {
            searchInput.value = initialQuery;
        }

        function cardTemplate(movie) {
            return '' +
                '<article class="movie-card" data-year="' + movie.year + '" data-title="' + escapeHtml(movie.title) + '">' +
                    '<a class="card-cover" href="movie/movie-' + movie.id + '.html" aria-label="观看' + escapeHtml(movie.title) + '">' +
                        '<img src="./' + movie.image + '.jpg" alt="' + escapeHtml(movie.title) + '" loading="lazy" data-cover-image>' +
                        '<span class="cover-shade"></span>' +
                        '<span class="card-play">▶</span>' +
                        '<span class="card-badge">' + escapeHtml(movie.type) + '</span>' +
                        '<span class="card-year">' + movie.year + '</span>' +
                    '</a>' +
                    '<div class="card-body">' +
                        '<a class="card-title" href="movie/movie-' + movie.id + '.html">' + escapeHtml(movie.title) + '</a>' +
                        '<p class="card-line">' + escapeHtml(movie.oneLine) + '</p>' +
                        '<div class="card-meta"><span>' + escapeHtml(movie.region) + '</span><span>' + escapeHtml(movie.genre) + '</span></div>' +
                    '</div>' +
                '</article>';
        }

        function escapeHtml(value) {
            return String(value)
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;');
        }

        function runSearch() {
            var query = searchInput ? searchInput.value.trim().toLowerCase() : '';
            if (!query) {
                searchResults.innerHTML = '<div class="empty-state">输入关键词查找您想看的影片</div>';
                searchStatus.textContent = '开始搜索';
                return;
            }
            var words = query.split(/\s+/).filter(Boolean);
            var matched = MOVIE_SEARCH_INDEX.filter(function (movie) {
                var text = movie.searchText.toLowerCase();
                return words.every(function (word) {
                    return text.indexOf(word) !== -1;
                });
            }).slice(0, 120);

            if (!matched.length) {
                searchResults.innerHTML = '<div class="empty-state">未找到相关视频，试试其他关键词</div>';
                searchStatus.textContent = '0 个结果';
                return;
            }

            searchResults.innerHTML = matched.map(cardTemplate).join('');
            searchResults.querySelectorAll('[data-cover-image]').forEach(function (image) {
                image.addEventListener('error', function () {
                    image.classList.add('image-error');
                });
            });
            searchStatus.textContent = matched.length + ' 个结果';
        }

        if (searchInput) {
            searchInput.addEventListener('input', runSearch);
        }
        runSearch();
    }
})();
