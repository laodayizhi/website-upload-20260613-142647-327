(function () {
  var navToggle = document.querySelector('[data-nav-toggle]');
  var navPanel = document.querySelector('[data-nav-panel]');

  if (navToggle && navPanel) {
    navToggle.addEventListener('click', function () {
      navPanel.classList.toggle('is-open');
    });
  }

  document.querySelectorAll('[data-cover-image]').forEach(function (image) {
    image.addEventListener('error', function () {
      image.classList.add('image-off');
    });
  });

  var slides = Array.prototype.slice.call(document.querySelectorAll('[data-hero-slide]'));
  var dots = Array.prototype.slice.call(document.querySelectorAll('[data-hero-dot]'));
  var currentSlide = 0;
  var heroTimer = null;

  function showSlide(index) {
    if (!slides.length) {
      return;
    }

    currentSlide = (index + slides.length) % slides.length;

    slides.forEach(function (slide, slideIndex) {
      slide.classList.toggle('is-active', slideIndex === currentSlide);
    });

    dots.forEach(function (dot, dotIndex) {
      dot.classList.toggle('is-active', dotIndex === currentSlide);
    });
  }

  function nextSlide() {
    showSlide(currentSlide + 1);
  }

  if (slides.length) {
    var prev = document.querySelector('[data-hero-prev]');
    var next = document.querySelector('[data-hero-next]');

    if (prev) {
      prev.addEventListener('click', function () {
        showSlide(currentSlide - 1);
      });
    }

    if (next) {
      next.addEventListener('click', nextSlide);
    }

    dots.forEach(function (dot) {
      dot.addEventListener('click', function () {
        showSlide(Number(dot.getAttribute('data-hero-dot')) || 0);
      });
    });

    heroTimer = window.setInterval(nextSlide, 5200);

    document.querySelector('.hero').addEventListener('mouseenter', function () {
      window.clearInterval(heroTimer);
    });

    document.querySelector('.hero').addEventListener('mouseleave', function () {
      heroTimer = window.setInterval(nextSlide, 5200);
    });
  }

  document.querySelectorAll('[data-filter-form]').forEach(function (panel) {
    var keyword = panel.querySelector('[data-filter-keyword]');
    var year = panel.querySelector('[data-filter-year]');
    var type = panel.querySelector('[data-filter-type]');
    var cards = Array.prototype.slice.call(document.querySelectorAll('[data-card]'));

    function applyFilter() {
      var key = keyword ? keyword.value.trim().toLowerCase() : '';
      var selectedYear = year ? year.value : '';
      var selectedType = type ? type.value : '';

      cards.forEach(function (card) {
        var text = [
          card.getAttribute('data-title'),
          card.getAttribute('data-region'),
          card.getAttribute('data-type'),
          card.getAttribute('data-genre'),
          card.getAttribute('data-tags')
        ].join(' ').toLowerCase();
        var cardYear = card.getAttribute('data-year') || '';
        var cardType = card.getAttribute('data-type') || '';
        var matchedKeyword = !key || text.indexOf(key) !== -1;
        var matchedYear = !selectedYear || cardYear === selectedYear;
        var matchedType = !selectedType || cardType.indexOf(selectedType) !== -1;

        card.classList.toggle('is-hidden-card', !(matchedKeyword && matchedYear && matchedType));
      });
    }

    [keyword, year, type].forEach(function (control) {
      if (control) {
        control.addEventListener('input', applyFilter);
        control.addEventListener('change', applyFilter);
      }
    });
  });

  document.querySelectorAll('[data-player-shell]').forEach(function (shell) {
    var video = shell.querySelector('video');
    var startButton = shell.querySelector('[data-player-start]');
    var source = shell.getAttribute('data-video-src');
    var loaded = false;
    var hlsInstance = null;

    function startVideo() {
      if (!video || !source) {
        return;
      }

      if (!loaded) {
        if (video.canPlayType('application/vnd.apple.mpegurl')) {
          video.src = source;
          loaded = true;
        } else if (window.Hls && window.Hls.isSupported()) {
          hlsInstance = new Hls();
          hlsInstance.loadSource(source);
          hlsInstance.attachMedia(video);
          loaded = true;
        } else {
          video.src = source;
          loaded = true;
        }
      }

      shell.classList.add('is-ready');
      var request = video.play();

      if (request && typeof request.catch === 'function') {
        request.catch(function () {});
      }
    }

    if (startButton) {
      startButton.addEventListener('click', startVideo);
    }

    if (video) {
      video.addEventListener('click', function () {
        if (video.paused) {
          startVideo();
        }
      });
      video.addEventListener('ended', function () {
        shell.classList.remove('is-ready');
      });
    }

    window.addEventListener('beforeunload', function () {
      if (hlsInstance) {
        hlsInstance.destroy();
      }
    });
  });

  var searchResults = document.getElementById('search-results');
  var searchStatus = document.querySelector('[data-search-status]');

  if (searchResults && window.SEARCH_DATA) {
    var params = new URLSearchParams(window.location.search);
    var query = (params.get('q') || '').trim();
    var normalized = query.toLowerCase();
    var results = window.SEARCH_DATA.filter(function (item) {
      var text = [
        item.title,
        item.year,
        item.region,
        item.type,
        item.genre,
        (item.tags || []).join(' '),
        item.oneLine
      ].join(' ').toLowerCase();

      return !normalized || text.indexOf(normalized) !== -1;
    }).slice(0, normalized ? 120 : 60);

    if (searchStatus) {
      searchStatus.textContent = normalized ? '搜索关键词：' + query + '，找到 ' + results.length + ' 部影片' : '热门影片推荐';
    }

    searchResults.innerHTML = results.map(function (item) {
      var tags = [item.year, item.region, item.type].filter(Boolean).slice(0, 3).map(function (tag) {
        return '<span>' + escapeHtml(tag) + '</span>';
      }).join('');

      return [
        '<article class="movie-card">',
        '  <a href="' + item.href + '" class="movie-card-link">',
        '    <div class="poster-surface">',
        '      <img class="cover-image" src="' + item.cover + '" alt="' + escapeHtml(item.title) + '" loading="lazy" data-cover-image>',
        '    </div>',
        '    <div class="movie-card-body">',
        '      <div class="movie-badges">' + tags + '</div>',
        '      <h2>' + escapeHtml(item.title) + '</h2>',
        '      <p>' + escapeHtml(item.oneLine || '') + '</p>',
        '    </div>',
        '  </a>',
        '</article>'
      ].join('');
    }).join('');

    searchResults.querySelectorAll('[data-cover-image]').forEach(function (image) {
      image.addEventListener('error', function () {
        image.classList.add('image-off');
      });
    });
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
})();
