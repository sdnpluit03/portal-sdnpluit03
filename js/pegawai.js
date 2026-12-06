// ==========================================
// HALAMAN PENUH: PROFIL PEGAWAI (GURU, TENDIK, ADMIN & KEPSEK)
// ==========================================
const KNOWN_PEGAWAI_KEYS = new Set([
    'id', 'user_id', 'profile_id', 'created_at', 'updated_at',
    'nama_lengkap', 'nama', 'nip', 'nomor_induk_pegawai', 'nuptk', 'nik', 'jenis_kelamin',
    'tempat_lahir', 'tanggal_lahir', 'agama', 'status_kepegawaian',
    'jenis_ptk', 'jabatan', 'pangkat_golongan', 'golongan',
    'pendidikan_terakhir', 'pendidikan', 'no_hp', 'telepon', 'nomor_hp',
    'email', 'alamat', 'tmt_pengangkatan', 'tmt', 'no_sk', 'sk_pengangkatan',
    'foto_url', 'foto', 'avatar_url', 'data_tambahan',
    'nomor_unik_pendidik_dan_tenaga_kependidikan', 'nomor_induk_kependudukan', 'status_ptk', 'nomor_handphone',
    'terhitung_mulai_tanggal_pengangkatan', 'nomor_surat_pengangkatan_pegawai_negeri_sipil'
]);

