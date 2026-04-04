/* ==========================================================================
   IJA MIAMI — Main JavaScript
   PrayTimes.js Jafari Integration + Site Interactivity
   ========================================================================== */

(function() {
  'use strict';

  // Miami coordinates
  const MIAMI_LAT = 25.7617;
  const MIAMI_LNG = -80.1918;

  // Prayer names in display order
  const PRAYER_NAMES = ['imsak', 'fajr', 'sunrise', 'dhuhr', 'asr', 'sunset', 'maghrib', 'isha', 'midnight'];
  const PRAYER_LABELS = {
    imsak: 'Imsak',
    fajr: 'Fajr',
    sunrise: 'Sunrise',
    dhuhr: 'Dhuhr',
    asr: 'Asr',
    sunset: 'Sunset',
    maghrib: 'Maghrib',
    isha: 'Isha',
    midnight: 'Midnight'
  };

  // Day names
  const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'];

  // ---------- Timezone Detection ----------
  function getTimezoneOffset() {
    // Accurately determine Miami's current UTC offset using Intl API
    // This correctly handles DST transitions regardless of the viewer's timezone
    try {
      var now = new Date();
      var miamiTime = new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/New_York',
        hour: 'numeric',
        hour12: false,
        timeZoneName: 'shortOffset'
      }).formatToParts(now);
      // Extract offset from timeZoneName part (e.g. "GMT-4" or "GMT-5")
      for (var i = 0; i < miamiTime.length; i++) {
        if (miamiTime[i].type === 'timeZoneName') {
          var match = miamiTime[i].value.match(/GMT([+-]?\d+)/);
          if (match) return parseInt(match[1], 10);
        }
      }
    } catch(e) {}
    // Fallback: check if current date is in DST for Eastern time
    // US DST: 2nd Sunday of March to 1st Sunday of November
    var d = new Date();
    var year = d.getFullYear();
    // Find 2nd Sunday of March
    var mar = new Date(year, 2, 1);
    var marSun = 14 - mar.getDay(); // 2nd Sunday
    if (marSun > 14) marSun -= 7;
    var dstStart = new Date(year, 2, marSun, 2, 0, 0);
    // Find 1st Sunday of November
    var nov = new Date(year, 10, 1);
    var novSun = nov.getDay() === 0 ? 1 : 8 - nov.getDay();
    var dstEnd = new Date(year, 10, novSun, 2, 0, 0);
    var isDST = d >= dstStart && d < dstEnd;
    return isDST ? -4 : -5;
  }

  // ---------- Format time to 12h ----------
  function formatTime12h(timeStr) {
    if (!timeStr || timeStr === '-----') return '--:--';
    var parts = timeStr.split(':');
    if (parts.length < 2) return timeStr;
    var h = parseInt(parts[0], 10);
    var m = parts[1];
    var ampm = h >= 12 ? 'PM' : 'AM';
    if (h === 0) h = 12;
    else if (h > 12) h -= 12;
    return h + ':' + m + ' ' + ampm;
  }

  // ---------- Parse time string to minutes since midnight ----------
  function timeToMinutes(timeStr) {
    if (!timeStr || timeStr === '-----') return -1;
    var parts = timeStr.split(':');
    return parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10);
  }

  // ---------- Get next prayer ----------
  function getNextPrayer(times) {
    var now = new Date();
    var currentMinutes = now.getHours() * 60 + now.getMinutes();
    
    // Prayer order for "next prayer" (skip sunrise, sunset, midnight, imsak from highlighting)
    var activePrayers = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
    
    for (var i = 0; i < activePrayers.length; i++) {
      var name = activePrayers[i];
      var prayerMin = timeToMinutes(times[name]);
      if (prayerMin > currentMinutes) {
        return name;
      }
    }
    // If past Isha, next prayer is tomorrow's Fajr
    return 'fajr';
  }

  // ---------- Get Hijri Date (approximate) ----------
  function getHijriDate(date) {
    try {
      var formatter = new Intl.DateTimeFormat('en-US-u-ca-islamic', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });
      return formatter.format(date);
    } catch (e) {
      return '';
    }
  }

  // ---------- Get Hijri Day Number ----------
  function getHijriDay(date) {
    try {
      var formatter = new Intl.DateTimeFormat('en-US-u-ca-islamic', {
        day: 'numeric'
      });
      return formatter.format(date);
    } catch (e) {
      return '';
    }
  }

  // ---------- Get offset for a specific date ----------
  function getOffsetForDate(date) {
    try {
      var parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/New_York',
        hour: 'numeric',
        hour12: false,
        timeZoneName: 'shortOffset'
      }).formatToParts(date);
      for (var i = 0; i < parts.length; i++) {
        if (parts[i].type === 'timeZoneName') {
          var match = parts[i].value.match(/GMT([+-]?\d+)/);
          if (match) return parseInt(match[1], 10);
        }
      }
    } catch(e) {}
    // Fallback — check DST for that specific date
    var year = date.getFullYear();
    var mar = new Date(year, 2, 1);
    var marSun = 14 - mar.getDay();
    if (marSun > 14) marSun -= 7;
    var dstStart = new Date(year, 2, marSun, 2, 0, 0);
    var nov = new Date(year, 10, 1);
    var novSun = nov.getDay() === 0 ? 1 : 8 - nov.getDay();
    var dstEnd = new Date(year, 10, novSun, 2, 0, 0);
    return (date >= dstStart && date < dstEnd) ? -4 : -5;
  }

  // ---------- Calculate Prayer Times for a Date ----------
  function getPrayerTimes(date) {
    if (typeof PrayTimes === 'undefined') {
      console.warn('PrayTimes library not loaded');
      return null;
    }
    var PT = new PrayTimes('Jafari');
    var offset = getOffsetForDate(date);
    // Pass dst=0 explicitly because our offset already includes DST adjustment.
    // Without this, PrayTimes auto-detects DST from the browser's local timezone
    // and double-adds +1 hour when the viewer is in an EDT timezone.
    return PT.getTimes(date, [MIAMI_LAT, MIAMI_LNG], offset, 0);
  }

  // ---------- Render Home Page Prayer Times ----------
  function renderHomePrayerTimes() {
    var container = document.getElementById('home-prayer-times');
    if (!container) return;

    var dateInfo = document.getElementById('prayer-date-info');
    var now = new Date();
    var times = getPrayerTimes(now);
    if (!times) return;

    // Set date info
    if (dateInfo) {
      var gregorian = now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
      var hijri = getHijriDate(now);
      dateInfo.innerHTML = '<div class="gregorian">' + gregorian + '</div>' +
        (hijri ? '<div class="hijri">' + hijri + '</div>' : '');
    }

    var nextPrayer = getNextPrayer(times);
    var html = '';

    PRAYER_NAMES.forEach(function(name) {
      var isNext = (name === nextPrayer);
      html += '<div class="prayer-time-card' + (isNext ? ' next-prayer' : '') + '">' +
        '<div class="prayer-name">' + PRAYER_LABELS[name] + '</div>' +
        '<div class="prayer-time">' + formatTime12h(times[name]) + '</div>' +
        '</div>';
    });

    container.innerHTML = html;
  }

  // ---------- Monthly Prayer Table ----------
  var currentTableMonth;
  var currentTableYear;

  function renderMonthlyTable(year, month) {
    var tableBody = document.getElementById('prayer-table-body');
    var monthTitle = document.getElementById('month-title');
    if (!tableBody || !monthTitle) return;

    currentTableMonth = month;
    currentTableYear = year;

    monthTitle.textContent = MONTH_NAMES[month] + ' ' + year;

    var daysInMonth = new Date(year, month + 1, 0).getDate();
    var today = new Date();
    var isCurrentMonth = (today.getFullYear() === year && today.getMonth() === month);
    var todayDate = today.getDate();

    var html = '';

    for (var day = 1; day <= daysInMonth; day++) {
      var date = new Date(year, month, day);
      var times = getPrayerTimes(date);
      if (!times) continue;

      var isToday = isCurrentMonth && day === todayDate;
      var weekday = WEEKDAYS[date.getDay()];
      var hijriDay = getHijriDay(date);

      html += '<tr' + (isToday ? ' class="today-row"' : '') + '>';
      html += '<td>' + day + '</td>';
      html += '<td>' + weekday + '</td>';

      PRAYER_NAMES.forEach(function(name) {
        html += '<td>' + formatTime12h(times[name]) + '</td>';
      });

      html += '</tr>';
    }

    tableBody.innerHTML = html;

    // Scroll today's row into view
    if (isCurrentMonth) {
      var todayRow = tableBody.querySelector('.today-row');
      if (todayRow) {
        setTimeout(function() {
          todayRow.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 300);
      }
    }
  }

  function prevMonth() {
    var m = currentTableMonth - 1;
    var y = currentTableYear;
    if (m < 0) { m = 11; y--; }
    renderMonthlyTable(y, m);
  }

  function nextMonth() {
    var m = currentTableMonth + 1;
    var y = currentTableYear;
    if (m > 11) { m = 0; y++; }
    renderMonthlyTable(y, m);
  }

  // Expose month navigation globally
  window.prevMonth = prevMonth;
  window.nextMonth = nextMonth;

  // ---------- Today's Prayer Times Card (Prayer Timings Page) ----------
  function renderTodayPrayerCard() {
    var container = document.getElementById('today-prayer-card');
    if (!container) return;

    var now = new Date();
    var times = getPrayerTimes(now);
    if (!times) return;

    var nextPrayer = getNextPrayer(times);
    var html = '';

    PRAYER_NAMES.forEach(function(name) {
      var isNext = (name === nextPrayer);
      html += '<div class="prayer-time-card' + (isNext ? ' next-prayer' : '') + '">' +
        '<div class="prayer-name">' + PRAYER_LABELS[name] + '</div>' +
        '<div class="prayer-time">' + formatTime12h(times[name]) + '</div>' +
        '</div>';
    });

    container.innerHTML = html;
  }

  // ---------- Hero Slider ----------
  function initHeroSlider() {
    var slides = document.querySelectorAll('.hero-slide');
    var dots = document.querySelectorAll('.hero-dot');
    if (slides.length === 0) return;

    var currentSlide = 0;
    var totalSlides = slides.length;
    var interval;

    function goToSlide(index) {
      slides[currentSlide].classList.remove('active');
      if (dots[currentSlide]) dots[currentSlide].classList.remove('active');
      currentSlide = (index + totalSlides) % totalSlides;
      slides[currentSlide].classList.add('active');
      if (dots[currentSlide]) dots[currentSlide].classList.add('active');
    }

    function nextSlide() {
      goToSlide(currentSlide + 1);
    }

    function prevSlide() {
      goToSlide(currentSlide - 1);
    }

    // Auto-rotate
    function startAutoPlay() {
      interval = setInterval(nextSlide, 5000);
    }

    function stopAutoPlay() {
      clearInterval(interval);
    }

    // Arrow buttons
    var prevBtn = document.querySelector('.hero-arrow.prev');
    var nextBtn = document.querySelector('.hero-arrow.next');
    if (prevBtn) {
      prevBtn.addEventListener('click', function() {
        stopAutoPlay();
        prevSlide();
        startAutoPlay();
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', function() {
        stopAutoPlay();
        nextSlide();
        startAutoPlay();
      });
    }

    // Dot navigation
    dots.forEach(function(dot, i) {
      dot.addEventListener('click', function() {
        stopAutoPlay();
        goToSlide(i);
        startAutoPlay();
      });
    });

    startAutoPlay();
  }

  // ---------- Mobile Navigation ----------
  function initMobileNav() {
    var hamburger = document.getElementById('nav-hamburger');
    var mobileNav = document.getElementById('nav-mobile');
    if (!hamburger || !mobileNav) return;

    hamburger.addEventListener('click', function() {
      var isOpen = mobileNav.classList.toggle('open');
      hamburger.setAttribute('aria-expanded', isOpen);
      // Animate hamburger to X
      var spans = hamburger.querySelectorAll('span');
      if (isOpen) {
        spans[0].style.transform = 'rotate(45deg) translate(5px, 5px)';
        spans[1].style.opacity = '0';
        spans[2].style.transform = 'rotate(-45deg) translate(5px, -5px)';
      } else {
        spans[0].style.transform = 'none';
        spans[1].style.opacity = '1';
        spans[2].style.transform = 'none';
      }
    });

    // Close on link click
    mobileNav.querySelectorAll('.nav__link').forEach(function(link) {
      link.addEventListener('click', function() {
        mobileNav.classList.remove('open');
        var spans = hamburger.querySelectorAll('span');
        spans[0].style.transform = 'none';
        spans[1].style.opacity = '1';
        spans[2].style.transform = 'none';
      });
    });
  }

  // ---------- Dark Mode Toggle ----------
  function initDarkMode() {
    var toggle = document.querySelector('[data-theme-toggle]');
    if (!toggle) return;

    // SVG icons
    var moonSVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/></svg>';
    var sunSVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>';

    // Cookie helpers
    function getDarkModePref() {
      try {
        var match = document.cookie.match(/(?:^|;\s*)ijaDarkMode=([^;]*)/);
        return match ? match[1] : '';
      } catch(e) { return ''; }
    }
    function setDarkModePref(val) {
      try { document.cookie = 'ijaDarkMode=' + val + ';path=/;max-age=31536000;SameSite=Lax'; } catch(e) {}
    }

    // Check saved preference
    if (getDarkModePref() === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
      toggle.innerHTML = sunSVG;
    }

    toggle.addEventListener('click', function() {
      var current = document.documentElement.getAttribute('data-theme');
      if (current === 'dark') {
        document.documentElement.setAttribute('data-theme', '');
        setDarkModePref('light');
        toggle.innerHTML = moonSVG;
      } else {
        document.documentElement.setAttribute('data-theme', 'dark');
        setDarkModePref('dark');
        toggle.innerHTML = sunSVG;
      }
    });
  }

  // ---------- Scroll to Top ----------
  function initScrollTop() {
    var btn = document.querySelector('.scroll-top');
    if (!btn) return;

    window.addEventListener('scroll', function() {
      if (window.scrollY > 300) {
        btn.classList.add('visible');
      } else {
        btn.classList.remove('visible');
      }
    });

    btn.addEventListener('click', function() {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // ---------- Scroll Animations ----------
  function initScrollAnimations() {
    var elements = document.querySelectorAll('.animate-on-scroll');
    if (elements.length === 0) return;

    var observer = new IntersectionObserver(function(entries) {
      entries.forEach(function(entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('fade-in-up');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });

    elements.forEach(function(el) { observer.observe(el); });
  }

  // ---------- Contact Form (basic) ----------
  function initContactForm() {
    var form = document.getElementById('contact-form');
    if (!form) return;

    form.addEventListener('submit', function(e) {
      e.preventDefault();
      alert('Thank you for your message! We will get back to you soon.');
      form.reset();
    });
  }

  // ---------- Signup Form → Google Sheet ----------
  // HOW TO SET UP:
  // 1. Open your Google Sheet
  // 2. Go to Extensions → Apps Script
  // 3. Paste this code:
  //    function doPost(e) {
  //      var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  //      var data = JSON.parse(e.postData.contents);
  //      sheet.appendRow([new Date(), data.firstName, data.lastName, data.email, data.phone]);
  //      return ContentService.createTextOutput(JSON.stringify({result:'success'}))
  //        .setMimeType(ContentService.MimeType.JSON);
  //    }
  // 4. Deploy → New deployment → Web app → "Anyone" access
  // 5. Copy the URL and replace GOOGLE_APPS_SCRIPT_URL below

  var GOOGLE_SHEET_URL = 'GOOGLE_APPS_SCRIPT_URL';

  function initSignupForm() {
    var form = document.getElementById('signup-form');
    if (!form) return;

    form.addEventListener('submit', function(e) {
      e.preventDefault();

      var btn = form.querySelector('button[type="submit"]');
      var originalText = btn.textContent;
      btn.textContent = 'Sending...';
      btn.disabled = true;

      var payload = {
        firstName: form.querySelector('#first-name').value.trim(),
        lastName: form.querySelector('#last-name').value.trim(),
        email: form.querySelector('#email').value.trim(),
        phone: form.querySelector('#phone').value.trim()
      };

      // Validate
      if (!payload.firstName || !payload.email) {
        alert('Please enter at least your first name and email.');
        btn.textContent = originalText;
        btn.disabled = false;
        return;
      }

      if (GOOGLE_SHEET_URL === 'GOOGLE_APPS_SCRIPT_URL') {
        // Placeholder — show success for demo
        alert('Thank you for signing up, ' + payload.firstName + '! (Google Sheet not yet connected)');
        form.reset();
        btn.textContent = originalText;
        btn.disabled = false;
        return;
      }

      fetch(GOOGLE_SHEET_URL, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      .then(function() {
        alert('Thank you for signing up, ' + payload.firstName + '! We\'ll keep you updated.');
        form.reset();
      })
      .catch(function() {
        alert('Something went wrong. Please try again or email events@ijamiami.org.');
      })
      .finally(function() {
        btn.textContent = originalText;
        btn.disabled = false;
      });
    });
  }

  // ---------- Active Nav Link ----------
  function setActiveNavLink() {
    var path = window.location.pathname;
    var links = document.querySelectorAll('.nav__link');
    links.forEach(function(link) {
      link.classList.remove('active');
      var href = link.getAttribute('href');
      if (!href) return;
      var hrefPath = href.replace('../', '').replace('./', '');
      if (path.endsWith(hrefPath)) {
        link.classList.add('active');
      }
      // Home page
      if ((path === '/' || path.endsWith('/index.html') || path.endsWith('/')) && (hrefPath === 'index.html' || hrefPath === '')) {
        link.classList.add('active');
      }
    });
  }

  // ---------- Initialize ----------
  function init() {
    // Wait for PrayTimes to be available
    renderHomePrayerTimes();
    renderTodayPrayerCard();

    // Monthly table (prayer-timings page)
    if (document.getElementById('prayer-table-body')) {
      var now = new Date();
      renderMonthlyTable(now.getFullYear(), now.getMonth());

      // Wire up prev/next month buttons
      var prevBtn = document.getElementById('prev-month');
      var nextBtn = document.getElementById('next-month');
      if (prevBtn) prevBtn.addEventListener('click', prevMonth);
      if (nextBtn) nextBtn.addEventListener('click', nextMonth);
    }

    initHeroSlider();
    initMobileNav();
    initDarkMode();
    initScrollTop();
    initScrollAnimations();
    initContactForm();
    initSignupForm();
    setActiveNavLink();

    // Refresh prayer times every minute
    setInterval(function() {
      renderHomePrayerTimes();
      renderTodayPrayerCard();
    }, 60000);
  }

  // Run on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
