(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- tooltip ---------- */
  var tip = $('#tip');
  function showTip(html, x, y) {
    tip.innerHTML = html; tip.hidden = false;
    var w = tip.offsetWidth, h = tip.offsetHeight;
    var left = Math.min(Math.max(8, x + 14), window.innerWidth - w - 8);
    var top = y - h - 12; if (top < 8) top = y + 18;
    tip.style.left = left + 'px'; tip.style.top = top + 'px';
  }
  function hideTip() { tip.hidden = true; }
  function bindTip(el, html) {
    el.addEventListener('pointermove', function (e) { showTip(html(), e.clientX, e.clientY); });
    el.addEventListener('pointerleave', hideTip);
    el.addEventListener('focus', function () { var r = el.getBoundingClientRect(); showTip(html(), r.left + r.width / 2, r.top); });
    el.addEventListener('blur', hideTip);
  }
  window.addEventListener('scroll', hideTip, { passive: true });

  function segmented(root, attr, onChange) {
    root.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      $$('button', root).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      onChange(b.dataset[attr]);
    });
  }

  /* ---------- theme ---------- */
  var themeBtn = $('#themeBtn');
  function syncTheme() { themeBtn.setAttribute('aria-pressed', document.documentElement.dataset.theme === 'dark' ? 'true' : 'false'); }
  themeBtn.addEventListener('click', function () {
    var next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next; store.set('theme', next); syncTheme();
  });
  syncTheme();

  /* ---------- LiDAR dashboard (real aggregates, 2024 Searchmont corridor run) ---------- */
  var RATINGS = ['Low', 'Moderate', 'High', 'Extreme'], ICON = { Low: '●', Moderate: '▲', High: '◆', Extreme: '■' };
  var L = {
    n: 603,
    counts: { overall: [155, 168, 183, 97], z1: [172, 133, 182, 116], z2: [274, 199, 117, 13] },
    label: { overall: 'Overall rating', z1: 'Zone 1 rating, 1.5–10 m from the wall', z2: 'Zone 2 rating, 10–30 m from the wall' },
    hist: [72, 55, 54, 68, 66, 76, 75, 57, 44, 36],
    drivers: { z1: { c: [10.2, 29.2, 48.3, 63.3], l: [7.7, 15.2, 21.0, 31.2] }, z2: { c: [27.5, 44.6, 53.0, 65.1], l: [13.7, 20.5, 22.8, 29.8] } },
    flags: [['Branches over the roof', 220], ['Outbuilding within 10 m', 155], ['Steep slope, over 15°', 25]]
  };
  var pct = function (v) { return Math.round(v / L.n * 100); };
  function buildLidar() {
    $('#ratingBars').innerHTML = RATINGS.map(function (r) {
      return '<div class="hbar" tabindex="0" data-r="' + r + '"><span class="lab-t"><span class="ico" aria-hidden="true">' + ICON[r] + '</span>' + r + '</span><div class="track"><div class="fill r-' + r + '"></div></div><span class="val"></span></div>';
    }).join('');
    var max = Math.max.apply(null, L.hist);
    $('#hist').innerHTML = L.hist.map(function (v, i) {
      return '<div class="col" tabindex="0" data-i="' + i + '"><span>' + v + '</span><i data-h="' + (v / max * 82) + '"></i></div>';
    }).join('');
    $$('#hist .col').forEach(function (el) {
      var i = +el.dataset.i;
      bindTip(el, function () { return '<b>Score ' + i * 10 + ' to ' + (i * 10 + 10) + '</b><span>' + L.hist[i] + ' houses · ' + pct(L.hist[i]) + '% of 603</span>'; });
    });
    $('#driverBars').innerHTML = RATINGS.map(function (r) {
      return '<div class="grow" tabindex="0"><span class="lab-t">' + r + '</span><div class="pair">' +
        '<div class="line"><div class="track"><div class="fill c"></div></div><span class="v vc"></span></div>' +
        '<div class="line"><div class="track"><div class="fill l"></div></div><span class="v vl"></span></div></div></div>';
    }).join('');
    $('#flagMeters').innerHTML = L.flags.map(function (f) {
      return '<div class="meter"><div class="top"><span>' + f[0] + '</span><b>' + f[1] + ' · ' + pct(f[1]) + '%</b></div><div class="track"><div class="fill" data-w="' + (f[1] / L.n * 100) + '"></div></div></div>';
    }).join('');
    $('#lidarTable').innerHTML = '<table><thead><tr><th>Rating</th><th>Overall</th><th>Zone 1</th><th>Zone 2</th><th>Z1 canopy %</th><th>Z1 ladder %</th><th>Z2 canopy %</th><th>Z2 ladder %</th></tr></thead><tbody>' +
      RATINGS.map(function (r, i) {
        return '<tr><td>' + r + '</td><td>' + L.counts.overall[i] + '</td><td>' + L.counts.z1[i] + '</td><td>' + L.counts.z2[i] + '</td><td>' + L.drivers.z1.c[i] + '</td><td>' + L.drivers.z1.l[i] + '</td><td>' + L.drivers.z2.c[i] + '</td><td>' + L.drivers.z2.l[i] + '</td></tr>';
      }).join('') + '</tbody></table>';
  }
  var zone = 'overall', lidarShown = reduced;
  function updateLidar() {
    var cs = L.counts[zone], max = Math.max.apply(null, L.counts.z2);
    $('#ratingSub').textContent = L.label[zone] + ', 603 houses';
    $$('#ratingBars .hbar').forEach(function (el, i) {
      $('.fill', el).style.width = (lidarShown ? cs[i] / max * 100 : 0) + '%';
      $('.val', el).innerHTML = cs[i] + '<small>' + pct(cs[i]) + '%</small>';
      el.onpointermove = function (e) { showTip('<b>' + RATINGS[i] + '</b><span>' + cs[i] + ' houses · ' + pct(cs[i]) + '% · ' + L.label[zone] + '</span>', e.clientX, e.clientY); };
      el.onpointerleave = hideTip;
    });
    var hi = pct(cs[2] + cs[3]);
    $('#ratingNote').textContent = zone === 'overall'
      ? hi + '% of houses rate High or Extreme overall. Compare Zone 1 and Zone 2 to see where that comes from.'
      : zone === 'z1' ? hi + '% rate High or Extreme within 10 m of the wall. This is the ring an owner can change in a weekend.'
        : 'Only ' + hi + '% rate High or Extreme at 10 to 30 m. The hazard sits close to the house, not out in the bush.';
    var dz = zone === 'z2' ? 'z2' : 'z1', d = L.drivers[dz];
    $('#driverSub').textContent = 'Mean cover in ' + (dz === 'z1' ? 'Zone 1 (1.5–10 m)' : 'Zone 2 (10–30 m)') + ', by overall rating';
    $$('#driverBars .grow').forEach(function (el, i) {
      $('.fill.c', el).style.width = (lidarShown ? d.c[i] : 0) + '%'; $('.fill.l', el).style.width = (lidarShown ? d.l[i] : 0) + '%';
      $('.vc', el).textContent = d.c[i].toFixed(1) + '%'; $('.vl', el).textContent = d.l[i].toFixed(1) + '%';
      el.onpointermove = function (e) { showTip('<b>' + RATINGS[i] + ' houses</b><span>Canopy cover ' + d.c[i] + '%<br>Ladder fuel ' + d.l[i] + '%</span>', e.clientX, e.clientY); };
      el.onpointerleave = hideTip;
    });
    $$('#hist .col i').forEach(function (el) { el.style.height = (lidarShown ? el.dataset.h : 0) + '%'; });
    $$('#flagMeters .fill').forEach(function (el) { el.style.width = (lidarShown ? el.dataset.w : 0) + '%'; });
  }
  buildLidar(); updateLidar();
  segmented($('#zoneSeg'), 'zone', function (v) { zone = v; updateLidar(); });

  /* ---------- water atlas steps ---------- */
  var STEPS = [
    ['What water do we have?', 'Inventory what exists', 'Mapped 20 water locations and the fire hall, keeping the one existing hydrant separate from drafting sites on lakes and rivers.'],
    ['Can a tanker get there?', 'Map real access', 'Combined Ontario Road Network data with hand-traced access routes that the official data misses. Roads nobody has reviewed yet are flagged, not assumed.'],
    ['How long does water take to arrive?', 'Estimate travel time', 'Modelled drive times with stated speeds (40 km/h paved, 25 km/h unpaved, capped at posted limits) plus turnout delay, colour-coded by minutes to arrival.'],
    ['Where could new storage go?', 'Plan future supply', 'Explored sites for roughly 2,000-gallon underground cisterns with tanker drafting connections. Proposed storage never counts as available water.'],
    ['Which buildings are furthest from water?', 'Find the gaps', 'Routed every building footprint along the road network to the hydrant, then grouped buildings within 500 m into clusters that could share a cistern. Results export to CSV, JSON and GeoJSON.']
  ];
  var stepBtns = $$('#steps button'), stepPanel = $('#stepPanel');
  function setStep(i, focus) {
    stepBtns.forEach(function (b, n) {
      var on = n === i; b.classList.toggle('is-on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1;
      if (on && focus) b.focus();
    });
    stepPanel.setAttribute('aria-labelledby', 'step-' + i);
    stepPanel.innerHTML = '<p class="step-q">' + STEPS[i][0] + '</p><h4>' + STEPS[i][1] + '</h4><p>' + STEPS[i][2] + '</p>';
  }
  $('#steps').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) setStep(+b.dataset.step); });
  $('#steps').addEventListener('keydown', function (e) {
    var i = stepBtns.indexOf(document.activeElement); if (i < 0) return;
    var n = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? stepBtns.length - 1 : null;
    if (n === null) return;
    e.preventDefault(); setStep((n + stepBtns.length) % stepBtns.length, true);
  });
  setStep(0);

  /* ---------- contact (mailto only; nothing is sent from the page) ---------- */
  var mailLink = $('#mailLink'), mailTo = mailLink ? mailLink.getAttribute('href').replace(/^mailto:/, '') : '';
  $('#contactForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target, wants = $$('input[name=want]:checked', f).map(function (i) { return i.value; });
    var body = 'Name: ' + f.name.value + '\nOrganization or community: ' + (f.org.value || 'n/a') + '\nWriting for: ' + f.who.value +
      '\nInterested in: ' + (wants.join(', ') || 'n/a') + '\n\n' + f.msg.value;
    window.location.href = 'mailto:' + mailTo + '?subject=' + encodeURIComponent('Community Fire Analysis enquiry from ' + f.name.value) + '&body=' + encodeURIComponent(body);
  });

  /* ---------- scroll: nav highlight, count-up, chart reveal ---------- */
  var links = $$('.nav a'), nav = $('.nav');
  var spy = new IntersectionObserver(function (es) {
    es.forEach(function (en) {
      if (!en.isIntersecting) return;
      if (en.target.id === 'top' && nav.scrollLeft) nav.scrollTo({ left: 0, behavior: reduced ? 'auto' : 'smooth' });
      links.forEach(function (a) {
        var on = a.getAttribute('href') === '#' + en.target.id; a.classList.toggle('is-active', on);
        if (on && nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: a.offsetLeft - nav.offsetLeft - 16, behavior: reduced ? 'auto' : 'smooth' });
      });
    });
  }, { rootMargin: '-35% 0px -60% 0px' });
  $$('main section[id]').forEach(function (s) { spy.observe(s); });

  var once = new IntersectionObserver(function (es) {
    es.forEach(function (en) {
      if (!en.isIntersecting) return; once.unobserve(en.target);
      if (en.target.id === 'ratingBars') { lidarShown = true; updateLidar(); return; }
      var el = en.target, end = +el.dataset.count; if (reduced) return;
      var t0 = performance.now(); setTimeout(function () { el.textContent = end; }, 1300);
      (function tick(t) { var p = Math.min(1, (t - t0) / 900); el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))); if (p < 1 && t - t0 < 1250) requestAnimationFrame(tick); })(t0);
    });
  }, { threshold: 0.3 });
  $$('[data-count]').forEach(function (el) { once.observe(el); });
  once.observe($('#ratingBars'));

  /* ---------- FireSmart explainer: loop while on screen, with a pause control ---------- */
  var fs = $('#fsBanner'), fsBtn = $('#fsToggle');
  if (fs && fsBtn && !reduced) {
    fsBtn.hidden = false;
    fs.addEventListener('animationend', function (e) {
      if (e.animationName !== 'fsClock') return;
      fs.classList.remove('run'); void fs.offsetWidth; fs.classList.add('run');
    });
    new IntersectionObserver(function (es) {
      es.forEach(function (en) { fs.classList.toggle('off', !en.isIntersecting); if (en.isIntersecting) fs.classList.add('run'); });
    }, { threshold: 0.15 }).observe(fs);
    fsBtn.addEventListener('click', function () {
      var p = fs.classList.toggle('paused');
      fsBtn.setAttribute('aria-pressed', p ? 'true' : 'false'); fsBtn.textContent = p ? 'Play' : 'Pause';
    });
  }

  /* ---------- value at stake: count up and build the bar once, when scrolled to ---------- */
  var fsT = $('#fsTotal'), fsN = $('#fsTotalNum');
  if (fsT && fsN && !reduced) {
    new IntersectionObserver(function (es, ob) {
      es.forEach(function (en) {
        if (!en.isIntersecting) return; ob.disconnect(); fsT.classList.add('in');
        var end = +fsN.textContent, t0 = performance.now();
        setTimeout(function () { fsN.textContent = end.toFixed(1); }, 1700);
        (function tick(t) { var p = Math.min(1, (t - t0) / 1400); fsN.textContent = (end * (1 - Math.pow(1 - p, 3))).toFixed(1); if (p < 1 && t - t0 < 1650) requestAnimationFrame(tick); })(t0);
      });
    }, { threshold: 0.4 }).observe(fsT);
  }
  if (fsT) {
    var FSG = [
      ['Homes and cottages', '$36.4M · 365 properties · 73% of assessed value'],
      ['Vacant land', '$9.6M · 313 parcels · 19% of assessed value'],
      ['Ski resort', '$2.9M · 3 parcels · 6% of assessed value'],
      ['Commercial, community and other', '$1.0M · 30 properties · 2% of assessed value']
    ];
    var fsSegs = $$('.fs-total-bar i', fsT), fsParts = $$('.fs-part', fsT);
    var fsHot = function (g) {
      fsT.classList.toggle('has-hot', g >= 0);
      fsSegs.forEach(function (el, i) { el.classList.toggle('hot', i === g); });
      fsParts.forEach(function (el, i) { el.classList.toggle('hot', i === g); });
    };
    [fsSegs, fsParts].forEach(function (list) {
      list.forEach(function (el, g) {
        el.onpointermove = function (e) { fsHot(g); showTip('<b>' + FSG[g][0] + '</b><span>' + FSG[g][1] + '</span>', e.clientX, e.clientY); };
        el.onpointerleave = function () { fsHot(-1); hideTip(); };
      });
    });
  }

  /* ---------- fire-weather crossover charts: figures from the published crossover story ---------- */
  // station, crossover days per 10 full seasons, seasons, crossover days, distance, elevation (m), setting, by the lakes?
  var XS = [
    ['Elliot Lake A', 11.7, 6, 7, '124 km ESE', 331, 'Inland airport', false],
    ['Chapleau A', 10.1, 52, 47, '131 km NE', 447, 'Inland airport', false],
    ['Montreal River', 6.9, 4, 2, '68 km N', 535, 'Highland near the Lake Superior shore', true],
    ['Lake Superior PP', 6.9, 13, 9, '121 km NNW', 401, 'Lake Superior Provincial Park', true],
    ['Wawa A', 3.4, 48, 16, '145 km N', 288, 'Airport a few km from Lake Superior', true],
    ['Sault Ste. Marie A', 1.3, 65, 8, '44 km SW', 192, 'Airport beside the St. Marys River', true]
  ];
  var XM = [['Apr', 'April', 9], ['May', 'May', 51], ['Jun', 'June', 27], ['Jul', 'July', 2], ['Aug', 'August', 0], ['Sep', 'September', 0], ['Oct', 'October', 0]];
  var XD = [['1960s', 2.3, 8], ['1970s', 2.0, 10], ['1980s', 3.1, 10], ['1990s', 1.1, 10], ['2000s', 1.8, 10], ['2010s', 2.2, 10], ['2020s', 4.0, 7]];
  var xStations = $('#xovStations'), xMonths = $('#xovMonths'), xDecades = $('#xovDecades');
  function colChart(root, rows, val, fmt, label, dim, tipHtml) {
    var max = Math.max.apply(null, rows.map(val));
    root.innerHTML = '<div class="cols-plot">' + rows.map(function (r, i) {
      return '<div class="col' + (dim(r) ? ' dim' : '') + '" tabindex="0" data-i="' + i + '"><span>' + fmt(val(r)) + '</span><i data-h="' + (val(r) / max * 84) + '"></i></div>';
    }).join('') + '</div><div class="cols-axis" aria-hidden="true">' + rows.map(function (r) { return '<span>' + label(r) + '</span>'; }).join('') + '</div>';
    $$('.col', root).forEach(function (el) { bindTip(el, function () { return tipHtml(rows[+el.dataset.i]); }); });
  }
  if (xStations && xMonths && xDecades) {
    xStations.innerHTML = XS.map(function (r, i) {
      return '<div class="hbar' + (r[7] ? ' lake' : '') + (r[2] < 15 ? ' thin' : '') + (i === XS.length - 1 ? ' near' : '') + '" tabindex="0" data-i="' + i + '"><span class="lab-t">' + r[0] +
        '</span><div class="track"><div class="fill" data-w="' + (r[1] / 12 * 100) + '"></div></div><span class="val">' + r[1].toFixed(1) + '<small>' + r[2] + ' seasons</small></span></div>';
    }).join('');
    $$('.hbar', xStations).forEach(function (el) {
      var r = XS[+el.dataset.i];
      bindTip(el, function () {
        return '<b>' + r[0] + '</b><span>' + r[1].toFixed(1) + ' crossover days per 10 seasons</span><span>' + r[3] + ' crossover days in ' + r[2] + ' seasons</span><span>' + r[6] + ' · ' + r[4] + ' of Searchmont · ' + r[5] + ' m</span>';
      });
    });
    colChart(xMonths, XM, function (r) { return r[2]; }, String, function (r) { return r[0]; }, function (r) { return ['Apr', 'May', 'Jun'].indexOf(r[0]) < 0; },
      function (r) { return '<b>' + r[1] + '</b><span>' + r[2] + ' crossover day' + (r[2] === 1 ? '' : 's') + ' at the six stations, 1962–2026</span>'; });
    colChart(xDecades, XD, function (r) { return r[1]; }, function (v) { return v.toFixed(1); }, function (r) { return r[0]; }, function (r) { return r[0] !== '2020s'; },
      function (r) { return '<b>' + (r[0] === '2020s' ? '2020 to 2026' : r[0]) + '</b><span>' + r[1].toFixed(1) + ' near-crossover days per season at Sault Ste. Marie A</span><span>' + r[2] + ' seasons</span>'; });
    // Each chart grows when it scrolls into view, so a visitor who lands mid-section still sees them drawn.
    var xShow = function (root) {
      $$('.fill', root).forEach(function (el) { el.style.width = el.dataset.w + '%'; });
      $$('.col i', root).forEach(function (el) { el.style.height = el.dataset.h + '%'; });
    };
    var xRoots = [xStations, xMonths, xDecades, $('#xovFfmc').closest('.ffmc')];
    if (reduced) xRoots.forEach(xShow);
    else {
      var xo = new IntersectionObserver(function (es) {
        es.forEach(function (en) { if (en.isIntersecting) { xo.unobserve(en.target); xShow(en.target); } });
      }, { threshold: 0.2 });
      xRoots.forEach(function (el) { xo.observe(el); });
    }
  }

  /* ---------- motion: scroll reveal and cursor glow ---------- */
  if (!reduced) {
    var rv = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); rv.unobserve(en.target); } });
    }, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });
    // The explainer card runs its own animation clock, so it is left out of the reveal.
    $$('main section:not(.hero) .sec-head, main section:not(.hero) .card:not(.fs-banner), .panel, .process li, .principles > div, .who').forEach(function (el) {
      var sibs = Array.prototype.filter.call(el.parentNode.children, function (c) { return c.matches('.card, .panel, li, .principles > div'); });
      el.style.setProperty('--d', (Math.max(0, sibs.indexOf(el)) % 6) * 0.07 + 's');
      el.classList.add('rv'); rv.observe(el);
    });
    document.addEventListener('pointermove', function (e) {
      var t = e.target.closest && e.target.closest('.tile, .panel, .svc, .tipcard, .fs-total'); if (!t) return;
      var r = t.getBoundingClientRect();
      t.style.setProperty('--mx', (e.clientX - r.left) + 'px'); t.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }, { passive: true });
  }
})();
