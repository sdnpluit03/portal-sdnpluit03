// ==========================================
// MASTER MAPEL (ADMIN): daftar mapel, jenis (Wajib/Pilihan/Mulok), berlaku di kelas berapa, dan mapel guru mapel.
// Data: tabel master_mapel (sql/r13_master_mapel.sql). Dipakai Input Nilai, Rombel > Guru Mapel, dan Buku Induk.
// Semua data nilai merujuk ke KODE mapel (ID tetap), jadi mengganti nama atau urutan tidak memutus nilai yang sudah ada.
// ==========================================
const mp = { rows: [], draft: {}, baru: [], busy: false, info: null, galat: '', nb: 0 };
const mpIn = 'w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm bg-white';
const mpShell = h => { document.getElementById('mp-body').innerHTML = h; };
const mpSama = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const mpVal = r => ({ nama: r.nama, jenis: r.jenis, kelas: (r.kelas || []).slice().sort(), guru_mapel: !!r.guru_mapel, aktif: r.aktif !== false });
const mpToast = (t, ok) => { const el = document.createElement('div'); el.setAttribute('role', 'status'); el.className = 'fixed bottom-6 right-6 z-[9999] px-5 py-3 rounded-xl shadow-lg text-sm font-bold text-white ' + (ok ? 'bg-emerald-600' : 'bg-red-600'); el.textContent = t; document.body.appendChild(el); setTimeout(() => el.remove(), 4500); };

