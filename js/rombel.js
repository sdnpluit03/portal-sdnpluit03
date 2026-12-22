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

// ==========================================
// GURU MAPEL PER ROMBEL (terikat ke rombel -> tahun ajaran)
// Relasi: guru_rombel.rombel_id -> rombel.id -> rombel.tahun_ajaran_id, guru_rombel.pegawai_id -> master_pegawai.id
// Semua perbandingan ID memakai String() supaya aman untuk ID angka maupun UUID.
// ==========================================
let grMapel = '', grData = [], grGuru = [], grExtra = [], grDraft = {}, grInfo = null, grBusy = false, grKol = 'mata_pelajaran';
const grS = v => (v === null || v === undefined) ? '' : String(v);
const grNorm = s => String(s || '').split(',').map(x => x.trim()).filter(Boolean);
// nama mapel dari data lama disamakan: "Pendidikan Agama Islam" -> PAI, "Penjaskes/Olahraga" -> PJOK
// token penugasan agama non-Islam berbentuk "ID@Agama" (mis. "1@Kristen"); tanpa @ berarti agama Islam (bawaan)
const grBase = k => String(k).split('@')[0];
const grCanon = m => {
    const [a, b] = String(m).split('@'), c = mapelKodeDari(a) || a.trim();
    let ag = normAgama(b); if (!b) { const n = normAgama(a); if (n !== a.trim() && /agama/i.test(a)) ag = n; else ag = ''; }
    return (ag && ag !== 'Islam' && AGAMA_LIST.includes(ag)) ? c + '@' + ag : c;
};
const grMapelAgama = m => { const v = MAPEL_LIST.find(x => x.kode === m); return !!(v && v.agama); };
// agama non-Islam yang ada di rombel itu (siswa aktif) + jumlahnya
const grAgamaRombel = r => { const o = {}; allSiswa.forEach(s => { if (s.rombel_saat_ini === r.nama_rombel && (s.status_siswa || 'Aktif') === 'Aktif') { const a = agamaSiswa(s); if (a && a !== 'Islam') o[a] = (o[a] || 0) + 1; } }); return o; };
const grHas = (row, m) => grNorm(row[grKol]).some(x => grCanon(x) === m);
const grSaved = (rombelId, m) => { const row = grData.find(x => grS(x.rombel_id) === grS(rombelId) && grHas(x, m)); return row ? grS(row.pegawai_id) : ''; };
const grNilai = (rombelId, m) => { const k = m + '|' + rombelId; return k in grDraft ? grDraft[k] : grSaved(rombelId, m); };
const grKey = k => { const i = k.lastIndexOf('|'); return { m: k.slice(0, i), rid: k.slice(i + 1) }; };
// kembalikan ID ke tipe aslinya (angka/UUID) saat menulis ke database
const grRawPegawai = v => { const p = allPegawai.find(x => grS(x.id) === grS(v)); if (p) return p.id; return /^\d+$/.test(grS(v)) ? parseInt(v, 10) : v; };
const grRombel = rid => currentRombelList.find(r => grS(r.id) === grS(rid));
const grLabel = m => { const v = MAPEL_LIST.find(x => x.kode === m); return v ? v.name : m; };
// mapel ini berlaku di rombel itu? (mapel di luar Master Mapel dan rombel tanpa nomor kelas dianggap berlaku)
const grBerlaku = (m, r) => { const v = MAPEL_LIST.find(x => x.kode === m), k = kelasDariRombel(r.nama_rombel); return !v || !k || v.kelas.includes(k) || !!grSaved(r.id, m); };
const grTaLabel = ta => ta ? (ta.nama || ta.nama_ta || ta.tahun_ajaran || ta.kode || ('TA #' + ta.id)) : '-';

function grToast(teks, ok) {
    const el = document.createElement('div');
    el.setAttribute('role', 'status');
    el.className = 'fixed bottom-6 right-6 z-[9999] px-5 py-3 rounded-xl shadow-lg text-sm font-bold text-white ' + (ok ? 'bg-emerald-600' : 'bg-red-600');
    el.textContent = teks;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 4500);
}

