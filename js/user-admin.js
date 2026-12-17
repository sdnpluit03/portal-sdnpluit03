// ==========================================
// MANAJEMEN USER & RESET PASSWORD (ADMIN)
// ==========================================
let uPage = 0, uTotal = 0; const U_SIZE = 50;
window.loadUsers = async function(resetPage) {
    if (currentRole !== 'admin') return;
    renderAkunMassal(); if (resetPage === true) uPage = 0;
    const tbody = document.getElementById('tabel-users'), g = id => (document.getElementById(id) || {}).value || '';
    tbody.innerHTML = '<tr><td colspan="3" class="px-5 py-8 text-center text-slate-400">Memuat daftar user...</td></tr>';
    let q = db.from('profiles').select('*', { count: 'exact' }).order('nama_lengkap', { ascending: true }).order('id').range(uPage * U_SIZE, uPage * U_SIZE + U_SIZE - 1);
    if (g('filter-role')) q = q.eq('role', g('filter-role'));
    const st = g('filter-status');
    if (st === 'aktif') q = q.eq('perlu_aktivasi', false); else if (st === 'belum') q = q.eq('perlu_aktivasi', true).lt('gagal_verifikasi', 5); else if (st === 'terkunci') q = q.eq('perlu_aktivasi', true).gte('gagal_verifikasi', 5);
    const kw = g('search-user').replace(/[,()%*]/g, ' ').trim(); if (kw) q = q.or(`nama_lengkap.ilike.%${kw}%,nip_atau_nisn.ilike.%${kw}%`);
    const { data, error, count } = await q;
    if (error) { tbody.innerHTML = `<tr><td colspan="3" class="px-5 py-8 text-center text-red-500">Error: ${escHtml(error.message)}</td></tr>`; return; }
    allUsers = data || []; uTotal = count || 0;
    if (!allUsers.length && uPage > 0) { uPage = 0; return loadUsers(); }
    renderUsers(); renderUserPager();
};
window.userHalaman = function(d) { uPage = Math.max(0, uPage + d); loadUsers(); };
function renderUserPager() {
    const el = document.getElementById('users-pager'); if (!el) return;
    const dari = uTotal ? uPage * U_SIZE + 1 : 0, sampai = Math.min(uTotal, (uPage + 1) * U_SIZE), cls = 'px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-40';
    el.innerHTML = `<span>Menampilkan <b class="text-slate-700">${dari}-${sampai}</b> dari <b class="text-slate-700">${uTotal.toLocaleString('id-ID')}</b> akun</span><span class="flex gap-2"><button class="${cls}" ${uPage === 0 ? 'disabled' : ''} onclick="userHalaman(-1)">&lsaquo; Sebelumnya</button><button class="${cls}" ${sampai >= uTotal ? 'disabled' : ''} onclick="userHalaman(1)">Berikutnya &rsaquo;</button></span>`;
}

function renderUsers() {
    const list = allUsers;
    const tbody = document.getElementById('tabel-users');
    if (list.length === 0) {
        tbody.innerHTML = '<tr><td colspan="3" class="px-5 py-8 text-center text-slate-400">User tidak ditemukan.</td></tr>';
        return;
    }
    tbody.innerHTML = list.map(u => `
        <tr class="hover:bg-slate-50">
            <td class="px-5 py-3 font-bold text-slate-900">${escHtml(u.nama_lengkap) || '-'}<div class="text-[11px] font-normal text-slate-500">${escHtml(u.nip_atau_nisn) || ''}</div></td>
            <td class="px-5 py-3"><span class="px-2.5 py-1 rounded-full text-xs font-bold uppercase bg-blue-50 text-blue-700">${escHtml(u.role)}</span> ${akunStatus(u)}</td>
            <td class="px-5 py-3 text-right whitespace-nowrap">
                <select onchange="updateUserRole('${u.id}', this.value)" class="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-bold bg-white">
                    <option value="admin" ${u.role === 'admin' ? 'selected' : ''}>ADMIN</option>
                    <option value="guru" ${u.role === 'guru' ? 'selected' : ''}>GURU</option>
                    <option value="tendik" ${u.role === 'tendik' ? 'selected' : ''}>TENDIK</option>
                    <option value="siswa" ${u.role === 'siswa' ? 'selected' : ''}>SISWA</option>
                </select>
                ${u.perlu_aktivasi && !u.terverifikasi ? `<button onclick="verifikasiManual('${escHtml(u.id)}', this.dataset.nama)" data-nama="${escHtml(u.nama_lengkap || '')}" class="ml-1.5 px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 text-xs font-bold transition">Lewati verifikasi</button>` : ''}
                <button onclick="resetKeAwal('${escHtml(u.id)}', this.dataset.nama)" data-nama="${escHtml(u.nama_lengkap || '')}"
                    class="ml-1.5 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold transition">Reset ke awal</button>
                <button onclick="resetUserPassword('${escHtml(u.id)}', this.dataset.nama)" data-nama="${escHtml(u.nama_lengkap || '')}"
                    class="ml-1.5 px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold transition">
                    Set PW
                </button>
            </td>
        </tr>
    `).join('');
}

