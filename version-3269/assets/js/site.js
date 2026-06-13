(function () {
    function ready(callback) {
        if (document.readyState === "loading") {
            document.addEventListener("DOMContentLoaded", callback);
        } else {
            callback();
        }
    }

    function normalize(value) {
        return String(value || "").toLowerCase().replace(/\s+/g, "").trim();
    }

    function setupNavigation() {
        var toggle = document.querySelector("[data-nav-toggle]");
        var links = document.querySelector("[data-nav-links]");
        if (!toggle || !links) {
            return;
        }
        toggle.addEventListener("click", function () {
            links.classList.toggle("is-open");
            document.body.classList.toggle("is-nav-open", links.classList.contains("is-open"));
        });
        links.querySelectorAll("a").forEach(function (link) {
            link.addEventListener("click", function () {
                links.classList.remove("is-open");
                document.body.classList.remove("is-nav-open");
            });
        });
    }

    function setupHero() {
        var hero = document.querySelector("[data-hero]");
        if (!hero) {
            return;
        }
        var slides = Array.prototype.slice.call(hero.querySelectorAll("[data-hero-slide]"));
        var dots = Array.prototype.slice.call(hero.querySelectorAll("[data-hero-dot]"));
        var prev = hero.querySelector("[data-hero-prev]");
        var next = hero.querySelector("[data-hero-next]");
        var active = 0;
        var timer = null;

        function show(index) {
            active = (index + slides.length) % slides.length;
            slides.forEach(function (slide, i) {
                slide.classList.toggle("active", i === active);
            });
            dots.forEach(function (dot, i) {
                dot.classList.toggle("active", i === active);
            });
        }

        function restart() {
            if (timer) {
                window.clearInterval(timer);
            }
            timer = window.setInterval(function () {
                show(active + 1);
            }, 5200);
        }

        dots.forEach(function (dot, i) {
            dot.addEventListener("click", function () {
                show(i);
                restart();
            });
        });
        if (prev) {
            prev.addEventListener("click", function () {
                show(active - 1);
                restart();
            });
        }
        if (next) {
            next.addEventListener("click", function () {
                show(active + 1);
                restart();
            });
        }
        show(0);
        restart();
    }

    function setupFilters() {
        document.querySelectorAll(".filter-scope").forEach(function (scope) {
            var input = scope.querySelector("[data-filter-input]");
            var type = scope.querySelector("[data-filter-type]");
            var year = scope.querySelector("[data-filter-year]");
            var keyword = scope.querySelector("[data-filter-keyword]");
            var cards = Array.prototype.slice.call(scope.querySelectorAll("[data-movie-card]"));
            var empty = scope.querySelector("[data-empty-state]");
            var params = new URLSearchParams(window.location.search);
            var query = params.get("q");

            if (query && input) {
                input.value = query;
            }

            function apply() {
                var term = normalize(input ? input.value : "");
                var typeValue = normalize(type ? type.value : "");
                var yearValue = normalize(year ? year.value : "");
                var keywordValue = normalize(keyword ? keyword.value : "");
                var visible = 0;

                cards.forEach(function (card) {
                    var haystack = normalize([
                        card.dataset.title,
                        card.dataset.region,
                        card.dataset.type,
                        card.dataset.year,
                        card.dataset.genre,
                        card.dataset.tags
                    ].join(" "));
                    var ok = true;
                    if (term && haystack.indexOf(term) === -1) {
                        ok = false;
                    }
                    if (typeValue && normalize(card.dataset.type).indexOf(typeValue) === -1) {
                        ok = false;
                    }
                    if (yearValue && normalize(card.dataset.year).indexOf(yearValue) === -1) {
                        ok = false;
                    }
                    if (keywordValue && haystack.indexOf(keywordValue) === -1) {
                        ok = false;
                    }
                    card.classList.toggle("is-hidden", !ok);
                    if (ok) {
                        visible += 1;
                    }
                });
                if (empty) {
                    empty.classList.toggle("visible", visible === 0);
                }
            }

            [input, type, year, keyword].forEach(function (control) {
                if (control) {
                    control.addEventListener("input", apply);
                    control.addEventListener("change", apply);
                }
            });
            apply();
        });
    }

    function loadScript(src) {
        return new Promise(function (resolve, reject) {
            var existing = document.querySelector('script[src="' + src + '"]');
            if (existing) {
                existing.addEventListener("load", resolve);
                existing.addEventListener("error", reject);
                if (window.Hls) {
                    resolve();
                }
                return;
            }
            var script = document.createElement("script");
            script.src = src;
            script.async = true;
            script.onload = resolve;
            script.onerror = reject;
            document.head.appendChild(script);
        });
    }

    function playVideo(video, source, trigger) {
        function start() {
            var result = video.play();
            if (result && typeof result.catch === "function") {
                result.catch(function () {
                    video.controls = true;
                });
            }
            if (trigger) {
                trigger.classList.add("hidden");
            }
        }

        video.controls = true;
        if (video.canPlayType("application/vnd.apple.mpegurl")) {
            if (!video.src) {
                video.src = source;
            }
            start();
            return;
        }
        if (window.Hls && window.Hls.isSupported()) {
            if (!video.dataset.hlsAttached) {
                var hls = new window.Hls({ enableWorker: true });
                hls.loadSource(source);
                hls.attachMedia(video);
                video.dataset.hlsAttached = "true";
                video._hlsInstance = hls;
                hls.on(window.Hls.Events.MANIFEST_PARSED, start);
                hls.on(window.Hls.Events.ERROR, function (event, data) {
                    if (data && data.fatal) {
                        video.src = source;
                        start();
                    }
                });
            } else {
                start();
            }
            return;
        }
        loadScript("https://cdn.jsdelivr.net/npm/hls.js@1/dist/hls.min.js").then(function () {
            playVideo(video, source, trigger);
        }).catch(function () {
            video.src = source;
            start();
        });
    }

    function setupPlayers() {
        document.querySelectorAll("[data-play-trigger]").forEach(function (trigger) {
            trigger.addEventListener("click", function () {
                var target = document.getElementById(trigger.dataset.target);
                var source = trigger.dataset.videoSrc || (target ? target.dataset.src : "");
                if (!target || !source) {
                    return;
                }
                playVideo(target, source, trigger);
            });
        });
        document.querySelectorAll("video[data-src]").forEach(function (video) {
            video.addEventListener("click", function () {
                if (!video.src && video.dataset.src) {
                    playVideo(video, video.dataset.src, document.querySelector('[data-target="' + video.id + '"]'));
                }
            });
        });
    }

    ready(function () {
        setupNavigation();
        setupHero();
        setupFilters();
        setupPlayers();
    });
})();
