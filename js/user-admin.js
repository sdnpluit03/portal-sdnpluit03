// ==========================================
// MANAJEMEN USER & RESET PASSWORD (ADMIN)
// ==========================================
window.loadUsers = async function() {
    if (currentRole !== 'admin') return;
    const tbody = document.getElementById('tabel-users');
    tbody.innerHTML = '<tr><td colspan="3" class="px-5 py-8 text-center text-slate-400">Memuat daftar user...</td></tr>';
    const { data, error } = await db.from('profiles').select('*').order('nama_lengkap', { ascending: true });
    if (error) {
        tbody.innerHTML = `<tr><td colspan="3" class="px-5 py-8 text-center text-red-500">Error: ${error.message}</td></tr>`;
        return;
    }
    allUsers = data || [];
    renderUsers();
};

function renderUsers() {
    const kw = document.getElementById('search-user').value.toLowerCase().trim();
    const list = allUsers.filter(u => (u.nama_lengkap || '').toLowerCase().includes(kw) || (u.role || '').toLowerCase().includes(kw));
    const tbody = document.getElementById('tabel-users');
    if (list.length === 0) {
        tbody.innerHTML = '<tr><td colspan="3" class="px-5 py-8 text-center text-slate-400">User tidak ditemukan.</td></tr>';
        return;
    }
    tbody.innerHTML = list.map(u => `
        <tr class="hover:bg-slate-50">
            <td class="px-5 py-3 font-bold text-slate-900">${escHtml(u.nama_lengkap) || '-'}</td>
            <td class="px-5 py-3"><span class="px-2.5 py-1 rounded-full text-xs font-bold uppercase bg-blue-50 text-blue-700">${escHtml(u.role)}</span></td>
            <td class="px-5 py-3 text-right whitespace-nowrap">
                <select onchange="updateUserRole('${u.id}', this.value)" class="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-bold bg-white">
                    <option value="admin" ${u.role === 'admin' ? 'selected' : ''}>ADMIN</option>
                    <option value="guru" ${u.role === 'guru' ? 'selected' : ''}>GURU</option>
                    <option value="tendik" ${u.role === 'tendik' ? 'selected' : ''}>TENDIK</option>
                    <option value="siswa" ${u.role === 'siswa' ? 'selected' : ''}>SISWA</option>
                </select>
                <button onclick="resetUserPassword('${escHtml(u.id)}', this.dataset.nama)" data-nama="${escHtml(u.nama_lengkap || '')}"
                    class="ml-1.5 px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold transition">
                    Reset PW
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