window.updateUserRole = async function(userId, newRole) {
    if (currentRole !== 'admin') return;
    const { error } = await db.from('profiles').update({ role: newRole }).eq('id', userId);
    if (error) alert('Gagal ubah role: ' + error.message);
    else loadUsers();
};

window.resetUserPassword = async function(userId, nama) {
    if (currentRole !== 'admin') return;
    const newPass = prompt(`Masukkan password baru untuk ${nama} (minimal 8 karakter):`);
    if (!newPass) return;
    if (newPass.trim().length < 8) {
        alert('Gagal: Password minimal 8 karakter!');
        return;
    }

    const { error } = await db.rpc('admin_reset_password', {
        target_user_id: userId,
        new_password: newPass.trim()
    });

    if (error) alert('Gagal reset password: ' + error.message);
    else alert(`Berhasil! Password untuk ${nama} sudah diganti menjadi: ${newPass.trim()}`);
};

document.getElementById('btn-open-pass').addEventListener('click', () => {
    document.getElementById('pass-form').reset();
    document.getElementById('pass-msg').classList.add('hidden');
    document.getElementById('pass-modal').classList.remove('hidden');
});

document.getElementById('pass-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const p1 = document.getElementById('new-pass').value;
    const p2 = document.getElementById('confirm-pass').value;
    const msg = document.getElementById('pass-msg');

    if (p1 !== p2) {
        msg.textContent = 'Konfirmasi password tidak cocok!';
        msg.className = 'text-xs font-semibold p-2.5 rounded-lg bg-red-50 text-red-600';
        return;
    }

    const btn = document.getElementById('btn-save-pass');
    btn.textContent = 'Menyimpan...';
    btn.disabled = true;

    const { error } = await db.auth.updateUser({ password: p1 });
    btn.textContent = 'Simpan Password Baru';
    btn.disabled = false;

    if (error) {
        msg.textContent = 'Gagal: ' + error.message;
        msg.className = 'text-xs font-semibold p-2.5 rounded-lg bg-red-50 text-red-600';
    } else {
        msg.textContent = 'Password berhasil diubah!';
        msg.className = 'text-xs font-semibold p-2.5 rounded-lg bg-emerald-50 text-emerald-700';
        setTimeout(() => closeModal('pass-modal'), 1200);
    }
});

