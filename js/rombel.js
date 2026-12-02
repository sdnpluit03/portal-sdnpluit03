// ==========================================
// SETTING KELAS, WALI KELAS & MIGRASI / ACAK SISWA (ADMIN)
// ==========================================
async function getGuruOptionsList() {
    if (allUsers.length === 0) {
        const { data } = await db.from('profiles').select('*').order('nama_lengkap', { ascending: true });
        allUsers = data || [];
    }
    if (allPegawai.length === 0) {
        const { data } = await db.from('master_pegawai').select('*');
        allPegawai = data || [];
    }
    if (allPegawai.length > 0) {
        return allPegawai.map(p => {
            const nama = p.nama_lengkap || p.nama || `Pegawai #${p.id}`;
            const jbt = p.jenis_ptk || p.jabatan || '';
            return {
                id: String(p.id),
                label: jbt ? `${nama} (${jbt})` : nama
            };
        });
    }
    const guruUsers = allUsers.filter(u => ['guru', 'admin'].includes((u.role || '').toLowerCase()));
    return guruUsers.map(u => ({
        id: String(u.id),
        label: `${u.nama_lengkap || 'Tanpa Nama'} (${(u.role || '').toUpperCase()})`
    }));
}

window.initRombelManagement = async function() {
    if (currentRole !== 'admin') return;
    const guruOpts = await getGuruOptionsList();
    const waliSel = document.getElementById('new-rombel-wali');
    waliSel.innerHTML = '<option value="">-- Pilih Wali Kelas --</option>' +
        guruOpts.map(g => `<option value="${g.id}">${escHtml(g.label)}</option>`).join('');

    const rombelSet = [...new Set(allSiswa.map(s => s.rombel_saat_ini).filter(Boolean))].sort();
    const srcSel = document.getElementById('mig-source-rombel');
    srcSel.innerHTML = '<option value="">-- Pilih Rombel Asal --</option>' +
        rombelSet.map(r => {
            const cnt = allSiswa.filter(s => s.rombel_saat_ini === r && (s.status_siswa || 'Aktif') === 'Aktif').length;
            return `<option value="${escHtml(r)}">${escHtml(r)} (${cnt} siswa aktif)</option>`;
        }).join('');

    await loadTahunAjaranList();
};

async function loadTahunAjaranList() {
    const sel = document.getElementById('select-tahun-ajaran');
    const { data, error } = await db.from('tahun_ajaran').select('*').order('id', { ascending: false });
    if (error) {
        sel.innerHTML = `<option value="">Error: ${escHtml(error.message)}</option>`;
        return;
    }
    allTahunAjaran = data || [];
    if (allTahunAjaran.length === 0) {
        sel.innerHTML = '<option value="">-- Belum ada Tahun Ajaran --</option>';
        document.getElementById('tabel-rombel-ta').innerHTML =
            '<tr><td colspan="5" class="px-5 py-8 text-center text-slate-400">Klik "+ Tahun Ajaran" di kanan atas untuk membuat periode baru.</td></tr>';
        return;
    }

    const prevVal = sel.value;
    sel.innerHTML = allTahunAjaran.map(ta => {
        const label = ta.nama || ta.tahun_ajaran || ta.kode || `TA #${ta.id}`;
        const activeTag = ta.is_aktif ? ' ★ (AKTIF)' : '';
        return `<option value="${ta.id}">${escHtml(label)}${activeTag}</option>`;
    }).join('');

    if (prevVal && allTahunAjaran.some(t => String(t.id) === String(prevVal))) {
        sel.value = prevVal;
    } else {
        const activeTA = allTahunAjaran.find(t => t.is_aktif) || allTahunAjaran[0];
        sel.value = activeTA.id;
    }
    await loadRombelByTA();
}

window.onChangeTahunAjaran = () => loadRombelByTA();

window.tambahTahunAjaranBaru = async function() {
    const namaTA = prompt('Masukkan nama Tahun Ajaran baru (contoh: 2026/2027):', '2026/2027');
    if (!namaTA || !namaTA.trim()) return;

    const { error } = await db.from('tahun_ajaran').insert([{
        nama: namaTA.trim(),
        is_aktif: allTahunAjaran.length === 0
    }]);

    if (error) alert('Gagal membuat Tahun Ajaran: ' + error.message);
    else await loadTahunAjaranList();
};

