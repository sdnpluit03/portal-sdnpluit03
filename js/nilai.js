// ==========================================
// INPUT NILAI: UH 1-6 + UTS + UAS, berbobot (bobot diatur admin), hak input per guru.
// Data: tabel nilai_komponen dan bobot_nilai (lihat sql/r7_nilai.sql).
// Hak input:
//   admin            : semua rombel, semua mapel
//   guru kelas       : rombel yang dia wali-i -> semua mapel kelas itu KECUALI mapel bertanda "guru mapel" di Master Mapel (bawaan: PAI/Agama dan PJOK)
//                      (dan kecuali mapel yang punya guru mapel khusus di rombel itu)
//   guru mapel       : hanya mapel yang ditugaskan di Rombel > Guru Mapel per Rombel, untuk semua siswa rombel itu
// ==========================================
const NL_BAWAAN = { uh: 40, uts: 30, uas: 30, jumlah_uh: 3 };
const NL_JENIS = ['UH1', 'UH2', 'UH3', 'UH4', 'UH5', 'UH6', 'UTS', 'UAS'];
const nl = { sis: [], sisById: {}, sm: 1, rombelNama: '', rec: null, i: 0, key: '', izin: null, rombels: [], byName: {}, ta: null, bobot: {}, b: NL_BAWAAN, cache: {}, draft: {}, jenis: 'UH1', uhN: 3, busy: false, info: null, galat: '' };

const nlS = v => (v === null || v === undefined) ? '' : String(v);
const nlKey = i => MAPEL_LIST[i].kode;     // ID angka tetap dari Master Mapel
const nlNamaMapel = () => { const m = MAPEL_LIST[nl.i]; if (!m.agama) return m.name; const a = [...new Set(nl.sis.map(agamaSiswa).filter(Boolean))]; return mapelNama(m, a.join('/')); };
const nlNum = s => { const t = nlS(s).trim().replace(',', '.'); if (t === '') return null; const n = Number(t); return isNaN(n) ? null : n; };
const nlTaLabel = ta => ta ? (ta.nama || ta.nama_ta || ta.tahun_ajaran || ta.kode || ('TA #' + ta.id)) : '-';
const nlErr = e => /nilai_komponen|bobot_nilai|does not exist|schema cache/i.test((e && e.message) || '') ? 'Tabel nilai belum dibuat. Jalankan sql/r7_nilai.sql di Supabase (SQL Editor), lalu muat ulang halaman.' : ((e && e.message) || 'gagal');
function nlCocok(token, i) {
    const a = nlS(token).trim().toLowerCase(); if (!a) return false;
    const m = MAPEL_LIST[i];
    if (mapelKodeDari(a) === m.kode) return true;     // kode, nama, atau penulisan lama (mis. "Pendidikan Agama Islam" -> PAI)
    const n = m.name.toLowerCase(); return a.length >= 4 && n.startsWith(a);
}
function nlToast(teks, ok) {
    const el = document.createElement('div'); el.setAttribute('role', 'status');
    el.className = 'fixed bottom-6 right-6 z-[9999] px-5 py-3 rounded-xl shadow-lg text-sm font-bold text-white ' + (ok ? 'bg-emerald-600' : 'bg-red-600');
    el.textContent = teks; document.body.appendChild(el); setTimeout(() => el.remove(), 4500);
}

