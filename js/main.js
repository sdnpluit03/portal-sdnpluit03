db.auth.onAuthStateChange((ev) => {
    if (ev === 'SIGNED_OUT' && !dashboardView.classList.contains('hidden')) location.reload();
});

checkSession();

// penanda lingkungan: strip merah di atas halaman saat memakai database staging
if (APP_ENV === 'staging') {
    const b = document.createElement('div');
    b.textContent = 'MODE STAGING - data uji, bukan data asli';
    b.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:99999;background:#dc2626;color:#fff;font:700 11px sans-serif;text-align:center;padding:3px';
    document.body.appendChild(b);
}