window.setTahunAjaranAktif = async function() {
    const taId = document.getElementById('select-tahun-ajaran').value;
    if (!taId) return;
    await db.from('tahun_ajaran').update({ is_aktif: false }).neq('id', taId);
    const { error } = await db.from('tahun_ajaran').update({ is_aktif: true }).eq('id', taId);
    if (error) alert('Gagal mengaktifkan TA: ' + error.message);
    else {
        alert('Tahun Ajaran berhasil dijadikan Aktif!');
        await loadTahunAjaranList();
    }
};

window.tambahRombelBaru = async function() {
    const taId = document.getElementById('select-tahun-ajaran').value;
    if (!taId) {
        alert('Pilih atau buat Tahun Ajaran terlebih dahulu!');
        return;
    }
    const tingkat = parseInt(document.getElementById('new-rombel-tingkat').value, 10);
    const namaRombel = document.getElementById('new-rombel-nama').value.trim();
    const waliId = document.getElementById('new-rombel-wali').value || null;

    if (!namaRombel) {
        alert('Nama rombel wajib diisi (contoh: Kelas 1 A).');
        return;
    }

    const parsedTaId = /^\d+$/.test(String(taId)) ? parseInt(taId, 10) : taId;
    const parsedWaliId = waliId && /^\d+$/.test(String(waliId)) ? parseInt(waliId, 10) : (waliId || null);

    const insertObj = {
        tahun_ajaran_id: parsedTaId,
        nama_rombel: namaRombel,
        wali_kelas_id: parsedWaliId
    };
    if (currentRombelList.length === 0 || Object.prototype.hasOwnProperty.call(currentRombelList[0], 'tingkat')) {
        insertObj.tingkat = tingkat;
    }

    let { error } = await db.from('rombel').insert([insertObj]);
    if (error && error.message && error.message.includes("column") && error.message.includes("tingkat")) {
        delete insertObj.tingkat;
        ({ error } = await db.from('rombel').insert([insertObj]));
    }

    if (error) {
        alert('Gagal menambah rombel: ' + error.message);
    } else {
        document.getElementById('new-rombel-nama').value = '';
        await loadRombelByTA();
    }
};