// ---------- hak akses ----------
async function nlMuatAkses() {
    const { data: taList } = await db.from('tahun_ajaran').select('*');
    nl.ta = (taList || []).find(t => t.is_aktif) || (taList || [])[0] || null;
    let q = db.from('rombel').select('*'); if (nl.ta) q = q.eq('tahun_ajaran_id', nl.ta.id);
    const { data: rombels } = await q;
    nl.rombels = rombels || []; nl.byName = {}; nl.rombels.forEach(r => { nl.byName[r.nama_rombel] = r; });
    if (currentRole === 'admin') { nl.izin = null; return; }

    const { data: pgList } = await db.from('master_pegawai').select('*');
    const myName = (document.getElementById('user-name').textContent || '').toLowerCase().trim(), myEmail = (currentAuthUser.email || '').toLowerCase().trim();
    const myPg = (pgList || []).find(r => r.user_id === currentAuthUser.id || r.profile_id === currentAuthUser.id)
        || (pgList || []).find(r => (r.email || '').toLowerCase().trim() === myEmail)
        || (pgList || []).find(r => (r.nama_lengkap || r.nama || '').toLowerCase().trim() === myName);
    const ids = [nlS(currentAuthUser.id)]; if (myPg) ids.push(nlS(myPg.id));
    const { data: grAll } = nl.rombels.length ? await db.from('guru_rombel').select('*').in('rombel_id', nl.rombels.map(r => r.id)) : { data: [] };
    const rows = grAll || [];
    const kol = rows.length && !('mata_pelajaran' in rows[0]) ? (Object.keys(rows[0]).find(k => /mapel|mata_pel|pelajaran/i.test(k)) || 'mata_pelajaran') : 'mata_pelajaran';
    const tokens = r => nlS(r[kol]).split(',').map(x => x.trim()).filter(Boolean);
    const mine = myPg ? rows.filter(x => nlS(x.pegawai_id) === nlS(myPg.id)) : [];

    nl.izin = {}; nl.izinAgama = {};
    nl.rombels.forEach(r => {
        const rid = nlS(r.id), s = new Set();
        const guruKelas = ids.includes(nlS(r.wali_kelas_id)) || mine.some(x => nlS(x.rombel_id) === rid && tokens(x).length === 0);
        if (guruKelas) MAPEL_LIST.forEach((_, i) => {
            if (MAPEL_LIST[i].guru_mapel) return;   // mapel yang ditandai "guru mapel" (PAI/Agama, PJOK, dst.) bukan wewenang guru kelas
            const adaGuruKhusus = rows.some(x => nlS(x.rombel_id) === rid && !mine.includes(x) && tokens(x).some(t => nlCocok(t, i)));
            if (!adaGuruKhusus) s.add(i);
        });
        mine.filter(x => nlS(x.rombel_id) === rid).forEach(x => tokens(x).forEach(t => MAPEL_LIST.forEach((_, i) => {
            if (!nlCocok(t, i)) return; s.add(i);
            if (MAPEL_LIST[i].agama) {     // guru agama hanya menilai siswa seagama: "ID@Kristen" = Kristen, tanpa @ = Islam
                const [a, b] = t.split('@'); let ag = b ? normAgama(b) : (normAgama(a) !== a.trim() && /agama/i.test(a) ? normAgama(a) : 'Islam');
                (nl.izinAgama[rid + '|' + i] = nl.izinAgama[rid + '|' + i] || new Set()).add(ag || 'Islam');
            }
        })));
        if (s.size) nl.izin[rid] = s;
    });
}
function nlMapelUntuk(nama, sm) {
    const rec = nl.byName[nama];
    return MAPEL_LIST.map((m, i) => i).filter(i => MAPEL_LIST[i].aktif !== false && isMapelActiveInSemester(MAPEL_LIST[i], sm) && (nl.izin === null || (rec && nl.izin[nlS(rec.id)] && nl.izin[nlS(rec.id)].has(i))));
}

// ---------- bobot ----------
async function nlMuatBobot() {
    nl.bobot = {}; if (!nl.ta) return null;
    const { data, error } = await db.from('bobot_nilai').select('*').eq('tahun_ajaran_id', nl.ta.id);
    if (error) return error;
    (data || []).forEach(r => { nl.bobot[r.mapel] = r; }); return null;
}
function nlBobot(key) {
    const d = nl.bobot['*'] || {}, m = nl.bobot[key] || {}, pakaiM = m.uh != null, w = pakaiM ? m : (d.uh != null ? d : NL_BAWAAN);
    return { uh: +w.uh, uts: +w.uts, uas: +w.uas, jumlah_uh: m.jumlah_uh ?? d.jumlah_uh ?? NL_BAWAAN.jumlah_uh, kkm: m.kkm ?? d.kkm ?? null, sumber: pakaiM ? 'diatur untuk mapel ini' : d.uh != null ? 'default admin' : 'bawaan aplikasi' };
}
function nlHitung(v, b) {
    const uh = []; for (let n = 1; n <= 6; n++) { const x = nlNum(v['UH' + n]); if (x !== null) uh.push(x); }
    const avg = uh.length ? uh.reduce((a, c) => a + c, 0) / uh.length : null;
    const ada = [[b.uh, avg], [b.uts, nlNum(v.UTS)], [b.uas, nlNum(v.UAS)]].filter(p => p[1] !== null);
    const w = ada.reduce((a, p) => a + p[0], 0);
    return { avg, akhir: w > 0 ? ada.reduce((a, p) => a + p[0] * p[1], 0) / w : null, lengkap: ada.length === 3 };
}

