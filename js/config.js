// config.js - satu-satunya tempat pengaturan koneksi Supabase.
// "production" dipakai di app.sdnpluit03.com. "staging" otomatis dipakai di beta.sdnpluit03.com atau localhost.
const APP_ENV = (location.hostname.indexOf('beta.') === 0 || location.hostname === 'localhost') ? 'staging' : 'production';
const SUPABASE_CONFIG = {
    production: { url: "https://dgrqcysdrhydllwqjtht.supabase.co", key: "sb_publishable_c_D8HzLyf0_QH-g9v0FUPQ_jm2ZVlBN" },
    staging: { url: "https://ntyqxsutzwnuaovgyjmu.supabase.co", key: "sb_publishable_yVBeBrcs9qQ547i6bd_mKA_zh7AYhCx" }
};
const SUPABASE_URL = SUPABASE_CONFIG[APP_ENV].url;
const SUPABASE_ANON_KEY = SUPABASE_CONFIG[APP_ENV].key;
const db = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
