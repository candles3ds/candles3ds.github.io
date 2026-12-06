// Candle database (Supabase). The anon key is public by design: the database only allows
// reading candles, adding new ones, donating to the dome and removing your own candle with its secret.
window.CANDLES_CONFIG = {
  url: '',
  key: '',
  donateUrl: '', // where the DONATE button leads
  aboutUrl: '',  // where the ABOUT ME button leads
};