function akunStatus(u) {
    if (u.perlu_aktivasi && (u.gagal_verifikasi || 0) >= 5) return '<span class="px-2 py-1 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700">TERKUNCI</span>';
    if (u.perlu_aktivasi) return '<span class="px-2 py-1 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700">BELUM AKTIF</span>';
    return '<span class="px-2 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700">AKTIF</span>';
}
window.resetKeAwal = async function(userId, nama) {
    if (currentRole !== 'admin') return;
    if (!confirm(`Kembalikan akun ${nama} ke kondisi awal?\n\nPassword menjadi sama dengan username (NISN/NIP), dan pengguna wajib aktivasi lagi saat login.`)) return;
    const { error } = await db.rpc('admin_reset_ke_awal', { target: userId });
    if (error) alert('Gagal reset: ' + error.message); else { alert('Akun dikembalikan ke kondisi awal.'); loadUsers(); }
};
window.verifikasiManual = async function(userId, nama) {
    if (currentRole !== 'admin') return;
    if (!confirm(`Lewati verifikasi data untuk ${nama}?\n\nPengguna tetap wajib mengganti password saat login pertama.`)) return;
    const { error } = await db.rpc('admin_verifikasi_manual', { target: userId });
    if (error) alert('Gagal: ' + error.message); else loadUsers();
};
function renderAkunMassal() {
    const box = document.getElementById('akun-massal'); if (!box || box.dataset.ok) return; box.dataset.ok = '1';
    const b = 'bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-bold px-4 py-2.5 rounded-xl transition';
    box.innerHTML = `<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 mb-5 space-y-3"><div><h3 class="font-extrabold text-slate-900">Akun massal</h3><p class="text-xs text-slate-500">Username dan password awal sama dengan NISN (siswa) atau NIP/NIKKI (pegawai). Pengguna wajib mengganti password dan membuktikan data pribadinya saat login pertama.</p></div>
        <div class="flex flex-wrap gap-2"><button class="${b}" onclick="akunMassal('siswa')">Buat akun siswa</button><button class="${b}" onclick="akunMassal('pegawai')">Buat akun pegawai</button><button class="${b}" onclick="akunMassal('migrasi')">Pindahkan akun pegawai lama ke NIP</button></div>
        <div class="pt-3 border-t border-slate-100 space-y-2"><div><h4 class="text-sm font-extrabold text-rose-700">Hapus akun massal</h4><p class="text-xs text-slate-500">Membatalkan pembuatan akun. Hanya akun login yang dihapus, data siswa dan pegawai tetap ada. Akun admin dan akun Anda sendiri tidak pernah ikut terhapus. Akun bisa dibuat lagi lewat tombol di atas.</p></div>
        <label class="flex items-center gap-2 text-xs text-slate-600"><input id="akun-hapus-aktif" type="checkbox"> Termasuk akun yang sudah diaktivasi pemiliknya (bawaan: hanya yang belum aktif)</label>
        <div class="flex flex-wrap gap-2"><button class="bg-white border border-rose-300 hover:bg-rose-50 text-rose-700 text-xs font-bold px-4 py-2.5 rounded-xl transition" onclick="akunHapusMassal('siswa')">Hapus akun siswa</button><button class="bg-white border border-rose-300 hover:bg-rose-50 text-rose-700 text-xs font-bold px-4 py-2.5 rounded-xl transition" onclick="akunHapusMassal('pegawai')">Hapus akun pegawai (guru &amp; tendik)</button></div></div>
        <div id="akun-massal-hasil" class="text-xs text-slate-600"></div></div>`;
}
window.akunMassal = async function(jenis) {
    const nm = { siswa: 'membuat akun untuk semua siswa yang belum punya akun', pegawai: 'membuat akun untuk semua pegawai yang belum punya akun', migrasi: 'memindahkan login semua akun pegawai lama (kecuali admin) ke NIP/NIKKI. Password lama tetap. Login pakai email tidak berlaku lagi' }[jenis];
    if (currentRole !== 'admin' || !confirm('Anda akan ' + nm + '.\n\nLanjutkan?')) return;
    const out = document.getElementById('akun-massal-hasil'), tot = { dibuat: 0, dipindah: 0, dilewati: 0, gagal: 0 }, masalah = [];
    let offset = 0, putaran = 0;
    for (;;) {
        out.textContent = `Memproses... (kelompok ${++putaran}) dibuat ${tot.dibuat}, dipindah ${tot.dipindah}, dilewati ${tot.dilewati}, gagal ${tot.gagal}`;
        const { data, error } = await db.functions.invoke('buat-akun-massal', { body: { jenis, offset, batas: 40 } });
        if (error || !data || data.error) { out.innerHTML = `<span class="text-rose-700 font-bold">Berhenti: ${escHtml(error ? error.message : (data && data.error) || 'tidak ada respons')}</span>`; return; }
        ['dibuat', 'dipindah', 'dilewati', 'gagal'].forEach(k => { tot[k] += data[k] || 0; }); (data.masalah || []).forEach(m => { if (masalah.length < 60) masalah.push(m); });
        offset = data.next_offset; if (data.selesai || putaran > 80) break;
    }
    out.innerHTML = `<div class="rounded-xl border border-emerald-300 bg-emerald-50 p-3"><b>Selesai.</b> Dibuat ${tot.dibuat}, dipindah ${tot.dipindah}, dilewati ${tot.dilewati}, gagal ${tot.gagal}.${masalah.length ? `<div class="mt-2 text-rose-700 space-y-0.5 max-h-40 overflow-y-auto">${masalah.map(m => `<div>${escHtml(m)}</div>`).join('')}</div>` : ''}</div>`;
    loadUsers();
};