// ---------- alur halaman ----------
window.initNilai = async function() {
    const box = document.getElementById('nl-grid'); box.innerHTML = '<div class="p-10 text-center text-sm text-slate-400">Memuat...</div>';
    await nlMuatAkses();
    const err = await nlMuatBobot(); nl.galat = err ? nlErr(err) : '';
    document.getElementById('nl-bobot-box').classList.toggle('hidden', currentRole !== 'admin');
    if (currentRole === 'admin') nlBobotRender();
    const names = [...new Set(allSiswa.filter(s => (s.status_siswa || 'Aktif') === 'Aktif').map(s => s.rombel_saat_ini).filter(Boolean))].sort()
        .filter(n => nl.izin === null || nlMapelUntuk(n, 1).length || nlMapelUntuk(n, 2).length || (nl.byName[n] && nl.izin[nlS(nl.byName[n].id)]));
    document.getElementById('nl-rombel').innerHTML = names.map(r => `<option value="${escHtml(r)}">${escHtml(r)}</option>`).join('') || '<option value="">Belum ada rombel</option>';
    nlLoad();
};
window.nlLoad = function() {
    const r = document.getElementById('nl-rombel').value, k = parseInt((r.match(/[1-6]/) || [''])[0]);
    const sems = k ? [2 * k - 1, 2 * k] : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
    document.getElementById('nl-sem').innerHTML = sems.map(sm => `<option value="${sm}">Semester ${sm % 2 ? 'Ganjil' : 'Genap'} (Kelas ${getKelasFromSemester(sm)})</option>`).join('');
    nl.rombelNama = r; nl.rec = nl.byName[r] || null;
    nl.sis = allSiswa.filter(s => s.rombel_saat_ini === r && (s.status_siswa || 'Aktif') === 'Aktif').sort((a, b) => (a.nama_lengkap_siswa || '').localeCompare(b.nama_lengkap_siswa || ''));
    nl.sisSemua = nl.sis;
    nlGantiSem();
};
window.nlGantiSem = function() {
    nl.sm = +document.getElementById('nl-sem').value || 1;
    const opts = nlMapelUntuk(nl.rombelNama, nl.sm), sel = document.getElementById('nl-mapel');
    const prev = sel.value;
    sel.innerHTML = opts.map(i => `<option value="${i}">${escHtml(MAPEL_LIST[i].name)}</option>`).join('') || '<option value="">(tidak ada mapel)</option>';
    if (prev && opts.includes(+prev)) sel.value = prev;
    nlGantiMapel();
};
window.nlGantiMapel = async function() {
    const v = document.getElementById('nl-mapel').value;
    if (v === '') { nl.i = -1; nl.key = ''; nl.sis = nl.sisSemua || []; nl.sisById = Object.fromEntries(nl.sis.map(s => [nlS(s.id), s])); return nlRender(); }
    nl.i = +v; nl.key = nlKey(nl.i); nl.b = nlBobot(nl.key);
    // mapel agama: guru agama hanya melihat siswa seagama (admin/TU semua siswa)
    const ijin = nl.izin !== null && nl.rec && MAPEL_LIST[nl.i].agama ? nl.izinAgama[nlS(nl.rec.id) + '|' + nl.i] : null;
    nl.sis = ijin ? nl.sisSemua.filter(s => ijin.has(agamaSiswa(s))) : nl.sisSemua;
    nl.sisById = Object.fromEntries(nl.sis.map(s => [nlS(s.id), s]));
    const err = await nlMuatNilai(); nl.galat = err ? nlErr(err) : '';
    let tertinggi = 0; Object.values(nl.cache).forEach(c => { for (let n = 1; n <= 6; n++) if (nlS(c['UH' + n]) !== '') tertinggi = Math.max(tertinggi, n); });
    nl.uhN = Math.max(+nl.b.jumlah_uh || 3, tertinggi);
    document.getElementById('nl-uhn').value = nl.uhN;
    nlJenisOpsi();
    nlRender();
};
window.nlGantiUh = function() {
    let tertinggi = 0; Object.values(nl.cache).forEach(c => { for (let n = 1; n <= 6; n++) if (nlS(c['UH' + n]) !== '') tertinggi = Math.max(tertinggi, n); });
    nl.uhN = Math.max(+document.getElementById('nl-uhn').value || 3, tertinggi);
    document.getElementById('nl-uhn').value = nl.uhN; nlJenisOpsi(); nlRender();
};
function nlJenisOpsi() {
    const sel = document.getElementById('nl-jenis'), prev = nl.jenis, list = [];
    for (let n = 1; n <= nl.uhN; n++) list.push(['UH' + n, 'Ulangan Harian ' + n]);
    list.push(['UTS', 'Ujian Tengah Semester (UTS)'], ['UAS', 'Ujian Akhir Semester (UAS)']);
    sel.innerHTML = list.map(([k, t]) => `<option value="${k}">${t}</option>`).join('');
    nl.jenis = list.some(x => x[0] === prev) ? prev : 'UH1'; sel.value = nl.jenis;
}
window.nlGantiJenis = function() { nl.jenis = document.getElementById('nl-jenis').value; nlRender(); };
async function nlMuatNilai() {
    nl.cache = {}; if (!nl.sis.length || !nl.key) return null;
    const { data, error } = await db.from('nilai_komponen').select('siswa_id,jenis,nilai').in('siswa_id', nl.sis.map(s => s.id)).eq('semester', nl.sm).eq('mapel', nl.key);
    if (error) return error;
    (data || []).forEach(r => { const k = nlS(r.siswa_id); (nl.cache[k] = nl.cache[k] || {})[r.jenis] = nlS(r.nilai); });
    return null;
}