window.loadRombelByTA = async function() {
    const taId = document.getElementById('select-tahun-ajaran').value;
    const tbody = document.getElementById('tabel-rombel-ta');
    if (!taId) return;

    const taObj = allTahunAjaran.find(t => String(t.id) === String(taId));
    document.getElementById('rombel-ta-subtitle').textContent =
        `Periode: ${taObj ? (taObj.nama || taObj.tahun_ajaran || taId) : taId}`;

    tbody.innerHTML = '<tr><td colspan="5" class="px-5 py-8 text-center text-slate-400">Memuat daftar rombel...</td></tr>';

    let { data: rombels, error } = await db
        .from('rombel')
        .select('*')
        .eq('tahun_ajaran_id', taId)
        .order('nama_rombel', { ascending: true });

    if (error) {
        tbody.innerHTML = `<tr><td colspan="5" class="px-5 py-8 text-center text-red-500">Error: ${error.message}</td></tr>`;
        return;
    }

    const deriveTingkat = (r) => {
        if (r.tingkat !== undefined && r.tingkat !== null && r.tingkat !== '') return parseInt(r.tingkat, 10) || 99;
        const m = (r.nama_rombel || '').match(/\b([1-6])\b/) || (r.nama_rombel || '').match(/[1-6]/);
        return m ? parseInt(m[1], 10) : 99;
    };

    currentRombelList = (rombels || []).map(r => ({
        ...r,
        _tingkat: deriveTingkat(r)
    })).sort((a, b) => a._tingkat - b._tingkat || (a.nama_rombel || '').localeCompare(b.nama_rombel || ''));
    const guruOpts = await getGuruOptionsList();

    const { data: anggotaList } = await db
        .from('anggota_rombel')
        .select('rombel_id, siswa_id')
        .in('rombel_id', currentRombelList.map(r => r.id));

    const countMap = {};
    (anggotaList || []).forEach(a => {
        countMap[a.rombel_id] = (countMap[a.rombel_id] || 0) + 1;
    });

    if (currentRombelList.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="px-5 py-8 text-center text-slate-400">Belum ada rombel di Tahun Ajaran ini. Tambahkan melalui form di atas.</td></tr>';
    } else {
        tbody.innerHTML = currentRombelList.map(r => {
            const jml = countMap[r.id] ?? allSiswa.filter(s => s.rombel_saat_ini === r.nama_rombel).length;
            return `
                <tr class="hover:bg-slate-50">
                    <td class="px-5 py-3 font-bold text-slate-700">Kelas ${r._tingkat !== 99 ? r._tingkat : '-'}</td>
                    <td class="px-5 py-3 font-extrabold text-blue-900">${escHtml(r.nama_rombel)}</td>
                    <td class="px-5 py-3">
                        <select onchange="updateWaliKelasRombel('${r.id}', this.value)"
                            class="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold bg-white max-w-xs">
                            <option value="">-- Belum ditentukan --</option>
                            ${guruOpts.map(g => `<option value="${g.id}" ${String(g.id) === String(r.wali_kelas_id) ? 'selected' : ''}>${escHtml(g.label)}</option>`).join('')}
                        </select>
                    </td>
                    <td class="px-5 py-3 text-center">
                        <span class="px-2.5 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700">${jml} siswa</span>
                    </td>
                    <td class="px-5 py-3 text-right">
                        <button onclick="hapusRombel('${escHtml(r.id)}', this.dataset.nama)" data-nama="${escHtml(r.nama_rombel)}"
                            class="text-xs font-bold text-red-600 hover:bg-red-50 px-2.5 py-1.5 rounded-lg transition">
                            Hapus
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    renderTargetRombelMigrasi();
    await loadGuruRombelList(guruOpts);
};

async function loadGuruRombelList(guruOpts) {
    const rSel = document.getElementById('gr-rombel-select');
    const pSel = document.getElementById('gr-pegawai-select');
    const tbody = document.getElementById('tabel-guru-rombel');
    if (!rSel || !pSel || !tbody) return;

    rSel.innerHTML = '<option value="">-- Pilih Rombel --</option>' +
        currentRombelList.map(r => `<option value="${r.id}">${escHtml(r.nama_rombel)}</option>`).join('');
    pSel.innerHTML = '<option value="">-- Pilih Guru --</option>' +
        (guruOpts || []).map(g => `<option value="${g.id}">${escHtml(g.label)}</option>`).join('');

    if (currentRombelList.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="px-4 py-6 text-center text-slate-400">Belum ada rombel pada TA ini.</td></tr>';
        return;
    }

    const { data: grData, error } = await db
        .from('guru_rombel')
        .select('*')
        .in('rombel_id', currentRombelList.map(r => r.id));

    if (error) {
        tbody.innerHTML = `<tr><td colspan="4" class="px-4 py-6 text-center text-amber-700">Tabel guru_rombel belum dibuat (jalankan setup_rbac_guru_rombel.sql di Supabase).</td></tr>`;
        return;
    }

    if (!grData || grData.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="px-4 py-6 text-center text-slate-400">Belum ada penugasan guru mapel / pendamping.</td></tr>';
        return;
    }

    const rMap = Object.fromEntries(currentRombelList.map(r => [String(r.id), r.nama_rombel]));
    const gMap = Object.fromEntries((guruOpts || []).map(g => [String(g.id), g.label]));

    tbody.innerHTML = grData.map(item => `
        <tr class="hover:bg-slate-50">
            <td class="px-4 py-2.5 font-bold text-blue-900">${escHtml(rMap[String(item.rombel_id)] || item.rombel_id)}</td>
            <td class="px-4 py-2.5 font-semibold text-slate-800">${escHtml(gMap[String(item.pegawai_id)] || item.pegawai_id)}</td>
            <td class="px-4 py-2.5 text-slate-600">${escHtml(item.mata_pelajaran) || '-'}</td>
            <td class="px-4 py-2.5 text-right">
                <button onclick="hapusGuruRombel(${item.id})" class="text-xs font-bold text-red-600 hover:bg-red-50 px-2 py-1 rounded">Hapus</button>
            </td>
        </tr>
    `).join('');
}

window.tambahGuruRombel = async function() {
    const rombelId = document.getElementById('gr-rombel-select').value;
    const pegawaiId = document.getElementById('gr-pegawai-select').value;
    const mapel = document.getElementById('gr-mapel-input').value.trim();

    if (!rombelId || !pegawaiId) {
        alert('Pilih Rombel dan Guru terlebih dahulu!');
        return;
    }

    const { error } = await db.from('guru_rombel').upsert([{
        rombel_id: parseInt(rombelId, 10),
        pegawai_id: parseInt(pegawaiId, 10),
        mata_pelajaran: mapel || null
    }], { onConflict: 'rombel_id,pegawai_id' });

    if (error) alert('Gagal menugaskan guru: ' + error.message);
    else {
        document.getElementById('gr-mapel-input').value = '';
        await loadRombelByTA();
    }
};

window.hapusGuruRombel = async function(id) {
    const { error } = await db.from('guru_rombel').delete().eq('id', id);
    if (error) alert('Gagal menghapus penugasan: ' + error.message);
    else await loadRombelByTA();
};

window.updateWaliKelasRombel = async function(rombelId, waliId) {
    const parsedWaliId = waliId && /^\d+$/.test(String(waliId)) ? parseInt(waliId, 10) : (waliId || null);
    const parsedRombelId = /^\d+$/.test(String(rombelId)) ? parseInt(rombelId, 10) : rombelId;
    const { error } = await db
        .from('rombel')
        .update({ wali_kelas_id: parsedWaliId })
        .eq('id', parsedRombelId);
    if (error) alert('Gagal menyimpan wali kelas: ' + error.message);
};

window.hapusRombel = async function(rombelId, nama) {
    if (!confirm(`Hapus rombel "${nama}" dari Tahun Ajaran ini?`)) return;
    const { error } = await db.from('rombel').delete().eq('id', rombelId);
    if (error) alert('Gagal menghapus rombel: ' + error.message);
    else loadRombelByTA();
};

window.previewSumberMigrasi = function() {
    const srcRombel = document.getElementById('mig-source-rombel').value;
    const infoEl = document.getElementById('mig-source-info');
    if (!srcRombel) {
        infoEl.textContent = 'Pilih rombel asal untuk melihat jumlah siswa aktif.';
        return;
    }
    const list = allSiswa.filter(s => s.rombel_saat_ini === srcRombel && (s.status_siswa || 'Aktif') === 'Aktif');
    const lk = list.filter(s => (s.jenis_kelamin_siswa || '').toUpperCase() === 'L').length;
    const pr = list.filter(s => (s.jenis_kelamin_siswa || '').toUpperCase() === 'P').length;
    infoEl.innerHTML = `Total <b>${list.length} siswa aktif</b> (L: ${lk}, P: ${pr}) siap diproses.`;
};

window.renderTargetRombelMigrasi = function() {
    const mode = document.getElementById('mig-mode').value;
    const descEl = document.getElementById('mig-mode-desc');
    const box = document.getElementById('mig-target-container');

    if (mode === 'graduate') {
        descEl.textContent = 'Menandai seluruh siswa rombel asal menjadi status "Lulus" (untuk Kelas 6).';
        box.innerHTML = '<p class="text-emerald-700 font-semibold">Tidak perlu rombel tujuan — siswa akan berstatus Lulus.</p>';
        return;
    }

    if (currentRombelList.length === 0) {
        box.innerHTML = '<p class="text-slate-400">Belum ada rombel tujuan di Tahun Ajaran ini.</p>';
        return;
    }

    if (mode === 'direct') {
        descEl.textContent = 'Memindahkan seluruh siswa rombel asal ke 1 rombel tujuan.';
        box.innerHTML = `
            <select id="mig-single-target" class="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-bold">
                ${currentRombelList.map(r => `<option value="${r.id}">${escHtml(r.nama_rombel)} ${r._tingkat !== 99 ? `(Kls ${r._tingkat})` : ''}</option>`).join('')}
            </select>
        `;
    } else {
        descEl.textContent = 'Mengacak dan membagi siswa secara merata (Laki-laki & Perempuan seimbang) ke rombel yang dicentang.';
        box.innerHTML = currentRombelList.map(r => `
            <label class="flex items-center gap-2 py-1 px-2 rounded hover:bg-white cursor-pointer">
                <input type="checkbox" class="mig-multi-target rounded border-slate-300 text-blue-700" value="${r.id}">
                <span class="font-semibold text-slate-800">${escHtml(r.nama_rombel)}</span>
                ${r._tingkat !== 99 ? `<span class="text-slate-400">(Kls ${r._tingkat})</span>` : ''}
            </label>
        `).join('');
    }
};

function fisherYatesShuffle(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

window.eksekusiPenempatanSiswa = async function() {
    const srcRombel = document.getElementById('mig-source-rombel').value;
    if (!srcRombel) {
        alert('Pilih Rombel Asal terlebih dahulu!');
        return;
    }

    const siswaList = allSiswa.filter(s => s.rombel_saat_ini === srcRombel && (s.status_siswa || 'Aktif') === 'Aktif');
    if (siswaList.length === 0) {
        alert('Tidak ada siswa aktif di rombel asal tersebut.');
        return;
    }

    const mode = document.getElementById('mig-mode').value;
    const syncMaster = document.getElementById('mig-sync-master').checked;
    const btn = document.getElementById('btn-eksekusi-migrasi');

    if (mode === 'graduate') {
        if (!confirm(`Luluskan ${siswaList.length} siswa dari "${srcRombel}"?`)) return;
        btn.disabled = true;
        btn.textContent = 'Memproses kelulusan...';
        const ids = siswaList.map(s => s.id);
        const { error } = await db.from('master_siswa').update({ status_siswa: 'Lulus' }).in('id', ids);
        btn.disabled = false;
        btn.textContent = 'Jalankan Penempatan Siswa';
        if (error) alert('Gagal memproses kelulusan: ' + error.message);
        else {
            alert(`Berhasil meluluskan ${siswaList.length} siswa!`);
            await loadSiswa();
            await initRombelManagement();
        }
        return;
    }

    let assignments = [];
    if (mode === 'direct') {
        const targetId = document.getElementById('mig-single-target')?.value;
        const targetObj = currentRombelList.find(r => String(r.id) === String(targetId));
        if (!targetObj) {
            alert('Pilih rombel tujuan terlebih dahulu!');
            return;
        }
        if (!confirm(`Migrasi langsung ${siswaList.length} siswa dari "${srcRombel}" ke "${targetObj.nama_rombel}"?`)) return;
        assignments = siswaList.map(s => ({ siswa: s, rombel: targetObj }));
    } else {
        const checkedIds = [...document.querySelectorAll('.mig-multi-target:checked')].map(el => el.value);
        const targets = currentRombelList.filter(r => checkedIds.includes(String(r.id)));
        if (targets.length < 2) {
            alert('Untuk mode Acak Merata, centang minimal 2 rombel tujuan!');
            return;
        }
        if (!confirm(`Acak merata ${siswaList.length} siswa dari "${srcRombel}" ke ${targets.length} rombel tujuan?`)) return;

        const laki = fisherYatesShuffle(siswaList.filter(s => (s.jenis_kelamin_siswa || '').toUpperCase() === 'L'));
        const perempuan = fisherYatesShuffle(siswaList.filter(s => (s.jenis_kelamin_siswa || '').toUpperCase() === 'P'));
        const lainnya = fisherYatesShuffle(siswaList.filter(s => !['L', 'P'].includes((s.jenis_kelamin_siswa || '').toUpperCase())));
        const combined = [...laki, ...perempuan, ...lainnya];

        combined.forEach((s, idx) => {
            assignments.push({ siswa: s, rombel: targets[idx % targets.length] });
        });
    }

    btn.disabled = true;
    btn.textContent = 'Menyimpan penempatan...';

    const anggotaRows = assignments.map(item => ({
        rombel_id: item.rombel.id,
        siswa_id: item.siswa.id
    }));
    const { error: errAnggota } = await db
        .from('anggota_rombel')
        .upsert(anggotaRows, { onConflict: 'rombel_id,siswa_id' });

    if (errAnggota) {
        console.warn('Info anggota_rombel:', errAnggota.message);
    }

    if (syncMaster) {
        const groupedByRombelName = {};
        assignments.forEach(item => {
            const rName = item.rombel.nama_rombel;
            if (!groupedByRombelName[rName]) groupedByRombelName[rName] = [];
            groupedByRombelName[rName].push(item.siswa.id);
        });

        for (const [rName, ids] of Object.entries(groupedByRombelName)) {
            const { error: errUpd } = await db
                .from('master_siswa')
                .update({ rombel_saat_ini: rName })
                .in('id', ids);
            if (errUpd) {
                alert(`Gagal memperbarui rombel_saat_ini untuk ${rName}: ${errUpd.message}`);
                btn.disabled = false;
                btn.textContent = 'Jalankan Penempatan Siswa';
                return;
            }
        }
    }

    btn.disabled = false;
    btn.textContent = 'Jalankan Penempatan Siswa';
    alert(`Berhasil menempatkan ${assignments.length} siswa!`);
    await loadSiswa();
    await initRombelManagement();
};

document.getElementById('search-input').addEventListener('input', applyFilter);
document.getElementById('filter-rombel').addEventListener('change', applyFilter);
document.getElementById('search-user').addEventListener('input', renderUsers);
document.getElementById('search-pegawai').addEventListener('input', renderPegawaiTable);
document.getElementById('btn-refresh').addEventListener('click', loadSiswa);
document.getElementById('btn-prev').addEventListener('click', () => { currentPage--; renderTable(); });
document.getElementById('btn-next').addEventListener('click', () => { currentPage++; renderTable(); });
document.getElementById('btn-logout').addEventListener('click', async () => {
    await db.auth.signOut();
    location.reload();
});
