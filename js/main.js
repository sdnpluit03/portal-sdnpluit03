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

// status layanan TU di footer (WIB, Senin-Jumat 07.00-15.00), sama dengan web utama
function updateOpenStatus() {
    const el = document.getElementById('open-status'); if (!el) return;
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Jakarta', weekday: 'short', hour: 'numeric', hourCycle: 'h23' }).formatToParts(new Date()).map(x => [x.type, x.value]));
    const open = !['Sat', 'Sun'].includes(p.weekday) && +p.hour >= 7 && +p.hour < 15;
    el.className = 'mt-3 inline-flex items-center gap-2 text-xs font-semibold rounded-full px-3 py-1 ' + (open ? 'bg-emerald-500/15 text-emerald-300' : 'bg-slate-800 text-slate-400');
    el.innerHTML = `<span class="w-2 h-2 rounded-full ${open ? 'bg-emerald-400' : 'bg-slate-500'}"></span>${open ? 'Sedang buka' : 'Sedang tutup'}`;
}
updateOpenStatus(); setInterval(updateOpenStatus, 60000);
