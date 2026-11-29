/* ==========================================================================
   IJA Miami — site behaviour
   Prayer times (Jafari, via PrayTimes.js), navigation, events and calendar,
   email-draft forms, mailing-list signup, giving thermometer.
   All dates and times are worked out in Miami time, wherever the visitor is.
   ========================================================================== */
(function () {
  'use strict';

  var CFG = window.IJA_CONFIG || {};
  var EV = window.IJA_EVENTS || { WEEKLY: [], DATED_EVENTS: [] };
  var ROOT = (document.querySelector('script[src$="js/main.js"]') || { getAttribute: function () { return './js/main.js'; } })
    .getAttribute('src').replace('js/main.js', '');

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

  /* The heading typeface has a very ornate ampersand; set it in the body face instead. */
  function amp(html) { return html.replace(/&amp;/g, '<span class="amp">&amp;</span>'); }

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
  function hijri(day) {
    try {
      var shifted = addDays(day, Number(CFG.HIJRI_ADJUST) || 0);
      return new Intl.DateTimeFormat('en-US-u-ca-islamic', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' }).format(shifted);
    } catch (e) { return ''; }
  }

  /* ---------- Prayer times ---------- */
  /* Per the community's guidance we show only the times that matter. */
  var SHOWN = ['imsak', 'fajr', 'sunrise', 'dhuhr', 'sunset', 'maghrib'];
  var LABEL = { imsak: 'Imsak', fajr: 'Fajr', sunrise: 'Sunrise', dhuhr: 'Zohr', sunset: 'Sunset', maghrib: 'Maghrib' };
  var PRAYERS = ['fajr', 'dhuhr', 'maghrib'];

  function timesFor(day) {
    if (typeof PrayTimes === 'undefined') return null;
    var pt = new PrayTimes('Jafari');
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
  function timesHtml(t, nextKey, wide) {
    return '<dl class="times' + (wide ? ' times--wide' : '') + '">' + SHOWN.map(function (k) {
      var parts = fmt(t[k]).split(' ');
      return '<div' + (k === nextKey ? ' class="is-next"' : '') + '><dt>' + LABEL[k] + (k === nextKey ? ' <span class="times__tag">next</span>' : '') + '</dt><dd>' + parts[0] + ' <small>' + (parts[1] || '') + '</small></dd></div>';
    }).join('') + '</dl>';
  }
  function nextSentence(n) {
    return LABEL[n.key] + ' at ' + fmt(n.time) + (n.tomorrow ? ' tomorrow (' + DAY3[n.day.getUTCDay()] + ', ' + MON[n.day.getUTCMonth()] + ' ' + n.day.getUTCDate() + ')' : '');
  }

  /* Minutes from now until the next prayer, in words */
  function minutesUntil(n) {
    var now = miamiParts().minutes, at = toMinutes(n.time);
    return n.tomorrow ? 1440 - now + at : at - now;
  }
  function untilText(n) {
    var m = Math.max(0, minutesUntil(n)), h = Math.floor(m / 60), r = m % 60;
    if (m < 1) return 'now';
    return ('in ' + (h ? h + ' h ' : '') + (r || !h ? r + ' min' : '')).trim();
  }

  /* The hero portal shows the sky over Miami as it is right now: the sun rides
     its arc from sunrise to sunset, the crescent takes over at night, and the
     colours follow dawn, day, dusk and night. */
  var SKIES = {
    day:   ['#8FD0CC', '#F7E9C4', '#F7E9C4'],
    dawn:  ['#2B3566', '#E79A86', '#F8D9A6'],
    dusk:  ['#3B2C63', '#E8875A', '#F6C56B'],
    night: ['#081226', '#142B4D', '#1D3A5C']
  };
  function skyState(t, now) {
    var fajr = toMinutes(t.fajr), rise = toMinutes(t.sunrise), set = toMinutes(t.sunset), maghrib = toMinutes(t.maghrib);
    var nightLen = 1440 - set + rise;
    if (now < fajr) return { phase: 'night', frac: (now + 1440 - set) / nightLen };
    if (now < rise) return { phase: 'dawn', frac: 0 };
    if (now < set - 25) return { phase: 'day', frac: (now - rise) / (set - rise) };
    if (now < maghrib + 20) return { phase: 'dusk', frac: Math.min(1, (now - rise) / (set - rise)) };
    return { phase: 'night', frac: (now - set) / nightLen };
  }
  function renderPortal(n) {
    var svg = $('.hero .portal');
    if (!svg) return;
    var st = skyState(n.times, miamiParts().minutes), sky = SKIES[st.phase], night = st.phase === 'night';
    $$('[data-sky]', svg).forEach(function (stop, i) { stop.setAttribute('stop-color', sky[i]); });
    $('[data-stars]', svg).setAttribute('opacity', night ? 1 : (st.phase === 'day' ? 0 : 0.45));
    var a = Math.PI * (1 - Math.max(0, Math.min(1, st.frac)));
    $('[data-orb]', svg).setAttribute('transform', 'translate(' + (220 + 128 * Math.cos(a)).toFixed(1) + ',' + (430 - 210 * Math.sin(a)).toFixed(1) + ')');
    $('[data-sun]', svg).setAttribute('opacity', night ? 0 : 1);
    $('[data-moon]', svg).setAttribute('opacity', night ? 1 : 0);
    $('[data-glow]', svg).setAttribute('opacity', night ? 0.35 : 1);
    $('[data-arc]', svg).setAttribute('stroke', st.phase === 'day' ? '#0B4A3C' : '#FDF6DC');
    $('[data-land]', svg).setAttribute('fill', night ? '#061A16' : (st.phase === 'day' ? '#0B4A3C' : '#082C25'));
    $('[data-portal-next]', svg).textContent = LABEL[n.key] + ' ' + fmt(n.time);
    $('[data-portal-in]', svg).textContent = untilText(n) + (n.tomorrow ? ' · tomorrow' : '');
    var words = { day: 'daytime', dawn: 'dawn', dusk: 'sunset', night: 'night' }[st.phase];
    svg.setAttribute('aria-label', 'The sky over IJA Miami, ' + words + '. Next prayer: ' + nextSentence(n) + ', ' + untilText(n) + '.');
  }

  function renderPrayerBits() {
    var n = nextPrayer();
    if (!n) return;
    var today = dayFromIso(miamiParts().iso);

    $$('[data-next-prayer-short]').forEach(function (el) { el.textContent = LABEL[n.key] + ' ' + fmt(n.time) + (n.tomorrow ? ' tomorrow' : ''); });

    var card = $('[data-today-card]');
    if (card) {
      $('[data-today-date]', card).textContent = longDate(today);
      $('[data-today-hijri]', card).textContent = hijri(today);
      $('[data-today-next]', card).textContent = 'Next prayer: ' + nextSentence(n) + ', ' + untilText(n) + '.';
      $('[data-today-times]', card).innerHTML = timesHtml(n.times, n.tomorrow ? null : n.key, false);
      var list = itemsOn(today);
      $('[data-today-on]', card).innerHTML = list.length
        ? list.map(function (it) { return '<li><strong>' + esc(it.title) + '</strong> <span>' + esc(it.time) + '</span></li>'; }).join('')
        : '<li><span>No program is scheduled at the center today. Daily prayers continue as usual.</span></li>';
    }

    renderPortal(n);

    var banner = $('#next-prayer');
    if (banner) banner.innerHTML = 'Next prayer: <strong>' + esc(nextSentence(n)) + '</strong>';
  }

  /* Prayer timings page: selected day + month table */
  function initPrayerPage() {
    var body = $('#ptable-body');
    if (!body) return;
    var now = miamiParts();
    var todayIso = now.iso;
    var selected = todayIso;
    var view = { y: now.year, m: now.month };
    var strip = $('#weekstrip'), dayTitle = $('#day-title'), dayTimes = $('#day-times'), title = $('#month-title');

    function showDay(isoStr, announce) {
      selected = isoStr;
      var day = dayFromIso(isoStr);
      var n = nextPrayer();
      var isToday = isoStr === todayIso;
      dayTitle.textContent = (isToday ? 'Today · ' : '') + longDate(day);
      $('#day-hijri').textContent = hijri(day);
      dayTimes.innerHTML = timesHtml(timesFor(day), isToday && n && !n.tomorrow ? n.key : null, true);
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
  function itemsOn(day) {
    var isoStr = isoOf(day), out = [], covered = {};
    EV.DATED_EVENTS.forEach(function (e) {
      if (e.date <= isoStr && effectiveEnd(e) >= isoStr) {
        out.push({ title: e.title, time: e.timeLabel || '', special: !e.weekly, ev: e });
        if (e.weekly) covered[e.weekly] = true;
      }
    });
    EV.WEEKLY.forEach(function (w) {
      if (w.day === day.getUTCDay() && !covered[w.key]) out.push({ title: w.title, time: w.time, special: false, weekly: w });
    });
    return out;
  }

  function eventMeta(ev) {
    var d = dayFromIso(ev.date), parts = [DAYS[d.getUTCDay()]];
    if (ev.timeLabel) parts.push(ev.timeLabel);
    if (ev.hijriLabel) parts.push(ev.hijriLabel);
    if (ev.sponsor === 'Available') parts.push('Sponsorship open');
    else if (ev.sponsor) parts.push('Sponsor: ' + ev.sponsor);
    return parts.join(' · ');
  }
  function eventHtml(ev, opts) {
    var d = dayFromIso(ev.date), todayIso = miamiParts().iso, actions = '';
    if (!opts.past) {
      if (ev.flyer) {
        actions += '<button type="button" class="event__flyer" data-flyer="' + esc(ev.id) + '"><img src="' + esc(ROOT + ev.flyer.src) + '" alt="" width="104" height="128" loading="lazy"><span>View flyer</span></button>';
      }
      if (ev.links && registrationOpen(ev, todayIso)) {
        ev.links.forEach(function (l) {
          actions += '<a class="btn btn--primary btn--sm" href="' + esc(l.href) + '" target="_blank" rel="noopener">' + esc(l.label) + '<span class="sr-only"> (opens in a new tab)</span></a>';
        });
      }
      if (opts.exports) actions += '<button type="button" class="btn btn--ghost btn--sm" data-ics="' + esc(ev.id) + '">Add to calendar</button>';
    }
    var note = '';
    if (ev.registrationDeadline) {
      note = registrationOpen(ev, todayIso)
        ? '<p class="small"><strong>' + esc(ev.metaBadge || '') + '</strong></p>'
        : '<p class="small"><strong>' + esc(ev.closedBadge || 'Registration closed') + '</strong></p>';
    }
    return '<article class="event' + (opts.past ? ' event--past' : '') + (opts.compact ? ' event--compact' : '') + '">' +
      '<div class="event__date"><b>' + esc(ev.displayDay || d.getUTCDate()) + '</b><span>' + MON[d.getUTCMonth()] + ' ' + d.getUTCFullYear() + '</span></div>' +
      '<div class="event__body"><p class="event__meta">' + (opts.next ? '<span class="event__tag">Next gathering</span>' : '') + esc(eventMeta(ev)) + '</p>' +
      '<h3>' + amp(esc(ev.title)) + '</h3><p>' + esc(ev.summary || ev.desc) + '</p>' + note +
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
    $('#site-dialog-title').innerHTML = amp(esc(title));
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
      /* The next few gatherings, weekly programs included only via their dated entries */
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
        html += '<div class="week__day' + (i === 0 ? ' is-today' : '') + '"><div class="week__date"><span>' + (i === 0 ? 'Today' : DAYS[d.getUTCDay()]) + '</span><b>' + d.getUTCDate() + '</b><span>' + MON[d.getUTCMonth()] + '</span></div>' +
          (items.length
            ? '<ul class="week__list">' + items.map(function (it) { return '<li' + (it.special ? ' class="is-special"' : '') + '>' + esc(it.title) + ' <span>' + esc(it.time) + '</span></li>'; }).join('') + '</ul>'
            : '<p class="week__none">Daily prayers</p>') + '</div>';
      }
      week.innerHTML = html;
    }

    var list = $('#upcoming-events');
    if (list) {
      list.innerHTML = up.length
        ? up.map(function (e, i) { return eventHtml(e, { next: i === 0, exports: true }); }).join('')
        : '<div class="card"><p>No dated programs are announced right now. The weekly gatherings above continue as usual.</p></div>';
    }
    var past = $('#past-events');
    if (past) past.innerHTML = pastEvents(todayIso).filter(function (e) { return !e.weekly; }).map(function (e) { return eventHtml(e, { past: true }); }).join('');
  }

  /* Month calendar with keyboard support (arrow keys move between days) */
  function initCalendar() {
    var grid = $('#cal-grid');
    if (!grid) return;
    var now = miamiParts(), todayIso = now.iso, view = { y: now.year, m: now.month }, selected = todayIso;
    var title = $('#cal-title'), detail = $('#cal-detail');

    function render(focusIso) {
      title.textContent = MONTHS[view.m - 1] + ' ' + view.y;
      var first = new Date(Date.UTC(view.y, view.m - 1, 1, 12)), days = new Date(Date.UTC(view.y, view.m, 0)).getUTCDate();
      var html = DAY3.map(function (d) { return '<div class="cal__dow" aria-hidden="true">' + d + '</div>'; }).join('');
      for (var b = 0; b < first.getUTCDay(); b++) html += '<div class="cal__cell cal__cell--blank"></div>';
      for (var d = 1; d <= days; d++) {
        var day = new Date(Date.UTC(view.y, view.m - 1, d, 12)), isoStr = isoOf(day), items = itemsOn(day);
        var special = items.filter(function (i) { return i.special; }).length;
        var label = longDate(day) + (isoStr === todayIso ? ', today' : '') + ', ' + (items.length ? items.length + (items.length === 1 ? ' program' : ' programs') : 'no programs');
        html += '<button type="button" class="cal__cell' + (isoStr === todayIso ? ' is-today' : '') + '" data-iso="' + isoStr + '" aria-pressed="' + (isoStr === selected) + '" aria-label="' + esc(label) + '" tabindex="' + (isoStr === (focusIso || selected) ? '0' : '-1') + '">' +
          '<span class="cal__num">' + d + '</span><span class="cal__dots">' +
          items.map(function (i) { return '<span class="cal__dot' + (i.special ? ' cal__dot--special' : '') + '"></span>'; }).join('') + '</span></button>';
      }
      grid.innerHTML = html;
      if (!$('[tabindex="0"]', grid)) { var f = $('button', grid); if (f) f.tabIndex = 0; }
      if (focusIso) { var t = $('[data-iso="' + focusIso + '"]', grid); if (t) t.focus(); }
    }
    function show(isoStr) {
      selected = isoStr;
      var day = dayFromIso(isoStr), items = itemsOn(day);
      $$('button', grid).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.iso === isoStr)); b.tabIndex = b.dataset.iso === isoStr ? 0 : -1; });
      detail.innerHTML = '<h4>' + esc(longDate(day)) + '</h4>' + (items.length
        ? '<ul>' + items.map(function (it) {
          var more = it.ev ? (it.ev.summary || '') : (it.weekly ? it.weekly.note : '');
          return '<li><strong>' + esc(it.title) + '</strong> <span>' + esc(it.time) + '</span>' + (more ? '<br><span class="small">' + esc(more) + '</span>' : '') +
            (it.ev ? '<br><button type="button" class="btn btn--ghost btn--sm" data-ics="' + esc(it.ev.id) + '">Add to calendar</button>' : '') + '</li>';
        }).join('') + '</ul>'
        : '<p class="muted">No program is scheduled at the center. Daily prayers continue as usual.</p>');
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
    $('#cal-prev').addEventListener('click', function () { step(-1); });
    $('#cal-next').addEventListener('click', function () { step(1); });
    $('#cal-today').addEventListener('click', function () { view = { y: now.year, m: now.month }; render(todayIso); show(todayIso); });
    render(); show(todayIso);
  }

  /* ---------- Navigation ---------- */
  function initNav() {
    var buttons = $$('.nav__btn');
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
    document.addEventListener('click', function (e) { if (!e.target.closest('.nav__group')) closeAll(); });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      var open = buttons.filter(function (b) { return b.getAttribute('aria-expanded') === 'true'; })[0];
      if (open) { closeAll(); open.focus(); }
      var burger = $('.burger');
      if (burger && burger.getAttribute('aria-expanded') === 'true') { toggleDrawer(false); burger.focus(); }
    });

    var burger = $('.burger'), drawer = $('#drawer');
    function toggleDrawer(open) {
      burger.setAttribute('aria-expanded', String(open));
      drawer.hidden = !open;
    }
    if (burger && drawer) burger.addEventListener('click', function () { toggleDrawer(burger.getAttribute('aria-expanded') !== 'true'); });
  }

  function initTheme() {
    var btn = $('[data-theme-toggle]');
    if (!btn) return;
    function sync() { btn.setAttribute('aria-pressed', String(document.documentElement.getAttribute('data-theme') === 'dark')); }
    btn.addEventListener('click', function () {
      var dark = document.documentElement.getAttribute('data-theme') === 'dark';
      if (dark) document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', 'dark');
      try { localStorage.setItem('ija-theme', dark ? 'light' : 'dark'); } catch (e) {}
      sync();
    });
    sync();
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
          '<div class="btn-row" style="margin-top:.9rem"><a class="btn btn--primary btn--sm" href="' + esc(href) + '">Open in my email app</a>' +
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
        : '<span class="thermo__raised">' + money(goal) + '</span><span>our goal. The campaign has just opened.</span>';
      el.innerHTML = '<div class="thermo__top">' + top + '</div>' +
        '<div class="thermo__bar" role="progressbar" aria-label="Fundraising progress" aria-valuemin="0" aria-valuemax="' + goal + '" aria-valuenow="' + raised + '" aria-valuetext="' + money(raised) + ' of ' + money(goal) + '"><div class="thermo__fill"' + (raised > 0 ? '' : ' data-empty') + ' style="width:' + pct + '%"></div></div>' +
        '<div class="thermo__marks" aria-hidden="true"><span>$0</span><span>' + money(goal / 4) + '</span><span>' + money(goal / 2) + '</span><span>' + money(goal * 0.75) + '</span><span>' + money(goal) + '</span></div>' +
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
    initNav(); initTheme(); initDialog();
    renderPrayerBits(); initPrayerPage();
    renderEvents(); initCalendar();
    initDraftForms(); initSignup(); initGiving(); initAalim();
    setInterval(renderPrayerBits, 60000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