async function grMuat() {
    const { data, error } = await db.from('guru_rombel').select('*').in('rombel_id', currentRombelList.map(r => r.id));
    if (error) return { error };
    grData = data || [];
    if (grData.length && !(grKol in grData[0])) { const alt = Object.keys(grData[0]).find(k => /mapel|mata_pel|pelajaran/i.test(k)); if (alt) grKol = alt; }
    return {};
}

async function loadGuruRombelList(guruOpts) {
    if (guruOpts) grGuru = guruOpts;
    const box = document.getElementById('gr-grid'); if (!box) return;
    grRenderTA();
    if (currentRombelList.length === 0) { grDraft = {}; document.getElementById('gr-tabs').innerHTML = ''; document.getElementById('gr-bar').innerHTML = ''; document.getElementById('gr-lain').innerHTML = ''; box.innerHTML = '<p class="text-sm text-slate-400 col-span-full">Belum ada rombel pada Tahun Ajaran ini. Tambahkan rombel dulu di atas, lalu guru mapel bisa ditentukan di sini.</p>'; return; }
    const { error } = await grMuat();
    if (error) { box.innerHTML = `<p class="text-sm text-amber-700 col-span-full">Gagal memuat penugasan dari tabel guru_rombel: ${escHtml(error.message)}</p>`; return; }
    // draft milik rombel dari tahun ajaran lain dibuang
    Object.keys(grDraft).forEach(k => { if (!grRombel(grKey(k).rid)) delete grDraft[k]; });
    grRender();
}

function grRenderTA() {
    const el = document.getElementById('gr-ta'); if (!el) return;
    const id = document.getElementById('select-tahun-ajaran').value, ta = allTahunAjaran.find(t => grS(t.id) === grS(id));
    if (!ta) { el.innerHTML = ''; return; }
    el.innerHTML = `<span class="font-bold text-slate-700">Tahun Ajaran: ${escHtml(grTaLabel(ta))}</span> ` + (ta.is_aktif
        ? '<span class="ml-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-bold">AKTIF</span>'
        : '<span class="ml-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold">BUKAN TA aktif</span> <span class="text-amber-700">Guru hanya melihat kelasnya dari TA yang aktif.</span>');
}