// ---------- tampilan ----------
const nlDk = (sid, j) => `${sid}|${nl.sm}|${nl.key}|${j}`;
const nlVal = (sid, j) => { const d = nl.draft[nlDk(sid, j)]; return d ? d.v : nlS((nl.cache[sid] || {})[j]); };
const nlHitungSiswa = sid => nlHitung(Object.fromEntries(NL_JENIS.map(j => [j, nlVal(sid, j)])), nl.b);
const nlFmt = x => x === null ? '–' : (Math.round(x * 10) / 10).toString().replace('.', ',');
function nlAkhirHtml(h) {
    if (h.akhir === null) return '<span class="text-slate-300">–</span>';
    const n = Math.round(h.akhir), rendah = nl.b.kkm !== null && n < +nl.b.kkm;
    return `<span class="${rendah ? 'text-red-600' : 'text-slate-900'}">${n}</span>${h.lengkap ? '' : '<span class="text-amber-600" title="Sementara: UH, UTS, atau UAS belum lengkap">*</span>'}`;
}
window.nlRender = function() {
    const grid = document.getElementById('nl-grid'), info = document.getElementById('nl-info');
    if (nl.galat) { info.innerHTML = ''; grid.innerHTML = `<div class="p-6 text-sm text-red-600 font-semibold">${escHtml(nl.galat)}</div>`; nlBar(); return; }
    if (nl.i < 0 || !nl.key) { info.innerHTML = ''; grid.innerHTML = `<div class="p-10 text-center text-sm text-slate-500">${currentRole === 'admin' ? 'Tidak ada mata pelajaran untuk semester ini.' : 'Kamu belum punya penugasan nilai di kelas ini. Admin mengatur guru mapel di menu Rombel; guru kelas mengikuti wali kelas.'}</div>`; nlBar(); return; }
    const b = nl.b, ta = nl.ta;
    info.innerHTML = `<span class="font-bold text-slate-700">${escHtml(nlNamaMapel())}</span> &bull; Tahun Ajaran ${escHtml(nlTaLabel(ta))} &bull; Bobot: UH <b>${b.uh}%</b>, UTS <b>${b.uts}%</b>, UAS <b>${b.uas}%</b> <span class="text-slate-400">(${b.sumber})</span>${b.kkm !== null ? ` &bull; KKM <b>${b.kkm}</b>` : ''}`;
    if (!nl.sis.length) { grid.innerHTML = '<div class="p-10 text-center text-sm text-slate-400">Belum ada siswa aktif di kelas ini.</div>'; nlBar(); return; }
    const uhCols = []; for (let n = 1; n <= nl.uhN; n++) uhCols.push('UH' + n);
    const kolom = [...uhCols, 'UTS', 'UAS'], th = 'px-2 py-2 text-[11px] font-bold text-center align-bottom';
    const head = uhCols.map(j => `<th class="${th} ${j === nl.jenis ? 'bg-blue-100 text-blue-800' : 'text-slate-600'}">${j}</th>`).join('')
        + `<th class="${th} text-slate-600">Rata UH</th>` + ['UTS', 'UAS'].map(j => `<th class="${th} ${j === nl.jenis ? 'bg-blue-100 text-blue-800' : 'text-slate-600'}">${j}</th>`).join('') + `<th class="${th} text-slate-900">Nilai Akhir</th>`;
    const inp = 'nl-in w-16 text-center px-1.5 py-1 rounded border border-blue-400 bg-blue-50/50 text-sm font-bold';
    const cell = (sid, j) => j === nl.jenis
        ? `<td class="px-1.5 py-1 text-center bg-blue-50/60"><input class="${inp}" data-sid="${escHtml(sid)}" value="${escHtml(nlVal(sid, j))}" inputmode="decimal" oninput="nlInput(this)" onkeydown="nlEnter(event)" aria-label="${j} ${escHtml(nl.sisById[sid].nama_lengkap_siswa || '')}"></td>`
        : `<td class="px-2 py-1.5 text-center text-slate-600">${nlVal(sid, j) === '' ? '<span class="text-slate-300">–</span>' : escHtml(nlVal(sid, j))}</td>`;
    const body = nl.sis.map((s, n) => {
        const sid = nlS(s.id), h = nlHitungSiswa(sid);
        return `<tr class="border-t border-slate-100"><td class="px-3 py-1.5 text-slate-400">${n + 1}</td><td class="px-3 py-1.5 font-bold text-slate-900 whitespace-nowrap">${escHtml(s.nama_lengkap_siswa)}${MAPEL_LIST[nl.i].agama ? ` <span class="ml-1 text-[10px] font-semibold text-slate-400">${escHtml(agamaSiswa(s) || 'agama kosong')}</span>` : ''}</td>`
            + uhCols.map(j => cell(sid, j)).join('') + `<td id="nl-avg-${escHtml(sid)}" class="px-2 py-1.5 text-center text-slate-600">${nlFmt(h.avg)}</td>` + cell(sid, 'UTS') + cell(sid, 'UAS')
            + `<td id="nl-akh-${escHtml(sid)}" class="px-2 py-1.5 text-center font-extrabold">${nlAkhirHtml(h)}</td></tr>`;
    }).join('');
    grid.innerHTML = `<table class="w-full text-left text-sm"><thead class="bg-slate-50 border-b border-slate-200"><tr><th class="px-3 py-2 text-xs text-slate-500">No</th><th class="px-3 py-2 text-xs text-slate-500">Nama</th>${head}</tr></thead><tbody>${body}</tbody></table>`;
    nlBar();
};
window.nlEnter = function(e) {
    if (e.key !== 'Enter') return; e.preventDefault();
    const all = [...document.querySelectorAll('#nl-grid .nl-in')], i = all.indexOf(e.target); if (all[i + 1]) { all[i + 1].focus(); all[i + 1].select(); }
};
window.nlInput = function(el) {
    const sid = el.dataset.sid, s = nl.sisById[sid], v = el.value.trim(), awal = nlS((nl.cache[sid] || {})[nl.jenis]), dk = nlDk(sid, nl.jenis);
    const n = nlNum(v), salah = v !== '' && (n === null || n < 0 || n > 100);
    el.classList.toggle('border-red-500', salah); el.classList.toggle('bg-red-50', salah);
    const sama = v === '' ? awal === '' : (awal !== '' && n === nlNum(awal));
    if (sama) delete nl.draft[dk];
    else nl.draft[dk] = { v, sid: s.id, sm: nl.sm, key: nl.key, jenis: nl.jenis, rombelId: nl.rec ? nl.rec.id : null, taId: nl.ta ? nl.ta.id : null };
    nl.info = null;
    const h = nlHitungSiswa(sid); document.getElementById('nl-avg-' + sid).textContent = nlFmt(h.avg); document.getElementById('nl-akh-' + sid).innerHTML = nlAkhirHtml(h);
    nlBar();
};
function nlBar() {
    const bar = document.getElementById('nl-bar'); if (!bar) return;
    const n = Object.keys(nl.draft).length, off = n && !nl.busy ? '' : 'disabled', cls = 'px-5 py-2.5 rounded-xl text-sm font-bold transition';
    const ada = nl.i >= 0 && nl.key && nl.sis.length && !nl.galat;
    if (!ada) { bar.innerHTML = ''; return; }
    const info = nl.info ? `<div class="w-full rounded-xl px-4 py-2.5 text-sm font-bold ${nl.info.ok ? 'bg-emerald-50 border border-emerald-300 text-emerald-800' : 'bg-red-50 border border-red-300 text-red-700'}">${nl.info.ok ? '&#10003; ' : '&#9888; '}${escHtml(nl.info.teks)}</div>` : '';
    bar.innerHTML = `<button type="button" onclick="nlSimpan()" ${off} class="${cls} bg-blue-700 hover:bg-blue-800 text-white disabled:opacity-40 disabled:cursor-not-allowed">${nl.busy ? 'Menyimpan...' : 'Simpan ke Database' + (n ? ' (' + n + ')' : '')}</button>
        <button type="button" onclick="nlBatal()" ${off} class="${cls} bg-white border border-slate-300 text-slate-600 disabled:opacity-40">Batalkan</button>
        <span class="text-xs font-semibold ${n ? 'text-amber-700' : 'text-slate-500'}">${n ? n + ' nilai belum disimpan' : (nl.info ? '' : 'Belum ada perubahan.')}</span>
        <button type="button" onclick="nlKeBukuInduk()" ${nl.busy ? 'disabled' : ''} class="${cls} sm:ml-auto bg-emerald-700 hover:bg-emerald-800 text-white disabled:opacity-40" title="Tulis nilai akhir (yang sudah lengkap) ke Buku Induk untuk dicetak">Terapkan nilai akhir ke Buku Induk</button>
        <p class="w-full text-[11px] text-slate-500">Tekan Enter untuk pindah ke siswa berikutnya. Tanda <b class="text-amber-600">*</b> = nilai akhir sementara (UH/UTS/UAS belum lengkap). Hanya nilai akhir yang lengkap yang dikirim ke Buku Induk.</p>${info}`;
}
window.nlBatal = function() { nl.draft = {}; nl.info = null; nlRender(); };

