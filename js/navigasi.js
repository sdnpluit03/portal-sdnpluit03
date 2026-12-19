// ==========================================
// NAVIGASI (Profil dulu, lalu menu fitur)
// ==========================================
const NAV_ICON = { profil: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z', siswa: 'M15 7a3 3 0 11-6 0 3 3 0 016 0zM3 20v-1a6 6 0 0112 0v1M17 11a3 3 0 100-6M21 20v-1a5 5 0 00-4-4.9', nilai: 'M9 12l2 2 4-4M7 4h10a2 2 0 012 2v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6a2 2 0 012-2z', absensi: 'M8 7V3m8 4V3M4 11h16M5 5h14a1 1 0 011 1v14a1 1 0 01-1 1H5a1 1 0 01-1-1V6a1 1 0 011-1z', kunjungan: 'M3 12l9-9 9 9M5 10v10h5v-6h4v6h5V10', rombel: 'M4 6h16M4 12h16M4 18h16', mapel: 'M4 19.5A2.5 2.5 0 016.5 17H20M4 19.5A2.5 2.5 0 006.5 22H20V2H6.5A2.5 2.5 0 004 4.5v15z', pegawai: 'M4 8h16v11H4zM9 8V5h6v3', users: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z', csv: 'M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3M12 4v12m0 0l-4-4m4 4l4-4', riwayat: 'M12 8v4l3 2M21 12a9 9 0 11-18 0 9 9 0 0118 0z', surat: 'M9 12h6m-6 4h6M7 4h7l5 5v11a1 1 0 01-1 1H7a1 1 0 01-1-1V5a1 1 0 011-1z', mutasi: 'M8 7h12m0 0l-4-4m4 4l-4 4M16 17H4m0 0l4 4m-4-4l4-4', dashboard: 'M3 13h4v8H3zM10 3h4v18h-4zM17 9h4v12h-4z' };
const NAV_BASE = 'flex items-center gap-3 w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-bold transition';
const NAV_OFF = 'text-blue-100 hover:bg-white/10', NAV_ON = 'bg-white text-blue-800 shadow border-l-4 border-amber-400';
const NAV_ITEMS = [
    ['profil', 'Profil', ['admin', 'guru', 'tendik', 'siswa'], 'UTAMA'],
    ['dashboard', 'Dashboard', ['admin', 'guru', 'tendik'], 'UTAMA'],
    ['siswa', 'Data Peserta Didik', ['admin', 'guru', 'tendik'], 'AKADEMIK & DATA'],
    ['mutasi', 'Mutasi & Kenaikan Kelas', ['admin', 'tendik'], 'AKADEMIK & DATA'],
    ['nilai', 'Input Nilai', ['admin', 'guru'], 'AKADEMIK & DATA'],
    ['absensi', 'Absensi', ['admin', 'guru', 'tendik'], 'AKADEMIK & DATA'],
    ['kunjungan', 'Kunjungan Siswa', ['admin', 'guru', 'tendik'], 'AKADEMIK & DATA'],
    ['surat', 'Surat Tugas', ['admin', 'guru', 'tendik'], 'AKADEMIK & DATA'],
    ['rombel', 'Rombel', ['admin'], 'ADMINISTRASI'],
    ['mapel', 'Master Mapel', ['admin'], 'ADMINISTRASI'],
    ['pegawai', 'Pegawai', ['admin'], 'ADMINISTRASI'],
    ['users', 'User & Role', ['admin'], 'ADMINISTRASI'],
    ['csv', 'Impor / Ekspor', ['admin'], 'ADMINISTRASI'],
    ['riwayat', 'Riwayat Perubahan', ['admin'], 'ADMINISTRASI']
];
window.toggleSidebar = function(open) {
    const sb = document.getElementById('sidebar'), on = open === undefined ? sb.classList.contains('-translate-x-full') : open;
    sb.classList.toggle('-translate-x-full', !on); document.getElementById('sb-overlay').classList.toggle('hidden', !on);
};
let navActive = 'profil';
function buildNavMenu() {
    let last = '';
    document.getElementById('nav-menu').innerHTML = NAV_ITEMS.filter(i => i[2].includes(currentRole)).map(i => {
        const head = i[3] !== last ? `<div class="px-3.5 pt-4 pb-1 text-[10px] font-bold tracking-widest text-blue-300/80">${i[3]}</div>` : ''; last = i[3];
        return head + `<button type="button" id="nm-${i[0]}" onclick="navTo('${i[0]}')" class="${NAV_BASE} ${NAV_OFF}"><svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="${NAV_ICON[i[0]]}"/></svg><span>${i[1]}</span></button>`;
    }).join('');
}
function navShowOnly(k) {
    ['siswa', 'rombel', 'mapel', 'pegawai', 'users', 'profil-pegawai', 'absensi', 'nilai', 'kunjungan', 'csv', 'riwayat', 'surat', 'mutasi', 'dashboard'].forEach(s => {
        const el = document.getElementById('section-' + s); if (el) el.classList.toggle('hidden', s !== k);
    });
}
window.navTo = function(v) {
    navActive = v;
    if (v === 'profil') { if (currentRole === 'siswa') navShowOnly('siswa'); else openPegawaiProfileModal(); }
    else if (v === 'absensi') openAbsensi();
    else if (v === 'nilai') { navShowOnly('nilai'); initNilai(); }
    else if (v === 'kunjungan') { navShowOnly('kunjungan'); initKunjungan(); }
    else if (v === 'csv' && currentRole === 'admin') { navShowOnly('csv'); initCsv(); }
    else if (v === 'riwayat' && currentRole === 'admin') { navShowOnly('riwayat'); initRiwayat(); }
    else if (v === 'mapel' && currentRole === 'admin') { navShowOnly('mapel'); initMapel(); }
    else if (v === 'surat') { navShowOnly('surat'); initSurat(); }
    else if (v === 'dashboard' && currentRole !== 'siswa') { navShowOnly('dashboard'); initDashboard(); }
    else if (v === 'mutasi' && (currentRole === 'admin' || currentRole === 'tendik')) { navShowOnly('mutasi'); initMutasi(); }
    else if (currentRole === 'admin') switchTab(v);
    else navShowOnly('siswa');
    document.getElementById('welcome-hero').classList.toggle('hidden', v !== 'profil');
    document.getElementById('stats-row').classList.toggle('hidden', !(v === 'siswa' && currentRole !== 'siswa'));
    document.getElementById('admin-tabs').classList.add('hidden');
    NAV_ITEMS.forEach(i => { const b = document.getElementById('nm-' + i[0]); if (b) b.className = NAV_BASE + ' ' + (i[0] === v ? NAV_ON : NAV_OFF); });
    const cur = NAV_ITEMS.find(i => i[0] === v); document.getElementById('page-title').textContent = cur ? cur[1] : 'Portal';
    const d = new Date(), y = d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1;
    const ta = document.getElementById('ta-badge'); ta.textContent = 'TA ' + y + '/' + (y + 1);
    document.getElementById('user-avatar').textContent = ((document.getElementById('user-name').textContent || '?').trim()[0] || '?').toUpperCase();
    toggleSidebar(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
};
