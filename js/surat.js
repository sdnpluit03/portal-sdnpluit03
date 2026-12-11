// ==========================================
// SURAT TUGAS: penomoran otomatis, cetak berkop, tanda tangan basah
// ==========================================
const sr = { rows: [], pet: [], petPool: [], q: '', tahun: '', status: '', jenis: null, ubahId: null };
const srCan = () => currentRole === 'admin' || currentRole === 'tendik';
const srIn = 'w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white';
const srOut = 'bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-sm font-bold px-4 py-2.5 rounded-xl transition';
const srBtn = 'bg-blue-700 hover:bg-blue-800 text-white text-sm font-bold px-5 py-2.5 rounded-xl transition';
const srShell = h => { document.getElementById('sr-body').innerHTML = h; };
const srHari = v => v ? new Date(v + 'T00:00:00').toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : '';
const srTgl = v => v ? new Date(v + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
const srBulan = ['januari', 'februari', 'maret', 'april', 'mei', 'juni', 'juli', 'agustus', 'september', 'oktober', 'november', 'desember'];
// kebalikan srHari: "Senin, 8 Desember 2026" -> "2026-12-08" (kosong bila tidak terbaca)
const srParseHari = t => { const m = String(t || '').toLowerCase().match(/(\d{1,2})\s+([a-z]+)\s+(\d{4})/); if (!m) return ''; const b = srBulan.indexOf(m[2]); return b < 0 ? '' : `${m[3]}-${String(b + 1).padStart(2, '0')}-${m[1].padStart(2, '0')}`; };
const srIdLabel = v => (String(v || '').replace(/\D/g, '').length >= 18 ? 'NIP' : 'No. Induk KKI');

window.initSurat = async function() {
    srShell('<p class="p-6 text-sm text-slate-400">Memuat...</p>');
    const [r, p, j] = await Promise.all([
        db.from('surat_tugas').select('*').order('tanggal_surat', { ascending: false }).order('created_at', { ascending: false }).limit(500),
        srCan() ? db.rpc('daftar_petugas_lengkap') : Promise.resolve({ data: [] }),
        srCan() ? db.from('surat_jenis').select('*').eq('jenis', 'ST').maybeSingle() : Promise.resolve({ data: null })]);
    if (r.error) return srShell(`<div class="p-6 text-sm text-red-600">Gagal memuat: ${escHtml(r.error.message)}<br>Pastikan r4_surat.sql sudah dijalankan.</div>`);
    sr.rows = r.data || []; sr.pet = p.data || []; sr.jenis = j.data || null; srList();
    if (window.__prefillSiswa && window.__prefillSiswa.tujuan === 'surat') { const id = window.__prefillSiswa.id; window.__prefillSiswa = null; await srForm(); srPrefill(id); }
};
window.srList = function() {
    sr.ubahId = null;
    const th = [...new Set(sr.rows.map(x => x.tahun))].sort().reverse();
    srShell(`<div class="space-y-5"><div class="flex flex-wrap items-center justify-between gap-3"><div><h2 class="text-xl font-extrabold text-slate-900">Surat Tugas</h2><p class="text-xs text-slate-500">${srCan() ? 'Nomor surat terisi otomatis dan tidak bisa dipakai dua kali.' : 'Surat tugas yang menugaskan Anda.'}</p></div>
        <div class="flex flex-wrap gap-2">${srCan() ? `<button onclick="srPengaturan()" class="${srOut}">Pengaturan nomor</button>` : ''}${srCan() ? `<button onclick="srForm()" class="${srBtn}">Buat surat tugas</button>` : ''}</div></div>
        <div id="sr-set"></div>
        <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"><div class="p-3 border-b border-slate-200 grid sm:grid-cols-3 gap-2"><input oninput="sr.q=this.value;srRows()" value="${escHtml(sr.q)}" placeholder="Cari nomor, tentang, atau petugas" class="${srIn}" aria-label="Cari">
        <select onchange="sr.tahun=this.value;srRows()" class="${srIn}" aria-label="Tahun"><option value="">Semua tahun</option>${th.map(t => `<option ${String(sr.tahun) === String(t) ? 'selected' : ''}>${t}</option>`).join('')}</select>
        <select onchange="sr.status=this.value;srRows()" class="${srIn}" aria-label="Status"><option value="">Semua status</option><option value="terbit">Terbit</option><option value="batal">Dibatalkan</option></select></div>
        <div class="overflow-x-auto"><table class="w-full text-left text-sm"><thead class="bg-slate-50 text-xs text-slate-500 border-b border-slate-200"><tr><th class="px-3 py-2">Nomor</th><th class="px-3 py-2">Tanggal</th><th class="px-3 py-2">Tentang</th><th class="px-3 py-2">Petugas</th><th class="px-3 py-2">Status</th><th></th></tr></thead><tbody id="sr-tb"></tbody></table></div></div></div>`);
    srRows();
};
window.srRows = function() {
    const q = sr.q.toLowerCase();
    const rows = sr.rows.filter(r => (!q || (r.nomor + ' ' + r.tentang + ' ' + (r.petugas || []).map(x => x.nama).join(' ')).toLowerCase().includes(q)) && (!sr.tahun || String(r.tahun) === String(sr.tahun)) && (!sr.status || r.status === sr.status));
    document.getElementById('sr-tb').innerHTML = rows.map(r => `<tr class="border-t border-slate-100 ${r.status === 'batal' ? 'opacity-60' : ''}"><td class="px-3 py-2 font-bold text-slate-900 whitespace-nowrap">${escHtml(r.nomor)}</td><td class="px-3 py-2 whitespace-nowrap">${escHtml(srTgl(r.tanggal_surat))}</td><td class="px-3 py-2">${escHtml(r.tentang)}${r.siswa && r.siswa.nama ? `<div class="text-[11px] text-slate-500">${escHtml(r.siswa.nama)} (${escHtml(r.siswa.kelas || '')})</div>` : ''}</td><td class="px-3 py-2 text-xs">${escHtml((r.petugas || []).map(x => x.nama).join(', '))}</td><td class="px-3 py-2"><span class="text-[11px] font-bold px-2 py-1 rounded-lg ${r.status === 'batal' ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'}">${r.status === 'batal' ? 'Dibatalkan' : 'Terbit'}</span></td>
        <td class="px-3 py-2 whitespace-nowrap"><button onclick="srCetak('${r.id}')" class="text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 px-2.5 py-1.5 rounded-lg">Cetak</button>${srCan() ? `${r.status === 'terbit' ? ` <button onclick="srForm(null, '${r.id}')" class="text-xs font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 px-2.5 py-1.5 rounded-lg">Ubah</button>` : ''} <button onclick="srForm('${r.id}')" class="text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 px-2.5 py-1.5 rounded-lg">Salin</button>${r.status === 'terbit' ? ` <button onclick="srBatal('${r.id}')" class="text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 px-2.5 py-1.5 rounded-lg">Batalkan</button>` : ''} <button onclick="srHapus('${r.id}')" class="text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 px-2.5 py-1.5 rounded-lg">Hapus</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="6" class="p-10 text-center text-slate-400">Belum ada surat tugas.</td></tr>';
};
window.srBatal = async function(id) {
    const r = sr.rows.find(x => x.id === id); if (!r) return;
    const alasan = prompt('Batalkan surat ' + r.nomor + '?\n\nNomor ini tidak akan dipakai lagi. Tulis alasan pembatalan:'); if (alasan === null) return;
    const { error } = await db.rpc('batalkan_surat_tugas', { p_id: id, p_alasan: alasan });
    if (error) return alert('Gagal membatalkan: ' + error.message); initSurat();
};

window.srHapus = async function(id) {
    const r = sr.rows.find(x => x.id === id); if (!r) return;
    const terakhir = !sr.rows.some(x => x.jenis === r.jenis && x.tahun === r.tahun && x.nomor_urut > r.nomor_urut);
    if (!confirm(`Hapus surat ${r.nomor} (${r.tentang}) secara permanen?\n\n` + (terakhir ? `Ini nomor terakhir tahun ${r.tahun}, jadi nomor ini akan dipakai lagi oleh surat berikutnya.` : 'Sudah ada surat dengan nomor yang lebih besar, jadi nomor ini akan kosong dan tidak dipakai lagi.') + '\n\nJika surat sudah dicetak dan ditandatangani, gunakan Batalkan, bukan Hapus.')) return;
    const { data, error } = await db.rpc('hapus_surat_tugas', { p_id: id });
    if (error) return alert('Gagal menghapus: ' + error.message);
    await initSurat();
    const pv = await db.rpc('pratinjau_nomor_surat', { p_jenis: 'ST', p_tgl: abISO(new Date()) });
    alert('Surat ' + ((data && data.nomor) || '') + ' dihapus.' + (pv.data ? '\nNomor surat berikutnya: ' + pv.data : ''));
};

// ---------- pengaturan penomoran (admin dan tendik) ----------
window.srPengaturan = async function() {
    const box = document.getElementById('sr-set'), j = sr.jenis; if (!j) return alert('Pengaturan belum tersedia.');
    if (box.innerHTML) { box.innerHTML = ''; return; }
    const thn = new Date().getFullYear(), { data: c } = await db.from('surat_counter').select('terakhir').eq('jenis', 'ST').eq('tahun', thn).maybeSingle();
    box.innerHTML = `<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3"><h3 class="font-extrabold text-slate-900">Pengaturan penomoran surat tugas</h3>
        <div class="grid sm:grid-cols-3 gap-3"><label class="block"><span class="block text-xs font-bold text-slate-600 mb-1">Kode (kodifikasi)</span><input id="sp-kode" value="${escHtml(j.kode)}" class="${srIn}"></label>
        <label class="block sm:col-span-2"><span class="block text-xs font-bold text-slate-600 mb-1">Format nomor</span><input id="sp-format" value="${escHtml(j.format)}" class="${srIn}"></label></div>
        <p class="text-xs text-slate-500">Gunakan: <b>{no}</b> nomor urut, <b>{kode}</b> kodifikasi, <b>{tahun}</b> tahun surat, <b>{bulan}</b> bulan (01-12), <b>{romawi}</b> bulan romawi. Contoh: <code>{no}/{kode}/{tahun}</code> atau <code>{no}/{kode}/{romawi}/{tahun}</code>. Nomor mulai dari 1 lagi setiap tahun. "Nomor terakhir" tidak boleh lebih kecil dari nomor surat yang sudah terbit; untuk memakai ulang nomor terakhir, hapus suratnya dari daftar.</p>
        <div class="grid sm:grid-cols-3 gap-3"><label class="block"><span class="block text-xs font-bold text-slate-600 mb-1">Jumlah digit nomor (1 = tanpa nol di depan)</span><input id="sp-digit" type="number" min="1" max="6" value="${j.digit}" class="${srIn}"></label>
        <label class="block"><span class="block text-xs font-bold text-slate-600 mb-1">Nomor terakhir yang sudah terpakai tahun ${thn}</span><input id="sp-akhir" type="number" min="0" value="${c ? c.terakhir : 0}" class="${srIn}"></label></div>
        <div class="flex flex-wrap items-center gap-3"><button onclick="srSimpanPengaturan(${thn})" class="${srBtn}">Simpan pengaturan</button><span id="sp-info" class="text-xs text-slate-500"></span></div></div>`;
};
window.srSimpanPengaturan = async function(thn) {
    const g = id => document.getElementById(id).value.trim(), fmt = g('sp-format'), kode = g('sp-kode'), digit = +g('sp-digit') || 1, akhir = Math.max(0, parseInt(g('sp-akhir'), 10) || 0);
    if (!fmt.includes('{no}')) return alert('Format harus memuat {no}.'); if (!kode) return alert('Kode tidak boleh kosong.');
    const up = await db.from('surat_jenis').update({ kode, format: fmt, digit }).eq('jenis', 'ST').select();
    if (up.error || !up.data || !up.data.length) return alert('Gagal menyimpan: ' + (up.error ? up.error.message : 'tidak ada izin'));
    sr.jenis = up.data[0]; const a = await db.rpc('atur_nomor_terakhir', { p_jenis: 'ST', p_tahun: thn, p_terakhir: akhir });
    if (a.error) return alert('Format tersimpan, tetapi nomor terakhir gagal diatur: ' + a.error.message);
    const pv = await db.rpc('pratinjau_nomor_surat', { p_jenis: 'ST', p_tgl: abISO(new Date()) });
    document.getElementById('sp-info').textContent = 'Tersimpan. Nomor berikutnya: ' + (pv.data || '-');
};

// ---------- buat surat ----------
window.srForm = async function(salinId, ubahId) {
    const u = ubahId ? sr.rows.find(x => x.id === ubahId) : null, s = u || (salinId ? sr.rows.find(x => x.id === salinId) : null), today = abISO(new Date());
    sr.ubahId = u ? u.id : null;
    const pool = [...sr.pet, ...(s ? (s.petugas || []).filter(x => !sr.pet.some(p => p.pid === x.id)).map(x => ({ pid: x.id, pnama: x.nama, pnip: x.nip, pgol: x.pangkat, pjab: x.jabatan })) : [])]; sr.petPool = pool;
    const pids = s ? (s.petugas || []).map(x => x.id) : [], kun = !s || s.kegiatan === 'Kunjungan kesiswaan';
    const f = (l, x, c) => `<label class="block ${c || ''}"><span class="block text-xs font-bold text-slate-600 mb-1">${l}</span>${x}</label>`;
    srShell(`<div class="space-y-5"><button onclick="srList()" class="text-sm font-bold text-slate-600 hover:text-blue-700">&larr; Batal</button>
        <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4"><h2 class="text-lg font-extrabold text-slate-900">${u ? 'Ubah surat tugas' : 'Buat surat tugas'}</h2>
        <div class="grid sm:grid-cols-2 gap-3">${f('Jenis tugas', `<select id="sf-kegiatan" onchange="srJenis()" class="${srIn}"><option ${kun ? 'selected' : ''}>Kunjungan kesiswaan</option><option ${kun ? '' : 'selected'}>Kegiatan lain</option></select>`)}
        ${f('Tanggal surat', `<input id="sf-tgl" type="date" value="${u ? u.tanggal_surat : today}" onchange="srPratinjau()" class="${srIn}">`)}
        <div class="sm:col-span-2 rounded-xl bg-blue-50 border border-blue-100 px-4 py-2 text-sm text-blue-800">Nomor surat: <b id="sf-nomor">${u ? escHtml(u.nomor) : '...'}</b>${u ? '<div class="text-xs text-blue-700 mt-0.5">Nomor tetap. Jika bulan surat diubah dan format nomor memuat bulan, bagian bulan ikut menyesuaikan. Tahun tidak bisa diubah.</div>' : ''}</div>
        ${f('Tentang', `<input id="sf-tentang" value="${escHtml(s ? s.tentang : 'Kunjungan Kesiswaan')}" class="${srIn}">`, 'sm:col-span-2')}</div>
        <div><span class="block text-xs font-bold text-slate-600 mb-1">Petugas *</span><input oninput="srCariPet(this.value)" placeholder="Cari nama petugas..." class="${srIn} mb-2" aria-label="Cari petugas"><div id="sf-pet" class="max-h-48 overflow-y-auto rounded-xl border border-slate-300 p-2 grid sm:grid-cols-2 gap-1">${pool.map(p => `<label class="flex items-center gap-2 text-sm" data-n="${escHtml((p.pnama || '').toLowerCase())}"><input type="checkbox" class="sf-p" value="${escHtml(p.pid)}" ${pids.includes(p.pid) ? 'checked' : ''}> ${escHtml(p.pnama)}</label>`).join('')}</div></div>
        <div id="sf-kun" class="${kun ? '' : 'hidden'} grid sm:grid-cols-2 gap-3">${f('Siswa yang dikunjungi', `<input id="sf-siswa" list="sf-dl" oninput="srPilihSiswa()" value="${escHtml(s && s.siswa ? s.siswa.nama : '')}" placeholder="Ketik nama siswa..." class="${srIn}" autocomplete="off"><datalist id="sf-dl">${allSiswa.filter(x => (x.status_siswa || 'Aktif') === 'Aktif').map(x => `<option value="${escHtml(x.nama_lengkap_siswa)} (${escHtml(x.rombel_saat_ini)})"></option>`).join('')}</datalist>`, 'sm:col-span-2')}
            ${f('Kelas', `<input id="sf-kelas" value="${escHtml(s && s.siswa ? s.siswa.kelas : '')}" class="${srIn}">`)}${f('NISN', `<input id="sf-nisn" value="${escHtml(s && s.siswa ? s.siswa.nisn : '')}" class="${srIn}">`)}</div>
        <div id="sf-untuk" class="${kun ? 'hidden' : ''}">${f('Untuk (isi tugas)', `<textarea id="sf-untuk-t" rows="3" class="${srIn}">${escHtml(s ? s.untuk || '' : '')}</textarea>`)}</div>
        <div class="grid sm:grid-cols-3 gap-3">${f('Tempat tugas', `<input id="sf-tempat" value="${escHtml(s ? s.tempat || '' : 'SDN Pluit 03')}" class="${srIn}">`)}${f('Tanggal pelaksanaan', `<input id="sf-hari" type="date" value="${u ? srParseHari(u.hari_tanggal) : today}" class="${srIn}">`)}${f('Pukul', `<input id="sf-pukul" value="${escHtml(s ? s.pukul || '' : '08.00 WIB s.d. selesai')}" class="${srIn}">`)}</div>
        <button id="sf-simpan" onclick="srSimpan()" class="${srBtn}">${u ? 'Simpan perubahan' : 'Terbitkan surat'}</button></div></div>`);
    sr.siswaPilih = s && s.siswa ? s.siswa : null; if (!u) srPratinjau();
};
window.srJenis = function() { const k = document.getElementById('sf-kegiatan').value === 'Kunjungan kesiswaan'; document.getElementById('sf-kun').classList.toggle('hidden', !k); document.getElementById('sf-untuk').classList.toggle('hidden', k); document.getElementById('sf-tentang').value = k ? 'Kunjungan Kesiswaan' : ''; };
window.srCariPet = function(q) { q = q.toLowerCase(); document.querySelectorAll('#sf-pet label').forEach(l => l.classList.toggle('hidden', !!q && !l.dataset.n.includes(q))); };
window.srPratinjau = async function() { if (sr.ubahId) return; const { data, error } = await db.rpc('pratinjau_nomor_surat', { p_jenis: 'ST', p_tgl: document.getElementById('sf-tgl').value || abISO(new Date()) }); document.getElementById('sf-nomor').textContent = error ? 'tidak tersedia' : data; };
window.srPilihSiswa = function() {
    const v = document.getElementById('sf-siswa').value, x = allSiswa.find(s => (s.nama_lengkap_siswa + ' (' + s.rombel_saat_ini + ')') === v); if (!x) return;
    document.getElementById('sf-kelas').value = x.rombel_saat_ini || ''; document.getElementById('sf-nisn').value = x.nomor_induk_siswa_nasional || '';
    const a = getExtra(x).bagian_a || {}; document.getElementById('sf-tempat').value = [x.alamat_siswa, a.kelurahan, a.kecamatan].filter(Boolean).join(', ') || 'SDN Pluit 03';
    sr.siswaPilih = { id: x.id, nama: x.nama_lengkap_siswa, kelas: x.rombel_saat_ini, nisn: x.nomor_induk_siswa_nasional };
};
window.srSimpan = async function() {
    const v = id => document.getElementById(id).value.trim(), kun = v('sf-kegiatan') === 'Kunjungan kesiswaan', pids = [...document.querySelectorAll('.sf-p:checked')].map(e => e.value);
    const petugas = sr.petPool.filter(p => pids.includes(p.pid)).map(p => ({ id: p.pid, nama: p.pnama, nip: p.pnip, pangkat: p.pgol, jabatan: p.pjab }));
    if (!v('sf-tentang')) return alert('Isi bagian Tentang.'); if (!petugas.length) return alert('Pilih minimal 1 petugas.');
    if (kun && !(sr.siswaPilih && sr.siswaPilih.nama)) return alert('Pilih siswa dari daftar.'); if (!kun && !v('sf-untuk-t')) return alert('Isi tugas yang dilaksanakan.');
    const edit = !!sr.ubahId, asal = edit ? sr.rows.find(x => x.id === sr.ubahId) : null, labelBtn = edit ? 'Simpan perubahan' : 'Terbitkan surat';
    const btn = document.getElementById('sf-simpan'); btn.disabled = true; btn.textContent = edit ? 'Menyimpan...' : 'Menerbitkan...';
    const siswa = kun ? { id: sr.siswaPilih.id ?? null, nama: sr.siswaPilih.nama, kelas: v('sf-kelas'), nisn: v('sf-nisn') } : null;
    const isi = { jenis: 'ST', tanggal_surat: v('sf-tgl'), tentang: v('sf-tentang'), kegiatan: v('sf-kegiatan'), petugas, tempat: v('sf-tempat'), hari_tanggal: v('sf-hari') ? srHari(v('sf-hari')) : (asal ? asal.hari_tanggal : ''), pukul: v('sf-pukul'), untuk: kun ? null : v('sf-untuk-t'), siswa, kota: 'Jakarta' };
    const { data, error } = edit ? await db.rpc('ubah_surat_tugas', { p_id: sr.ubahId, p: isi }) : await db.rpc('buat_surat_tugas', { p: isi });
    if (error || !data) { btn.disabled = false; btn.textContent = labelBtn; return alert((edit ? 'Gagal menyimpan perubahan: ' : 'Gagal menerbitkan: ') + (error ? error.message : 'tidak ada respons')); }
    await initSurat(); if (confirm((edit ? 'Perubahan tersimpan. Nomor surat: ' : 'Surat diterbitkan dengan nomor ') + data.nomor + '.\n\nCetak sekarang?')) srCetak(data.id);
};

// ---------- cetak ----------
// ---------- sesuaikan sebelum cetak: tambah teks manual tanpa mengubah data surat ----------
const SR_PENUTUP = 'Demikian surat tugas ini dikeluarkan untuk dilaksanakan dengan penuh tanggung jawab.';
const srExKey = id => 'sr-cetak-' + id;
const srParagraf = t => String(t || '').split(/\n+/).filter(x => x.trim()).map(x => `<p style="margin:6pt 0 0;text-indent:24px;text-align:justify">${escHtml(x.trim())}</p>`).join('');
window.srCetak = function(id) {
    const r = sr.rows.find(x => x.id === id); if (!r) return;
    let ex = {}; try { ex = JSON.parse(localStorage.getItem(srExKey(id)) || '{}'); } catch (e) { ex = {}; }
    const old = document.getElementById('sr-cetak-dlg'); if (old) old.remove();
    const d = document.createElement('div'); d.id = 'sr-cetak-dlg'; d.className = 'fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4';
    const f = (l, h, x) => `<label class="block"><span class="block text-xs font-bold text-slate-600 mb-1">${l}</span>${x}${h ? `<span class="block text-[11px] text-slate-400 mt-0.5">${h}</span>` : ''}</label>`;
    d.innerHTML = `<div class="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-5 space-y-3" role="dialog" aria-label="Sesuaikan sebelum cetak"><h3 class="text-lg font-extrabold text-slate-900">Sesuaikan sebelum cetak</h3><p class="text-xs text-slate-500">Surat No. ${escHtml(r.nomor)}. Tambahkan teks manual bila perlu. Data surat di database tidak berubah. Kosongkan kolom yang tidak dipakai.</p>
        ${f('Teks tambahan (muncul sebelum kalimat penutup)', 'Satu baris kosong = paragraf baru.', `<textarea id="sx-atas" rows="4" class="${srIn}" placeholder="Contoh: Petugas membawa surat pernyataan untuk ditandatangani orang tua dan RT/RW.">${escHtml(ex.atas || '')}</textarea>`)}
        ${f('Kalimat penutup', 'Boleh diubah atau dikosongkan.', `<textarea id="sx-penutup" rows="2" class="${srIn}">${escHtml(ex.penutup !== undefined ? ex.penutup : SR_PENUTUP)}</textarea>`)}
        ${f('Catatan / tembusan (di bawah tanda tangan)', 'Contoh: Tembusan: 1. Pengawas Sekolah 2. Arsip', `<textarea id="sx-bawah" rows="3" class="${srIn}">${escHtml(ex.bawah || '')}</textarea>`)}
        <label class="flex items-center gap-2 text-sm"><input id="sx-ingat" type="checkbox" checked> Ingat pengaturan ini di perangkat ini untuk surat ini</label>
        <div class="flex flex-wrap justify-end gap-2 pt-1"><button onclick="document.getElementById('sr-cetak-dlg').remove()" class="${srOut}">Batal</button><button onclick="srCetakAksi('${r.id}')" class="${srBtn}">Cetak</button></div></div>`;
    document.body.appendChild(d);
};
window.srCetakAksi = function(id) {
    const v = x => document.getElementById(x).value, ex = { atas: v('sx-atas').trim(), penutup: v('sx-penutup').trim(), bawah: v('sx-bawah').trim() };
    try { if (document.getElementById('sx-ingat').checked) localStorage.setItem(srExKey(id), JSON.stringify(ex)); else localStorage.removeItem(srExKey(id)); } catch (e) { /* penyimpanan browser tidak tersedia */ }
    document.getElementById('sr-cetak-dlg').remove(); srRender(id, ex);
};
window.srRender = async function(id, ex) {
    ex = ex || {}; const r = sr.rows.find(x => x.id === id); if (!r) return;
    const k = (await getTtd('')).kepsek || {}, dots = (x, n) => x ? escHtml(x) : '.'.repeat(n || 30);
    const kv = rows => '<table style="border-collapse:collapse;margin-left:24px">' + rows.map(x => `<tr><td style="width:150px;vertical-align:top;padding:1px 0">${x[0]}</td><td style="width:14px;vertical-align:top">:</td><td style="padding:1px 0">${x[1]}</td></tr>`).join('') + '</table>';
    const pet = (r.petugas || []).map((p, i) => ((r.petugas || []).length > 1 ? `<p style="margin:8pt 0 2pt 24px"><b>Petugas ${i + 1}</b></p>` : '') + kv([['Nama', dots(p.nama)], [srIdLabel(p.nip), dots(p.nip)]].concat(p.pangkat && p.pangkat !== '-' ? [['Pangkat/Golongan', escHtml(p.pangkat)]] : []).concat([['Jabatan', dots(p.jabatan)]]))).join('');
    const tugas = r.siswa ? `<p style="margin-top:12pt">Untuk melaksanakan kunjungan kesiswaan atas nama:</p>` + kv([['Nama', dots(r.siswa.nama)], ['Kelas', dots(r.siswa.kelas)], ['NISN', dots(r.siswa.nisn)]]) : `<p style="margin-top:12pt">Untuk: ${escHtml(r.untuk || '')}</p>`;
    document.getElementById('print-container').innerHTML = `<div class="s4-page" style="font-family:'Times New Roman',serif;font-size:12pt;line-height:1.4;position:relative">${r.status === 'batal' ? '<div style="color:#b91c1c;font-weight:bold;text-align:center;border:2px solid #b91c1c;margin-bottom:6px">SURAT INI DIBATALKAN</div>' : ''}${kopHtml()}
        <div style="text-align:center;font-weight:bold;font-size:14pt;text-decoration:underline;margin-top:4pt">SURAT TUGAS</div><p style="text-align:center;margin:2pt 0">Nomor : ${escHtml(r.nomor)}</p>
        <p style="text-align:center;margin:10pt 0 0">TENTANG</p><p style="text-align:center;font-weight:bold;margin:0">${escHtml(r.tentang).toUpperCase()}</p>
        <p style="margin-top:14pt">Yang bertanda tangan di bawah ini :</p>${kv([['Nama', escHtml(k.nama) || '..............................'], ['NIP/NRK', escHtml((k.nip || '') + (k.nrk ? '/' + k.nrk : '')) || '-'], ['Pangkat/Golongan', escHtml(k.pangkat) || '-'], ['Jabatan', escHtml(k.jabatan) || 'Kepala Sekolah']])}
        <p style="margin-top:12pt">Menugaskan kepada :</p>${pet}
        <div style="margin-top:8pt">${kv([['Tempat Tugas', dots(r.tempat)], ['Hari/Tanggal', dots(r.hari_tanggal)], ['Pukul', dots(r.pukul)]])}</div>${tugas}
        ${srParagraf(ex.atas)}${ex.penutup === undefined ? `<p style="margin-top:14pt;text-indent:24px">${SR_PENUTUP}</p>` : (ex.penutup ? `<p style="margin-top:14pt;text-indent:24px">${escHtml(ex.penutup)}</p>` : '')}
        <div style="margin-left:55%;margin-top:18pt;page-break-inside:avoid"><div>Dikeluarkan di ${escHtml(r.kota || 'Jakarta')}</div><div>pada Tanggal ${escHtml(srTgl(r.tanggal_surat))}</div><div style="margin-top:6pt">Kepala SDN PLUIT 03,</div><div style="height:90px"></div><div style="font-weight:bold;text-decoration:underline">${escHtml((k.nama || '..............................').toUpperCase())}</div><div>NIP. ${escHtml(k.nip) || '-'}</div></div>${ex.bawah ? `<div style="margin-top:14pt;font-size:11pt;page-break-inside:avoid">${escHtml(ex.bawah).replace(/\n/g, '<br>')}</div>` : ''}</div>`;
    printWhenReady();
};

window.srPrefill = function(id) { const s = allSiswa.find(x => x.id === id); if (!s) return; document.getElementById('sf-siswa').value = s.nama_lengkap_siswa + ' (' + s.rombel_saat_ini + ')'; srPilihSiswa(); };
