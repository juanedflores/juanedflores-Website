// Home page: a work's title too long for its line (each title gets one, at
// every width) slides along to show the rest, there and back, resting at
// each end. A title that fits stays still, and with reduced motion a long
// one is just cut short, as before. Each title is watched for its size, and
// measured again when the fonts arrive, so this follows page turns, rotation
// and the type changing.

(function () {
  var titles = document.querySelectorAll('.home .works .work-title');
  if (!titles.length || !window.ResizeObserver) return;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');

  var PACE = 30; // px a second
  var REST = 1.6; // seconds held at the two ends, together

  function fit(title) {
    var clip = title.firstElementChild;
    var text = clip.firstElementChild;
    var over = text.getBoundingClientRect().width - clip.clientWidth;
    if (over > 1 && !still.matches) {
      title.style.setProperty('--shift', -Math.ceil(over) + 'px');
      title.style.setProperty('--slide', (over / PACE + REST).toFixed(2) + 's');
      title.classList.add('marquee');
    } else {
      title.classList.remove('marquee');
    }
  }

  var watch = new ResizeObserver(function (entries) {
    entries.forEach(function (entry) {
      fit(entry.target);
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
    watch.observe(title);
  });
  still.addEventListener('change', function () {
    Array.prototype.forEach.call(titles, fit);
  });
  // and again when a font arrives: the words change width, but a box with a
  // set line height doesn't change size, so the watch above wouldn't know
  if (document.fonts) {
    document.fonts.addEventListener('loadingdone', function () {
      Array.prototype.forEach.call(titles, fit);
    });
  }
})();
