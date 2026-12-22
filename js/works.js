// Home page: the bar above the works.
// Index opens a list of every work by title over the left column of the grid;
// pointing at one (or tabbing to it) previews it over the right column, and
// clicking it, or the preview, opens it; a pointer on its way across to the
// preview doesn't change it on the titles it passes over. The preview: its
// picture, title, year and materials laid out like a thumbnail in the grid,
// and the line about it from the list (data-blurb) below. It opens on the
// work at the top right of the page, and the work previewed last stays there
// when the index closes, the others fading back in around it. Index again,
// Esc, or (with a mouse) leaving the list closes it, the list wiping away
// the way it came and the works fading back in. The list and previews
// are read off the works themselves, so a new work shows up here on its own.
// On a phone the list takes the whole width and a tapped title opens its
// preview right under it; with no pointer to hover, the first tap on a title
// previews it and the second opens it.
// The page index on the right shows the works four at a time once there are
// more than fit one screen, turned with its arrows or the ← and → keys; until
// then it reads 1 / 1. On a touch screen a sideways swipe across the works
// turns the page too. The pages go round: on from the last is the first, and
// back from the first is the last, and at either end the arrow that goes
// round bends back on itself to say so. While the index is open it steps aside, since the
// index already shows every work.

(function () {
  var PER_PAGE = 4;

  var shelf = document.querySelector('.home .shelf');
  var list = shelf && shelf.querySelector('.works');
  var pages = document.querySelector('.pages');
  if (!list || !pages) return;

  var items = Array.prototype.slice.call(list.children);

  // ---- the index

  var toggle = document.querySelector('.index-toggle');
  var works = items.map(function (li) {
    var link = li.querySelector('.work');
    var img = li.querySelector('img');
    var meta = li.querySelector('.work-meta').textContent;
    return {
      href: link.getAttribute('href'),
      title: li.querySelector('.work-title').textContent,
      meta: meta,
      year: (meta.match(/\d{4}/) || [''])[0],
      src: img.getAttribute('src'),
      alt: img.getAttribute('alt'),
      blurb: li.getAttribute('data-blurb') || '',
      li: li
    };
  });

  var panel = document.createElement('div');
  panel.className = 'index-panel';
  panel.id = 'index-panel';
  panel.hidden = true;
  var titles = document.createElement('ul');
  titles.className = 'index-list';
  panel.appendChild(titles);

  var preview = document.createElement('a');
  preview.className = 'index-preview';
  preview.hidden = true;
  preview.innerHTML =
    '<span class="preview-card"><img alt="" /><span class="work-caption"><span class="work-title"></span><span class="work-meta"></span></span></span>' +
    '<p class="index-blurb"></p>' +
    '<span class="index-go">View work →</span>';

  // a phone: the preview opens under its title; no hover: tap to preview,
  // and no closing on leaving the list
  var narrow = window.matchMedia('(max-width: 760px)');
  var touch = window.matchMedia('(hover: none)');
  function tapping() {
    return narrow.matches || touch.matches;
  }

  // Pointing at a title previews it straight away, unless the pointer is on
  // its way across to the preview: then the titles it passes over don't
  // count, and one only does once the pointer rests on it or turns away.
  // where the pointer has been lately, and when, to tell which way it's going
  var trail = [];
  document.addEventListener('mousemove', function (e) {
    trail.push([e.clientX, e.clientY, performance.now()]);
    if (trail.length > 8) trail.shift();
  }, { passive: true });
  // at x, y and going right, on a line that would land on the preview; only
  // the last moment counts, not where it was before it last stood still
  function aiming(x, y) {
    if (preview.hidden || preview.classList.contains('inline')) return false;
    var since = performance.now() - 100;
    var from = null;
    for (var k = 0; k < trail.length && !from; k++) if (trail[k][2] >= since) from = trail[k];
    if (!from) return false;
    var dx = x - from[0];
    if (dx <= 0) return false;
    var box = preview.getBoundingClientRect();
    var landing = y + (y - from[1]) * (box.left - x) / dx;
    return landing >= box.top - 20 && landing <= box.bottom + 20;
  }
  var waiting = null;
  function point(i, x, y) {
    clearTimeout(waiting);
    waiting = null;
    if (tapping() || !isOpen()) return;
    if (!aiming(x, y)) return show(i);
    var at = trail[trail.length - 1];
    waiting = setTimeout(function () {
      waiting = null;
      var now = trail[trail.length - 1];
      if (now === at) show(i); // it stopped here
      else point(i, now[0], now[1]);
    }, 150);
  }
  function unpoint() {
    clearTimeout(waiting);
    waiting = null;
  }

  works.forEach(function (work, i) {
    var li = document.createElement('li');
    var a = document.createElement('a');
    a.className = 'index-title';
    a.href = work.href;
    var title = document.createElement('span');
    title.textContent = work.title;
    var year = document.createElement('span');
    year.className = 'index-year';
    year.textContent = work.year;
    a.appendChild(title);
    a.appendChild(year);
    // pointed at with a mouse, or tabbed to (not clicked)
    a.addEventListener('mouseenter', function (e) { point(i, e.clientX, e.clientY); });
    a.addEventListener('mouseleave', unpoint);
    a.addEventListener('focus', function () { if (!tapping() && a.matches(':focus-visible')) show(i); });
    a.addEventListener('click', function (e) {
      // with a mouse a click goes to the work, previewed yet or not; on a
      // touch screen the first tap previews and the second goes there; one
      // into a new tab goes straight there
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (tapping() && showing !== i) {
        e.preventDefault();
        show(i);
      }
    });
    li.appendChild(a);
    titles.appendChild(li);
  });

  shelf.appendChild(panel);
  shelf.appendChild(preview);

  var showing = -1;
  // `kept`: it opens over this same work in the grid, whose title and
  // meta are already showing there, so only the line about it is new
  function show(i, kept) {
    place(i);
    if (i === showing) return;
    showing = i;
    var work = works[i];
    preview.href = work.href;
    preview.querySelector('img').src = work.src;
    preview.querySelector('img').alt = work.alt;
    preview.querySelector('.work-title').textContent = work.title;
    preview.querySelector('.work-meta').textContent = work.meta;
    var blurb = preview.querySelector('.index-blurb');
    blurb.textContent = work.blurb;
    blurb.hidden = !work.blurb;
    Array.prototype.forEach.call(titles.querySelectorAll('.index-title'), function (a, j) {
      a.classList.toggle('previewing', j === i);
    });
    preview.hidden = false;
    // fade the words in again (see .fresh in site.css)
    preview.classList.remove('fresh');
    preview.classList.toggle('kept', !!kept);
    void preview.offsetWidth;
    preview.classList.add('fresh');
    // on a phone, bring the opened one into view within the list
    if (preview.classList.contains('inline')) {
      var row = titles.children[i].getBoundingClientRect();
      var box = panel.getBoundingClientRect();
      if (row.bottom > box.bottom) panel.scrollTop += Math.min(row.bottom - box.bottom, row.top - box.top);
    }
  }

  // over the right of the grid, or on a phone under its title in the list
  function place(i) {
    var inline = narrow.matches;
    preview.classList.toggle('inline', inline);
    var home = inline ? titles.children[i] : shelf;
    if (preview.parentNode !== home) home.appendChild(preview);
  }
  narrow.addEventListener('change', function () {
    if (showing >= 0) place(showing);
  });

  // Closing on a preview over the grid: that work keeps the place it was
  // shown in, the top right of the page, trading places with the one there.
  function keep(i) {
    var at = Math.min(items.length - 1, page * PER_PAGE + 1);
    var li = works[i].li;
    var from = items.indexOf(li);
    if (from === at) return;
    var other = items[at];
    var mark = document.createElement('li');
    li.replaceWith(mark);
    other.replaceWith(li);
    mark.replaceWith(other);
    items[at] = li;
    items[from] = other;
    turn(page);
  }

  // back to the grid: the works the index covered fade back in, one after
  // another; the one at the top right was showing all along, unless on a
  // phone the index covered it too
  function reveal(all) {
    var top = all ? -1 : Math.min(items.length - 1, page * PER_PAGE + 1);
    var n = 0;
    items.forEach(function (li, i) {
      if (li.hidden || i === top) return;
      li.classList.remove('arriving');
      void li.offsetWidth;
      li.style.animationDelay = n++ * 70 + 'ms';
      li.classList.add('arriving');
      li.addEventListener('animationend', function done() {
        li.classList.remove('arriving');
        li.style.animationDelay = '';
        li.removeEventListener('animationend', done);
      });
    });
  }

  // open, and not on its way out
  function isOpen() {
    return !panel.hidden && !panel.classList.contains('closing');
  }

  // closing, the list wipes away the way it came in (see .closing in
  // site.css), then is hidden
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  var closing = null;
  function shut() {
    if (still.matches) {
      panel.hidden = true;
      return;
    }
    panel.classList.add('closing');
    closing = setTimeout(function () {
      closing = null;
      panel.classList.remove('closing');
      panel.hidden = true;
    }, 220);
  }

  function open(on) {
    clearTimeout(leaving); // a close still waiting from before doesn't count
    leaving = null;
    unpoint();
    var was = isOpen();
    clearTimeout(closing);
    closing = null;
    panel.classList.remove('closing');
    toggle.setAttribute('aria-expanded', on ? 'true' : 'false');
    pages.classList.toggle('away', on);
    if (on) settle();
    if (on) panel.hidden = false;
    else if (was) shut();
    else panel.hidden = true;
    if (!on && was) {
      if (showing >= 0 && !preview.classList.contains('inline')) {
        keep(showing);
        reveal();
      } else if (narrow.matches) {
        reveal(true);
      }
      preview.hidden = true;
      showing = -1;
      Array.prototype.forEach.call(titles.querySelectorAll('.index-title'), function (a) {
        a.classList.remove('previewing');
      });
    }
  }

  toggle.addEventListener('click', function () {
    open(!isOpen());
    // it opens on the work at the top right of the page, which it covers
    if (isOpen() && !narrow.matches) {
      var there = items[Math.min(items.length - 1, page * PER_PAGE + 1)];
      show(works.findIndex(function (work) { return work.li === there; }), true);
    }
  });
  // With a mouse, leaving the index goes back to the grid, after a moment's
  // grace in case the pointer only slipped off. "The index" is one region,
  // from the top of the Index button down to the bottom of the list, and
  // across to the preview when one is showing: the gaps between them are in
  // it too, so moving between them slowly never closes it.
  var leaving = null;
  function inside(x, y) {
    var top = toggle.getBoundingClientRect().top;
    var list = panel.getBoundingClientRect();
    var right = preview.hidden || preview.classList.contains('inline') ? list.right : preview.getBoundingClientRect().right;
    return x >= list.left && x <= right && y >= top && y <= list.bottom;
  }
  function watch(x, y) {
    if (tapping() || !isOpen()) return;
    if (inside(x, y)) {
      clearTimeout(leaving);
      leaving = null;
    } else if (leaving === null) {
      leaving = setTimeout(function () {
        leaving = null;
        if (isOpen()) open(false);
      }, 250);
    }
  }
  document.addEventListener('mousemove', function (e) {
    watch(e.clientX, e.clientY);
  }, { passive: true });
  // the pointer leaving the window altogether
  document.addEventListener('mouseout', function (e) {
    if (!e.relatedTarget) watch(-1, -1);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && isOpen()) {
      open(false);
      toggle.focus();
    }
  });
  toggle.hidden = false;

  // ---- the pages

  var at = pages.querySelector('.page-at');
  var turns = pages.querySelectorAll('.page-turn');
  var count = Math.max(1, Math.ceil(items.length / PER_PAGE));
  var page = 0;

  // each arrow, a solid triangle (set a point off the middle, so its weight
  // sits in the middle of the box), or a block arrow bent back on itself
  // where it goes round (drawn for →; the ← one is the same, mirrored in
  // site.css)
  var STRAIGHT = ['M11 .5 2 6l9 5.5z', 'M5 .5l9 5.5-9 5.5z'];
  var ROUND = 'M4 .5H14V9H7v2L2 7.75 7 4.5v2h4.5V3H4z';
  var LABELS = [['Previous page', 'Last page'], ['Next page', 'First page']];
  function arrows() {
    Array.prototype.forEach.call(turns, function (button, side) {
      var round = count > 1 && page === (side ? count - 1 : 0);
      button.disabled = count < 2;
      button.classList.toggle('round', round);
      button.querySelector('path').setAttribute('d', round ? ROUND : STRAIGHT[side]);
      button.setAttribute('aria-label', LABELS[side][round ? 1 : 0]);
    });
  }

  // `by`: a step, forwards (1) or back (-1), going round at the ends;
  // without it, straight to page `to`
  function turn(to, by) {
    var from = page;
    page = by ? (page + by + count) % count : Math.max(0, Math.min(count - 1, to));
    items.forEach(function (li, i) {
      li.hidden = Math.floor(i / PER_PAGE) !== page;
    });
    at.textContent = page + 1 + ' / ' + count;
    arrows();
    // the new page slides in from the side it was turned towards
    if (page !== from) {
      settle();
      list.classList.remove('turn-next', 'turn-prev');
      void list.offsetWidth; // so turning again straight away replays the slide
      list.classList.add((by || page - from) > 0 ? 'turn-next' : 'turn-prev');
      // then off again, so it can't stand in for the index's own fade-in
      clearTimeout(sliding);
      sliding = setTimeout(function () {
        list.classList.remove('turn-next', 'turn-prev');
      }, 400);
    }
  }
  var sliding = null;

  Array.prototype.forEach.call(turns, function (button) {
    button.addEventListener('click', function () {
      turn(null, +button.getAttribute('data-turn'));
    });
  });

  document.addEventListener('keydown', function (e) {
    if (count < 2 || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) return;
    // only once the works are the page, not while the reel is up
    var reel = document.querySelector('.intro');
    if (reel && reel.getBoundingClientRect().bottom > 1) return;
    // nor behind the index, which shows every work at once
    if (pages.classList.contains('away')) return;
    if (e.key === 'ArrowLeft') turn(null, -1);
    else if (e.key === 'ArrowRight') turn(null, 1);
  });

  // on a touch screen, a sideways swipe across the works turns the page:
  // to the left for the next, to the right for the one before. A swipe that
  // is more down than across is left to scroll the page.
  var startX = null;
  var startY = 0;
  var swiped = 0;
  shelf.addEventListener('touchstart', function (e) {
    startX = null;
    if (count < 2 || e.touches.length > 1 || pages.classList.contains('away')) return;
    startX = e.touches[0].clientX;
    startY = e.touches[0].clientY;
  }, { passive: true });
  shelf.addEventListener('touchend', function (e) {
    if (startX === null) return;
    var dx = e.changedTouches[0].clientX - startX;
    var dy = e.changedTouches[0].clientY - startY;
    startX = null;
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    swiped = Date.now();
    turn(null, dx < 0 ? 1 : -1);
  }, { passive: true });
  // a swipe that began on a work turns the page; it doesn't open the work
  shelf.addEventListener('click', function (e) {
    if (Date.now() - swiped < 500) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);

  // ---- arriving

  // The bar and the works fade up as the page arrives (.entering, set in the
  // page itself so it holds from the first paint; in site.css). Over once
  // the last of them is in, or as soon as a page is turned or the index
  // opened, so works shown again never replay it.
  var entering = document.querySelector('.home.entering');
  function settle() {
    if (entering) entering.classList.remove('entering');
  }
  setTimeout(settle, 1100);

  turn(0);
})();