window.nlSimpan = async function() {
    if (nl.busy) return; const ents = Object.values(nl.draft); if (!ents.length) return;
    const salah = ents.find(e => e.v !== '' && (nlNum(e.v) === null || nlNum(e.v) < 0 || nlNum(e.v) > 100));
    if (salah) { nl.info = { ok: false, teks: 'Ada nilai yang bukan angka 0-100 (kotak merah). Perbaiki dulu.' }; nlBar(); return; }
    nl.busy = true; nl.info = null; nlBar();
    const up = ents.filter(e => e.v !== '').map(e => ({ siswa_id: e.sid, semester: e.sm, mapel: e.key, jenis: e.jenis, nilai: nlNum(e.v), rombel_id: e.rombelId, tahun_ajaran_id: e.taId, updated_by: currentAuthUser.id, updated_at: new Date().toISOString() }));
    const hapus = ents.filter(e => e.v === ''), gagal = [];
    if (up.length) {
        const { data, error } = await db.from('nilai_komponen').upsert(up, { onConflict: 'siswa_id,semester,mapel,jenis' }).select('id');
        if (error) gagal.push(nlErr(error)); else if ((data || []).length !== up.length) gagal.push(`database hanya menerima ${(data || []).length} dari ${up.length} nilai (cek izin akses/RLS)`);
    }
    for (const e of hapus) {
        const { data, error } = await db.from('nilai_komponen').delete().eq('siswa_id', e.sid).eq('semester', e.sm).eq('mapel', e.key).eq('jenis', e.jenis).select('id');
        if (error) gagal.push(nlErr(error)); else if (!data || !data.length) gagal.push('penghapusan nilai ditolak database (cek izin akses/RLS)');
    }
    // verifikasi: baca ulang dari database
    if (!gagal.length) {
        const err = await nlMuatNilai(); if (err) gagal.push(nlErr(err));
        else ents.filter(e => e.sm === nl.sm && e.key === nl.key).forEach(e => {
            const tersimpan = nlS((nl.cache[nlS(e.sid)] || {})[e.jenis]);
            if (e.v === '' ? tersimpan !== '' : tersimpan === '' || nlNum(tersimpan) !== nlNum(e.v)) gagal.push(`${(nl.sisById[nlS(e.sid)] || {}).nama_lengkap_siswa || e.sid} ${e.jenis}: nilai di database tidak berubah`);
        });
    }
    nl.busy = false;
    const jam = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    if (gagal.length) { nl.info = { ok: false, teks: `GAGAL menyimpan. ${gagal.slice(0, 3).join(' | ')}` }; nlRender(); nlToast('Nilai gagal disimpan', false); }
    else { nl.draft = {}; nl.info = { ok: true, teks: `Berhasil disimpan ke database dan sudah diverifikasi: ${ents.length} nilai (${jam}).` }; nlRender(); nlToast('Nilai berhasil disimpan', true); }
};