function grRender() {
    const set = new Set([...MAPEL_LIST.filter(v => v.guru_mapel && v.aktif !== false).map(v => v.kode), ...grExtra]); grData.forEach(r => grNorm(r[grKol]).forEach(m => set.add(grBase(grCanon(m)))));
    const list = [...set]; if (!list.includes(grMapel)) grMapel = list[0];
    const isi = m => currentRombelList.filter(r => grNilai(r.id, m)).length, n = Object.keys(grDraft).length;
    document.getElementById('gr-tabs').innerHTML = list.map(m => `<button type="button" onclick="grPilihMapel(this.dataset.m)" data-m="${escHtml(m)}" class="px-4 py-2 rounded-xl text-sm font-bold transition ${m === grMapel ? 'bg-blue-700 text-white' : 'bg-white border border-slate-300 text-slate-600 hover:bg-slate-100'}">${escHtml(grLabel(m))} <span class="text-[11px] font-semibold opacity-80">${isi(m)}/${currentRombelList.length}</span></button>`).join('')
        + `<button type="button" onclick="grTambahMapel()" class="px-3 py-2 rounded-xl text-sm font-bold bg-slate-100 hover:bg-slate-200 text-slate-600">+ Mapel lain</button>`;
    const urut = currentRombelList.filter(r => grBerlaku(grMapel, r)).sort((a, b) => String(a.nama_rombel).localeCompare(String(b.nama_rombel), 'id', { numeric: true }));
    const warn = grGuru.length === 0 ? '<p class="text-sm text-red-600 font-semibold col-span-full">Daftar guru kosong: tabel master_pegawai tidak terbaca atau belum ada isinya (cek data pegawai dan izin akses/RLS).</p>' : '';
    const pilih = (rid, key, judul) => {
        const nilai = grNilai(rid, key), ubah = (key + '|' + rid) in grDraft;
        const yatim = nilai && !grGuru.some(g => grS(g.id) === nilai) ? `<option value="${escHtml(nilai)}" selected>Pegawai #${escHtml(nilai)} (tidak ada di daftar pegawai)</option>` : '';
        return `<div class="${judul ? 'mt-2 pt-2 border-t border-slate-200' : ''}"><span class="flex items-center justify-between text-[11px] font-bold text-slate-600 mb-1">${escHtml(judul || '')}<span class="text-[10px] font-bold ${ubah ? 'text-amber-700' : 'text-emerald-700'}">${ubah ? 'belum disimpan' : nilai ? 'tersimpan' : ''}</span></span>
            <select data-rid="${escHtml(rid)}" data-key="${escHtml(key)}" onchange="grPilih(this.dataset.rid, this.value, this.dataset.key)" aria-label="Guru ${escHtml(grLabel(grBase(key)))}${judul ? ' ' + escHtml(judul) : ''} ${escHtml((grRombel(rid) || {}).nama_rombel || '')}" class="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold bg-white"><option value="">- belum ada -</option>${yatim}${grGuru.map(g => `<option value="${escHtml(grS(g.id))}" ${grS(g.id) === nilai ? 'selected' : ''}>${escHtml(g.label)}</option>`).join('')}</select></div>`;
    };
    const agm = grMapelAgama(grMapel);
    const semua = {}; if (agm) urut.forEach(r => { const o = grAgamaRombel(r); Object.keys(o).forEach(a => { semua[a] = (semua[a] || 0) + 1; }); });
    const massal = Object.keys(semua).map(a => `<div class="col-span-full flex flex-wrap items-center gap-2 text-xs bg-slate-50 border border-slate-200 rounded-xl p-3"><b class="text-slate-700">Guru agama ${escHtml(a)} untuk semua rombel yang punya siswa ${escHtml(a)} (${semua[a]} rombel):</b><select id="gr-mass-${escHtml(a)}" class="px-2.5 py-1.5 rounded-lg border border-slate-300 font-semibold bg-white"><option value="">- pilih guru -</option>${grGuru.map(g => `<option value="${escHtml(grS(g.id))}">${escHtml(g.label)}</option>`).join('')}</select><button type="button" data-a="${escHtml(a)}" onclick="grPasangSemua(this.dataset.a)" class="px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-bold">Pasang</button></div>`).join('');
    document.getElementById('gr-grid').innerHTML = warn + massal + urut.map(r => {
        const rid = grS(r.id), ex = agm ? { ...grAgamaRombel(r) } : {};
        if (agm) grData.forEach(x => { if (grS(x.rombel_id) === rid) grNorm(x[grKol]).forEach(t => { const c = grCanon(t); if (grBase(c) === grMapel && c.includes('@')) ex[c.split('@')[1]] = ex[c.split('@')[1]] || 0; }); });
        const ags = Object.keys(ex).sort((a, b) => AGAMA_LIST.indexOf(a) - AGAMA_LIST.indexOf(b));
        const keys = [grMapel, ...ags.map(a => grMapel + '@' + a)];
        const ubah = keys.some(k => (k + '|' + rid) in grDraft), nilai = keys.some(k => grNilai(rid, k));
        const kurang = ags.filter(a => ex[a] > 0 && !grNilai(rid, grMapel + '@' + a));
        return `<div class="block rounded-xl border ${ubah ? 'border-amber-300 bg-amber-50/60' : nilai ? 'border-emerald-200 bg-emerald-50/40' : 'border-slate-200 bg-white'} p-3"><span class="block text-sm font-extrabold text-blue-900 mb-1">${escHtml(r.nama_rombel)}</span>`
            + pilih(rid, grMapel, agm ? 'Guru agama Islam' : '')
            + ags.map(a => pilih(rid, grMapel + '@' + a, `Guru agama ${a}` + (ex[a] ? ` (${ex[a]} siswa)` : ''))).join('')
            + (kurang.length ? `<p class="text-[11px] font-bold text-red-600 mt-1">&#9888; Guru agama ${escHtml(kurang.join(', '))} belum diatur</p>` : '') + '</div>';
    }).join('');
    const cls = 'px-5 py-2.5 rounded-xl text-sm font-bold transition', off = n && !grBusy ? '' : 'disabled';
    const info = grInfo ? `<div class="w-full rounded-xl px-4 py-2.5 text-sm font-bold ${grInfo.ok ? 'bg-emerald-50 border border-emerald-300 text-emerald-800' : 'bg-red-50 border border-red-300 text-red-700'}">${grInfo.ok ? '&#10003; ' : '&#9888; '}${escHtml(grInfo.teks)}</div>` : '';
    document.getElementById('gr-bar').innerHTML = `<button type="button" id="gr-simpan" onclick="grSimpan()" ${off} class="${cls} bg-blue-700 hover:bg-blue-800 text-white disabled:opacity-40 disabled:cursor-not-allowed">${grBusy ? 'Menyimpan...' : 'Simpan ke Database' + (n ? ' (' + n + ')' : '')}</button><button type="button" onclick="grBatal()" ${off} class="${cls} bg-white border border-slate-300 text-slate-600 disabled:opacity-40">Batalkan</button><span class="text-xs font-semibold ${n ? 'text-amber-700' : 'text-slate-500'}">${n ? n + ' perubahan belum disimpan' : (grInfo ? '' : 'Belum ada perubahan.')}</span>${info}`;
    const tanpa = grData.filter(x => grNorm(x[grKol]).length === 0), gm = Object.fromEntries(grGuru.map(g => [grS(g.id), g.label])), rm = Object.fromEntries(currentRombelList.map(r => [grS(r.id), r.nama_rombel]));
    document.getElementById('gr-lain').innerHTML = tanpa.length ? `<div class="font-bold text-slate-600 mb-1">Penugasan tanpa mapel (${tanpa.length}):</div>` + tanpa.map(x => `<span class="inline-flex items-center gap-1 bg-slate-100 rounded-lg px-2 py-1 mr-1 mb-1">${escHtml(rm[grS(x.rombel_id)] || grS(x.rombel_id))} - ${escHtml(gm[grS(x.pegawai_id)] || grS(x.pegawai_id))} <button type="button" data-id="${escHtml(grS(x.id))}" onclick="hapusGuruRombel(this.dataset.id)" class="text-red-600 font-bold" aria-label="Hapus">&times;</button></span>`).join('') : '';
}
window.grPilihMapel = m => { grMapel = m; grRender(); };
window.grTambahMapel = function() {
    const pil = MAPEL_LIST.filter(v => v.aktif !== false); const kini = new Set([...MAPEL_LIST.filter(v => v.guru_mapel && v.aktif !== false).map(v => v.kode), ...grExtra]); grData.forEach(r => grNorm(r[grKol]).forEach(x => kini.add(grBase(grCanon(x)))));
    const sisa = pil.filter(v => !kini.has(v.kode)); if (!sisa.length) return alert('Semua mapel di Master Mapel sudah tampil sebagai tab. Tambah mapel baru lewat menu Master Mapel.');
    const n = parseInt(prompt('Pilih mapel yang diampu guru mapel (ketik nomornya):\n' + sisa.map((v, i) => (i + 1) + '. ' + v.name + (mapelKelasLabel(v) ? ' (' + mapelKelasLabel(v) + ')' : '')).join('\n')) || '', 10);
    if (!n || n < 1 || n > sisa.length) return; const m = sisa[n - 1].kode; const c = m; if (!grExtra.includes(c)) grExtra.push(c); grMapel = c; grRender(); };
