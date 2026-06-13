(function () {
  function toggleMenu() {
    var button = document.querySelector('[data-menu-toggle]');
    var menu = document.querySelector('[data-mobile-menu]');
    if (!button || !menu) {
      return;
    }
    button.addEventListener('click', function () {
      menu.classList.toggle('is-open');
    });
  }

  function initHero() {
    var root = document.querySelector('[data-hero]');
    if (!root) {
      return;
    }
    var slides = Array.prototype.slice.call(root.querySelectorAll('[data-hero-slide]'));
    var thumbs = Array.prototype.slice.call(root.querySelectorAll('[data-hero-thumb]'));
    if (!slides.length) {
      return;
    }
    var current = 0;
    var timer = null;

    function setSlide(index) {
      current = (index + slides.length) % slides.length;
      slides.forEach(function (slide, slideIndex) {
        slide.classList.toggle('active', slideIndex === current);
      });
      thumbs.forEach(function (thumb, thumbIndex) {
        thumb.classList.toggle('active', thumbIndex === current);
      });
    }

    function start() {
      stop();
      timer = window.setInterval(function () {
        setSlide(current + 1);
      }, 5200);
    }

    function stop() {
      if (timer) {
        window.clearInterval(timer);
      }
    }

    thumbs.forEach(function (thumb) {
      thumb.addEventListener('click', function () {
        var index = Number(thumb.getAttribute('data-hero-thumb')) || 0;
        setSlide(index);
        start();
      });
    });

    root.addEventListener('mouseenter', stop);
    root.addEventListener('mouseleave', start);
    start();
  }

  function filterCards() {
    var input = document.querySelector('[data-card-filter]');
    var category = document.querySelector('[data-category-filter]');
    var year = document.querySelector('[data-year-filter]');
    var grids = Array.prototype.slice.call(document.querySelectorAll('[data-filterable]'));
    var empty = document.querySelector('[data-empty-result]');
    if (!grids.length) {
      return;
    }

    function normalize(value) {
      return String(value || '').trim().toLowerCase();
    }

    function apply() {
      var keyword = normalize(input && input.value);
      var categoryValue = normalize(category && category.value);
      var yearValue = normalize(year && year.value);
      var visibleCount = 0;

      grids.forEach(function (grid) {
        var cards = Array.prototype.slice.call(grid.querySelectorAll('[data-search-card]'));
        cards.forEach(function (card) {
          var text = [
            card.getAttribute('data-title'),
            card.getAttribute('data-category'),
            card.getAttribute('data-year'),
            card.getAttribute('data-genre'),
            card.getAttribute('data-tags')
          ].join(' ').toLowerCase();
          var categoryMatch = !categoryValue || normalize(card.getAttribute('data-category')) === categoryValue;
          var yearMatch = !yearValue || normalize(card.getAttribute('data-year')) === yearValue;
          var keywordMatch = !keyword || text.indexOf(keyword) !== -1;
          var show = categoryMatch && yearMatch && keywordMatch;
          card.classList.toggle('hidden-card', !show);
          if (show) {
            visibleCount += 1;
          }
        });
      });

      if (empty) {
        empty.classList.toggle('is-visible', visibleCount === 0);
      }
    }

    [input, category, year].forEach(function (control) {
      if (control) {
        control.addEventListener('input', apply);
        control.addEventListener('change', apply);
      }
    });
    apply();
  }

  function renderSearchPage() {
    var container = document.querySelector('[data-search-results]');
    if (!container || !window.MOVIE_INDEX) {
      return;
    }
    var params = new URLSearchParams(window.location.search);
    var q = params.get('q') || '';
    var input = document.querySelector('[data-search-input]');
    var category = document.querySelector('[data-search-category]');
    var year = document.querySelector('[data-search-year]');
    var genre = document.querySelector('[data-search-genre]');
    var empty = document.querySelector('[data-empty-result]');

    if (input) {
      input.value = q;
    }

    function normalize(value) {
      return String(value || '').trim().toLowerCase();
    }

    function coverPath(movie) {
      return './' + movie.cover + '.jpg';
    }

    function card(movie) {
      var tags = movie.tags.slice(0, 2).map(function (tag) {
        return '<span>' + escapeHtml(tag) + '</span>';
      }).join('');
      return '<article class="movie-card" data-search-card>' +
        '<a href="' + movie.href + '" class="movie-poster">' +
        '<img src="' + coverPath(movie) + '" alt="' + escapeHtml(movie.title) + '" loading="lazy">' +
        '<span class="poster-play">▶</span>' +
        '<span class="poster-label">' + escapeHtml(movie.category) + '</span>' +
        '</a>' +
        '<div class="movie-card-body">' +
        '<h3><a href="' + movie.href + '">' + escapeHtml(movie.title) + '</a></h3>' +
        '<p>' + escapeHtml(movie.oneLine || '') + '</p>' +
        '<div class="movie-meta"><span>' + movie.year + '</span><span>' + escapeHtml(movie.region) + '</span></div>' +
        '<div class="tag-row">' + tags + '</div>' +
        '</div>' +
        '</article>';
    }

    function escapeHtml(value) {
      return String(value || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
    }

    function apply() {
      var keyword = normalize(input && input.value);
      var categoryValue = normalize(category && category.value);
      var yearValue = normalize(year && year.value);
      var genreValue = normalize(genre && genre.value);
      var results = window.MOVIE_INDEX.filter(function (movie) {
        var text = [movie.title, movie.region, movie.genre, movie.tags.join(' '), movie.oneLine, movie.category, movie.year].join(' ').toLowerCase();
        var keywordMatch = !keyword || text.indexOf(keyword) !== -1;
        var categoryMatch = !categoryValue || normalize(movie.category) === categoryValue;
        var yearMatch = !yearValue || String(movie.year) === yearValue;
        var genreMatch = !genreValue || normalize(movie.genre).indexOf(genreValue) !== -1 || movie.tags.join(' ').toLowerCase().indexOf(genreValue) !== -1;
        return keywordMatch && categoryMatch && yearMatch && genreMatch;
      }).slice(0, 240);
      container.innerHTML = results.map(card).join('');
      if (empty) {
        empty.classList.toggle('is-visible', results.length === 0);
      }
    }

    [input, category, year, genre].forEach(function (control) {
      if (control) {
        control.addEventListener('input', apply);
        control.addEventListener('change', apply);
      }
    });
    apply();
  }

  window.initMoviePlayer = function (streamUrl) {
    var video = document.querySelector('[data-player]');
    var cover = document.querySelector('[data-player-cover]');
    var button = document.querySelector('[data-play-button]');
    var loaded = false;
    var hlsInstance = null;

    if (!video || !streamUrl) {
      return;
    }

    function load() {
      if (loaded) {
        return;
      }
      loaded = true;
      if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = streamUrl;
      } else if (window.Hls && window.Hls.isSupported()) {
        hlsInstance = new window.Hls();
        hlsInstance.loadSource(streamUrl);
        hlsInstance.attachMedia(video);
      } else {
        video.src = streamUrl;
      }
    }

    function play() {
      load();
      video.controls = true;
      if (cover) {
        cover.classList.add('is-hidden');
      }
      var promise = video.play();
      if (promise && promise.catch) {
        promise.catch(function () {});
      }
    }

    if (button) {
      button.addEventListener('click', play);
    }
    if (cover) {
      cover.addEventListener('click', play);
    }
    video.addEventListener('click', function () {
      if (!loaded) {
        play();
      }
    });
    window.addEventListener('beforeunload', function () {
      if (hlsInstance) {
        hlsInstance.destroy();
      }
    });
  };

  document.addEventListener('DOMContentLoaded', function () {
    toggleMenu();
    initHero();
    filterCards();
    renderSearchPage();
  });
}());
