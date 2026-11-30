/* ==========================================================================
   IJA Miami — site behaviour
   Prayer times (Jafari, via PrayTimes.js) and the live "Today" widget,
   navigation, events and calendar, email-draft forms, mailing-list signup,
   giving progress, and scroll motion.
   All dates and times are worked out in Miami time, wherever the visitor is.
   ========================================================================== */
(function () {
  'use strict';

  var CFG = window.IJA_CONFIG || {};
  var EV = window.IJA_EVENTS || { WEEKLY: [], DATED_EVENTS: [] };
  var ROOT = (document.querySelector('script[src$="js/main.js"]') || { getAttribute: function () { return './js/main.js'; } })
    .getAttribute('src').replace('js/main.js', '');
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var MON = MONTHS.map(function (m) { return m.slice(0, 3); });
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var DAY3 = DAYS.map(function (d) { return d.slice(0, 3); });

  function $(sel, el) { return (el || document).querySelector(sel); }
  function $$(sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); }
  function pad(n) { return String(n).padStart(2, '0'); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* ---------- Miami time ---------- */
  function miamiParts(date) {
    var out = {};
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/New_York', hourCycle: 'h23',
      year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric'
    }).formatToParts(date || new Date()).forEach(function (p) { if (p.type !== 'literal') out[p.type] = Number(p.value); });
    out.minutes = out.hour * 60 + out.minute;
    out.iso = iso(out.year, out.month, out.day);
    return out;
  }
  function iso(y, m, d) { return y + '-' + pad(m) + '-' + pad(d); }
  /* A calendar day held as UTC noon, so date arithmetic never crosses a DST edge. */
  function dayFromIso(s) { var p = s.split('-').map(Number); return new Date(Date.UTC(p[0], p[1] - 1, p[2], 12)); }
  function isoOf(day) { return iso(day.getUTCFullYear(), day.getUTCMonth() + 1, day.getUTCDate()); }
  function addDays(day, n) { return new Date(day.getTime() + n * 86400000); }
  function utcOffsetFor(day) {
    var parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', timeZoneName: 'shortOffset' }).formatToParts(day);
    for (var i = 0; i < parts.length; i++) {
      if (parts[i].type === 'timeZoneName') { var m = parts[i].value.match(/GMT([+-]\d+)/); if (m) return Number(m[1]); }
    }
    return -5;
  }
  function longDate(day) {
    return DAYS[day.getUTCDay()] + ', ' + MONTHS[day.getUTCMonth()] + ' ' + day.getUTCDate() + ', ' + day.getUTCFullYear();
  }
  function hijriParts(day) {
    try {
      var shifted = addDays(day, Number(CFG.HIJRI_ADJUST) || 0), out = {};
      new Intl.DateTimeFormat('en-US-u-ca-islamic-nu-latn', { timeZone: 'UTC', day: 'numeric', month: 'numeric', year: 'numeric' })
        .formatToParts(shifted).forEach(function (p) { if (p.type !== 'literal') out[p.type] = parseInt(p.value, 10); });
      if (!(out.day >= 1 && out.month >= 1 && out.month <= 12)) return null;
      out.monthName = (EV.HIJRI_MONTHS || [])[out.month - 1] || '';
      return out;
    } catch (e) { return null; }
  }
  function hijri(day) {
    var h = hijriParts(day);
    return h ? h.day + ' ' + h.monthName + ' ' + h.year + ' AH' : '';
  }

  /* ---------- Prayer times ---------- */
  /* Per the community's guidance we show only the times that matter. */
  var SHOWN = ['imsak', 'fajr', 'sunrise', 'dhuhr', 'sunset', 'maghrib'];
  var LABEL = { imsak: 'Imsak', fajr: 'Fajr', sunrise: 'Sunrise', dhuhr: 'Zohr', sunset: 'Sunset', maghrib: 'Maghrib' };
  var PRAYERS = ['fajr', 'dhuhr', 'maghrib'];

  function timesFor(day) {
    if (typeof PrayTimes === 'undefined') return null;
    var pt = new PrayTimes('Jafari');
    if (CFG.PRAYER_METHOD) pt.adjust(CFG.PRAYER_METHOD);
    /* dst is passed as 0 because the offset already includes daylight saving. */
    return pt.getTimes([day.getUTCFullYear(), day.getUTCMonth() + 1, day.getUTCDate()], [CFG.LAT, CFG.LNG], utcOffsetFor(day), 0, '24h');
  }
  function toMinutes(t) { var p = String(t).split(':'); return p.length < 2 ? -1 : Number(p[0]) * 60 + Number(p[1]); }
  function fmt(t) {
    var p = String(t).split(':'); if (p.length < 2) return '–';
    var h = Number(p[0]);
    return ((h % 12) || 12) + ':' + p[1] + ' ' + (h >= 12 ? 'PM' : 'AM');
  }
  /* The next prayer. After Maghrib it wraps to tomorrow's Fajr, with tomorrow's date. */
  function nextPrayer() {
    var now = miamiParts();
    var today = dayFromIso(now.iso);
    var t = timesFor(today);
    if (!t) return null;
    for (var i = 0; i < PRAYERS.length; i++) {
      if (toMinutes(t[PRAYERS[i]]) > now.minutes) return { key: PRAYERS[i], time: t[PRAYERS[i]], day: today, tomorrow: false, times: t };
    }
    var tom = addDays(today, 1);
    return { key: 'fajr', time: timesFor(tom).fajr, day: tom, tomorrow: true, times: t };
  }
  function timesHtml(t, nextKey) {
    return '<dl class="times">' + SHOWN.map(function (k) {
      var parts = fmt(t[k]).split(' ');
      return '<div' + (k === nextKey ? ' class="is-next"' : '') + '><dt>' + LABEL[k] + (k === nextKey ? '<span class="times__tag">Next</span>' : '') + '</dt><dd>' + parts[0] + ' <small>' + (parts[1] || '') + '</small></dd></div>';
    }).join('') + '</dl>';
  }
  function nextSentence(n) {
    return LABEL[n.key] + ' at ' + fmt(n.time) + (n.tomorrow ? ' tomorrow (' + DAY3[n.day.getUTCDay()] + ', ' + MON[n.day.getUTCMonth()] + ' ' + n.day.getUTCDate() + ')' : '');
  }
  function untilText(n) {
    var now = miamiParts().minutes, at = toMinutes(n.time);
    var m = Math.max(0, n.tomorrow ? 1440 - now + at : at - now), h = Math.floor(m / 60), r = m % 60;
    if (m < 1) return 'now';
    return ('in ' + (h ? h + ' h ' : '') + (r || !h ? r + ' min' : '')).trim();
  }

  /* The sun's path through the day. The curve rises above the horizon line
     between sunrise and sunset and dips below it at night; the dot is "now". */
  function skyY(m, rise, set) {
    if (m >= rise && m <= set) return 84 - 50 * Math.sin(Math.PI * (m - rise) / (set - rise));
    var nightLen = 1440 - set + rise, u = (m > set ? m - set : m + 1440 - set) / nightLen;
    return 84 + 22 * Math.sin(Math.PI * u);
  }
  function skyPath(from, to, rise, set) {
    var d = '';
    for (var m = from; m <= to; m += 6) d += (d ? ' L' : 'M') + (m / 1440 * 400).toFixed(1) + ',' + skyY(m, rise, set).toFixed(1);
    return d + ' L' + (to / 1440 * 400).toFixed(1) + ',' + skyY(to, rise, set).toFixed(1);
  }
  function renderSky(svg, t, now) {
    var rise = toMinutes(t.sunrise), set = toMinutes(t.sunset), day = now >= rise && now <= set;
    var xr = rise / 1440 * 400, xs = set / 1440 * 400, x = now / 1440 * 400, y = skyY(now, rise, set);
    var dayPath = skyPath(rise, set, rise, set);
    /* Colours come from the stylesheet (classes below) so the chart follows the theme. */
    svg.innerHTML =
      '<defs><linearGradient id="sky-day" gradientUnits="userSpaceOnUse" x1="' + xr.toFixed(1) + '" x2="' + xs.toFixed(1) + '" y1="0" y2="0">' +
      '<stop class="sky__edge" offset="0"/><stop class="sky__mid" offset=".5"/><stop class="sky__edge" offset="1"/></linearGradient>' +
      '<linearGradient id="sky-fill" x1="0" x2="0" y1="0" y2="1"><stop class="sky__fill-top" offset="0"/><stop class="sky__fill-end" offset="1"/></linearGradient>' +
      '<radialGradient id="sky-glow"><stop class="sky__glow-in" offset="0"/><stop class="sky__glow-out" offset="1"/></radialGradient></defs>' +
      '<path d="' + dayPath + ' Z" fill="url(#sky-fill)"/>' +
      '<path class="sky__night" d="' + skyPath(0, rise, rise, set) + '"/>' +
      '<path class="sky__night" d="' + skyPath(set, 1440, rise, set) + '"/>' +
      '<path class="sky__day" stroke="url(#sky-day)" d="' + dayPath + '"/>' +
      '<line class="sky__horizon" x1="0" y1="84" x2="400" y2="84"/>' +
      (day ? '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="24" fill="url(#sky-glow)"/>' : '') +
      '<circle class="sky__dot sky__dot--' + (day ? 'day' : 'night') + '" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (day ? 7.5 : 6) + '"/>' +
      '<text class="sky__label" x="' + Math.max(44, xr).toFixed(1) + '" y="121" text-anchor="middle">Sunrise ' + fmt(t.sunrise).replace(' AM', '') + '</text>' +
      '<text class="sky__label" x="' + Math.min(356, xs).toFixed(1) + '" y="121" text-anchor="middle">Sunset ' + fmt(t.sunset).replace(' PM', '') + '</text>';
    svg.setAttribute('aria-label', 'The sun’s path today, ' + (day ? 'daytime' : 'night') + '. Sunrise ' + fmt(t.sunrise) + ', sunset ' + fmt(t.sunset) + '.');
  }

  function renderPrayerBits() {
    var n = nextPrayer();
    if (!n) return;
    var nowParts = miamiParts(), today = dayFromIso(nowParts.iso);

    $$('[data-next-prayer-short]').forEach(function (el) { el.textContent = LABEL[n.key] + ' ' + fmt(n.time) + (n.tomorrow ? ' tomorrow' : ''); });

    var card = $('[data-today-card]');
    if (card) {
      var parts = fmt(n.time).split(' ');
      $('[data-today-date]', card).textContent = DAYS[today.getUTCDay()] + ', ' + MONTHS[today.getUTCMonth()] + ' ' + today.getUTCDate();
      $('[data-today-hijri]', card).textContent = hijri(today);
      renderSky($('[data-today-sky]', card), n.times, nowParts.minutes);
      $('[data-today-next]', card).innerHTML = '<div><small>Next prayer' + (n.tomorrow ? ' · tomorrow' : '') + '</small><strong>' + LABEL[n.key] + ' ' + parts[0] + '<span>' + parts[1] + '</span></strong></div><em>' + esc(untilText(n)) + '</em>';
      $('[data-today-times]', card).innerHTML = timesHtml(n.times, n.tomorrow ? null : n.key);
      var list = itemsOn(today);
      $('[data-today-on]', card).innerHTML = list.length
        ? list.map(function (it) { return '<li><strong>' + esc(it.title) + '</strong> <span>' + esc(it.time) + '</span></li>'; }).join('')
        : '<li><span>No program is scheduled today. Daily prayers continue as usual.</span></li>';
    }

    var banner = $('#next-prayer');
    if (banner) banner.innerHTML = 'Next prayer: <strong>' + esc(nextSentence(n)) + '</strong>, ' + esc(untilText(n)) + '.';
  }

  /* Prayer timings page: selected day + month table */
  function initPrayerPage() {
    var body = $('#ptable-body');
    if (!body) return;
    var now = miamiParts();
    var todayIso = now.iso;
    var view = { y: now.year, m: now.month };
    var strip = $('#weekstrip'), dayTitle = $('#day-title'), dayTimes = $('#day-times'), title = $('#month-title');

    function showDay(isoStr, announce) {
      var day = dayFromIso(isoStr);
      var n = nextPrayer();
      var isToday = isoStr === todayIso;
      dayTitle.textContent = (isToday ? 'Today, ' : '') + longDate(day);
      $('#day-hijri').textContent = hijri(day);
      dayTimes.innerHTML = timesHtml(timesFor(day), isToday && n && !n.tomorrow ? n.key : null);
      $$('button', strip).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.iso === isoStr)); });
      if (announce) $('#day-live').textContent = 'Showing prayer times for ' + longDate(day);
    }
    function renderStrip() {
      var start = dayFromIso(todayIso), html = '';
      for (var i = 0; i < 7; i++) {
        var d = addDays(start, i);
        html += '<button type="button" data-iso="' + isoOf(d) + '" aria-pressed="false"><span>' + (i === 0 ? 'Today' : DAY3[d.getUTCDay()]) + '</span><b>' + d.getUTCDate() + '</b><span>' + MON[d.getUTCMonth()] + '</span></button>';
      }
      strip.innerHTML = html;
      strip.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) showDay(b.dataset.iso, true); });
    }
    function renderMonth() {
      title.textContent = MONTHS[view.m - 1] + ' ' + view.y;
      var days = new Date(Date.UTC(view.y, view.m, 0)).getUTCDate(), html = '';
      for (var d = 1; d <= days; d++) {
        var day = new Date(Date.UTC(view.y, view.m - 1, d, 12)), t = timesFor(day), isoStr = isoOf(day);
        var cls = isoStr === todayIso ? 'is-today' : (day.getUTCDay() === 5 ? 'is-fri' : '');
        html += '<tr' + (cls ? ' class="' + cls + '"' : '') + (isoStr === todayIso ? ' id="today-row"' : '') + '><th scope="row">' + DAY3[day.getUTCDay()] + ' ' + d + (isoStr === todayIso ? '<span class="sr-only"> (today)</span>' : '') + '</th>' +
          SHOWN.map(function (k) { return '<td>' + fmt(t[k]) + '</td>'; }).join('') + '</tr>';
      }
      body.innerHTML = html;
    }
    function step(n) {
      view.m += n;
      if (view.m < 1) { view.m = 12; view.y--; } else if (view.m > 12) { view.m = 1; view.y++; }
      renderMonth();
      $('#day-live').textContent = 'Showing ' + MONTHS[view.m - 1] + ' ' + view.y;
    }
    $('#prev-month').addEventListener('click', function () { step(-1); });
    $('#next-month').addEventListener('click', function () { step(1); });
    $('#jump-today').addEventListener('click', function () {
      view = { y: now.year, m: now.month };
      renderMonth();
      showDay(todayIso, false);
      var row = $('#today-row');
      if (row) { row.scrollIntoView({ block: 'center' }); row.setAttribute('tabindex', '-1'); row.focus({ preventScroll: true }); }
    });
    $('#print-month').addEventListener('click', function () { window.print(); });

    renderStrip(); renderMonth(); showDay(todayIso, false);
  }

  /* ---------- Events ---------- */
  function effectiveEnd(ev) { return ev.endDate || ev.date; }
  function upcomingEvents(todayIso) {
    return EV.DATED_EVENTS.filter(function (e) { return effectiveEnd(e) >= todayIso; }).sort(function (a, b) { return a.date.localeCompare(b.date); });
  }
  function pastEvents(todayIso) {
    return EV.DATED_EVENTS.filter(function (e) { return effectiveEnd(e) < todayIso; }).sort(function (a, b) { return b.date.localeCompare(a.date); });
  }
  function registrationOpen(ev, todayIso) { return !ev.registrationDeadline || ev.registrationDeadline >= todayIso; }

  /* Everything happening on one day: dated events first, then weekly programs
     (skipped when a dated event is that week's instance of the same program). */
  function itemsOn(day, withObservances) {
    var isoStr = isoOf(day), out = [], covered = {};
    EV.DATED_EVENTS.forEach(function (e) {
      if (e.date <= isoStr && effectiveEnd(e) >= isoStr) {
        var cat = e.type === 'wiladat' || e.type === 'shahadat' ? e.type : (e.weekly ? 'weekly' : 'community');
        out.push({ title: e.title, time: e.timeLabel || '', special: !e.weekly, ev: e, cat: cat });
        if (e.weekly) covered[e.weekly] = true;
      }
    });
    EV.WEEKLY.forEach(function (w) {
      if (w.day === day.getUTCDay() && !covered[w.key]) out.push({ title: w.title, time: w.time, special: false, weekly: w, cat: 'weekly' });
    });
    if (withObservances && EV.OBSERVANCES) {
      var h = hijriParts(day), occ = h && EV.OBSERVANCES[h.month + '-' + h.day];
      if (occ) out.push({ title: occ.title, time: '', special: true, observance: occ, cat: occ.type === 'wiladat' || occ.type === 'shahadat' ? occ.type : 'community' });
    }
    return out;
  }
  function gcalUrl(ev) {
    var d = ev.date.replace(/-/g, ''), dates;
    if (ev.allDay || ev.endDate) dates = d + '/' + isoOf(addDays(dayFromIso(effectiveEnd(ev)), 1)).replace(/-/g, '');
    else dates = d + 'T' + (ev.startTime || '19:30').replace(':', '') + '00/' + d + 'T' + (ev.endTime || '21:30').replace(':', '') + '00';
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(ev.title + ' — IJA Miami') + '&dates=' + dates +
      '&ctz=America/New_York&details=' + encodeURIComponent(ev.desc || ev.summary || '') + '&location=' + encodeURIComponent(EV.LOCATION_FULL);
  }

  function eventMeta(ev) {
    var parts = [];
    if (ev.timeLabel) parts.push(ev.timeLabel);
    if (ev.hijriLabel) parts.push(ev.hijriLabel);
    if (ev.sponsor === 'Available') parts.push('Sponsorship open');
    else if (ev.sponsor) parts.push('Sponsor: ' + ev.sponsor);
    return parts.join(' · ');
  }
  function eventHtml(ev, opts) {
    var d = dayFromIso(ev.date), todayIso = miamiParts().iso, actions = '', range = !!ev.displayDay;
    if (!opts.past) {
      if (ev.flyer) {
        actions += '<button type="button" class="event__flyer" data-flyer="' + esc(ev.id) + '"><img src="' + esc(ROOT + ev.flyer.src) + '" alt="" width="34" height="34" loading="lazy">View flyer</button>';
      }
      if (ev.links && registrationOpen(ev, todayIso)) {
        ev.links.forEach(function (l) {
          actions += '<a class="btn btn--primary btn--sm" href="' + esc(l.href) + '" target="_blank" rel="noopener">' + esc(l.label) + '<span class="sr-only"> (opens in a new tab)</span></a>';
        });
      }
      if (!(opts.compact && ev.flyer)) actions += '<button type="button" class="btn btn--ghost btn--sm" data-ics="' + esc(ev.id) + '">Add to calendar</button>';
    }
    var note = '';
    if (ev.registrationDeadline) {
      note = '<p class="small"><strong>' + esc(registrationOpen(ev, todayIso) ? (ev.metaBadge || '') : (ev.closedBadge || 'Registration closed')) + '</strong></p>';
    }
    return '<article class="event' + (opts.past ? ' event--past' : '') + '">' +
      '<div class="event__date' + (range ? ' event__date--range' : '') + '"><span>' + MON[d.getUTCMonth()] + (opts.past ? ' ' + d.getUTCFullYear() : '') + '</span><b>' + esc(ev.displayDay || d.getUTCDate()) + '</b>' + (range ? '' : '<span>' + DAY3[d.getUTCDay()] + '</span>') + '</div>' +
      '<div class="event__body"><p class="event__meta">' + (opts.next ? '<span class="event__tag">Next gathering</span>' : '') + esc(eventMeta(ev)) + '</p>' +
      '<h3>' + esc(ev.title) + '</h3><p class="event__sum">' + esc(ev.summary || ev.desc) + '</p>' + note +
      (ev.extraLine && !opts.compact ? '<p class="small">' + esc(ev.extraLine) + '</p>' : '') + '</div>' +
      (actions ? '<div class="event__actions">' + actions + '</div>' : '') + '</article>';
  }

  /* Calendar export (.ics) */
  function icsEscape(s) { return String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n'); }
  function icsEvent(ev) {
    var d = ev.date.replace(/-/g, ''), lines = ['BEGIN:VEVENT', 'UID:' + ev.id + '@ijamiami.org', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]|\.\d+/g, '')];
    if (ev.allDay || ev.endDate) {
      var end = addDays(dayFromIso(effectiveEnd(ev)), 1);
      lines.push('DTSTART;VALUE=DATE:' + d, 'DTEND;VALUE=DATE:' + isoOf(end).replace(/-/g, ''));
    } else {
      lines.push('DTSTART;TZID=America/New_York:' + d + 'T' + (ev.startTime || '19:30').replace(':', '') + '00',
        'DTEND;TZID=America/New_York:' + d + 'T' + (ev.endTime || '21:30').replace(':', '') + '00');
    }
    lines.push('SUMMARY:' + icsEscape(ev.title + ' — IJA Miami'), 'DESCRIPTION:' + icsEscape(ev.desc || ev.summary), 'LOCATION:' + icsEscape(EV.LOCATION_FULL), 'END:VEVENT');
    return lines.join('\r\n');
  }
  function downloadIcs(name, events) {
    var text = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Islamic Jaffaria Association of Miami, Inc.//Events//EN', 'CALSCALE:GREGORIAN']
      .concat(events.map(icsEvent), ['END:VCALENDAR']).join('\r\n');
    var url = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' }));
    var a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  }
  function eventById(id) { return EV.DATED_EVENTS.filter(function (e) { return e.id === id; })[0]; }

  /* Dialog — native <dialog> traps focus and returns it to the opener on close. */
  function openDialog(title, bodyHtml) {
    var dlg = $('#site-dialog');
    if (!dlg || !dlg.showModal) return false;
    $('#site-dialog-title').textContent = title;
    $('#site-dialog-body').innerHTML = bodyHtml;
    dlg.showModal();
    $('#site-dialog-title').focus();
    return true;
  }
  function initDialog() {
    var dlg = $('#site-dialog');
    if (!dlg) return;
    var opener = null;
    document.addEventListener('click', function (e) {
      var flyerBtn = e.target.closest('[data-flyer]');
      if (flyerBtn) {
        var ev = eventById(flyerBtn.dataset.flyer);
        if (!ev) return;
        opener = flyerBtn;
        var src = ROOT + ev.flyer.src, links = '';
        if (ev.links && registrationOpen(ev, miamiParts().iso)) {
          links = ev.links.map(function (l) { return '<a class="btn btn--primary btn--sm" href="' + esc(l.href) + '" target="_blank" rel="noopener">' + esc(l.label) + '</a>'; }).join('');
        }
        var ok = openDialog(ev.title, '<img src="' + esc(src) + '" alt="' + esc(ev.flyer.alt || ev.title) + '" width="' + (ev.flyer.width || 800) + '" height="' + (ev.flyer.height || 1000) + '">' +
          '<div class="btn-row">' + links + '<a class="btn btn--ghost btn--sm" href="' + esc(src) + '" target="_blank" rel="noopener">Open full size</a></div>');
        if (!ok) window.open(src, '_blank');
        return;
      }
      var ics = e.target.closest('[data-ics]');
      if (ics) {
        if (ics.dataset.ics === 'all') downloadIcs('ija-miami-upcoming.ics', upcomingEvents(miamiParts().iso));
        else { var one = eventById(ics.dataset.ics); if (one) downloadIcs('ija-' + one.id + '.ics', [one]); }
        return;
      }
      if (e.target.closest('[data-dialog-close]') || e.target === dlg) dlg.close();
    });
    dlg.addEventListener('close', function () { if (opener && document.contains(opener)) opener.focus(); opener = null; });
  }

  function renderEvents() {
    var todayIso = miamiParts().iso, up = upcomingEvents(todayIso);

    var home = $('#home-events');
    if (home) {
      var pick = up.slice(0, 3);
      home.innerHTML = pick.length
        ? pick.map(function (e, i) { return eventHtml(e, { next: i === 0, compact: true }); }).join('')
        : '<div class="card"><p>The next program has not been announced yet. Weekly gatherings continue: Dua-e-Tawassul on Tuesdays, the Thursday program, and Jumma Prayers on Fridays.</p></div>';
    }

    var week = $('#week');
    if (week) {
      var start = dayFromIso(todayIso), html = '';
      for (var i = 0; i < 7; i++) {
        var d = addDays(start, i), items = itemsOn(d);
        html += '<div class="day' + (i === 0 ? ' is-today' : '') + '"><div class="day__head"><span>' + DAYS[d.getUTCDay()] + '</span>' + (i === 0 ? '<em>Today</em>' : '') + '</div>' +
          '<p class="day__date"><b>' + d.getUTCDate() + '</b>' + MON[d.getUTCMonth()] + '</p>' +
          (items.length
            ? '<ul class="day__list">' + items.map(function (it) { return '<li' + (it.special ? ' class="is-special"' : '') + '><b>' + esc(it.title) + '</b><span>' + esc(it.time) + '</span></li>'; }).join('') + '</ul>'
            : '<p class="day__none">Daily prayers</p>') + '</div>';
      }
      week.innerHTML = html;
    }

    var list = $('#upcoming-events');
    if (list) {
      list.innerHTML = up.length
        ? up.map(function (e, i) { return eventHtml(e, { next: i === 0 }); }).join('')
        : '<div class="card"><p>No dated programs are announced right now. The weekly gatherings above continue as usual.</p></div>';
    }
    var past = $('#past-events');
    if (past) past.innerHTML = pastEvents(todayIso).filter(function (e) { return !e.weekly; }).map(function (e) { return eventHtml(e, { past: true }); }).join('');
  }

  /* Month calendar: Gregorian and Hijri dates, programs and observances, with
     filters and keyboard support (arrow keys move between days) */
  var CAT_LABEL = { community: 'Community', weekly: 'Weekly program', wiladat: 'Wiladat or Eid', shahadat: 'Shahadat or Majlis' };
  function initCalendar() {
    var grid = $('#cal-grid');
    if (!grid) return;
    var now = miamiParts(), todayIso = now.iso, view = { y: now.year, m: now.month }, selected = todayIso, filter = 'all';
    var title = $('#cal-title'), sub = $('#cal-hijri'), detail = $('#cal-detail');

    function visible(day) { return itemsOn(day, true).filter(function (it) { return filter === 'all' || it.cat === filter; }); }
    function render(focusIso) {
      title.textContent = MONTHS[view.m - 1] + ' ' + view.y;
      var first = new Date(Date.UTC(view.y, view.m - 1, 1, 12)), days = new Date(Date.UTC(view.y, view.m, 0)).getUTCDate();
      var h1 = hijriParts(first), h2 = hijriParts(new Date(Date.UTC(view.y, view.m - 1, days, 12)));
      if (sub) sub.textContent = h1 && h2 ? (h1.monthName === h2.monthName ? h1.monthName : h1.monthName + ' to ' + h2.monthName) + ' ' + h2.year + ' AH' : '';
      var html = DAY3.map(function (d) { return '<div class="cal__dow" aria-hidden="true">' + d + '</div>'; }).join('');
      for (var b = 0; b < first.getUTCDay(); b++) html += '<div class="cal__cell cal__cell--blank"></div>';
      for (var d = 1; d <= days; d++) {
        var day = new Date(Date.UTC(view.y, view.m - 1, d, 12)), isoStr = isoOf(day), items = visible(day), h = hijriParts(day);
        var label = longDate(day) + (h ? ', ' + h.day + ' ' + h.monthName : '') + (isoStr === todayIso ? ', today' : '') + ', ' + (items.length ? items.length + (items.length === 1 ? ' item' : ' items') : 'nothing listed');
        html += '<button type="button" class="cal__cell' + (isoStr === todayIso ? ' is-today' : '') + '" data-iso="' + isoStr + '" aria-pressed="' + (isoStr === selected) + '" aria-label="' + esc(label) + '" tabindex="' + (isoStr === (focusIso || selected) ? '0' : '-1') + '">' +
          '<span class="cal__top"><span class="cal__num">' + d + '</span>' + (h ? '<span class="cal__hijri" aria-hidden="true">' + h.day + '</span>' : '') + '</span><span class="cal__dots">' +
          items.map(function (i) { return '<span class="cal__dot cal__dot--' + i.cat + '"></span>'; }).join('') + '</span>' +
          /* On wide screens each day names its programs; on phones the dots stand in for them */
          '<span class="cal__tags" aria-hidden="true">' + items.slice(0, 3).map(function (i) { return '<span class="cal__tag cal__tag--' + i.cat + '">' + esc(i.title) + '</span>'; }).join('') +
          (items.length > 3 ? '<span class="cal__more">+' + (items.length - 3) + ' more</span>' : '') + '</span></button>';
      }
      grid.innerHTML = html;
      if (!$('[tabindex="0"]', grid)) { var f = $('button', grid); if (f) f.tabIndex = 0; }
      if (focusIso) { var t = $('[data-iso="' + focusIso + '"]', grid); if (t) t.focus(); }
    }
    function show(isoStr) {
      selected = isoStr;
      var day = dayFromIso(isoStr), items = visible(day), h = hijri(day), hasObs = false;
      $$('button', grid).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.iso === isoStr)); b.tabIndex = b.dataset.iso === isoStr ? 0 : -1; });
      detail.innerHTML = '<h4>' + esc(longDate(day)) + '</h4>' + (h ? '<p class="cal__hdate">' + esc(h) + '</p>' : '') + (items.length
        ? '<ul>' + items.map(function (it) {
          var more = it.ev ? (it.ev.summary || '') : (it.weekly ? it.weekly.note : (it.observance ? it.observance.desc : ''));
          if (it.observance) hasObs = true;
          return '<li><span class="cal__cat cal__cat--' + it.cat + '">' + CAT_LABEL[it.cat] + '</span><strong>' + esc(it.title) + '</strong>' + (it.time ? ' <span>' + esc(it.time) + '</span>' : '') +
            (more ? '<br><span class="small">' + esc(more) + '</span>' : '') +
            (it.ev ? '<span class="cal__acts"><button type="button" class="btn btn--ghost btn--sm" data-ics="' + esc(it.ev.id) + '">Add to calendar</button>' +
              '<a class="btn btn--ghost btn--sm" href="' + esc(gcalUrl(it.ev)) + '" target="_blank" rel="noopener">Google Calendar<span class="sr-only"> (opens in a new tab)</span></a></span>' : '') + '</li>';
        }).join('') + '</ul>' + (hasObs ? '<p class="small muted">Observance dates are calculated and follow the local moon sighting. Programs are confirmed in the upcoming list.</p>' : '')
        : '<p class="muted">' + (filter === 'all' ? 'No program is scheduled at the center. Daily prayers continue as usual.' : 'Nothing in this category on this day.') + '</p>');
    }
    function step(n, focusIso) {
      view.m += n;
      if (view.m < 1) { view.m = 12; view.y--; } else if (view.m > 12) { view.m = 1; view.y++; }
      render(focusIso);
    }
    grid.addEventListener('click', function (e) { var b = e.target.closest('button[data-iso]'); if (b) show(b.dataset.iso); });
    grid.addEventListener('keydown', function (e) {
      var b = e.target.closest('button[data-iso]');
      var delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
      if (!b || !delta) return;
      e.preventDefault();
      var target = addDays(dayFromIso(b.dataset.iso), delta), tIso = isoOf(target);
      if (target.getUTCMonth() + 1 !== view.m) { step(delta > 0 ? 1 : -1, tIso); return; }
      $$('button', grid).forEach(function (x) { x.tabIndex = x.dataset.iso === tIso ? 0 : -1; });
      $('[data-iso="' + tIso + '"]', grid).focus();
    });
    $$('[data-cal-filter]').forEach(function (chip) {
      chip.addEventListener('click', function () {
        filter = chip.dataset.calFilter;
        $$('[data-cal-filter]').forEach(function (c) { c.setAttribute('aria-pressed', String(c === chip)); });
        render(); show(selected);
      });
    });
    $('#cal-prev').addEventListener('click', function () { step(-1); });
    $('#cal-next').addEventListener('click', function () { step(1); });
    $('#cal-today').addEventListener('click', function () { view = { y: now.year, m: now.month }; render(todayIso); show(todayIso); });
    render(); show(todayIso);
  }

  /* Values that live in site-config.js, written into the page where it asks for them */
  function initConfigValues() {
    $$('[data-config]').forEach(function (el) {
      var v = CFG[el.dataset.config];
      if (!v) return;
      if (el.hasAttribute('data-copy')) el.setAttribute('data-copy', v); else el.textContent = v;
    });
  }

  /* Qur'an MCP guide: one real call to the study server, shown as a verse card */
  function initMcpTester() {
    var form = $('#mcp-test'), out = $('#mcp-result');
    if (!form || !out) return;
    function say(msg) { out.innerHTML = '<p>' + esc(msg) + '</p>'; }
    function clip(s, n) { s = String(s || '').replace(/#+\s*/g, '').trim(); return s.length > n ? s.slice(0, n).replace(/\s+\S*$/, '') + ' …' : s; }
    function tafsir(label, t) {
      if (!t || !t.content) return '';
      return '<div class="verse__block"><h4>' + esc(label) + '</h4>' + (t.author ? '<p class="small muted">' + esc(t.author) + '</p>' : '') +
        '<p dir="auto">' + esc(clip(t.content, 520)) + '</p>' +
        (t.source_url ? '<p class="small"><a href="' + esc(t.source_url) + '" target="_blank" rel="noopener">Read the full commentary<span class="sr-only"> (new tab)</span></a></p>' : '') + '</div>';
    }
    function show(v) {
      out.innerHTML = '<p class="kicker">Surah ' + esc(v.verse_key || '') + '</p>' +
        (v.arabic ? '<p class="verse__ar" lang="ar" dir="rtl">' + esc(v.arabic) + '</p>' : '') +
        (v.english ? '<div class="verse__block"><h4>English</h4><p>' + esc(clip(v.english, 600)) + '</p></div>' : '') +
        (v.translation_jawadi ? '<div class="verse__block"><h4>Urdu, Allama Jawadi</h4><p lang="ur" dir="rtl">' + esc(v.translation_jawadi) + '</p></div>' : '') +
        tafsir('Tafseer e Namoona', v.tafseer_e_namoona) + tafsir('Tafseer al-Kauthar', v.tafseer_al_kauthar) +
        '<p class="small muted">Returned live by the study server. Long commentary is shortened here.</p>';
    }
    function run() {
      var surah = Number(form.elements.surah.value), ayah = Number(form.elements.ayah.value);
      if (!(surah >= 1 && surah <= 114) || !(ayah >= 1)) { say('Enter a surah from 1 to 114 and an ayah number.'); return; }
      say('Asking the server for ' + surah + ':' + ayah + '. The first request can take about 20 seconds while the server wakes up.');
      fetch(CFG.MCP_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json, text/event-stream' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'fetch_tafseer', arguments: { surah: surah, ayah: ayah, source: 'all' } } })
      }).then(function (r) { return r.text(); }).then(function (raw) {
        /* The server answers with plain JSON or with an event stream ("data: {...}") */
        var json = raw.trim();
        if (json.charAt(0) !== '{') { var m = json.match(/^data:\s*(\{.*\})\s*$/m); json = m ? m[1] : ''; }
        var data = JSON.parse(json), parts = data.result && data.result.content ? data.result.content : [];
        var text = parts.map(function (p) { return p.text || ''; }).join('\n').trim();
        if (data.error || !text) { say(data.error ? 'The server returned an error: ' + data.error.message : 'The server answered, but with no text.'); return; }
        try { show(JSON.parse(text)); } catch (e) { say(clip(text, 1200)); }
      }).catch(function () {
        say('The server could not be reached from this browser. Try again in a moment, or open the server portal.');
      });
    }
    form.addEventListener('submit', function (e) { e.preventDefault(); run(); });
    $$('[data-verse]').forEach(function (chip) {
      chip.addEventListener('click', function () {
        var v = chip.dataset.verse.split(':');
        form.elements.surah.value = v[0]; form.elements.ayah.value = v[1];
        run();
      });
    });
  }

  /* ---------- Navigation ---------- */
  function initNav() {
    var head = $('.head'), buttons = $$('.nav__btn'), burger = $('.burger'), drawer = $('#drawer');
    var over = head && head.classList.contains('head--over');

    /* On the home page the header is clear over the hero and turns solid on scroll */
    function syncHead() {
      if (!over) return;
      var open = burger && burger.getAttribute('aria-expanded') === 'true';
      head.classList.toggle('is-solid', window.scrollY > 24 || open);
    }
    if (over) { window.addEventListener('scroll', syncHead, { passive: true }); syncHead(); }

    function closeAll(except) {
      buttons.forEach(function (b) {
        if (b === except) return;
        b.setAttribute('aria-expanded', 'false');
        document.getElementById(b.getAttribute('aria-controls')).hidden = true;
      });
    }
    buttons.forEach(function (b) {
      var menu = document.getElementById(b.getAttribute('aria-controls'));
      b.addEventListener('click', function () {
        var open = b.getAttribute('aria-expanded') === 'true';
        closeAll(b);
        b.setAttribute('aria-expanded', String(!open));
        menu.hidden = open;
      });
    });
    function toggleDrawer(open) {
      burger.setAttribute('aria-expanded', String(open));
      drawer.hidden = !open;
      syncHead();
    }
    document.addEventListener('click', function (e) { if (!e.target.closest('.nav__group')) closeAll(); });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      var open = buttons.filter(function (b) { return b.getAttribute('aria-expanded') === 'true'; })[0];
      if (open) { closeAll(); open.focus(); }
      if (burger && burger.getAttribute('aria-expanded') === 'true') { toggleDrawer(false); burger.focus(); }
    });
    if (burger && drawer) burger.addEventListener('click', function () { toggleDrawer(burger.getAttribute('aria-expanded') !== 'true'); });
  }

  /* ---------- Motion ---------- */
  function initReveal() {
    var items = $$('.reveal');
    if (!items.length) return;
    if (REDUCED || !('IntersectionObserver' in window)) { items.forEach(function (el) { el.classList.add('is-in'); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('is-in');
        io.unobserve(en.target);
        $$('[data-count]', en.target).forEach(countUp);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    items.forEach(function (el) { io.observe(el); });
  }
  function countUp(el) {
    var to = Number(el.dataset.count), start = null, dur = 1100;
    if (!to || REDUCED) return;
    function frame(ts) {
      if (start === null) start = ts;
      var p = Math.min(1, (ts - start) / dur), eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(to * eased);
      if (p < 1) requestAnimationFrame(frame);
    }
    el.textContent = '0';
    requestAnimationFrame(frame);
  }
  /* The statement lights up word by word as it is read down the page */
  function initStatement() {
    var el = $('[data-statement]');
    if (!el) return;
    var words = [];
    Array.prototype.slice.call(el.childNodes).forEach(function (node) {
      if (node.nodeType === 3) {
        var frag = document.createDocumentFragment();
        node.textContent.split(/(\s+)/).forEach(function (tok) {
          if (!tok) return;
          if (/^\s+$/.test(tok)) { frag.appendChild(document.createTextNode(' ')); return; }
          var s = document.createElement('span');
          s.className = 'w'; s.textContent = tok;
          frag.appendChild(s); words.push(s);
        });
        el.replaceChild(frag, node);
      } else if (node.nodeType === 1) { node.classList.add('w'); words.push(node); }
    });
    if (REDUCED) { words.forEach(function (w) { w.classList.add('is-on'); }); return; }
    var lit = 0, ticking = false;
    function update() {
      ticking = false;
      var r = el.getBoundingClientRect(), vh = window.innerHeight;
      var p = (vh * 0.88 - r.top) / (vh * 0.5 + r.height * 0.5);
      var n = Math.round(Math.max(0, Math.min(1, p)) * words.length);
      for (; lit < n; lit++) words[lit].classList.add('is-on');
    }
    function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
  }

  /* ---------- Forms ---------- */
  function setError(input, message) {
    var id = input.id + '-error', el = document.getElementById(id);
    if (!message) {
      input.removeAttribute('aria-invalid');
      if (el) el.remove();
      input.setAttribute('aria-describedby', (input.getAttribute('aria-describedby') || '').replace(id, '').trim());
      if (!input.getAttribute('aria-describedby')) input.removeAttribute('aria-describedby');
      return;
    }
    if (!el) {
      el = document.createElement('p');
      el.id = id; el.className = 'error';
      input.insertAdjacentElement('afterend', el);
      input.setAttribute('aria-describedby', ((input.getAttribute('aria-describedby') || '') + ' ' + id).trim());
    }
    el.textContent = message;
    input.setAttribute('aria-invalid', 'true');
  }
  function validate(form) {
    var firstBad = null;
    $$('input, textarea, select', form).forEach(function (input) {
      if (input.type === 'hidden' || !input.id) return;
      var v = input.value.trim(), msg = '';
      var name = (input.labels && input.labels[0] ? input.labels[0].textContent : input.name).replace(/\s*\(.*\)|\s*\*\s*$/g, '').trim();
      if (input.required && !v) msg = name + ' is required.';
      else if (input.type === 'email' && v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) msg = 'Please enter an email address like name@example.com.';
      setError(input, msg);
      if (msg && !firstBad) firstBad = input;
    });
    if (firstBad) firstBad.focus();
    return !firstBad;
  }
  function copyText(text, btn) {
    function done(ok) {
      var old = btn.textContent;
      btn.textContent = ok ? 'Copied' : 'Copy failed — select and copy by hand';
      setTimeout(function () { btn.textContent = old; }, 2500);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
    else {
      var ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select();
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
      ta.remove(); done(ok);
    }
  }

  /* Email-draft forms: the site has no server. The form prepares an email in the
     visitor's own mail app and says so plainly; nothing is sent by the website. */
  function initDraftForms() {
    $$('form[data-draft]').forEach(function (form) {
      var status = $('.form__status', form.parentNode);
      form.setAttribute('novalidate', '');
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!validate(form)) return;
        var to = CFG[form.dataset.draft] || CFG.GENERAL_EMAIL;
        var get = function (n) { var el = form.elements[n]; return el ? el.value.trim() : ''; };
        var subject = (form.dataset.subject ? form.dataset.subject + ': ' : '') + (get('subject') || get('topic') || 'Message from the IJA Miami website');
        var body = get('message') + '\n\n— ' + get('name') + (get('email') ? '\n' + get('email') : '') + (get('phone') ? '\n' + get('phone') : '');
        var href = 'mailto:' + to + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
        status.innerHTML = '<p><strong>Your message is ready, but it has not been sent yet.</strong> This website cannot send email. Open the draft in your email app and press send, or copy the details into your webmail.</p>' +
          '<div class="btn-row" style="margin-top:1rem"><a class="btn btn--primary btn--sm" href="' + esc(href) + '">Open in my email app</a>' +
          '<button type="button" class="btn btn--ghost btn--sm" data-copy="' + esc(to) + '">Copy address</button>' +
          '<button type="button" class="btn btn--ghost btn--sm" data-copy="' + esc('Subject: ' + subject + '\n\n' + body) + '">Copy message</button></div>' +
          '<p class="small" style="margin-top:.75rem">To: ' + esc(to) + '</p>';
        status.setAttribute('tabindex', '-1');
        status.focus();
      });
    });
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-copy]');
      if (b) copyText(b.dataset.copy, b);
    });
  }

  /* Mailing list: a normal form post to Mailchimp in a new tab, so nothing typed
     here is lost if Mailchimp is slow or blocked. */
  function initSignup() {
    var form = $('#signup-form');
    if (!form) return;
    form.setAttribute('novalidate', '');
    form.addEventListener('submit', function (e) {
      if (!validate(form)) { e.preventDefault(); return; }
      $('#signup-status').innerHTML = '<p><strong>One more step.</strong> Mailchimp has opened in a new tab. Follow the confirmation there to finish joining. Your details are still in the form above in case you need to try again.</p>';
    });
  }

  /* ---------- Giving ---------- */
  function money(n) { return '$' + Math.round(n).toLocaleString('en-US'); }
  function initGiving() {
    var c = CFG.CAMPAIGN || {};
    $$('[data-thermo]').forEach(function (el) {
      var goal = c.goal || 100000, raised = Math.max(0, c.raised || 0), pct = Math.min(100, (raised / goal) * 100);
      var top = raised > 0
        ? '<span class="thermo__raised">' + money(raised) + '</span><span>raised of our ' + money(goal) + ' goal</span>'
        : '<span class="thermo__raised">' + money(goal) + '</span><span>Our goal. The campaign has just opened.</span>';
      el.innerHTML = '<div class="thermo__top">' + top + '</div>' +
        '<div class="thermo__bar" role="progressbar" aria-label="Fundraising progress" aria-valuemin="0" aria-valuemax="' + goal + '" aria-valuenow="' + raised + '" aria-valuetext="' + money(raised) + ' of ' + money(goal) + '"><div class="thermo__fill"' + (raised > 0 ? '' : ' data-empty') + ' style="width:' + pct + '%"></div></div>' +
        '<div class="thermo__marks" aria-hidden="true"><span>$0</span><span>' + money(goal / 2) + '</span><span>' + money(goal) + '</span></div>' +
        (c.asOf ? '<p class="small">Updated ' + esc(c.asOf) + '</p>' : '');
    });
    $$('[data-stripe]').forEach(function (a) { var url = (CFG.STRIPE || {})[a.dataset.stripe]; if (url) a.href = url; });
  }

  /* Resident Aalim's direct line appears once the number is set in site-config.js */
  function initAalim() {
    var phone = CFG.AALIM_PHONE;
    $$('[data-aalim-phone]').forEach(function (el) {
      if (!phone) return;
      var d = phone.replace(/\D/g, '').slice(-10);
      el.innerHTML = '<a href="tel:' + esc(phone) + '">(' + d.slice(0, 3) + ') ' + d.slice(3, 6) + '-' + d.slice(6) + '</a>';
    });
    $$('[data-aalim-email]').forEach(function (el) { el.textContent = CFG.AALIM_EMAIL; if (el.tagName === 'A') el.href = 'mailto:' + CFG.AALIM_EMAIL; });
  }

  function init() {
    $$('[data-year]').forEach(function (el) { el.textContent = miamiParts().year; });
    /* Each part starts on its own, so a problem in one can never leave the
       rest of the page hidden or inert. Rendering comes before the reveal. */
    [initNav, initDialog, renderPrayerBits, initPrayerPage, renderEvents, initCalendar,
      initDraftForms, initSignup, initGiving, initAalim, initConfigValues, initMcpTester].forEach(function (start) {
      try { start(); } catch (err) { if (window.console) console.error(err); }
    });
    try { initReveal(); initStatement(); } catch (err) { $$('.reveal').forEach(function (el) { el.classList.add('is-in'); }); }
    setInterval(renderPrayerBits, 60000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
