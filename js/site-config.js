/* ==========================================================================
   IJA Miami — site settings
   The few values that people (not developers) will need to change.
   ========================================================================== */
window.IJA_CONFIG = {
  /* Coordinates used for the Jafari prayer-time calculation */
  LAT: 25.7617,
  LNG: -80.1918,

  /* Hijri date shown on the site is calculated, then shifted by this many days
     to match the local moon sighting. Adjust at the start of each Hijri month:
     0 = as calculated, -1 = one day earlier, 1 = one day later. */
  HIJRI_ADJUST: -1,

  /* Mailboxes */
  GENERAL_EMAIL: 'events@ijamiami.org',
  AALIM_EMAIL: 'aalim@ijamiami.org',

  /* Resident Aalim's direct line. Leave empty until he confirms the number;
     the page then shows the centre phone instead. Format: '+13055551234' */
  AALIM_PHONE: '',

  /* Fundraising thermometer. The treasurer updates `raised` and `asOf`. */
  CAMPAIGN: { goal: 100000, raised: 0, asOf: '' },

  /* Stripe payment links */
  STRIPE: {
    monthly20: 'https://buy.stripe.com/dRmfZa4L74IGbdI7tydjO03',
    custom: 'https://donate.stripe.com/28EaEQgtP6QOgy23didjO0a',
    family: 'https://buy.stripe.com/00waEQ4L7cb8gy2aFKdjO08',
    individual: 'https://buy.stripe.com/cNi4gsgtP8YWftYeW0djO09'
  }
};