function showPegawaiFullPage() {
    ['siswa', 'rombel', 'pegawai', 'users', 'profil-pegawai', 'absensi', 'nilai', 'kunjungan', 'csv', 'riwayat', 'surat', 'mutasi', 'dashboard'].forEach(t => {
        const sec = document.getElementById('section-' + t);
        if (sec) sec.classList.toggle('hidden', t !== 'profil-pegawai');
        const btn = document.getElementById('tab-btn-' + t);
        if (btn) btn.className = 'px-4 py-2 rounded-xl text-sm font-bold bg-white text-slate-600 hover:bg-slate-100 border border-slate-200 transition';
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

window.backFromPegawaiPage = function() {
    navTo(navActive === 'pegawai' && currentRole === 'admin' ? 'pegawai' : 'profil');
};

function getPegawaiFoto(pg) {
    if (!pg) return '';
    const extra = (pg.data_tambahan && typeof pg.data_tambahan === 'object') ? pg.data_tambahan : {};
    return pg.foto_url || pg.foto || pg.avatar_url || extra.foto_url || '';
}

function setPegawaiPhotoPreview(url) {
    const img = document.getElementById('pg-preview-foto');
    const ph = document.getElementById('pg-placeholder-foto');
    const st = document.getElementById('pg-foto-status');
    pendingPegawaiFotoBlob = null;
    document.getElementById('pg-input-foto').value = '';
    if (url) {
        img.src = url + '?t=' + Date.now();
        img.classList.remove('hidden');
        ph.classList.add('hidden');
        st.textContent = 'Foto profil tersimpan. Pilih file baru jika ingin mengganti.';
    } else {
        img.src = '';
        img.classList.add('hidden');
        ph.classList.remove('hidden');
        st.textContent = 'Belum ada foto profil.';
    }
}

document.getElementById('pg-input-foto').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const st = document.getElementById('pg-foto-status');
    if (file.size > 10 * 1024 * 1024) {
        st.textContent = 'Ukuran file maksimal 10 MB.';
        e.target.value = '';
        return;
    }
    st.textContent = 'Mengompres foto profil...';
    try {
        const { blob, width, height } = await compressImageToPasFoto(file, 450, 600, 0.78);
        pendingPegawaiFotoBlob = blob;
        const previewUrl = URL.createObjectURL(blob);
        const img = document.getElementById('pg-preview-foto');
        img.src = previewUrl;
        img.classList.remove('hidden');
        document.getElementById('pg-placeholder-foto').classList.add('hidden');
        st.textContent = `Siap diunggah (${width}x${height}px): ${(file.size / 1024).toFixed(0)} KB → ${(blob.size / 1024).toFixed(0)} KB.`;
    } catch (err) {
        st.textContent = err.message;
        e.target.value = '';
    }
});

function populatePegawaiModalForm(pg, isSelfMode) {
    activePegawaiRecord = pg || null;
    const extra = (pg && pg.data_tambahan && typeof pg.data_tambahan === 'object') ? pg.data_tambahan : {};

    document.getElementById('pg-id').value = pg?.id || '';
    document.getElementById('pg-user-id').value = pg?.user_id || pg?.profile_id || (isSelfMode && currentAuthUser ? currentAuthUser.id : '');
    document.getElementById('pg-nama').value = pg?.nama_lengkap || pg?.nama || (isSelfMode ? document.getElementById('user-name').textContent : '');
    document.getElementById('pg-jk').value = pg?.jenis_kelamin || extra.jenis_kelamin || '';
    document.getElementById('pg-nip').value = pg?.nomor_induk_pegawai || pg?.nip || extra.nip || '';
    document.getElementById('pg-nuptk').value = pg?.nomor_unik_pendidik_dan_tenaga_kependidikan || pg?.nuptk || extra.nuptk || '';
    document.getElementById('pg-nik').value = pg?.nomor_induk_kependudukan || pg?.nik || extra.nik || '';
    document.getElementById('pg-tempat-lahir').value = pg?.tempat_lahir || extra.tempat_lahir || '';
    document.getElementById('pg-tgl-lahir').value = pg?.tanggal_lahir || extra.tanggal_lahir || '';
    document.getElementById('pg-agama').value = pg?.agama || extra.agama || '';
    document.getElementById('pg-status-peg').value = pg?.status_ptk || pg?.status_kepegawaian || extra.status_kepegawaian || '';
    document.getElementById('pg-jenis-ptk').value = pg?.jenis_ptk || pg?.jabatan || extra.jenis_ptk || '';
    document.getElementById('pg-golongan').value = pg?.pangkat_golongan || pg?.golongan || extra.pangkat_golongan || '';
    document.getElementById('pg-pendidikan').value = pg?.pendidikan_terakhir || pg?.pendidikan || extra.pendidikan_terakhir || '';
    document.getElementById('pg-hp').value = pg?.nomor_handphone || pg?.no_hp || pg?.nomor_hp || pg?.nomor_telepon || pg?.telepon || extra.no_hp || '';
    document.getElementById('pg-email').value = pg?.email || (isSelfMode && currentAuthUser ? currentAuthUser.email : '') || '';
    document.getElementById('pg-alamat').value = pg?.alamat || extra.alamat || '';
    document.getElementById('pg-tmt').value = pg?.terhitung_mulai_tanggal_pengangkatan || pg?.tmt_pengangkatan || pg?.tmt || extra.tmt_pengangkatan || '';
    document.getElementById('pg-sk').value = pg?.nomor_surat_pengangkatan_pegawai_negeri_sipil || pg?.no_sk || pg?.sk_pengangkatan || extra.no_sk || '';

    setPegawaiPhotoPreview(getPegawaiFoto(pg));

    const extraWrap = document.getElementById('pg-extra-fields-container');
    const extraGrid = document.getElementById('pg-extra-fields-grid');
    const dynamicKeys = pg ? Object.keys(pg).filter(k => !KNOWN_PEGAWAI_KEYS.has(k)) : [];
    if (dynamicKeys.length > 0) {
        extraWrap.classList.remove('hidden');
        extraGrid.innerHTML = dynamicKeys.map(k => `
            <div>
                <label class="block text-xs font-bold text-slate-600 mb-1 uppercase">${escHtml(k.replace(/_/g, ' '))}</label>
                <input type="text" data-pg-dyn-key="${escHtml(k)}" value="${escHtml(pg[k] ?? '')}"
                    class="w-full px-3 py-2 rounded-lg border border-slate-300">
            </div>
        `).join('');
    } else {
        extraWrap.classList.add('hidden');
        extraGrid.innerHTML = '';
    }

    const linkWrap = document.getElementById('pg-link-user-wrap');
    if (currentRole === 'admin' && !isSelfMode) {
        linkWrap.classList.remove('hidden');
        const sel = document.getElementById('pg-select-user');
        const linkedUid = pg?.user_id || pg?.profile_id || '';
        sel.innerHTML = '<option value="">-- Belum ditautkan --</option>' +
            allUsers.map(u => `<option value="${u.id}" ${u.id === linkedUid ? 'selected' : ''}>${escHtml(u.nama_lengkap)} (${u.role})</option>`).join('');
    } else {
        linkWrap.classList.add('hidden');
    }
}

window.openPegawaiProfileModal = async function() {
    if (!currentAuthUser) return;
    document.getElementById('pegawai-page-title').textContent = 'Profil Pegawai Saya';
    document.getElementById('pegawai-page-sub').textContent = 'Ringkasan data kepegawaian Anda. Tekan Ubah data untuk memperbarui.';

    let found = null;
    const { data: rows } = await db.from('master_pegawai').select('*');
    if (rows && rows.length > 0) {
        const myName = (document.getElementById('user-name').textContent || '').toLowerCase().trim();
        const myEmail = (currentAuthUser.email || '').toLowerCase().trim();
        found = rows.find(r => r.user_id === currentAuthUser.id || r.profile_id === currentAuthUser.id)
            || rows.find(r => (r.email || '').toLowerCase().trim() === myEmail)
            || rows.find(r => (r.nama_lengkap || r.nama || '').toLowerCase().trim() === myName);
    }

    populatePegawaiModalForm(found, true);
    showPegawaiFullPage();
    renderPegawaiSummary(true);
};

window.togglePegawaiEdit = function(on) {
    document.getElementById('pg-summary').classList.toggle('hidden', on);
    document.getElementById('pg-edit-wrap').classList.toggle('hidden', !on);
    window.scrollTo({ top: 0, behavior: 'smooth' });
};

window.renderPegawaiSummary = function(isSelf) {
    const box = document.getElementById('pg-summary');
    if (!isSelf) { togglePegawaiEdit(true); return; }
    const v = id => document.getElementById(id).value.trim();
    const img = document.getElementById('pg-preview-foto');
    const foto = (!img.classList.contains('hidden') && img.getAttribute('src')) ? img.getAttribute('src') : '';
    const ini = escHtml(v('pg-nama').split(/\s+/).slice(0, 2).map(w => w[0] || '').join('').toUpperCase());
    const it = (l, x) => `<div><dt class="text-[11px] font-semibold text-slate-500">${l}</dt><dd class="text-sm font-bold text-slate-900 mt-0.5 break-words">${escHtml(x) || '-'}</dd></div>`;
    box.innerHTML = `<div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div class="p-5 sm:p-6 flex flex-col sm:flex-row gap-5 items-center sm:items-start">
            <div class="w-24 h-32 shrink-0 rounded-xl border border-slate-200 bg-blue-50 overflow-hidden flex items-center justify-center text-2xl font-extrabold text-blue-700">${foto ? `<img src="${escHtml(foto)}" alt="Foto" class="w-full h-full object-cover">` : ini}</div>
            <div class="flex-1 min-w-0 w-full">
                <h3 class="text-xl font-extrabold text-slate-900">${escHtml(v('pg-nama'))}</h3>
                <p class="text-sm text-slate-500 mt-0.5">${escHtml([v('pg-jenis-ptk'), v('pg-status-peg')].filter(Boolean).join(' • ')) || 'Jabatan belum diisi'}</p>
                <dl class="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 mt-4">
                    ${it(v('pg-nip').replace(/\D/g, '').length >= 18 || !v('pg-nip') ? 'NIP' : 'No. Induk KKI', v('pg-nip'))}${it('NUPTK', v('pg-nuptk'))}${it('Pangkat / golongan', v('pg-golongan'))}${it('Pendidikan terakhir', v('pg-pendidikan'))}
                    ${it('Nomor HP', v('pg-hp'))}${it('Email', v('pg-email'))}${it('TMT pengangkatan', v('pg-tmt'))}${it('Alamat', v('pg-alamat'))}
                </dl>
            </div>
        </div>
        <div class="px-5 sm:px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end">
            <button type="button" onclick="togglePegawaiEdit(true)" class="bg-blue-700 hover:bg-blue-800 text-white text-sm font-bold px-5 py-2.5 rounded-xl transition">Ubah data</button>
        </div>
    </div>`;
    box.classList.remove('hidden');
    document.getElementById('pg-edit-wrap').classList.add('hidden');
};

window.openEditPegawaiAdmin = async function(pgId) {
    if (currentRole !== 'admin') return;
    if (allUsers.length === 0) {
        const { data } = await db.from('profiles').select('*').order('nama_lengkap', { ascending: true });
        allUsers = data || [];
    }
    const pg = allPegawai.find(x => String(x.id) === String(pgId));
    document.getElementById('pegawai-page-title').textContent = pg ? 'Edit Data Pegawai (PTK)' : 'Tambah Pegawai Baru (PTK)';
    document.getElementById('pegawai-page-sub').textContent = 'Kelola data kepegawaian guru, tendik, admin, dan kepala sekolah.';
    populatePegawaiModalForm(pg, false);
    showPegawaiFullPage();
    renderPegawaiSummary(false);
};

window.openNewPegawaiModal = () => openEditPegawaiAdmin(null);

window.loadPegawai = async function() {
    const tbody = document.getElementById('tabel-pegawai');
    if (tbody) tbody.innerHTML = '<tr><td colspan="6" class="px-5 py-8 text-center text-slate-400">Memuat data pegawai...</td></tr>';
    const { data, error } = await db.from('master_pegawai').select('*');
    if (error) {
        if (tbody) tbody.innerHTML = `<tr><td colspan="6" class="px-5 py-8 text-center text-red-500">Error: ${error.message}</td></tr>`;
        return;
    }
    allPegawai = (data || []).sort((a, b) =>
        (a.nama_lengkap || a.nama || '').localeCompare(b.nama_lengkap || b.nama || '')
    );
    renderPegawaiTable();
};

function renderPegawaiTable() {
    const tbody = document.getElementById('tabel-pegawai');
    if (!tbody) return;
    const kw = (document.getElementById('search-pegawai')?.value || '').toLowerCase().trim();
    const list = allPegawai.filter(p =>
        (p.nama_lengkap || p.nama || '').toLowerCase().includes(kw) ||
        (p.nomor_induk_pegawai || p.nip || '').toLowerCase().includes(kw) ||
        (p.jenis_ptk || p.jabatan || '').toLowerCase().includes(kw)
    );
    if (list.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="px-5 py-8 text-center text-slate-400">Data pegawai belum tersedia.</td></tr>';
        return;
    }
    tbody.innerHTML = list.map(p => {
        const foto = getPegawaiFoto(p);
        const nama = p.nama_lengkap || p.nama || '-';
        const isLinked = Boolean(p.user_id || p.profile_id);
        return `
            <tr class="hover:bg-slate-50">
                <td class="px-5 py-3">
                    <div class="w-10 h-12 rounded-lg border border-slate-200 bg-slate-100 overflow-hidden flex items-center justify-center">
                        ${foto ? `<img src="${foto}?t=${Date.now()}" class="w-full h-full object-cover">` : `<span class="text-[10px] text-slate-400">PTK</span>`}
                    </div>
                </td>
                <td class="px-5 py-3 font-bold text-slate-900">${escHtml(nama)}</td>
                <td class="px-5 py-3 text-xs text-slate-600">
                    <div>NIP/KKI: ${escHtml(p.nomor_induk_pegawai || p.nip) || '-'}</div>
                    <div class="text-slate-400">NUPTK: ${escHtml(p.nuptk) || '-'}</div>
                </td>
                <td class="px-5 py-3 text-xs">
                    <div class="font-bold text-blue-800">${escHtml(p.jenis_ptk || p.jabatan) || '-'}</div>
                    <div class="text-slate-500">${escHtml(p.status_kepegawaian) || '-'} ${p.pangkat_golongan || p.golongan ? `(${escHtml(p.pangkat_golongan || p.golongan)})` : ''}</div>
                </td>
                <td class="px-5 py-3">
                    <span class="px-2.5 py-1 rounded-full text-[11px] font-bold ${isLinked ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}">
                        ${isLinked ? 'Terhubung' : 'Belum Taut'}
                    </span>
                </td>
                <td class="px-5 py-3 text-right">
                    <button onclick="openEditPegawaiAdmin('${p.id}')" class="text-xs font-bold text-amber-700 hover:bg-amber-100 bg-amber-50 px-3 py-1.5 rounded-lg transition">
                        Edit Profil
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

document.getElementById('pegawai-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btn-save-pegawai');
    btn.textContent = 'Menyimpan...';
    btn.disabled = true;

    const pgId = document.getElementById('pg-id').value;
    const linkWrapHidden = document.getElementById('pg-link-user-wrap').classList.contains('hidden');
    const targetUserId = !linkWrapHidden
        ? document.getElementById('pg-select-user').value
        : document.getElementById('pg-user-id').value;

    const prevExtra = (activePegawaiRecord && typeof activePegawaiRecord.data_tambahan === 'object' && activePegawaiRecord.data_tambahan !== null)
        ? JSON.parse(JSON.stringify(activePegawaiRecord.data_tambahan))
        : {};

    let uploadedFotoUrl = getPegawaiFoto(activePegawaiRecord);
    if (pendingPegawaiFotoBlob) {
        const ownerKey = targetUserId || pgId || ('ptk_' + Date.now());
        const filePath = `pegawai/${ownerKey}_${crypto.randomUUID().slice(0, 12)}.jpg`;
        const { error: upErr } = await db.storage
            .from('foto-siswa')
            .upload(filePath, pendingPegawaiFotoBlob, {
                contentType: 'image/jpeg',
                upsert: true
            });

        if (upErr) {
            alert('Gagal mengunggah foto profil pegawai: ' + upErr.message);
            btn.textContent = 'Simpan Profil Pegawai';
            btn.disabled = false;
            return;
        }
        const { data: pub } = db.storage.from('foto-siswa').getPublicUrl(filePath);
        uploadedFotoUrl = pub.publicUrl;
    }

    const formValues = {
        nama_lengkap: document.getElementById('pg-nama').value.trim(),
        jenis_kelamin: document.getElementById('pg-jk').value,
        nip: document.getElementById('pg-nip').value.trim(),
        nuptk: document.getElementById('pg-nuptk').value.trim(),
        nik: document.getElementById('pg-nik').value.trim(),
        tempat_lahir: document.getElementById('pg-tempat-lahir').value.trim(),
        tanggal_lahir: document.getElementById('pg-tgl-lahir').value.trim(),
        agama: document.getElementById('pg-agama').value.trim(),
        status_kepegawaian: document.getElementById('pg-status-peg').value.trim(),
        jenis_ptk: document.getElementById('pg-jenis-ptk').value.trim(),
        pangkat_golongan: document.getElementById('pg-golongan').value.trim(),
        pendidikan_terakhir: document.getElementById('pg-pendidikan').value.trim(),
        no_hp: document.getElementById('pg-hp').value.trim(),
        email: document.getElementById('pg-email').value.trim(),
        alamat: document.getElementById('pg-alamat').value.trim(),
        tmt_pengangkatan: document.getElementById('pg-tmt').value.trim(),
        no_sk: document.getElementById('pg-sk').value.trim(),
        foto_url: uploadedFotoUrl
    };

    prevExtra.profil_ptk = formValues;
    if (uploadedFotoUrl) prevExtra.foto_url = uploadedFotoUrl;

    const payload = {};
    const sampleCols = activePegawaiRecord ? Object.keys(activePegawaiRecord) : (allPegawai[0] ? Object.keys(allPegawai[0]) : null);

    if (sampleCols) {
        const mapIfExists = (colCandidates, val) => {
            for (const col of colCandidates) {
                if (sampleCols.includes(col)) {
                    payload[col] = val;
                    return;
                }
            }
        };
        mapIfExists(['nama_lengkap', 'nama'], formValues.nama_lengkap);
        mapIfExists(['jenis_kelamin'], formValues.jenis_kelamin);
        mapIfExists(['nomor_induk_pegawai', 'nip'], formValues.nip);
        mapIfExists(['nomor_unik_pendidik_dan_tenaga_kependidikan', 'nuptk'], formValues.nuptk);
        mapIfExists(['nomor_induk_kependudukan', 'nik'], formValues.nik);
        mapIfExists(['tempat_lahir'], formValues.tempat_lahir);
        mapIfExists(['tanggal_lahir'], formValues.tanggal_lahir || null);
        mapIfExists(['agama'], formValues.agama);
        mapIfExists(['status_ptk', 'status_kepegawaian'], formValues.status_kepegawaian);
        mapIfExists(['jenis_ptk', 'jabatan'], formValues.jenis_ptk);
        mapIfExists(['pangkat_golongan', 'golongan'], formValues.pangkat_golongan);
        mapIfExists(['pendidikan_terakhir', 'pendidikan'], formValues.pendidikan_terakhir);
        if (!sampleCols.includes('pendidikan_terakhir') && !sampleCols.includes('pendidikan')) prevExtra.pendidikan_terakhir = formValues.pendidikan_terakhir;
        mapIfExists(['nomor_handphone', 'no_hp', 'nomor_hp', 'telepon'], formValues.no_hp);
        mapIfExists(['email'], formValues.email);
        mapIfExists(['alamat'], formValues.alamat);
        mapIfExists(['terhitung_mulai_tanggal_pengangkatan', 'tmt_pengangkatan', 'tmt'], formValues.tmt_pengangkatan || null);
        mapIfExists(['nomor_surat_pengangkatan_pegawai_negeri_sipil', 'no_sk', 'sk_pengangkatan'], formValues.no_sk);
        mapIfExists(['foto_url', 'foto', 'avatar_url'], uploadedFotoUrl);
        if (sampleCols.includes('user_id') && targetUserId) payload.user_id = targetUserId;
        if (sampleCols.includes('profile_id') && targetUserId) payload.profile_id = targetUserId;
        if (sampleCols.includes('data_tambahan')) payload.data_tambahan = prevExtra;

        document.querySelectorAll('[data-pg-dyn-key]').forEach(inp => {
            const k = inp.getAttribute('data-pg-dyn-key');
            if (sampleCols.includes(k)) payload[k] = inp.value.trim();
        });
    } else {
        Object.assign(payload, {
            nama_lengkap: formValues.nama_lengkap,
            nip: formValues.nip,
            nuptk: formValues.nuptk,
            nik: formValues.nik,
            jenis_kelamin: formValues.jenis_kelamin,
            tempat_lahir: formValues.tempat_lahir,
            agama: formValues.agama,
            status_kepegawaian: formValues.status_kepegawaian,
            jenis_ptk: formValues.jenis_ptk,
            pangkat_golongan: formValues.pangkat_golongan,
            pendidikan_terakhir: formValues.pendidikan_terakhir,
            no_hp: formValues.no_hp,
            email: formValues.email,
            alamat: formValues.alamat,
            foto_url: uploadedFotoUrl
        });
        if (targetUserId) payload.user_id = targetUserId;
    }

    let res;
    if (pgId) {
        res = await db.from('master_pegawai').update(payload).eq('id', pgId).select('id');
        if (!res.error && (!res.data || !res.data.length)) res = { error: { message: 'Perubahan tidak tersimpan (cek izin akses / RLS).' } };
    } else {
        res = await db.from('master_pegawai').insert([payload]);
    }

    if (!res.error && targetUserId && formValues.nama_lengkap) {
        await db.from('profiles').update({ nama_lengkap: formValues.nama_lengkap }).eq('id', targetUserId);
        if (currentAuthUser && targetUserId === currentAuthUser.id) {
            document.getElementById('user-name').textContent = formValues.nama_lengkap;
        }
    }

    btn.textContent = 'Simpan Profil Pegawai';
    btn.disabled = false;

    if (res.error) {
        alert('Gagal menyimpan profil pegawai: ' + res.error.message);
    } else {
        pendingPegawaiFotoBlob = null;
        alert('Profil pegawai berhasil disimpan!');
        if (currentRole === 'admin' && !document.getElementById('section-pegawai').classList.contains('hidden')) {
            loadPegawai();
        } else {
            backFromPegawaiPage();
        }
    }
});