window.grPilih = function(rombelId, val, key) { const rid = grS(rombelId), kk = key || grMapel, k = kk + '|' + rid; if (String(val) === grSaved(rid, kk)) delete grDraft[k]; else grDraft[k] = String(val); grInfo = null; grRender(); };
window.grPasangSemua = function(ag) {
    const el = document.getElementById('gr-mass-' + ag), v = el ? el.value : ''; if (!v) return alert('Pilih guru dulu.');
    currentRombelList.filter(r => grBerlaku(grMapel, r) && grAgamaRombel(r)[ag] > 0).forEach(r => { const rid = grS(r.id), key = grMapel + '@' + ag, k = key + '|' + rid; if (v === grSaved(rid, key)) delete grDraft[k]; else grDraft[k] = v; });
    grInfo = null; grRender();
};
window.grBatal = function() { grDraft = {}; grInfo = null; grRender(); };

async function grTerapkan(mapel, rid, pegawaiId) {
    const cek = ({ data, error }) => { if (error) throw new Error(error.message); if (!data || !data.length) throw new Error('ditolak database (cek izin akses/RLS tabel guru_rombel)'); };
    const baru = pegawaiId ? grS(pegawaiId) : '', rb = grRombel(rid);
    for (const row of grData.filter(x => grS(x.rombel_id) === grS(rid) && grHas(x, mapel) && grS(x.pegawai_id) !== baru)) {
        const sisa = grNorm(row[grKol]).filter(m => grCanon(m) !== mapel);
        cek(await (sisa.length ? db.from('guru_rombel').update({ [grKol]: sisa.join(', ') }).eq('id', row.id).select('id') : db.from('guru_rombel').delete().eq('id', row.id).select('id')));
    }
    if (baru) {
        const ada = grData.find(x => grS(x.rombel_id) === grS(rid) && grS(x.pegawai_id) === baru);
        if (ada && grHas(ada, mapel)) return;
        if (ada) cek(await db.from('guru_rombel').update({ [grKol]: [...new Set([...grNorm(ada[grKol]).map(grCanon), mapel])].join(', ') }).eq('id', ada.id).select('id'));
        else {
            const obj = { rombel_id: rb ? rb.id : rid, pegawai_id: grRawPegawai(baru), [grKol]: mapel };
            if (grData[0] && 'tahun_ajaran_id' in grData[0] && rb) obj.tahun_ajaran_id = rb.tahun_ajaran_id;
            cek(await db.from('guru_rombel').insert([obj]).select('id'));
        }
    }
}