window.initMapel = async function() {
    if (currentRole !== 'admin') return;
    mpShell('<p class="p-6 text-sm text-slate-400">Memuat...</p>');
    const { data, error } = await db.from('master_mapel').select('*').order('slot', { ascending: true });
    if (error) { mp.galat = /master_mapel|does not exist|schema cache/i.test(error.message) ? 'Tabel Master Mapel belum dibuat. Jalankan sql/r13_master_mapel.sql di Supabase (SQL Editor), lalu muat ulang halaman.' : 'Gagal memuat: ' + error.message; mp.rows = []; }
    else { mp.galat = ''; mp.rows = (data || []).sort((a, b) => ((a.urut ?? a.slot) - (b.urut ?? b.slot)) || (a.slot - b.slot)); }
    mp.draft = {}; mp.baru = []; mp.info = null; mpRender();
};
function mpBaris(id, v, opt) {
    const ks = [1, 2, 3, 4, 5, 6].map(k => `<label class="inline-flex flex-col items-center text-[10px] font-bold text-slate-500 w-8"><input type="checkbox" data-id="${id}" data-f="kelas" data-k="${k}" ${v.kelas.includes(k) ? 'checked' : ''} onchange="mpUbah(this)" class="w-4 h-4 accent-blue-700">${k}</label>`).join('');
    return `<tr class="border-t border-slate-100 ${v.aktif ? '' : 'bg-slate-50 opacity-70'}">
        <td class="px-3 py-2 text-xs text-slate-400 whitespace-nowrap">${opt.no}</td>
        <td class="px-3 py-2 min-w-[220px]"><input data-id="${id}" data-f="nama" value="${escHtml(v.nama)}" oninput="mpUbah(this)" class="${mpIn}" aria-label="Nama mapel">${opt.kode ? `<div class="text-[10px] text-slate-400 mt-0.5">ID: ${escHtml(opt.kode)}</div>` : ''}</td>
        <td class="px-3 py-2"><select data-id="${id}" data-f="jenis" onchange="mpUbah(this)" class="${mpIn}" aria-label="Jenis">${['Wajib', 'Pilihan', 'Mulok'].map(j => `<option ${v.jenis === j ? 'selected' : ''}>${j}</option>`).join('')}</select></td>
        <td class="px-3 py-2"><div class="flex gap-0.5">${ks}</div></td>
        <td class="px-3 py-2 text-center"><input type="checkbox" data-id="${id}" data-f="guru_mapel" ${v.guru_mapel ? 'checked' : ''} onchange="mpUbah(this)" class="w-4 h-4 accent-blue-700" aria-label="Guru mapel"></td>
        <td class="px-3 py-2 text-center"><input type="checkbox" data-id="${id}" data-f="aktif" ${v.aktif ? 'checked' : ''} onchange="mpUbah(this)" class="w-4 h-4 accent-blue-700" aria-label="Aktif"></td>
        <td class="px-3 py-2 text-right whitespace-nowrap">${opt.hapus || ''}</td></tr>`;
}
function mpRender() {
    if (mp.galat) return mpShell(`<div class="p-6 text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-2xl">${escHtml(mp.galat)}</div>`);
    const pb = 'text-[11px] font-bold px-2 py-1 rounded-lg disabled:opacity-30 ';
    const rows = mp.rows.map((r, i) => mpBaris(r.id, mp.draft[r.id] || mpVal(r), { no: i + 1, kode: r.kode, hapus: `<button type="button" onclick="mpGeser('${r.id}',-1)" ${i === 0 ? 'disabled' : ''} class="${pb}bg-slate-100 hover:bg-slate-200 text-slate-700" aria-label="Naikkan">&uarr;</button> <button type="button" onclick="mpGeser('${r.id}',1)" ${i === mp.rows.length - 1 ? 'disabled' : ''} class="${pb}bg-slate-100 hover:bg-slate-200 text-slate-700" aria-label="Turunkan">&darr;</button> <button type="button" onclick="mpHapus('${r.id}')" class="${pb}text-rose-700 bg-rose-50 hover:bg-rose-100">Hapus</button>` })).join('')
        + mp.baru.map((b, i) => mpBaris(b.tmp, b.v, { no: 'baru', hapus: `<button type="button" onclick="mpBuang('${b.tmp}')" class="text-[11px] font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 px-2 py-1 rounded-lg">Buang</button>` })).join('');
    const n = Object.keys(mp.draft).length + mp.baru.length;
    const info = mp.info ? `<div class="rounded-xl px-4 py-2.5 text-sm font-bold ${mp.info.ok ? 'bg-emerald-50 border border-emerald-300 text-emerald-800' : 'bg-red-50 border border-red-300 text-red-700'}">${mp.info.ok ? '&#10003; ' : '&#9888; '}${escHtml(mp.info.teks)}</div>` : '';
    mpShell(`<div class="space-y-5"><div class="flex flex-wrap items-center justify-between gap-3"><div><h2 class="text-xl font-extrabold text-slate-900">Master Mapel</h2><p class="text-xs text-slate-500 max-w-2xl">Atur mapel apa saja yang ada, jenisnya, dan di kelas berapa mapel itu diajarkan. Mapel yang tidak berlaku di suatu kelas tidak muncul di Input Nilai kelas itu. Buku Induk tetap menampilkan semua mapel (kolom kelas yang tidak mendapat mapel itu dibiarkan kosong).</p></div><div class="flex gap-2"><button type="button" onclick="mpTambah()" class="bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-sm font-bold px-4 py-2.5 rounded-xl transition">+ Tambah mapel</button><button type="button" id="mp-simpan" onclick="mpSimpan()" ${n && !mp.busy ? '' : 'disabled'} class="bg-blue-700 hover:bg-blue-800 text-white text-sm font-bold px-5 py-2.5 rounded-xl transition disabled:opacity-40 disabled:cursor-not-allowed">${mp.busy ? 'Menyimpan...' : 'Simpan ke Database' + (n ? ' (' + n + ')' : '')}</button></div></div>${info}
        <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto"><table class="w-full text-left text-sm"><thead class="bg-slate-50 text-xs text-slate-500 border-b border-slate-200"><tr><th class="px-3 py-2">No</th><th class="px-3 py-2">Nama mapel</th><th class="px-3 py-2">Jenis</th><th class="px-3 py-2">Berlaku di kelas</th><th class="px-3 py-2 text-center" title="Dinilai guru mapel, bukan guru kelas">Guru mapel</th><th class="px-3 py-2 text-center" title="Nonaktif: tidak muncul di Input Nilai, tapi tetap di Buku Induk">Aktif</th><th></th></tr></thead><tbody>${rows || '<tr><td colspan="7" class="p-8 text-center text-slate-400">Belum ada mapel.</td></tr>'}</tbody></table></div>
        <div class="text-xs text-slate-500 space-y-1"><p><b>Guru mapel</b>: mapel yang dinilai guru khusus (bawaan: Agama dan PJOK). Wali kelas tidak menilainya. Guru pengampunya diatur di menu Rombel &gt; Guru Mapel per Rombel.</p><p><b>Mapel agama</b>: satu mapel dengan satu ID. Tulisan <code>{agama}</code> pada nama otomatis diganti agama tiap siswa (Islam, Kristen, Katolik, Hindu, Buddha, Konghucu). Guru agama per agama diatur di menu Rombel.</p><p><b>Mulok</b>: tentukan sendiri di kelas mana tiap mulok berlaku. Bisa ada lebih dari satu mulok.</p><p><b>Ganti nama</b> aman: nilai, bobot, guru mapel, dan Buku Induk merujuk ke kode mapel (ID tetap), jadi semuanya ikut memakai nama baru. Tanda panah mengubah urutan tampil di Buku Induk dan Input Nilai.</p><p><b>Hapus</b> hanya bisa untuk mapel yang belum punya nilai (di Input Nilai maupun Buku Induk) dan belum ditugaskan ke guru mapel. Bila mapel sudah punya nilai atau tidak diajarkan lagi, nonaktifkan saja: nilai lama tetap tersimpan dan tampil di Buku Induk.</p></div></div>`);
}
window.mpUbah = function(el) {
    const id = el.dataset.id, f = el.dataset.f, b = mp.baru.find(x => x.tmp === id);
    let v = b ? b.v : (mp.draft[id] || mpVal(mp.rows.find(r => String(r.id) === id)));
    v = { ...v, kelas: v.kelas.slice() };
    if (f === 'kelas') { const k = +el.dataset.k; v.kelas = el.checked ? [...new Set([...v.kelas, k])].sort() : v.kelas.filter(x => x !== k); }
    else if (f === 'guru_mapel' || f === 'aktif') v[f] = el.checked; else v[f] = el.value;
    if (b) b.v = v; else { const asli = mpVal(mp.rows.find(r => String(r.id) === id)); if (mpSama(v, asli)) delete mp.draft[id]; else mp.draft[id] = v; }
    mp.info = null; const n = Object.keys(mp.draft).length + mp.baru.length, btn = document.getElementById('mp-simpan');
    if (btn) { btn.disabled = !n || mp.busy; btn.textContent = 'Simpan ke Database' + (n ? ' (' + n + ')' : ''); }
    if (f !== 'nama') { const tr = el.closest('tr'); if (tr && f === 'aktif') { tr.classList.toggle('bg-slate-50', !v.aktif); tr.classList.toggle('opacity-70', !v.aktif); } }
};
window.mpTambah = function() { mp.baru.push({ tmp: 'n' + (++mp.nb), v: { nama: '', jenis: 'Wajib', kelas: [1, 2, 3, 4, 5, 6], guru_mapel: false, aktif: true } }); mp.info = null; mpRender(); const i = document.querySelectorAll('#mp-body input[data-f="nama"]'); if (i.length) i[i.length - 1].focus(); };
window.mpBuang = function(t) { mp.baru = mp.baru.filter(x => x.tmp !== t); mpRender(); };
window.mpHapus = async function(id) {
    const r = mp.rows.find(x => String(x.id) === String(id)); if (!r) return;
    const tolak = t => { mp.info = { ok: false, teks: t }; mpRender(); };
    const m = MAPEL_LIST.find(x => x.kode === r.kode) || { kode: r.kode, slot: r.slot };
    // 1) nilai di Buku Induk (data siswa yang sudah dimuat)
    const bi = allSiswa.filter(s => { const sem = (px(s.data_tambahan).bagian_g || {}).semester || {}; return Object.values(sem).some(o => { const v = bgMapel(o || {}, m); return v && (v.nilai || v.kkm); }); }).length;
    if (bi) return tolak(`"${r.nama}" tidak bisa dihapus: ${bi} siswa punya nilai mapel ini di Buku Induk. Nonaktifkan saja, nilainya tetap tersimpan.`);
    // 2) nilai di Input Nilai
    const nk = await db.from('nilai_komponen').select('id').eq('mapel', r.kode).limit(1);
    if (!nk.error && nk.data && nk.data.length) return tolak(`"${r.nama}" tidak bisa dihapus: sudah ada nilai di Input Nilai. Nonaktifkan saja.`);
    // 3) penugasan guru mapel di Rombel
    const gr = await db.from('guru_rombel').select('*');
    if (!gr.error && gr.data && gr.data.length) {
        const kol = Object.keys(gr.data[0]).find(k => /mapel|mata_pel|pelajaran/i.test(k));
        if (kol && gr.data.some(x => String(x[kol] || '').split(',').some(t => mapelKodeDari(t) === r.kode))) return tolak(`"${r.nama}" tidak bisa dihapus: masih ada guru mapel yang ditugaskan di menu Rombel. Lepaskan dulu penugasannya, atau nonaktifkan mapel ini.`);
    }
    if (!confirm(`Hapus mapel "${r.nama}" dari Master Mapel? Mapel ini belum punya nilai.`)) return;
    const { data, error } = await db.from('master_mapel').delete().eq('id', r.id).select('id');
    if (error || !data || !data.length) return tolak('Tidak bisa dihapus: ' + (error ? error.message : 'ditolak database'));
    await loadMasterMapel(); mpToast('Mapel dihapus.', true); initMapel();
};
window.mpGeser = async function(id, d) {
    if (mp.busy) return; if (Object.keys(mp.draft).length || mp.baru.length) return alert('Simpan dulu perubahan yang belum tersimpan sebelum mengubah urutan.');
    const i = mp.rows.findIndex(x => String(x.id) === String(id)), j = i + d; if (i < 0 || j < 0 || j >= mp.rows.length) return;
    const urutan = mp.rows.slice(); [urutan[i], urutan[j]] = [urutan[j], urutan[i]];
    mp.busy = true; let gagal = '';
    for (let n = 0; n < urutan.length; n++) {
        if (urutan[n].urut === n) continue;
        const { data, error } = await db.from('master_mapel').update({ urut: n }).eq('id', urutan[n].id).select('id');
        if (error || !data || !data.length) { gagal = error ? error.message : 'ditolak database'; break; }
    }
    mp.busy = false; await loadMasterMapel(); await initMapel(); if (gagal) { mp.info = { ok: false, teks: 'Urutan gagal diubah: ' + gagal }; mpRender(); }
};
window.mpSimpan = async function() {
    if (mp.busy) return;
    const semua = [...mp.rows.map(r => ({ ...(mp.draft[r.id] || mpVal(r)), id: r.id })), ...mp.baru.map(b => ({ ...b.v, id: b.tmp }))];
    const kosong = semua.find(x => !String(x.nama).trim()); if (kosong) { mp.info = { ok: false, teks: 'Nama mapel tidak boleh kosong.' }; return mpRender(); }
    const ganda = semua.find((x, i) => semua.findIndex(y => y.nama.trim().toLowerCase() === x.nama.trim().toLowerCase()) !== i); if (ganda) { mp.info = { ok: false, teks: 'Ada nama mapel kembar: ' + ganda.nama.trim() }; return mpRender(); }
    mp.busy = true; mp.info = null; mpRender();
    let ok = 0; const gagal = [];
    const cek = ({ data, error }) => { if (error) throw new Error(error.message); if (!data || !data.length) throw new Error('ditolak database (cek izin akses/RLS)'); };
    for (const id of Object.keys(mp.draft)) { const v = mp.draft[id]; try { cek(await db.from('master_mapel').update({ nama: v.nama.trim(), jenis: v.jenis, kelas: v.kelas, guru_mapel: v.guru_mapel, aktif: v.aktif }).eq('id', id).select('id')); ok++; } catch (e) { gagal.push(v.nama + ': ' + e.message); } }
    for (const b of mp.baru) { const v = b.v; try { cek(await db.from('master_mapel').insert([{ nama: v.nama.trim(), jenis: v.jenis, kelas: v.kelas, guru_mapel: v.guru_mapel, aktif: v.aktif }]).select('id')); ok++; } catch (e) { gagal.push(v.nama + ': ' + e.message); } }
    mp.busy = false; await initMapel(); await loadMasterMapel();
    mp.info = gagal.length ? { ok: false, teks: `${ok} tersimpan, ${gagal.length} gagal. ${gagal.join(' | ')}` } : { ok: true, teks: `${ok} perubahan tersimpan di database.` };
    mpToast(gagal.length ? 'Sebagian gagal disimpan' : 'Tersimpan ke database', !gagal.length); mpRender();
};
