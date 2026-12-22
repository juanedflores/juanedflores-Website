// Home page: a work's title too long for its line (each title gets one, at
// every width) slides along to show the rest, there and back, resting at
// each end. A title that fits stays still, and with reduced motion a long
// one is just cut short, as before. Each title is watched for its size, and
// its words too while they slide, so this follows page turns, rotation and
// the type arriving.
//
// Nothing slides until the titles' type is in, so a title sets off the
// distance its own type needs rather than the stand-in's; words that change
// size anyway start their slide afresh, measured again, rather than jumping
// mid-slide.

(function () {
  var titles = document.querySelectorAll('.home .works .work-title');
  if (!titles.length || !window.ResizeObserver) return;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');

  var PACE = 30; // px a second
  var REST = 1.6; // seconds held at the two ends, together
  var WAIT = 3000; // ms to wait for the type before going without it

  var widths = new WeakMap(); // the words' width while they slide

  function fit(title) {
    var clip = title.firstElementChild;
    var text = clip.firstElementChild;
    var over = text.getBoundingClientRect().width - clip.clientWidth;
    var sliding = title.classList.contains('marquee');
    if (over > 1 && !still.matches) {
      title.style.setProperty('--shift', -Math.ceil(over) + 'px');
      title.style.setProperty('--slide', (over / PACE + REST).toFixed(2) + 's');
      if (!sliding) {
        title.classList.add('marquee');
        // and its words while they slide, in a box of their own: the title's
        // box (of a set line height) doesn't change size when they do
        watch.observe(text);
      }
    } else if (sliding) {
      stop(title);
    }
  }

  function stop(title) {
    var text = title.firstElementChild.firstElementChild;
    title.classList.remove('marquee');
    watch.unobserve(text);
    widths.delete(text);
  }

  // words that changed size while sliding: stopped for a frame, and set
  // sliding again from the start, measured anew
  function afresh(title) {
    stop(title);
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        fit(title);
      });
    });
  }

  var watch = new ResizeObserver(function (entries) {
    entries.forEach(function (entry) {
      var box = entry.target;
      if (!box.classList.contains('title-text')) return fit(box);
      var width = entry.contentRect.width;
      var was = widths.get(box);
      widths.set(box, width);
      // the first report, as they start sliding, is only their size
      if (was !== undefined && Math.abs(width - was) > 0.5) afresh(box.closest('.work-title'));
    });
  });

  Array.prototype.forEach.call(titles, function (title) {
    // the words in a span of their own, to be measured and moved, inside one
    // that cuts them off, beside the title's mark rather than over it
    var text = document.createElement('span');
    text.className = 'title-text';
    while (title.firstChild) text.appendChild(title.firstChild);
    var clip = document.createElement('span');
    clip.className = 'title-clip';
    clip.appendChild(text);
    title.appendChild(clip);
  });

  // watched, and so measured and set sliding, once their type is in (or
  // has had its chance to come)
  var started = false;
  function start() {
    if (started) return;
    started = true;
    Array.prototype.forEach.call(titles, function (title) {
      watch.observe(title);
    });
  }
  if (document.fonts && document.fonts.load) {
    document.fonts.load('1em ' + getComputedStyle(titles[0]).fontFamily).then(start, start);
    setTimeout(start, WAIT);
  } else {
    start();
  }

  still.addEventListener('change', function () {
    Array.prototype.forEach.call(titles, fit);
  });
})();
