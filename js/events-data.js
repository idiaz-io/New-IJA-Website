/* ==========================================================================
   IJA Miami — events and weekly schedule (the single source)

   Everything on the homepage, the Events page, the calendar and the calendar
   downloads reads from this file. To add an event, copy one of the entries in
   DATED_EVENTS and change the details. Events move to "Past programs" by
   themselves once their date has passed in Miami.

   Each entry:
     id          unique, lowercase, no spaces
     date        'YYYY-MM-DD' (endDate for multi-day events)
     startTime / endTime   24-hour 'HH:MM'
     timeLabel   how the time should read on the page
     hijriLabel  optional Hijri date as announced (Shab format)
     type        'community' | 'shahadat' | 'wiladat'
     sponsor     name, 'Available' when sponsorship is open, or ''
     weekly      'tue' or 'thu' when this is that week's regular program
     flyer, links, registrationDeadline   optional
   ========================================================================== */
(function () {
  'use strict';

  var LOCATION_FULL = 'Islamic Jaffaria Association of Miami, Inc., 10554 NW 132nd St, Hialeah Gardens, FL 33018';

  var THURSDAY_TIMING = 'Thursday timing: Salaat 7:30–8:00 PM; Dua-e-Kumail, Ziaraat-e-Warisa, and Sura-e-Yaseen 8:00–8:40 PM; English lecture 8:40–9:05 PM; Urdu lecture 9:05–9:30 PM; Ziaraat at 9:30 PM. Food and Niaz should arrive by 8:15 PM.';

  /* Programs that happen every week. day: 0 = Sunday … 6 = Saturday */
  var WEEKLY = [
    { key: 'ijec', day: 0, start: '09:45', end: '13:30', time: '9:45 AM–1:30 PM', title: 'IJEC Sunday School', note: 'During the school year. Ends with congregational Salat-e-Zuhrain.' },
    { key: 'tue', day: 2, start: '19:30', end: '20:30', time: '7:30–8:30 PM', title: 'Dua-e-Tawassul', note: 'Congregational Dua-e-Tawassul at the center.' },
    { key: 'thu', day: 4, start: '19:30', end: '21:30', time: '7:30–9:30 PM', title: 'Thursday program', note: 'Salaat, Dua-e-Kumail, English and Urdu lectures, and Ziaraat. Niaz should arrive by 8:15 PM.' },
    { key: 'jumma', day: 5, start: '12:20', end: '13:20', time: 'Khutba 12:20 PM · Salaat 12:50 PM', title: 'Jumma Prayers', note: 'Khutba at 12:20 PM sharp, Salaat at 12:50 PM sharp.' }
  ];

  var DATED_EVENTS = [
    {
      id: 'jt1448-dua-1110',
      date: '2026-11-10',
      startTime: '19:30',
      endTime: '20:30',
      timeLabel: '7:30–8:30 PM',
      hijriLabel: '1 Jamadi al-Thani',
      title: 'Tuesday Dua-e-Tawassul Program',
      weekly: 'tue',
      type: 'community',
      sponsor: '',
            summary: 'Congregational Dua-e-Tawassul at the center.',
      desc: 'Tuesday Dua-e-Tawassul, 7:30–8:30 PM. This is the night the moon for Jamadi al-Thani 1448 was seen; Wednesday, November 11, 2026 is the 1st of the month. Dates on this schedule are in Shab format.'
    },
    {
      id: 'jt1448-fatima-shahadat',
      date: '2026-11-12',
      startTime: '19:30',
      endTime: '21:30',
      timeLabel: '7:30–9:30 PM',
      hijriLabel: '3 Jamadi al-Thani',
      title: 'Shahadat of Bibi Fatima (A.S.) & Majlis Isaal-e-Sawaab',
      weekly: 'thu',
      type: 'shahadat',
      sponsor: 'Sr. Tayyeba Zaidi',
            summary: 'Shahadat of Bibi Fatima (A.S.), Majlis Isaal-e-Sawaab, and regular Thursday program.',
      desc: 'Shahadat of Bibi Fatima (A.S.), Majlis Isaal-e-Sawaab of Marhoom Mohsin Zaidi and Marhooma Zahida Khatoon (parents of Sr. Tayyeba Zaidi), and the regular Thursday program. Speaker: Maulana Jaffer Banglori (English and Urdu). First Thursday of Jamadi al-Thani. ' + THURSDAY_TIMING
    },
    {
      id: 'ija-35-years',
      date: '2026-11-14',
      startTime: '18:00',
      endTime: '22:00',
      timeLabel: '6:00 PM (Salat-e-Maghribain)',
      hijriLabel: '5 Jamadi al-Thani',
      title: '35 Years of IJA — Family Celebration',
      type: 'community',
      sponsor: '',
            summary: 'IJA’s 35th Anniversary Family Fun Night celebrating 35 years of faith, community, and togetherness.',
      desc: 'IJA’s 35th Anniversary Family Fun Night. The program started at 6:00 PM with Salaat-e-Maghribain, followed by Family Fun Night with smash burgers, basketball tournament, bake sale, board games, and prizes. 5 Jamadi al-Thani 1448 (Shab format).'
    },
    {
      id: 'jt1448-dua-1117',
      date: '2026-11-17',
      startTime: '19:30',
      endTime: '20:30',
      timeLabel: '7:30–8:30 PM',
      hijriLabel: '8 Jamadi al-Thani',
      title: 'Tuesday Dua-e-Tawassul Program',
      weekly: 'tue',
      type: 'community',
      sponsor: '',
            summary: 'Congregational Dua-e-Tawassul at the center.',
      desc: 'Tuesday Dua-e-Tawassul, 7:30–8:30 PM. 8 Jamadi al-Thani 1448 (Shab format).'
    },
    {
      id: 'jt1448-thu-1119',
      date: '2026-11-19',
      startTime: '19:30',
      endTime: '21:30',
      timeLabel: '7:30–9:30 PM',
      hijriLabel: '10 Jamadi al-Thani',
      title: 'Regular Thursday Program',
      weekly: 'thu',
      type: 'community',
      sponsor: 'Banda-e-Khuda',
            summary: 'Salaat at 7:30 PM, then Dua-e-Kumail, English and Urdu lectures, and Ziaraat. Sponsor: Banda-e-Khuda. Niaz should arrive by 8:15 PM.',
      desc: 'Regular Thursday program. Sponsor: Banda-e-Khuda. ' + THURSDAY_TIMING
    },
    {
      id: 'jt1448-dua-1124',
      date: '2026-11-24',
      startTime: '19:30',
      endTime: '20:30',
      timeLabel: '7:30–8:30 PM',
      hijriLabel: '15 Jamadi al-Thani',
      title: 'Tuesday Dua-e-Tawassul Program',
      weekly: 'tue',
      type: 'community',
      sponsor: '',
            summary: 'Congregational Dua-e-Tawassul at the center.',
      desc: 'Tuesday Dua-e-Tawassul, 7:30–8:30 PM. 15 Jamadi al-Thani 1448 (Shab format).'
    },
    {
      id: 'jt1448-thu-1126',
      date: '2026-11-26',
      startTime: '19:30',
      endTime: '21:30',
      timeLabel: '7:30–9:30 PM',
      hijriLabel: '17 Jamadi al-Thani',
      title: 'Regular Thursday Program (Thanksgiving)',
      weekly: 'thu',
      type: 'community',
      sponsor: 'Available',
            summary: 'Thanksgiving Thursday program. Sponsorship is open.',
      desc: 'Regular Thursday program on Thanksgiving. Sponsorship is open. ' + THURSDAY_TIMING
    },
    {
      id: 'jt1448-fatima-wiladat',
      date: '2026-11-28',
      startTime: '19:30',
      endTime: '21:30',
      timeLabel: 'Evening program',
      hijriLabel: '19 Jamadi al-Thani',
      title: 'Wiladat of Bibi Fatima (A.S.)',
      type: 'wiladat',
      sponsor: 'Available',
            homePinned: true,
      summary: 'The program is on the 19th in Shab format; the actual Wiladat date is the 20th of Jamadi al-Thani. Sponsorship is open.',
      desc: 'Wiladat of Bibi Fatima (A.S.). The program is held on the 19th in Shab format; the actual Wiladat date is the 20th of Jamadi al-Thani. Sponsorship is open.'
    },
    {
      id: 'jt1448-khan-1203',
      date: '2026-12-03',
      startTime: '19:30',
      endTime: '21:30',
      timeLabel: '7:30–9:30 PM',
      hijriLabel: '24 Jamadi al-Thani',
      title: 'Thursday Program & Majlis Isaal-e-Sawaab',
      weekly: 'thu',
      type: 'community',
      sponsor: 'The Khan Brothers',
            summary: 'Majlis for Marhoom Agha Tahir Khan and Marhoom Agha Faisal Khan, with the regular Thursday program. Sponsor: The Khan Brothers.',
      desc: 'Regular Thursday program with Majlis Isaal-e-Sawaab of Marhoom Agha Tahir Khan (S/O Agha Mohammed Baqer), father of the Khan brothers, and Majlis Isaal-e-Sawaab of Marhoom Agha Faisal Khan (S/O Agha Tahir Khan), brother of the Khan brothers. Sponsor: The Khan Brothers. ' + THURSDAY_TIMING
    },
    {
      id: 'shia-matchmaking-2026',
      date: '2026-12-05',
      allDay: true,
      startTime: '09:00',
      endTime: '18:00',
      timeLabel: 'Full Day Event',
      metaBadge: 'Registration $100 USD · Deadline Extended to Nov 27, 2026',
      registrationDeadline: '2026-11-27',
      closedBadge: 'Registration closed Nov 27, 2026',
      title: 'Shia Matchmaking Event (Singles, Ages 25–40)',
      type: 'community',
      sponsor: '',
            homePinned: true,
      summary:
        'Full-day 21st Shia Matchmaking Event for singles (men & women ages 25–40), co-hosted with North American Shia Matchmaking and NASIMCO. Registration is $100 USD; limited spots available — registration deadline extended until November 27, 2026. Mandatory Islamic dress code (women: hijab, loose-fitting clothing, long sleeves; men: business casual).',
      extraLine:
        'Questions: Sr. Shakeela Hazuri (786) 488-6999 · Sr. Hina Rizvi (786) 205-9515 · Sr. Kulsum Dharamshi (647) 888-5066 (WhatsApp only) · shiamatchmaking.to@gmail.com · events@ijamiami.org',
      desc:
        'Full-day 21st Shia Matchmaking Event for single men and women ages 25–40 at IJA Miami (10554 NW 132nd St, Hialeah Gardens, FL 33018), presented by Islamic Jaffaria Association of Miami, Inc., North American Shia Matchmaking, and NASIMCO. Registration: $100 USD (limited spots; registration deadline extended until November 27, 2026). Islamic dress code mandatory — Women: hijab, loose-fitting clothing, and long sleeves; Men: business casual. Register — Men: https://nasimco.org/miami-males | Women: https://nasimco.org/miami-females. Contacts: Sister Shakeela Hazuri (786) 488-6999, Sister Hina Rizvi (786) 205-9515, Sister Kulsum Dharamshi (647) 888-5066 (WhatsApp only), shiamatchmaking.to@gmail.com, or events@ijamiami.org.',
      flyer: {
        src: 'assets/events/shia-matchmaking-2026.jpg?v=20261127',
        width: 1122,
        height: 1402,
        alt: 'Shia Matchmaking Event flyer — Saturday, December 5, 2026 full day event at IJA Miami for single men and women ages 25 to 40, presented by Islamic Jaffaria Association Inc., North American Shia Matchmaking, and NASIMCO. Registration $100 USD, registration deadline extended to November 27, 2026.',
        caption: 'Shia Matchmaking Event — Saturday, December 5, 2026 · Full Day Event · Deadline extended: Register by Nov 27, 2026'
      },
      links: [
        { label: 'Register (Men)', href: 'https://nasimco.org/miami-males', style: 'primary' },
        { label: 'Register (Women)', href: 'https://nasimco.org/miami-females', style: 'gold' }
      ]
    },
    {
      id: 'jt1448-dua-1208',
      date: '2026-12-08',
      startTime: '19:30',
      endTime: '20:30',
      timeLabel: '7:30–8:30 PM',
      hijriLabel: '29 Jamadi al-Thani',
      title: 'Tuesday Dua-e-Tawassul Program',
      weekly: 'tue',
      type: 'community',
      sponsor: '',
            summary: 'Congregational Dua-e-Tawassul at the center.',
      desc: 'Tuesday Dua-e-Tawassul, 7:30–8:30 PM. 29 Jamadi al-Thani 1448 (Shab format).'
    },
    {
      id: 'qazwini-2026',
      date: '2026-07-18',
      endDate: '2026-07-19',
      displayDay: '18–19',
      startTime: '19:30',
      endTime: '22:30',
      timeLabel: '7:30–10:30 PM · Visiting Scholar',
      title: 'Visiting Scholar: Syed Jawad Qazwini at IJA',
      type: 'community',
      sponsor: '',
            calendarSplitDates: ['2026-07-18', '2026-07-19'],
      summary:
        'Two-evening lecture series with visiting scholar Syed Jawad Qazwini at IJA Miami. Congregational Salat-e-Maghribain followed by English lecture, interactive Q&A, and community dinner.',
      desc: 'Two-evening visiting scholar lecture series (July 18–19, 2026) with Syed Jawad Qazwini at IJA Miami: Salat-e-Maghribain, English lecture, Q&A, and dinner.'
    },
    {
      id: 'muharram-2026',
      date: '2026-06-15',
      endDate: '2026-06-30',
      displayDay: '15–30',
      startTime: '19:30',
      endTime: '22:30',
      timeLabel: '7:30 PM Nightly · Muharram 1448 AH',
      title: 'Month of Muharram — Commemorating Shahadat of Imam Hussain (A.S.)',
      type: 'shahadat',
      sponsor: '',
            summary:
        'Nightly Ashra-e-Majalis and Azadari programs commemorating the martyrdom of Imam Hussain (A.S.) and the martyrs of Karbala: Salat-e-Maghribain, Marsiya, Majlis, Matam, Ziyarat Ashura, and Niyaz.',
      desc: 'Nightly Muharram Azadari programs (June 15 – June 30, 2026) commemorating the Shahadat of Imam Hussain (A.S.) at IJA Miami.'
    },
    {
      id: 'strong-family-2026',
      date: '2026-06-13',
      startTime: '12:00',
      endTime: '21:30',
      timeLabel: '12:00 PM Seminar & Evening Program · Guest Speaker',
      title: 'Building a Strong Family (Inspired by Ahlulbayt) — Br. Jalal Moughania',
      type: 'community',
      sponsor: '',
            summary:
        'Interactive daytime seminar and evening lecture exploring marriage, parenting, and resilient family life guided by the teachings of the Ahlulbayt (A.S.) with guest speaker Br. Jalal Moughania.',
      desc: 'Interactive family workshop and evening lecture inspired by the teachings of the Ahlulbayt (A.S.) with Br. Jalal Moughania at IJA Miami.'
    },
    {
      id: 'imam-taqi-2026',
      date: '2026-05-14',
      startTime: '20:15',
      endTime: '22:15',
      timeLabel: '8:15–10:15 PM · Commemoration',
      title: 'Commemorating Shahadat of Imam Muhammad al-Taqi (A.S.) & Barsi Majlis',
      type: 'shahadat',
      sponsor: '',
            summary:
        'Congregational Salat-e-Maghribain, Holy Qur’an recitation, Marsiya, Majlis commemorating the martyrdom of the 9th Imam, Muhammad al-Jawad al-Taqi (A.S.) & Barsi Majlis, Ziyarat, and Niyaz.',
      desc: 'Congregational Maghribain prayers, Quran recitation, Marsiya, Majlis commemorating the martyrdom of Imam Muhammad al-Taqi (A.S.) & Barsi Majlis, Ziyarat, and Niyaz.'
    }
  ];

  /* Hijri months, and the Shia Ithna-Ashari observances shown on the calendar.
     Keys are 'month-day' in the Hijri calendar. Exact dates follow the moon sighting. */
  var HIJRI_MONTHS = [
    'Muharram',
    'Safar',
    "Rabi' al-Awwal",
    "Rabi' al-Thani",
    'Jumada al-Awwal',
    'Jumada al-Thaniyah',
    'Rajab',
    "Sha'ban",
    'Ramadan',
    'Shawwal',
    "Dhu al-Qi'dah",
    'Dhu al-Hijjah'
  ];

  var OBSERVANCES = {
    '1-1': { title: 'Islamic New Year (1st Muharram)', type: 'commemoration', desc: 'Beginning of the Hijri year and start of Muharram Azadari majalis commemorating Imam Hussain (A.S.).' },
    '1-9': { title: "Tasu'a of Muharram", type: 'shahadat', desc: '9th of Muharram — Night of Ashura majlis and commemoration of Hazrat Abbas ibn Ali (A.S.) and the companions of Karbala.' },
    '1-10': { title: 'Day of Ashura — Shahadat of Imam Hussain (A.S.)', type: 'shahadat', desc: '10th of Muharram — Day-long Amaal, Majlis-e-Aza, Ziyarat Ashura, and Sham-e-Ghariban at IJA Miami.' },
    '1-25': { title: 'Shahadat of Imam Ali Zayn al-Abidin (A.S.)', type: 'shahadat', desc: 'Commemorating the martyrdom of the 4th Imam, Ali ibn al-Hussain Zayn al-Abidin (A.S.).' },
    '2-7': { title: 'Shahadat / Wiladat Commemoration (7th Safar)', type: 'shahadat', desc: 'Commemorative Majlis according to Shia tradition.' },
    '2-20': { title: "Arba'een of Imam Hussain (A.S.)", type: 'shahadat', desc: '20th of Safar — Chehlum / Arbaeen Majlis, Ziyarat Arbaeen recitation, and congregational mourning.' },
    '2-28': { title: 'Wafat of Prophet Muhammad (S.A.W.W.) & Shahadat of Imam Hasan (A.S.)', type: 'shahadat', desc: '28th of Safar — Commemorating the passing of the Holy Prophet (S.A.W.W.) and martyrdom of Imam Hasan al-Mujtaba (A.S.).' },
    '2-30': { title: 'Shahadat of Imam Ali al-Ridha (A.S.)', type: 'shahadat', desc: 'End of Safar — Majlis commemorating the martyrdom of the 8th Imam, Ali ibn Musa al-Ridha (A.S.).' },
    '3-8': { title: 'Shahadat of Imam Hasan al-Askari (A.S.)', type: 'shahadat', desc: '8th of Rabi al-Awwal — Commemorating the martyrdom of the 11th Imam, Hasan al-Askari (A.S.).' },
    '3-9': { title: 'Eid al-Zahra / Imamat of Imam al-Mahdi (A.J.T.F.)', type: 'wiladat', desc: '9th of Rabi al-Awwal — Marking the beginning of the Imamat of Sahib al-Zaman (A.J.T.F.).' },
    '3-17': { title: 'Wiladat of Prophet Muhammad (S.A.W.W.) & Imam Jafar al-Sadiq (A.S.)', type: 'wiladat', desc: '17th of Rabi al-Awwal — Joyous Milad celebration honoring the Holy Prophet (S.A.W.W.) and the 6th Imam, Jafar al-Sadiq (A.S.).' },
    '4-8': { title: 'Wiladat of Imam Hasan al-Askari (A.S.)', type: 'wiladat', desc: '8th of Rabi al-Thani — Celebration of the birth of the 11th Imam, Hasan al-Askari (A.S.).' },
    '5-5': { title: 'Wiladat of Sayyida Zaynab bint Ali (S.A.)', type: 'wiladat', desc: '5th of Jumada al-Awwal — Celebrating the birth of Sayyida Zaynab al-Kubra (S.A.), heroine of Karbala.' },
    '5-13': { title: 'Ayyam-e-Fatimiyyah — Shahadat of Sayyida Fatima Zahra (S.A.)', type: 'shahadat', desc: '13th of Jumada al-Awwal (75-day narration) — Fatimiyyah Majlis commemorating Sayyida Fatima al-Zahra (S.A.).' },
    '6-3': { title: 'Shahadat of Sayyida Fatima al-Zahra (S.A.)', type: 'shahadat', desc: '3rd of Jumada al-Thaniyah (95-day narration) — Fatimiyyah Majlis-e-Aza at IJA Miami.' },
    '6-20': { title: 'Wiladat of Sayyida Fatima al-Zahra (S.A.)', type: 'wiladat', desc: '20th of Jumada al-Thaniyah — Joyous Jashn celebrating the birth of the Lady of Light, Fatima al-Zahra (S.A.).' },
    '7-1': { title: 'Wiladat of Imam Muhammad al-Baqir (A.S.)', type: 'wiladat', desc: '1st of Rajab — Celebrating the birth of the 5th Imam, Muhammad al-Baqir (A.S.).' },
    '7-3': { title: 'Shahadat of Imam Ali al-Hadi al-Naqi (A.S.)', type: 'shahadat', desc: '3rd of Rajab — Commemorating the martyrdom of the 10th Imam, Ali al-Hadi (A.S.).' },
    '7-10': { title: 'Wiladat of Imam Muhammad al-Taqi al-Jawad (A.S.)', type: 'wiladat', desc: '10th of Rajab — Celebrating the birth of the 9th Imam, Muhammad al-Jawad (A.S.).' },
    '7-13': { title: 'Wiladat of Imam Ali ibn Abi Talib (A.S.)', type: 'wiladat', desc: '13th of Rajab — Grand Jashn celebrating the birth of Amir al-Muminin Imam Ali (A.S.) inside the Holy Kaaba.' },
    '7-15': { title: 'Wafat of Sayyida Zaynab bint Ali (S.A.)', type: 'shahadat', desc: '15th of Rajab — Majlis commemorating Sayyida Zaynab bint Ali (S.A.).' },
    '7-25': { title: 'Shahadat of Imam Musa al-Kadhim (A.S.)', type: 'shahadat', desc: '25th of Rajab — Majlis and taboot commemoration of the 7th Imam, Musa ibn Jafar al-Kadhim (A.S.).' },
    '7-27': { title: "Eid al-Mab'ath — Prophetic Mission", type: 'wiladat', desc: '27th of Rajab — Celebrating the appointment of Prophet Muhammad (S.A.W.W.) and special daytime/evening Amaal.' },
    '8-3': { title: 'Wiladat of Imam Hussain (A.S.)', type: 'wiladat', desc: '3rd of Shaban — Joyous celebration honoring the birth of Sayyid al-Shuhada Imam Hussain (A.S.).' },
    '8-4': { title: 'Wiladat of Hazrat Abbas ibn Ali (A.S.)', type: 'wiladat', desc: '4th of Shaban — Celebrating the birth of Qamar Bani Hashim Hazrat Abbas (A.S.).' },
    '8-5': { title: 'Wiladat of Imam Ali Zayn al-Abidin (A.S.)', type: 'wiladat', desc: '5th of Shaban — Celebrating the birth of the 4th Imam, Zayn al-Abidin (A.S.).' },
    '8-15': { title: 'Mid-Shaban — Wiladat of Imam al-Mahdi (A.J.T.F.)', type: 'wiladat', desc: '15th of Shaban — Night of Amaal, Dua Kumayl, Ariza, and Jashn celebrating the 12th Imam, Sahib al-Asr wal-Zaman (A.J.T.F.).' },
    '9-1': { title: '1st of Holy Month of Ramadan', type: 'community', desc: 'Nightly congregational Salat-e-Maghribain, Iftar ($8/person sponsorship), Dua-e-Iftitah, Quran recitation, and lecture at IJA Miami.' },
    '9-10': { title: 'Wafat of Umm al-Muminin Sayyida Khadija (S.A.)', type: 'shahadat', desc: '10th of Ramadan — Barsi & Majlis commemorating Sayyida Khadija al-Kubra (S.A.).' },
    '9-15': { title: 'Wiladat of Imam Hasan al-Mujtaba (A.S.)', type: 'wiladat', desc: '15th of Ramadan — Iftar and Milad program celebrating the 2nd Imam, Hasan ibn Ali (A.S.).' },
    '9-19': { title: '1st Laylat al-Qadr & Zarbat of Imam Ali (A.S.)', type: 'shahadat', desc: '19th Night of Ramadan — Amaal of Shab-e-Qadr, Dua al-Jawshan al-Kabir, Quran on head, and Majlis of Shab-e-Zarbat.' },
    '9-21': { title: 'Shahadat of Amir al-Muminin Imam Ali (A.S.) & 2nd Laylat al-Qadr', type: 'shahadat', desc: '21st of Ramadan — Night Amaal of Laylat al-Qadr and Majlis-e-Shahadat of Imam Ali ibn Abi Talib (A.S.).' },
    '9-23': { title: '3rd Laylat al-Qadr (Night of Destiny)', type: 'community', desc: '23rd Night of Ramadan — All-night Amaal of Laylat al-Qadr, Surah Ankabut, Surah Rum, Surah Dukhan, and Dua Jawshan Kabir.' },
    '10-1': { title: 'Eid al-Fitr Morning Prayers & Celebration', type: 'wiladat', desc: '1st of Shawwal (subject to crescent moon sighting) — Takbeerat, Salat al-Eid, Khutba, and community Eid refreshments.' },
    '10-25': { title: 'Shahadat of Imam Jafar al-Sadiq (A.S.)', type: 'shahadat', desc: '25th of Shawwal — Majlis commemorating the martyrdom of the 6th Imam, Jafar ibn Muhammad al-Sadiq (A.S.).' },
    '11-11': { title: 'Wiladat of Imam Ali al-Ridha (A.S.)', type: 'wiladat', desc: '11th of Dhu al-Qidah — Jashn celebrating the birth of the 8th Imam, Ali ibn Musa al-Ridha (A.S.).' },
    '11-29': { title: 'Shahadat of Imam Muhammad al-Taqi (A.S.)', type: 'shahadat', desc: 'End of Dhu al-Qidah — Majlis commemorating the martyrdom of the 9th Imam, Muhammad al-Jawad al-Taqi (A.S.).' },
    '12-7': { title: 'Shahadat of Imam Muhammad al-Baqir (A.S.)', type: 'shahadat', desc: '7th of Dhu al-Hijjah — Majlis commemorating the martyrdom of the 5th Imam, Muhammad al-Baqir (A.S.).' },
    '12-9': { title: 'Day of Arafah — Dua of Imam Hussain (A.S.)', type: 'community', desc: '9th of Dhu al-Hijjah — Afternoon congregational recitation of Dua Arafah of Imam Hussain (A.S.).' },
    '12-10': { title: 'Eid al-Adha Congregational Prayers', type: 'wiladat', desc: '10th of Dhu al-Hijjah — Salat al-Eid, Khutba, and community celebration.' },
    '12-15': { title: 'Wiladat of Imam Ali al-Hadi al-Naqi (A.S.)', type: 'wiladat', desc: '15th of Dhu al-Hijjah — Celebrating the birth of the 10th Imam, Ali al-Hadi (A.S.).' },
    '12-18': { title: 'Eid al-Ghadir — Grand Celebration', type: 'wiladat', desc: '18th of Dhu al-Hijjah — Grand Eid-e-Akbar Jashn celebrating the proclamation of Wilayah of Imam Ali (A.S.) at Ghadir Khumm.' },
    '12-24': { title: 'Eid al-Mubahala', type: 'wiladat', desc: '24th of Dhu al-Hijjah — Commemorating the historic event of Mubahala honoring the Panjatan Pak (A.S.).' }
  };

  window.IJA_EVENTS = { LOCATION_FULL: LOCATION_FULL, THURSDAY_TIMING: THURSDAY_TIMING, WEEKLY: WEEKLY, DATED_EVENTS: DATED_EVENTS, HIJRI_MONTHS: HIJRI_MONTHS, OBSERVANCES: OBSERVANCES };
})();