// ---------- kirim nilai akhir ke Buku Induk (data_tambahan.bagian_g) ----------
window.nlKeBukuInduk = async function() {
    if (Object.keys(nl.draft).length) return alert('Simpan dulu nilai yang belum disimpan.');
    const lengkap = nl.sis.map(s => [s, nlHitungSiswa(nlS(s.id))]).filter(([, h]) => h.lengkap && h.akhir !== null);
    if (!lengkap.length) return alert('Belum ada siswa dengan nilai lengkap (UH, UTS, dan UAS).');
    const nama = nlNamaMapel();
    if (!confirm(`Tulis nilai akhir ${nama} semester ${nl.sm} ke Buku Induk untuk ${lengkap.length} dari ${nl.sis.length} siswa?\nNilai mapel ini di Buku Induk akan ditimpa. Siswa yang belum lengkap tidak diubah.`)) return;
    nl.busy = true; nl.info = null; nlBar();
    const hasil = Object.fromEntries(lengkap.map(([s, h]) => [nlS(s.id), Math.round(h.akhir)]));
    const { data: fresh, error: e1 } = await db.from('master_siswa').select('id,data_tambahan,agama_siswa').in('id', lengkap.map(([s]) => s.id));
    let gagal = 0;
    if (e1) { nl.busy = false; nl.info = { ok: false, teks: 'Gagal memuat data siswa: ' + e1.message }; return nlBar(); }
    await Promise.all((fresh || []).map(async f => {
        const ex = px(f.data_tambahan); ex.bagian_g = ex.bagian_g || {}; ex.bagian_g.semester = ex.bagian_g.semester || {};
        const so = ex.bagian_g.semester[nl.sm] = ex.bagian_g.semester[nl.sm] || {}; const mk = bgMigrasi(so), kd = MAPEL_LIST[nl.i].kode;
        const cur = mk[kd] || {}; mk[kd] = { ...cur, ...(MAPEL_LIST[nl.i].agama ? { agama: agamaSiswa(f) } : {}), kkm: nl.b.kkm !== null ? String(nl.b.kkm) : (cur.kkm ?? ''), nilai: String(hasil[nlS(f.id)]) };
        const { data, error } = await db.from('master_siswa').update({ data_tambahan: ex }).eq('id', f.id).select('id');
        if (error || !data || !data.length) gagal++; else { const loc = allSiswa.find(x => nlS(x.id) === nlS(f.id)); if (loc) loc.data_tambahan = ex; }
    }));
    nl.busy = false;
    nl.info = gagal ? { ok: false, teks: `${gagal} siswa gagal diperbarui di Buku Induk (cek izin RLS).` } : { ok: true, teks: `Nilai akhir ${nama} untuk ${lengkap.length} siswa sudah ditulis ke Buku Induk.` };
    nlBar(); nlToast(gagal ? 'Sebagian gagal' : 'Nilai akhir masuk Buku Induk', !gagal);
};

