/* ==========================================================
   Yiwen Zhang — Personal Site
   Global nav interactions
   ========================================================== */

(function () {
  "use strict";

  var header = document.getElementById("site-header");
  var toggle = document.getElementById("nav-toggle");
  var mobileMenu = document.getElementById("mobile-menu");

  /* 1. Add subtle border/shadow once the user scrolls */
  function onScroll() {
    if (window.scrollY > 8) {
      header.classList.add("scrolled");
    } else {
      header.classList.remove("scrolled");
    }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* 2. Mobile hamburger toggle */
  toggle.addEventListener("click", function () {
    var isOpen = mobileMenu.classList.toggle("open");
    toggle.classList.toggle("open", isOpen);
    toggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
    toggle.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
  });

  /* Close the mobile menu when a link is tapped */
  mobileMenu.querySelectorAll("a").forEach(function (link) {
    link.addEventListener("click", function () {
      mobileMenu.classList.remove("open");
      toggle.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Open menu");
    });
  });

  /* 3. Highlight the nav link for the section in view.
     Only applies when nav links are in-page anchors; on multi-page
     nav the active link is hardcoded per page. */
  var sections = document.querySelectorAll("main section[id]");
  var navLinks = document.querySelectorAll(".nav-link");
  var hasAnchorLinks = Array.prototype.some.call(navLinks, function (l) {
    return (l.getAttribute("href") || "").charAt(0) === "#";
  });

  if ("IntersectionObserver" in window && sections.length && hasAnchorLinks) {
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            var id = entry.target.getAttribute("id");
            navLinks.forEach(function (link) {
              var href = link.getAttribute("href");
              link.classList.toggle("active", href === "#" + id);
            });
          }
        });
      },
      { rootMargin: "-40% 0px -55% 0px" }
    );
    sections.forEach(function (s) { observer.observe(s); });
  }

  /* Hero logo: Safari doesn't composite VP9 alpha in WebM reliably;
     serve the animated transparent WebP instead (same colors). */
  var heroVideo = document.getElementById("heroVideo");
  if (heroVideo && /^((?!chrome|android).)*safari/i.test(navigator.userAgent)) {
    var heroImg = document.createElement("img");
    heroImg.src = "assets/zhang-safari.webp";
    heroImg.alt = "Zhang animated logo";
    heroImg.width = 720;
    heroImg.height = 720;
    heroVideo.replaceWith(heroImg);
  }
  /* 4. Case-study images: click to enlarge (a.zoom links to the full image) */
  var zoomLinks = document.querySelectorAll("a.zoom");
  if (zoomLinks.length && typeof HTMLDialogElement === "function") {
    var dlg = document.createElement("dialog");
    dlg.className = "lightbox";
    dlg.innerHTML = '<img alt=""><button type="button" aria-label="Close">&times;</button>';
    document.body.appendChild(dlg);
    var bigImg = dlg.querySelector("img");
    /* on phones the image opens larger than the screen and pannable;
       start from its centre, not its top-left corner */
    function centreLightbox() {
      if (bigImg.offsetWidth <= dlg.clientWidth) { bigImg.style.marginTop = ""; return; }
      bigImg.style.marginTop = Math.max(56, (dlg.clientHeight - bigImg.offsetHeight) / 2) + "px";
      dlg.scrollLeft = Math.max(0, (bigImg.offsetWidth - dlg.clientWidth) / 2);
      dlg.scrollTop = Math.max(0, (bigImg.offsetHeight + 112 - dlg.clientHeight) / 2);
    }
    zoomLinks.forEach(function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        var thumb = a.querySelector("img");
        bigImg.src = a.getAttribute("href");
        bigImg.alt = thumb ? thumb.alt : "";
        dlg.showModal();
        if (bigImg.complete) { window.requestAnimationFrame(centreLightbox); }
        else { bigImg.addEventListener("load", centreLightbox, { once: true }); }
      });
    });
    dlg.addEventListener("click", function () { dlg.close(); });
  }

  /* 5. Case-study deck: buttons, counter and edge states for the sideways slides */
  document.querySelectorAll(".deck").forEach(function (deck) {
    var track = deck.querySelector(".deck-track");
    var slides = track.querySelectorAll(".deck-slide");
    var prev = deck.querySelector('[data-dir="-1"]');
    var next = deck.querySelector('[data-dir="1"]');
    var count = deck.querySelector(".deck-count");
    function current() {
      var best = 0, bestDist = Infinity;
      slides.forEach(function (s, i) {
        var d = Math.abs(s.offsetLeft - track.offsetLeft - track.scrollLeft);
        if (d < bestDist) { bestDist = d; best = i; }
      });
      return best;
    }
    var pending = null, pendingTimer = null;
    /* keep the track exactly as tall as the page on show (or the page
       being turned to), so no empty gap opens under the card */
    function fit() {
      var i = pending !== null ? pending : current();
      var pad = parseFloat(window.getComputedStyle(track).paddingBottom) || 0;
      track.style.height = (slides[i].offsetHeight + pad) + "px";
    }
    function update() {
      fit();
      var i = current();
      var atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
      if (atEnd) i = slides.length - 1;
      count.textContent = (i + 1) + " / " + slides.length;
      slides.forEach(function (s, k) { s.classList.toggle("is-active", k === i); });
      prev.disabled = track.scrollLeft <= 2;
      next.disabled = atEnd;
    }
    function go(dir) {
      var base = pending !== null ? pending : current();
      var i = Math.max(0, Math.min(slides.length - 1, base + dir));
      pending = i;
      fit();
      window.clearTimeout(pendingTimer);
      pendingTimer = window.setTimeout(function () { pending = null; update(); }, 300);
      /* instant turn: smooth scrolling + snap + height fitting fight each
         other on rapid clicks and can snap back to the wrong page */
      track.scrollTo({ left: slides[i].offsetLeft - track.offsetLeft, behavior: "instant" });
      update();
    }
    prev.addEventListener("click", function () { go(-1); });
    next.addEventListener("click", function () { go(1); });
    track.addEventListener("scroll", function () { window.requestAnimationFrame(update); }, { passive: true });
    window.addEventListener("resize", update);
    if (window.ResizeObserver) { var ro = new ResizeObserver(fit); slides.forEach(function (s) { ro.observe(s); }); }
    var fold = deck.closest("details");
    if (fold) fold.addEventListener("toggle", function () { if (fold.open) { window.requestAnimationFrame(update); } });
    update();
  });

  /* 6. Subpages (About / Contact / Resume) open in a new window,
     not a new tab. Links keep target="_blank" as a no-JS fallback;
     modified clicks (cmd/ctrl/shift) keep the browser default. */
  document.querySelectorAll("a[data-new-window]").forEach(function (link) {
    link.addEventListener("click", function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var w = Math.min(1280, window.screen.availWidth - 80);
      var h = Math.min(880, window.screen.availHeight - 80);
      var left = Math.max(0, Math.round((window.screen.availWidth - w) / 2));
      var top = Math.max(0, Math.round((window.screen.availHeight - h) / 2));
      var features = "width=" + w + ",height=" + h + ",left=" + left + ",top=" + top +
        ",menubar=no,toolbar=no,location=yes,status=no,scrollbars=yes,resizable=yes";
      var win = window.open(link.href, "_blank", features);
      if (win) { e.preventDefault(); win.focus(); }
    });
  });
})();