window.grSimpan = async function() {
    if (grBusy) return;
    const keys = Object.keys(grDraft); if (!keys.length) return;
    grBusy = true; grInfo = null; grRender();
    const gagal = [], ok = [];
    for (const k of keys) {
        const { m, rid } = grKey(k), nama = (grRombel(rid) || {}).nama_rombel || rid;
        try {
            await grTerapkan(m, rid, grDraft[k]);
            const r = await grMuat(); if (r.error) throw new Error(r.error.message);
            // verifikasi: baca ulang dari database, harus sama dengan yang dipilih
            if (grSaved(rid, m) !== grS(grDraft[k])) throw new Error('data di database tidak berubah');
            ok.push(k); delete grDraft[k];
        } catch (e) { gagal.push(`${grLabel(grBase(m))}${m.includes('@') ? ' ' + m.split('@')[1] : ''} ${nama}: ${e.message}`); }
    }
    grBusy = false;
    const jam = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    if (gagal.length) {
        grInfo = { ok: false, teks: `${ok.length} tersimpan, ${gagal.length} GAGAL. ${gagal.slice(0, 3).join(' | ')}` };
        grRender(); grToast('Sebagian gagal disimpan', false);
        alert('Sebagian perubahan gagal disimpan:\n' + gagal.join('\n'));
    } else {
        grInfo = { ok: true, teks: `Berhasil disimpan ke database dan sudah diverifikasi: ${ok.length} perubahan (${jam}).` };
        grRender(); grToast('Guru mapel berhasil disimpan', true);
    }
};

window.hapusGuruRombel = async function(id) {
    if (!confirm('Hapus penugasan guru ini?')) return;
    const { data, error } = await db.from('guru_rombel').delete().eq('id', /^\d+$/.test(grS(id)) ? parseInt(id, 10) : id).select('id');
    if (error) alert('Gagal menghapus penugasan: ' + error.message);
    else if (!data || !data.length) alert('Penugasan tidak terhapus (cek izin akses/RLS).');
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
document.getElementById('search-user').addEventListener('input', () => { clearTimeout(window.__uTimer); window.__uTimer = setTimeout(() => loadUsers(true), 300); });
document.getElementById('search-pegawai').addEventListener('input', renderPegawaiTable);
document.getElementById('btn-refresh').addEventListener('click', loadSiswa);
document.getElementById('btn-prev').addEventListener('click', () => { currentPage--; renderTable(); });
document.getElementById('btn-next').addEventListener('click', () => { currentPage++; renderTable(); });
document.getElementById('btn-logout').addEventListener('click', async () => {
    await db.auth.signOut();
    location.reload();
});