// ---------- pengaturan bobot (admin) ----------
const nlBobotBaris = () => [['*', 'Semua mapel (default)']].concat(MAPEL_LIST.map((m, i) => [nlKey(i), m.name + (m.kode_lama === 'PAI' ? ' (PAI/Agama)' : m.kode_lama === 'PJOK' ? ' (PJOK)' : '')]));
function nlBobotRender() {
    const box = document.getElementById('nl-bobot'); if (!box) return;
    const inp = 'w-16 text-center px-1.5 py-1 rounded border border-slate-300 text-sm bg-white';
    const rows = nlBobotBaris().map(([k, nama]) => {
        const r = nl.bobot[k] || {}, d = k === '*';
        const v = f => r[f] != null ? r[f] : (d ? NL_BAWAAN[f] : '');
        const ph = f => d ? '' : ` placeholder="${escHtml(nlS(nl.bobot['*'] && nl.bobot['*'][f] != null ? nl.bobot['*'][f] : NL_BAWAAN[f]))}"`;
        return `<tr class="border-t border-slate-100 ${d ? 'bg-amber-50/50' : ''}" data-k="${escHtml(k)}"><td class="px-3 py-1.5 font-bold text-slate-800">${escHtml(nama)}</td>
            ${['uh', 'uts', 'uas'].map(f => `<td class="px-1.5 py-1 text-center"><input class="bb-${f} ${inp}" value="${escHtml(nlS(v(f)))}"${ph(f)} inputmode="decimal" oninput="nlBobotTotal()" aria-label="Bobot ${f.toUpperCase()} ${escHtml(nama)}"></td>`).join('')}
            <td class="px-1.5 py-1 text-center"><select class="bb-n ${inp} w-24"><option value="">${d ? '3' : 'ikut default'}</option>${[1, 2, 3, 4, 5, 6].map(n => `<option value="${n}" ${+r.jumlah_uh === n ? 'selected' : ''}>${n}</option>`).join('')}</select></td>
            <td class="px-1.5 py-1 text-center"><input class="bb-kkm ${inp}" value="${escHtml(nlS(r.kkm))}" inputmode="decimal" placeholder="${d ? '' : 'default'}" aria-label="KKM ${escHtml(nama)}"></td>
            <td class="bb-tot px-2 py-1.5 text-xs font-bold text-center"></td></tr>`;
    }).join('');
    box.innerHTML = `<p class="text-xs text-slate-500 mb-2">Berlaku untuk Tahun Ajaran <b>${escHtml(nlTaLabel(nl.ta))}</b>. Total bobot UH + UTS + UAS harus 100. Baris mapel yang dikosongkan mengikuti baris default. <b>UH</b> = rata-rata semua Ulangan Harian yang terisi. Jumlah UH hanya menentukan berapa kolom UH yang tampil bagi guru (1-6).</p>
        <div class="overflow-x-auto"><table class="w-full text-left text-sm"><thead class="bg-slate-50 text-[11px] text-slate-500 uppercase"><tr><th class="px-3 py-2">Mata pelajaran</th><th class="px-2 py-2 text-center">UH %</th><th class="px-2 py-2 text-center">UTS %</th><th class="px-2 py-2 text-center">UAS %</th><th class="px-2 py-2 text-center">Jumlah UH</th><th class="px-2 py-2 text-center">KKM</th><th class="px-2 py-2 text-center">Total</th></tr></thead><tbody>${rows}</tbody></table></div>
        <div class="flex flex-wrap items-center gap-3 mt-3"><button type="button" onclick="nlBobotSimpan()" class="px-5 py-2.5 rounded-xl text-sm font-bold bg-blue-700 hover:bg-blue-800 text-white">Simpan Bobot</button><div id="nl-bobot-info" class="text-sm font-bold"></div></div>`;
    nlBobotTotal();
}
window.nlBobotTotal = function() {
    document.querySelectorAll('#nl-bobot tbody tr').forEach(tr => {
        const v = f => nlNum(tr.querySelector('.bb-' + f).value), a = [v('uh'), v('uts'), v('uas')], t = tr.querySelector('.bb-tot');
        if (a.every(x => x === null)) { t.textContent = tr.dataset.k === '*' ? '' : 'ikut default'; t.className = 'bb-tot px-2 py-1.5 text-xs font-bold text-center text-slate-400'; return; }
        const s = a.reduce((x, y) => x + (y || 0), 0), ok = a.every(x => x !== null) && Math.abs(s - 100) < 0.001;
        t.textContent = ok ? '100 ✓' : String(Math.round(s * 100) / 100); t.className = 'bb-tot px-2 py-1.5 text-xs font-bold text-center ' + (ok ? 'text-emerald-700' : 'text-red-600');
    });
};
window.nlBobotSimpan = async function() {
    const info = document.getElementById('nl-bobot-info'), set = (ok, t) => { info.className = 'text-sm font-bold ' + (ok ? 'text-emerald-700' : 'text-red-600'); info.textContent = t; };
    if (!nl.ta) return set(false, 'Belum ada Tahun Ajaran. Buat dulu di menu Rombel.');
    const up = [], del = [];
    for (const tr of document.querySelectorAll('#nl-bobot tbody tr')) {
        const k = tr.dataset.k, g = c => tr.querySelector(c).value.trim(), w = ['uh', 'uts', 'uas'].map(f => nlNum(g('.bb-' + f)));
        const nj = g('.bb-n') ? +g('.bb-n') : null, kkm = nlNum(g('.bb-kkm')), nama = k === '*' ? 'Default' : k;
        const adaBobot = w.some(x => x !== null);
        if (adaBobot && (w.some(x => x === null) || w.some(x => x < 0) || Math.abs(w[0] + w[1] + w[2] - 100) > 0.001)) return set(false, `${nama}: bobot UH + UTS + UAS harus lengkap dan berjumlah 100.`);
        if (kkm !== null && (kkm < 0 || kkm > 100)) return set(false, `${nama}: KKM harus 0-100.`);
        if (k === '*' && !adaBobot) return set(false, 'Baris default wajib diisi lengkap.');
        if (!adaBobot && nj === null && kkm === null && k !== '*') { if (nl.bobot[k]) del.push(k); continue; }
        up.push({ tahun_ajaran_id: nl.ta.id, mapel: k, uh: adaBobot ? w[0] : null, uts: adaBobot ? w[1] : null, uas: adaBobot ? w[2] : null, jumlah_uh: nj, kkm, updated_at: new Date().toISOString() });
    }
    set(true, 'Menyimpan...');
    const gagal = [];
    const { data, error } = await db.from('bobot_nilai').upsert(up, { onConflict: 'tahun_ajaran_id,mapel' }).select('id');
    if (error) gagal.push(nlErr(error)); else if ((data || []).length !== up.length) gagal.push('database menolak sebagian (cek izin admin/RLS)');
    for (const k of del) { const r = await db.from('bobot_nilai').delete().eq('tahun_ajaran_id', nl.ta.id).eq('mapel', k).select('id'); if (r.error || !r.data || !r.data.length) gagal.push('hapus ' + k + ' gagal'); }
    if (gagal.length) { set(false, 'GAGAL: ' + gagal.join(' | ')); nlToast('Bobot gagal disimpan', false); return; }
    const err = await nlMuatBobot(); if (err) return set(false, nlErr(err));
    const cocok = up.every(u => { const r = nl.bobot[u.mapel]; return r && (u.uh === null ? r.uh === null : +r.uh === u.uh && +r.uts === u.uts && +r.uas === u.uas); });
    if (!cocok) return set(false, 'Data di database tidak sama dengan yang disimpan. Coba lagi.');
    nlBobotRender(); const i2 = document.getElementById('nl-bobot-info'); i2.className = 'text-sm font-bold text-emerald-700';
    i2.textContent = `✓ Bobot berhasil disimpan ke database dan sudah diverifikasi (${new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}).`;
    nlToast('Bobot nilai tersimpan', true);
    if (nl.key) { nl.b = nlBobot(nl.key); nlRender(); }
};