window.akunHapusMassal = async function(jenis) {
    if (currentRole !== 'admin') return;
    const out = document.getElementById('akun-massal-hasil'), aktif = !!document.getElementById('akun-hapus-aktif').checked, label = jenis === 'siswa' ? 'siswa' : 'pegawai (guru dan tendik)';
    const hint = m => /admin_hitung_hapus_akun|admin_hapus_akun_massal|schema cache/i.test(m || '') ? '\n\nJalankan dulu sql/r12_hapus_akun_massal.sql di Supabase (SQL Editor).' : '';
    const c = await db.rpc('admin_hitung_hapus_akun', { p_jenis: jenis, p_termasuk_aktif: aktif });
    if (c.error) return alert('Gagal menghitung: ' + c.error.message + hint(c.error.message));
    if (!c.data) return alert('Tidak ada akun ' + label + ' yang memenuhi syarat untuk dihapus.' + (aktif ? '' : '\n(Akun yang sudah diaktivasi tidak ikut dihitung. Centang opsinya bila ingin ikut dihapus.)'));
    const ok = prompt(`Akan MENGHAPUS ${c.data} akun ${label}${aktif ? ' (termasuk yang sudah aktif)' : ' yang belum diaktivasi'}.\nPengguna tidak akan bisa login lagi. Data siswa/pegawai tidak dihapus. Tindakan ini tidak bisa dibatalkan.\n\nKetik HAPUS untuk melanjutkan:`);
    if (ok === null) return; if (ok.trim() !== 'HAPUS') return alert('Dibatalkan. Kata konfirmasi tidak sesuai.');
    const tot = { dihapus: 0, gagal: 0 }, masalah = []; let cur = null, putaran = 0;
    for (;;) {
        out.textContent = `Menghapus... (kelompok ${++putaran}) terhapus ${tot.dihapus}, gagal ${tot.gagal}`;
        const { data, error } = await db.rpc('admin_hapus_akun_massal', { p_jenis: jenis, p_termasuk_aktif: aktif, p_setelah: cur, p_batas: 40 });
        if (error || !data) { out.innerHTML = `<span class="text-rose-700 font-bold">Berhenti: ${escHtml(error ? error.message : 'tidak ada respons')}</span> Terhapus sejauh ini ${tot.dihapus}.`; loadUsers(); return; }
        tot.dihapus += data.dihapus || 0; tot.gagal += data.gagal || 0; (data.masalah || []).forEach(m => { if (masalah.length < 40) masalah.push(m); });
        cur = data.terakhir; if (data.selesai || putaran > 400) break;
    }
    out.innerHTML = `<div class="rounded-xl border border-emerald-300 bg-emerald-50 p-3"><b>Selesai.</b> ${tot.dihapus} akun terhapus, ${tot.gagal} gagal.${masalah.length ? `<div class="mt-2 text-rose-700 space-y-0.5 max-h-40 overflow-y-auto">${masalah.map(m => `<div>${escHtml(m)}</div>`).join('')}</div>` : ''}</div>`;
    loadUsers();
};
