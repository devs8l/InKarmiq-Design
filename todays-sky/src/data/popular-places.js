// The places the transits page needs before the full list (src/data/locations.js, ~1 MB gzip) has loaded:
// the default place and the suggestions shown for an empty search, in that order. Copied from locations.js;
// tests/locations.test.js checks they still match it.

export const POPULAR_PLACES = Object.freeze([
  {"name":"Ujjain, India","lat":23.1765,"lng":75.7885},
  {"name":"New Delhi, India","lat":28.6139,"lng":77.209},
  {"name":"Mumbai, India","lat":19.076,"lng":72.8777},
  {"name":"Bengaluru, India","lat":12.9716,"lng":77.5946},
  {"name":"Varanasi, India","lat":25.3176,"lng":82.9739},
  {"name":"Indore, India","lat":22.7196,"lng":75.8577},
  {"name":"Chennai, India","lat":13.0827,"lng":80.2707},
  {"name":"Kolkata, India","lat":22.5726,"lng":88.3639},
  {"name":"Hyderabad, India","lat":17.385,"lng":78.4867},
  {"name":"Pune, India","lat":18.5204,"lng":73.8567},
  {"name":"Rishikesh, India","lat":30.0869,"lng":78.2676},
  {"name":"Haridwar, India","lat":29.9457,"lng":78.1642},
]);

export const DEFAULT_PLACE = POPULAR_PLACES[0]; // Ujjain, India
