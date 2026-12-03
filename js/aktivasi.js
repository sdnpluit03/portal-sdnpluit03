// ==========================================
// AKTIVASI AKUN (login pertama): verifikasi data pribadi + ganti password
// ==========================================
let aktSiswa = false;
window.selesaiAktivasi = function() { location.reload(); };
window.tampilAktivasi = function(profile, user) {
    aktSiswa = (profile.role || '').toLowerCase() === 'siswa';
    loginView.classList.add('hidden'); dashboardView.classList.add('hidden');
    const verif = document.getElementById('akt-verif'), terkunci = (profile.gagal_verifikasi || 0) >= 5;
    document.getElementById('akt-verif-wrap').classList.toggle('hidden', !!profile.terverifikasi);
    document.getElementById('akt-label').textContent = aktSiswa ? 'Tanggal lahir (untuk membuktikan ini akun Anda)' : '4 digit terakhir NIK (untuk membuktikan ini akun Anda)';
    verif.type = aktSiswa ? 'date' : 'text'; verif.maxLength = aktSiswa ? 10 : 4; verif.inputMode = aktSiswa ? 'text' : 'numeric'; verif.value = '';
    document.getElementById('akt-nama').textContent = profile.nama_lengkap || user.email;
    document.getElementById('akt-msg').classList.add('hidden');
    document.getElementById('akt-username').value = user.email.split('@')[0];
    document.getElementById('akt-submit').disabled = terkunci;
    if (terkunci) aktPesan('Akun terkunci karena 5 kali salah. Minta admin sekolah untuk mereset akun Anda.', true);
    document.getElementById('aktivasi-modal').classList.remove('hidden');
};
function aktPesan(t, err) { const m = document.getElementById('akt-msg'); m.textContent = t; m.className = 'text-xs font-semibold p-2.5 rounded-lg ' + (err ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-700'); }
document.getElementById('akt-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const p1 = document.getElementById('akt-p1').value, p2 = document.getElementById('akt-p2').value, uname = document.getElementById('akt-username').value;
    const btn = document.getElementById('akt-submit'), needVerif = !document.getElementById('akt-verif-wrap').classList.contains('hidden');
    if (p1.length < 8) return aktPesan('Password baru minimal 8 karakter.', true);
    if (p1 === uname) return aktPesan('Password baru tidak boleh sama dengan username.', true);
    if (p1 !== p2) return aktPesan('Konfirmasi password tidak cocok.', true);
    if (needVerif && !document.getElementById('akt-verif').value.trim()) return aktPesan('Isi data pembuktian terlebih dahulu.', true);
    btn.disabled = true; btn.textContent = 'Memproses...';
    const reset = () => { btn.disabled = false; btn.textContent = 'Aktifkan Akun'; };
    if (needVerif) {
        const { data, error } = await db.rpc('verifikasi_akun', { p_input: document.getElementById('akt-verif').value.trim() });
        if (error) { reset(); return aktPesan('Gagal memverifikasi: ' + error.message, true); }
        if (!data || !data.ok) {
            if (data && data.tanpa_data) { reset(); return aktPesan('Data pembuktian Anda belum tersedia di sekolah. Hubungi admin untuk aktivasi manual.', true); }
            if (data && data.terkunci) { btn.textContent = 'Terkunci'; return aktPesan('Akun terkunci karena 5 kali salah. Minta admin sekolah untuk mereset akun Anda.', true); }
            reset(); return aktPesan('Data tidak cocok. Sisa percobaan: ' + ((data && data.sisa) ?? 0) + '.', true);
        }
    }
    const up = await db.auth.updateUser({ password: p1 });
    if (up.error && !/different from the old/i.test(up.error.message)) { reset(); return aktPesan('Gagal mengganti password: ' + up.error.message, true); }
    const fin = await db.rpc('selesaikan_aktivasi');
    if (fin.error) { reset(); return aktPesan('Gagal menyelesaikan aktivasi: ' + fin.error.message, true); }
    aktPesan('Akun aktif. Memuat portal...', false); setTimeout(() => selesaiAktivasi(), 700);
});
document.getElementById('akt-keluar').addEventListener('click', async () => { await db.auth.signOut(); location.reload(); });
