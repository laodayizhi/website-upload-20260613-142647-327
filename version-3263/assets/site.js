const mobileButton = document.querySelector('[data-menu-toggle]');
const mobileNav = document.querySelector('[data-site-nav]');

if (mobileButton && mobileNav) {
    mobileButton.addEventListener('click', () => {
        mobileNav.classList.toggle('is-open');
    });
}

function setupHero() {
    const hero = document.querySelector('[data-hero]');

    if (!hero) {
        return;
    }

    const slides = Array.from(hero.querySelectorAll('[data-hero-slide]'));
    const dots = Array.from(hero.querySelectorAll('[data-hero-dot]'));
    const previousButton = hero.querySelector('[data-hero-prev]');
    const nextButton = hero.querySelector('[data-hero-next]');
    let currentIndex = 0;
    let timer = null;

    function showSlide(nextIndex) {
        if (!slides.length) {
            return;
        }

        currentIndex = (nextIndex + slides.length) % slides.length;

        slides.forEach((slide, index) => {
            slide.classList.toggle('is-active', index === currentIndex);
        });

        dots.forEach((dot, index) => {
            dot.classList.toggle('is-active', index === currentIndex);
        });
    }

    function startTimer() {
        window.clearInterval(timer);
        timer = window.setInterval(() => {
            showSlide(currentIndex + 1);
        }, 5200);
    }

    if (previousButton) {
        previousButton.addEventListener('click', () => {
            showSlide(currentIndex - 1);
            startTimer();
        });
    }

    if (nextButton) {
        nextButton.addEventListener('click', () => {
            showSlide(currentIndex + 1);
            startTimer();
        });
    }

    dots.forEach((dot, index) => {
        dot.addEventListener('click', () => {
            showSlide(index);
            startTimer();
        });
    });

    showSlide(0);
    startTimer();
}

function setupFilterArea(area) {
    const grid = area.querySelector('[data-filter-grid]');
    const searchInput = area.querySelector('[data-search-input]');
    const sortSelect = area.querySelector('[data-sort-select]');

    if (!grid) {
        return;
    }

    const items = Array.from(grid.children);

    function getText(item) {
        return (item.getAttribute('data-search') || item.textContent || '').toLowerCase();
    }

    function getNumber(item, name) {
        const value = Number(item.getAttribute(name));
        return Number.isFinite(value) ? value : 0;
    }

    function sortItems(list) {
        const mode = sortSelect ? sortSelect.value : 'year-desc';

        list.sort((first, second) => {
            if (mode === 'year-asc') {
                return getNumber(first, 'data-year') - getNumber(second, 'data-year');
            }

            if (mode === 'heat-desc') {
                return getNumber(second, 'data-heat') - getNumber(first, 'data-heat');
            }

            if (mode === 'title-asc') {
                return (first.getAttribute('data-title') || '').localeCompare(second.getAttribute('data-title') || '', 'zh-Hans-CN');
            }

            return getNumber(second, 'data-year') - getNumber(first, 'data-year');
        });

        list.forEach((item) => grid.appendChild(item));
    }

    function applyFilter() {
        const query = searchInput ? searchInput.value.trim().toLowerCase() : '';
        const visibleItems = [];

        items.forEach((item) => {
            const visible = !query || getText(item).includes(query);
            item.hidden = !visible;

            if (visible) {
                visibleItems.push(item);
            }
        });

        sortItems(visibleItems);
    }

    if (searchInput) {
        searchInput.addEventListener('input', applyFilter);
    }

    if (sortSelect) {
        sortSelect.addEventListener('change', applyFilter);
    }

    applyFilter();
}

function setupFilters() {
    document.querySelectorAll('[data-filter-area]').forEach(setupFilterArea);
}

function setupPlayer() {
    const video = document.querySelector('[data-player]');

    if (!video) {
        return;
    }

    const playButton = document.querySelector('[data-player-start]');
    const sourceUrl = video.getAttribute('data-video-url');

    function hideButton() {
        if (playButton) {
            playButton.classList.add('is-hidden');
        }
    }

    function loadWithNative() {
        video.src = sourceUrl;
    }

    function loadWithHls() {
        import('./hls.js').then((module) => {
            const Hls = module.H;

            if (Hls && Hls.isSupported()) {
                const hls = new Hls({
                    enableWorker: true,
                    lowLatencyMode: true
                });

                hls.loadSource(sourceUrl);
                hls.attachMedia(video);
            } else {
                loadWithNative();
            }
        }).catch(() => {
            loadWithNative();
        });
    }

    if (sourceUrl) {
        if (video.canPlayType('application/vnd.apple.mpegurl')) {
            loadWithNative();
        } else {
            loadWithHls();
        }
    }

    if (playButton) {
        playButton.addEventListener('click', () => {
            const playback = video.play();
            hideButton();

            if (playback && typeof playback.catch === 'function') {
                playback.catch(() => {
                    if (playButton) {
                        playButton.classList.remove('is-hidden');
                    }
                });
            }
        });
    }

    video.addEventListener('play', hideButton);
}

document.addEventListener('DOMContentLoaded', () => {
    setupHero();
    setupFilters();
    setupPlayer();
});
