document.addEventListener("DOMContentLoaded", function () {
  setupMobileMenu();
  setupHeroSlider();
  setupPageFilter();
  setupSearchPage();
  setupPlayers();
});

function setupMobileMenu() {
  var header = document.querySelector(".site-header");
  var button = document.querySelector(".menu-toggle");
  if (!header || !button) {
    return;
  }
  button.addEventListener("click", function () {
    var opened = header.classList.toggle("is-open");
    button.setAttribute("aria-expanded", opened ? "true" : "false");
  });
}

function setupHeroSlider() {
  var slider = document.querySelector(".hero-slider");
  if (!slider) {
    return;
  }
  var slides = Array.prototype.slice.call(slider.querySelectorAll(".hero-slide"));
  var dots = Array.prototype.slice.call(slider.querySelectorAll(".hero-dot"));
  var prev = slider.querySelector(".hero-prev");
  var next = slider.querySelector(".hero-next");
  var index = 0;
  var timer = null;

  function show(nextIndex) {
    if (!slides.length) {
      return;
    }
    index = (nextIndex + slides.length) % slides.length;
    slides.forEach(function (slide, slideIndex) {
      slide.classList.toggle("is-active", slideIndex === index);
    });
    dots.forEach(function (dot, dotIndex) {
      dot.classList.toggle("is-active", dotIndex === index);
    });
  }

  function restart() {
    window.clearInterval(timer);
    timer = window.setInterval(function () {
      show(index + 1);
    }, 5200);
  }

  if (prev) {
    prev.addEventListener("click", function () {
      show(index - 1);
      restart();
    });
  }

  if (next) {
    next.addEventListener("click", function () {
      show(index + 1);
      restart();
    });
  }

  dots.forEach(function (dot, dotIndex) {
    dot.addEventListener("click", function () {
      show(dotIndex);
      restart();
    });
  });

  restart();
}

function setupPageFilter() {
  var form = document.querySelector(".page-filter");
  var list = document.querySelector(".filter-list");
  if (!form || !list) {
    return;
  }
  var input = form.querySelector("input");
  var cards = Array.prototype.slice.call(list.querySelectorAll(".movie-card"));
  var empty = document.querySelector(".empty-filter");
  form.addEventListener("submit", function (event) {
    event.preventDefault();
  });
  input.addEventListener("input", function () {
    var keyword = input.value.trim().toLowerCase();
    var visible = 0;
    cards.forEach(function (card) {
      var text = [card.dataset.title, card.dataset.tags, card.dataset.year, card.dataset.region].join(" ").toLowerCase();
      var matched = !keyword || text.indexOf(keyword) !== -1;
      card.style.display = matched ? "" : "none";
      if (matched) {
        visible += 1;
      }
    });
    if (empty) {
      empty.classList.toggle("is-visible", visible === 0);
    }
  });
}

function setupSearchPage() {
  var results = document.querySelector(".search-results");
  var status = document.querySelector(".search-status");
  var form = document.querySelector(".search-page-form");
  if (!results || !status || typeof MOVIE_SEARCH_INDEX === "undefined") {
    return;
  }
  var params = new URLSearchParams(window.location.search);
  var query = params.get("q") || "";
  if (form) {
    var input = form.querySelector("input[name='q']");
    if (input) {
      input.value = query;
    }
  }
  if (!query.trim()) {
    status.textContent = "推荐浏览以下热门影片";
    return;
  }
  var keyword = query.trim().toLowerCase();
  var matched = MOVIE_SEARCH_INDEX.filter(function (movie) {
    return [movie.title, movie.year, movie.region, movie.genre, movie.tags, movie.summary].join(" ").toLowerCase().indexOf(keyword) !== -1;
  }).slice(0, 120);
  status.innerHTML = "关键词 <strong>" + escapeHtml(query.trim()) + "</strong> 的搜索结果";
  if (!matched.length) {
    results.innerHTML = "";
    status.innerHTML = "没有找到与 <strong>" + escapeHtml(query.trim()) + "</strong> 匹配的影片";
    return;
  }
  results.innerHTML = matched.map(renderSearchCard).join("");
}

function renderSearchCard(movie) {
  var tags = movie.tags.split(" ").slice(0, 2).map(function (tag) {
    return "<span>" + escapeHtml(tag) + "</span>";
  }).join("");
  return "<article class=\"movie-card compact\">" +
    "<a href=\"" + movie.url + "\" class=\"card-link\">" +
    "<span class=\"poster-frame\">" +
    "<img src=\"" + movie.image + "\" alt=\"" + escapeHtml(movie.title) + "\" loading=\"lazy\">" +
    "<span class=\"poster-glow\"></span>" +
    "<span class=\"play-badge\">▶</span>" +
    "<span class=\"card-category\">" + escapeHtml(movie.category) + "</span>" +
    "<span class=\"card-duration\">" + escapeHtml(movie.duration) + "</span>" +
    "</span>" +
    "<span class=\"card-body\">" +
    "<strong>" + escapeHtml(movie.title) + "</strong>" +
    "<em>" + escapeHtml(movie.summary) + "</em>" +
    "<span class=\"card-meta\"><span>" + escapeHtml(movie.year) + "</span><span>" + escapeHtml(movie.region) + "</span></span>" +
    "<span class=\"tag-row\">" + tags + "</span>" +
    "</span>" +
    "</a>" +
    "</article>";
}

function setupPlayers() {
  var players = Array.prototype.slice.call(document.querySelectorAll(".player-shell"));
  players.forEach(function (player) {
    var video = player.querySelector("video");
    var cover = player.querySelector(".player-cover");
    var src = player.dataset.video;
    var ready = false;
    var hls = null;

    function attach() {
      if (ready || !video || !src) {
        return;
      }
      if (video.canPlayType("application/vnd.apple.mpegurl")) {
        video.src = src;
      } else if (window.Hls && window.Hls.isSupported()) {
        hls = new Hls({
          enableWorker: true,
          lowLatencyMode: true
        });
        hls.loadSource(src);
        hls.attachMedia(video);
      } else {
        video.src = src;
      }
      ready = true;
    }

    function start() {
      attach();
      if (cover) {
        cover.classList.add("is-hidden");
      }
      var playResult = video.play();
      if (playResult && typeof playResult.catch === "function") {
        playResult.catch(function () {
          if (cover) {
            cover.classList.remove("is-hidden");
          }
        });
      }
    }

    if (cover) {
      cover.addEventListener("click", start);
    }
    if (video) {
      video.addEventListener("click", function () {
        if (!ready || video.paused) {
          start();
        }
      });
      video.addEventListener("play", function () {
        if (cover) {
          cover.classList.add("is-hidden");
        }
      });
    }
    window.addEventListener("beforeunload", function () {
      if (hls) {
        hls.destroy();
      }
    });
  });
}

function escapeHtml(value) {
  return String(value || "").replace(/[&<>\"]/g, function (character) {
    return {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      "\"": "&quot;"
    }[character];
  });
}
