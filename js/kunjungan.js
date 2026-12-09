// ==========================================
// KUNJUNGAN SISWA
// ==========================================
const KJ_OK = 'Bertemu & surat pernyataan ditandatangani', KJ_SAKIT = 'Kunjungan sakit';
const KJ_HASIL = [KJ_OK, KJ_SAKIT, 'Bertemu tapi menolak menandatangani', 'Tidak bertemu (tidak ada orang di rumah)', 'Alamat tidak ditemukan', 'Siswa sudah pindah'];
const KJ_HUB = ['Ayah', 'Ibu', 'Wali', 'Kakek', 'Nenek', 'Paman', 'Bibi', 'Kakak', 'Tetangga', 'Lainnya'];
const kj = { bln: '', hs: '', rows: [], tpl: [], pet: [], gps: '', foto: {}, dok: [], q: '', sis: null, tugas: [], tugasErr: '', tugasAktif: null };
const kjCan = () => currentRole === 'admin' || currentRole === 'guru';
const kjIn = 'w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white';
const kjShell = h => { document.getElementById('kj-body').innerHTML = h; };
const kjTgl = v => v ? new Date(v + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';
const kjBtn = 'bg-blue-700 hover:bg-blue-800 text-white text-sm font-bold px-5 py-2.5 rounded-xl transition';

window.initKunjungan = async function() {
    kjShell('<p class="p-6 text-sm text-slate-400">Memuat...</p>');
    const [r, tp, p, tg] = await Promise.all([
        db.from('kunjungan_siswa').select('*').order('tanggal', { ascending: false }).order('created_at', { ascending: false }).limit(500),
        db.from('template_catatan').select('jenis,topik,label,isi,aktif'), db.rpc('daftar_petugas'),
        kjCan() ? db.rpc('tugas_kunjungan_saya') : Promise.resolve({ data: [] })]);
    if (r.error) return kjShell(`<div class="p-6 text-sm text-red-600">Gagal memuat: ${escHtml(r.error.message)}<br>Pastikan kunjungan_setup.sql sudah dijalankan.</div>`);
    kj.rows = r.data || []; kj.tpl = tp.data || []; kj.pet = p.data || [];
    kj.tugas = tg.error ? [] : (tg.data || []); kj.tugasErr = tg.error ? 'Daftar tugas kunjungan belum tersedia (' + tg.error.message + '). Jalankan sql/r9_kunjungan_tugas.sql di Supabase.' : '';
    kjList();
    if (window.__prefillSiswa && window.__prefillSiswa.tujuan === 'kunjungan') { const id = window.__prefillSiswa.id; window.__prefillSiswa = null; const adaTugas = kj.tugas.find(x => String(x.siswa_id) === String(id)); if (adaTugas) kjForm(adaTugas.surat_id); else { kjForm(); kjPrefill(id); } }
};

// kartu "Tugas kunjungan" di atas daftar: hanya surat tugas yang menugaskan pengguna ini dan belum dikerjakan
function kjTugasHtml() {
    if (!kjCan()) return '';
    if (kj.tugasErr) return `<div class="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">${escHtml(kj.tugasErr)}</div>`;
    const rows = kj.tugas.map(t => `<div class="flex flex-wrap items-center justify-between gap-3 py-3 border-t border-slate-100 first:border-t-0"><div class="min-w-0"><div class="font-bold text-slate-900">${escHtml(t.nama_siswa)} <span class="text-xs font-semibold text-slate-500">Kelas ${escHtml(t.kelas)}</span></div><div class="text-xs text-slate-500">Surat Tugas ${escHtml(t.nomor)} &bull; terbit ${escHtml(kjTgl(t.tanggal_surat))}${t.hari_tanggal ? ' &bull; pelaksanaan ' + escHtml(t.hari_tanggal) : ''}</div>${t.alamat ? `<div class="text-xs text-slate-500">${escHtml(t.alamat)}</div>` : ''}${currentRole === 'admin' ? `<div class="text-[11px] text-slate-400">Petugas: ${escHtml((t.petugas || []).map(x => x.nama).join(', '))}</div>` : ''}</div>${t.siswa_id ? `<button onclick="kjForm('${escHtml(t.surat_id)}')" class="${kjBtn}">Mulai kunjungan</button>` : '<span class="text-xs font-bold text-rose-600">Data siswa tidak ditemukan, hubungi TU</span>'}</div>`).join('');
    return `<div class="bg-white rounded-2xl border border-blue-200 shadow-sm p-5"><div class="flex items-center gap-2"><h3 class="font-extrabold text-slate-900">${currentRole === 'guru' ? 'Tugas kunjungan untuk Anda' : 'Tugas kunjungan yang menunggu'}</h3><span class="text-[11px] font-bold px-2 py-0.5 rounded-full ${kj.tugas.length ? 'bg-blue-100 text-blue-800' : 'bg-slate-100 text-slate-500'}">${kj.tugas.length}</span></div><p class="text-xs text-slate-500 mb-1">Dari surat tugas yang diterbitkan TU. Pilih tugasnya, data siswa dan petugas langsung terisi. Bawa surat tugas bertanda tangan basah dan surat pernyataan untuk ditandatangani orang tua dan RT/RW.</p>${rows || '<p class="text-sm text-slate-400 py-3">Tidak ada tugas kunjungan yang menunggu. Kunjungan di luar surat tugas dicatat lewat tombol "Kunjungan inisiatif sendiri".</p>'}</div>`;
}

window.kjList = function() {
    kjShell(`<div class="space-y-5"><div class="flex flex-wrap items-center justify-between gap-3"><div><h2 class="text-xl font-extrabold text-slate-900">Kunjungan Siswa</h2><p class="text-xs text-slate-500">Catatan kunjungan rumah beserta foto dan lokasi.</p></div><div class="flex flex-wrap gap-2"><button onclick="kjPrintRekap()" class="bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-sm font-bold px-4 py-2.5 rounded-xl transition">Cetak rekap</button><button onclick="kjCsv()" class="bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-sm font-bold px-4 py-2.5 rounded-xl transition">Ekspor CSV</button>${kjCan() ? `<button onclick="kjForm()" class="bg-white border border-blue-300 hover:bg-blue-50 text-blue-800 text-sm font-bold px-4 py-2.5 rounded-xl transition">Kunjungan inisiatif sendiri</button>` : ''}</div></div>
        ${kjTugasHtml()}
        <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"><div class="p-3 border-b border-slate-200 grid sm:grid-cols-3 gap-2"><input oninput="kj.q=this.value;kjRows()" value="${escHtml(kj.q)}" placeholder="Cari nama siswa atau kelas..." class="${kjIn}" aria-label="Cari"><input type="month" value="${kj.bln}" onchange="kj.bln=this.value;kjRows()" class="${kjIn}" aria-label="Bulan"><select onchange="kj.hs=this.value;kjRows()" class="${kjIn}" aria-label="Hasil"><option value="">Semua hasil</option>${KJ_HASIL.map(h => `<option ${kj.hs === h ? 'selected' : ''}>${escHtml(h)}</option>`).join('')}</select></div><div id="kj-sum" class="px-3 py-2 text-xs text-slate-500 border-b border-slate-100"></div>
        <div class="overflow-x-auto"><table class="w-full text-left text-sm"><thead class="bg-slate-50 text-xs text-slate-500 border-b border-slate-200"><tr><th class="px-3 py-2">Tanggal</th><th class="px-3 py-2">Siswa</th><th class="px-3 py-2">Hasil</th><th class="px-3 py-2">Petugas</th><th class="px-3 py-2">Dokumen</th><th></th></tr></thead><tbody id="kj-tb"></tbody></table></div></div></div>`);
    kjRows();
};
window.kjRows = function() {
    const q = kj.q.toLowerCase(), cls = s => ({ 'Lengkap': 'bg-emerald-50 text-emerald-700', 'Sebagian': 'bg-amber-50 text-amber-700', 'Belum diterima': 'bg-rose-50 text-rose-700' })[s] || 'bg-slate-100 text-slate-500';
    const rows = kjFiltered();
    document.getElementById('kj-tb').innerHTML = rows.map(r => `<tr class="border-t border-slate-100"><td class="px-3 py-2 whitespace-nowrap">${kjTgl(r.tanggal)}</td><td class="px-3 py-2 font-bold text-slate-900">${escHtml(r.nama_siswa)}<div class="text-[11px] font-normal text-slate-500">Kelas ${escHtml(r.kelas)} &bull; ke-${r.hasil === KJ_SAKIT ? (r.ke_sakit || '-') + ' (sakit)' : (r.ke || '-')} &bull; ${r.surat_tugas_id ? 'ST ' + escHtml(r.surat_nomor || '') : '<span class="text-amber-700">inisiatif guru</span>'}</div></td><td class="px-3 py-2 text-xs">${escHtml(r.hasil)}</td><td class="px-3 py-2 text-xs">${escHtml((r.petugas || []).map(x => x.nama).join(', '))}</td><td class="px-3 py-2"><span class="text-[11px] font-bold px-2 py-1 rounded-lg ${cls(r.status_dok)}">${escHtml(r.status_dok)}</span></td><td class="px-3 py-2"><button onclick="kjDetail('${r.id}')" class="text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 px-2.5 py-1.5 rounded-lg">Lihat</button></td></tr>`).join('') || '<tr><td colspan="6" class="p-10 text-center text-slate-400">Belum ada data kunjungan.</td></tr>';
    const cnt = {}; rows.forEach(r => { cnt[r.hasil] = (cnt[r.hasil] || 0) + 1; });
    document.getElementById('kj-sum').innerHTML = `<b class="text-slate-700">${rows.length} kunjungan</b>` + Object.entries(cnt).map(([h, c]) => ` &bull; ${escHtml(h)}: ${c}`).join('') + ` &bull; dokumen belum lengkap: ${rows.filter(r => ['Belum diterima', 'Sebagian'].includes(r.status_dok)).length}`;
};

window.kjDetail = async function(id) {
    const r = kj.rows.find(x => x.id === id); if (!r) return;
    const ok = r.hasil === KJ_OK, ph = [];
    if (r.foto_kunj) ph.push([ok ? 'Kunjungan bersama keluarga' : 'Bukti dukung kunjungan', r.foto_kunj]);
    if (r.foto_ttd) ph.push(['Orang tua/wali menandatangani surat pernyataan', r.foto_ttd]);
    if (r.foto_rtrw) ph.push(['RT/RW menandatangani' + (r.rtrw_nama ? ' (' + r.rtrw_nama + ')' : ''), r.foto_rtrw]);
    (r.foto_dok || []).forEach((d, i) => ph.push(['Dokumentasi tambahan ' + (i + 1), d]));
    const it = (l, v) => `<div><dt class="text-[11px] font-semibold text-slate-500">${l}</dt><dd class="text-sm font-bold text-slate-900 mt-0.5 break-words whitespace-pre-line">${escHtml(v) || '-'}</dd></div>`;
    const gps = r.gps ? `<a class="text-blue-700 underline" target="_blank" rel="noopener" href="https://www.google.com/maps?q=${encodeURIComponent(r.gps)}">${escHtml(r.gps)}</a>` : '-';
    kjShell(`<div class="space-y-5"><div class="flex items-center justify-between"><button onclick="kjList()" class="text-sm font-bold text-slate-600 hover:text-blue-700">&larr; Kembali ke daftar</button><button onclick="kjLaporan(\'${r.id}\')" class="bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-sm font-bold px-4 py-2.5 rounded-xl transition">Cetak laporan</button></div>
        <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6"><h3 class="text-lg font-extrabold text-slate-900">${escHtml(r.nama_siswa)} <span class="text-sm font-semibold text-slate-500">Kelas ${escHtml(r.kelas)}</span></h3>
        <dl class="grid sm:grid-cols-2 gap-x-6 gap-y-3 mt-4">${it('Tanggal', kjTgl(r.tanggal))}${it('Dasar kunjungan', r.surat_tugas_id ? 'Surat Tugas No. ' + (r.surat_nomor || '-') : 'Inisiatif guru (tanpa surat tugas)')}${it('Hasil', r.hasil)}${it('Petugas', (r.petugas || []).map(x => x.nama + (x.nip ? ' (' + x.nip + ')' : '')).join('\n'))}${it('Alamat', r.alamat)}${it('Ayah / Ibu', [r.ayah, r.ibu].filter(Boolean).join(' / '))}${it('Penyambut', [r.penyambut, r.hubungan && '(' + r.hubungan + ')'].filter(Boolean).join(' '))}${it('Alasan', r.alasan)}${it('Kendala & kondisi', r.kendala)}${it('Tindak lanjut', r.tindak)}${it('Status dokumen', r.status_dok)}</dl>
        <p class="text-xs text-slate-500 mt-3">Lokasi GPS: ${gps}</p></div>
        ${kjDokCard(r)}<div id="kj-fotos" class="grid sm:grid-cols-2 gap-4"><p class="text-sm text-slate-400">Memuat foto...</p></div></div>`);
    if (!ph.length) { document.getElementById('kj-fotos').innerHTML = ''; return; }
    const { data } = await db.storage.from('kunjungan').createSignedUrls(ph.map(p => p[1]), 900);
    document.getElementById('kj-fotos').innerHTML = ph.map((p, i) => `<figure class="bg-white rounded-2xl border border-slate-200 p-3"><figcaption class="text-xs font-bold text-slate-600 mb-2">${i + 1}. ${escHtml(p[0])}</figcaption>${data && data[i] && data[i].signedUrl ? `<img src="${escHtml(data[i].signedUrl)}" alt="${escHtml(p[0])}" class="w-full rounded-xl">` : '<p class="text-xs text-red-500">Foto tidak dapat dimuat.</p>'}</figure>`).join('');
};

// ---------- form catat kunjungan ----------
const kjLoadImg = f => new Promise((ok, no) => { const im = new Image(), u = URL.createObjectURL(f); im.onload = () => { URL.revokeObjectURL(u); ok(im); }; im.onerror = () => no(new Error('Gagal membaca foto')); im.src = u; });
async function kjFoto(file, waktu, baris2, gpsText) {
    const img = await kjLoadImg(file); let out = '';
    for (const dim of [1280, 1100, 960, 800, 680]) {
        const sc = Math.min(1, dim / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
        const cx = c.getContext('2d'); cx.drawImage(img, 0, 0, c.width, c.height);
        const fs = Math.max(12, Math.round(c.width / 40)), h = fs * 3.1;
        cx.fillStyle = 'rgba(0,0,0,.6)'; cx.fillRect(0, c.height - h, c.width, h); cx.fillStyle = '#fff'; cx.textBaseline = 'middle';
        cx.font = 'bold ' + fs + 'px sans-serif'; cx.fillText(waktu.toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'medium' }) + (gpsText ? '  |  ' + gpsText : ''), fs * .6, c.height - h * .7);
        cx.font = fs + 'px sans-serif'; cx.fillText(baris2, fs * .6, c.height - h * .3);
        for (const q of [0.8, 0.7, 0.6, 0.5]) { out = c.toDataURL('image/jpeg', q); if (out.length * 0.75 <= 200 * 1024) return out; }
    }
    return out;
}
function kjTopik(j) {
    const def = j === 'Sakit' ? ['Jenis Sakit & Sejak Kapan', 'Kondisi Siswa & Perawatan', 'Rencana Pemulihan & Tindak Lanjut'] : ['Alasan Ketidakhadiran', 'Kendala & Kondisi Siswa', 'Rencana Tindak Lanjut'];
    const rel = kj.tpl.filter(x => x.aktif !== false && (x.jenis === j || x.jenis === 'Semua')), tops = [];
    rel.forEach(x => { const tp = x.topik || def[0]; if (!tops.includes(tp) && tops.length < 3) tops.push(tp); });
    while (tops.length < 3) tops.push(def[tops.length]);
    return tops.map(tp => ({ topik: tp, items: rel.filter(x => (x.topik || def[0]) === tp) }));
}
const kjHasil = () => document.getElementById('kj-hasil').value;
const kjNama = () => (kj.sis && kj.sis.nama_lengkap_siswa) || '[nama siswa]';

window.kjForm = function(tugasId) {
    kj.foto = {}; kj.dok = []; kj.gps = '';
    const t = tugasId ? kj.tugas.find(x => x.surat_id === tugasId) : null; kj.tugasAktif = t || null;
    kj.sis = t ? { id: t.siswa_id, nama_lengkap_siswa: t.nama_siswa, rombel_saat_ini: t.kelas } : null;
    const me = (document.getElementById('user-name').textContent || '').trim().toLowerCase();
    const sis = allSiswa.filter(s => (s.status_siswa || 'Aktif') === 'Aktif');
    const f = (l, x) => `<label class="block"><span class="block text-xs font-bold text-slate-600 mb-1">${l}</span>${x}</label>`;
    const cam = (k, l) => `<div>${f(l, `<input type="file" accept="image/*" capture="environment" onchange="kjPick('${k}',this)" class="${kjIn}">`)}<img id="kj-pv-${k}" class="hidden mt-2 max-h-40 rounded-lg" alt=""></div>`;
    const petBlock = t
        ? `<div><span class="block text-xs font-bold text-slate-600 mb-1">Petugas kunjungan (sesuai surat tugas)</span><div class="flex flex-wrap gap-2">${(t.petugas || []).map(x => `<span class="text-sm font-bold bg-blue-50 text-blue-800 rounded-lg px-3 py-1.5">${escHtml(x.nama)}</span>`).join('')}</div></div>`
        : `<div><span class="block text-xs font-bold text-slate-600 mb-1">Petugas kunjungan *</span><div class="max-h-40 overflow-y-auto rounded-xl border border-slate-300 p-2 grid sm:grid-cols-2 gap-1">${kj.pet.map(p => `<label class="flex items-center gap-2 text-sm"><input type="checkbox" class="kj-pet" value="${escHtml(p.pid)}" ${(p.pnama || '').trim().toLowerCase() === me ? 'checked' : ''}> ${escHtml(p.pnama)}</label>`).join('')}</div></div>`;
    const banner = t ? `<div class="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-900"><b>Surat Tugas No. ${escHtml(t.nomor)}</b> &bull; ${escHtml(t.tentang)}<div class="text-xs mt-0.5">Data siswa dan petugas terisi otomatis dari surat tugas. Lengkapi hasil kunjungan, foto, dan catatan di bawah.</div></div>` : '<div class="rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs text-amber-900">Kunjungan atas inisiatif sendiri (tanpa surat tugas). TU akan memeriksa dan mengonfirmasi dokumennya.</div>';
    kjShell(`<div class="space-y-5"><button onclick="kjList()" class="text-sm font-bold text-slate-600 hover:text-blue-700">&larr; Batal</button>
        <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4"><h2 class="text-lg font-extrabold text-slate-900">${t ? 'Catat hasil kunjungan' : 'Kunjungan atas inisiatif sendiri'}</h2>${banner}
        ${petBlock}
        <div class="grid sm:grid-cols-2 gap-3">${t ? f('Siswa', `<input id="kj-siswa" value="${escHtml(t.nama_siswa)}" disabled class="${kjIn} bg-slate-100">`) : f('Siswa *', `<input id="kj-siswa" list="kj-dl" oninput="kjPilihSiswa()" placeholder="Ketik nama siswa..." class="${kjIn}" autocomplete="off"><datalist id="kj-dl">${sis.map(s => `<option value="${escHtml(s.nama_lengkap_siswa)} (${escHtml(s.rombel_saat_ini)})"></option>`).join('')}</datalist>`)}
        ${f('Tanggal kunjungan *', `<input id="kj-tgl" type="date" max="${abISO(new Date())}" value="${abISO(new Date())}" class="${kjIn}">`)}
        ${f('Kelas', `<input id="kj-kelas" class="${kjIn}">`)}${f('NISN', `<input id="kj-nis" class="${kjIn}">`)}
        ${f('Ayah', `<input id="kj-ayah" class="${kjIn}">`)}${f('Ibu', `<input id="kj-ibu" class="${kjIn}">`)}
        <div class="sm:col-span-2">${f('Alamat dikunjungi *', `<textarea id="kj-alamat" rows="2" class="${kjIn}"></textarea>`)}</div>
        ${f('Hasil kunjungan *', `<select id="kj-hasil" onchange="kjApply()" class="${kjIn}"><option value="">Pilih hasil...</option>${KJ_HASIL.map(h => `<option>${escHtml(h)}</option>`).join('')}</select>`)}
        ${f('Kunjungan ke-', `<input id="kj-ke" type="number" min="1" class="${kjIn}">`)}</div>
        <div id="kj-bertemu" class="hidden grid sm:grid-cols-2 gap-3">${f('Orang yang menyambut *', `<input id="kj-penyambut" class="${kjIn}">`)}${f('Hubungan dengan siswa *', `<select id="kj-hub" onchange="document.getElementById('kj-hublain').classList.toggle('hidden',this.value!=='Lainnya')" class="${kjIn}"><option value="">Pilih...</option>${KJ_HUB.map(h => `<option>${h}</option>`).join('')}</select><input id="kj-hublain" placeholder="Sebutkan hubungan" class="hidden mt-2 ${kjIn}">`)}</div>
        <div id="kj-notes" class="space-y-3"></div>
        <div class="grid sm:grid-cols-2 gap-3"><div id="kj-okblok" class="hidden sm:col-span-2 grid sm:grid-cols-2 gap-3">${f('Nama unsur kewilayahan (RT/RW)', `<input id="kj-rtrw" class="${kjIn}">`)}${cam('ttd', 'Foto orang tua/wali menandatangani *')}${cam('rtrw', 'Foto RT/RW menandatangani (boleh menyusul)')}</div>
        ${cam('kunj', '<span id="kj-lblkunj">Foto bukti kunjungan *</span>')}</div>
        <div><span id="kj-lbldok" class="block text-xs font-bold text-slate-600 mb-1">Foto dokumentasi tambahan</span><div id="kj-dok" class="space-y-2"></div><button type="button" onclick="kjAddDok()" class="mt-2 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 px-3 py-2 rounded-lg">+ Tambah foto</button></div>
        <p id="kj-gps" class="text-xs text-slate-500">Lokasi GPS: mencari...</p>
        <button id="kj-send" onclick="kjSubmit()" class="${kjBtn}">Simpan kunjungan</button></div></div>`);
    if (t) { const set = (id, x) => { document.getElementById(id).value = x || ''; }; set('kj-kelas', t.kelas); set('kj-nis', t.nisn); set('kj-ayah', t.ayah); set('kj-ibu', t.ibu); set('kj-alamat', t.alamat); document.getElementById('kj-kelas').readOnly = true; document.getElementById('kj-nis').readOnly = true; }
    kjApply(true);
    if (navigator.geolocation) navigator.geolocation.getCurrentPosition(p => { kj.gps = p.coords.latitude.toFixed(6) + ',' + p.coords.longitude.toFixed(6); document.getElementById('kj-gps').textContent = 'Lokasi GPS: ' + kj.gps; }, () => { document.getElementById('kj-gps').textContent = 'Lokasi GPS: tidak tersedia (izin ditolak)'; }, { enableHighAccuracy: true, timeout: 10000 });
    else document.getElementById('kj-gps').textContent = 'Lokasi GPS: tidak didukung perangkat ini';
};
let kjSakitPrev = null;
window.kjApply = function(force) {
    const h = kjHasil(), ok = h === KJ_OK, sakit = h === KJ_SAKIT;
    document.getElementById('kj-bertemu').classList.toggle('hidden', !['Bertemu tapi menolak menandatangani', KJ_OK, KJ_SAKIT].includes(h));
    document.getElementById('kj-okblok').classList.toggle('hidden', !ok);
    document.getElementById('kj-lblkunj').textContent = ok ? 'Foto kunjungan bersama keluarga *' : 'Foto bukti dukung kunjungan *';
    document.getElementById('kj-lbldok').textContent = ok ? 'Foto dokumentasi tambahan * (minimal 1)' : 'Foto dokumentasi tambahan (opsional)';
    if (ok && !kj.dok.length) kjAddDok();
    if (force || sakit !== kjSakitPrev) { kjSakitPrev = sakit; kjNotes(); kjKe(); }
};
function kjNotes() {
    const tp = kjTopik(kjSakitPrev ? 'Sakit' : 'Umum');
    document.getElementById('kj-notes').innerHTML = tp.map((x, i) => `<div><span class="block text-xs font-bold text-slate-600 mb-1">${escHtml(x.topik)} *</span>${x.items.length ? `<select onchange="kjTpl(${i},this)" class="${kjIn} mb-2"><option value="">Pilih template (opsional)...</option>${x.items.map((m, j) => `<option value="${j}">${escHtml(m.label)}</option>`).join('')}</select>` : ''}<textarea id="kj-c${i}" rows="3" oninput="document.getElementById('kj-n${i}').textContent=this.value.trim().length+'/40 karakter minimal'" class="${kjIn}"></textarea><p id="kj-n${i}" class="text-[11px] text-slate-400 mt-0.5">0/40 karakter minimal</p></div>`).join('');
    kj.tops = tp;
}
window.kjTpl = function(i, sel) {
    if (sel.value === '') return;
    const ta = document.getElementById('kj-c' + i); ta.value = kj.tops[i].items[+sel.value].isi.split('{siswa}').join(kjNama()); ta.oninput();
};
window.kjPilihSiswa = function() {
    const v = document.getElementById('kj-siswa').value;
    const s = allSiswa.find(x => (x.nama_lengkap_siswa + ' (' + x.rombel_saat_ini + ')') === v);
    kj.sis = s || null; if (!s) return;
    const a = getExtra(s).bagian_a || {};
    const set = (id, x) => { document.getElementById(id).value = x || ''; };
    set('kj-kelas', s.rombel_saat_ini); set('kj-nis', s.nomor_induk_siswa_nasional); set('kj-ayah', s.nama_ayah); set('kj-ibu', s.nama_ibu);
    set('kj-alamat', [s.alamat_siswa, a.kelurahan, a.kecamatan].filter(Boolean).join(', '));
    kjKe();
};
async function kjKe() {
    if (!kj.sis) return;
    const { data } = await db.rpc('hitung_kunjungan', { sid: kj.sis.id, sakit: kjHasil() === KJ_SAKIT });
    if (data) document.getElementById('kj-ke').value = data;
}
window.kjPick = function(k, el) {
    const f = el.files[0], pv = document.getElementById('kj-pv-' + k);
    if (!f) { delete kj.foto[k]; pv.classList.add('hidden'); return; }
    kj.foto[k] = { file: f, waktu: new Date(f.lastModified || Date.now()) }; pv.src = URL.createObjectURL(f); pv.classList.remove('hidden');
};
window.kjAddDok = function() {
    if (kj.dok.length >= 15) return alert('Maksimal 15 foto dokumentasi.');
    const o = { file: null }, d = document.createElement('div'); kj.dok.push(o);
    d.innerHTML = `<input type="file" accept="image/*" capture="environment" class="${kjIn}"><img class="hidden mt-2 max-h-32 rounded-lg" alt="">`;
    d.firstChild.onchange = e => { const f = e.target.files[0]; o.file = f || null; o.waktu = f ? new Date(f.lastModified || Date.now()) : null; const im = d.querySelector('img'); if (f) { im.src = URL.createObjectURL(f); im.classList.remove('hidden'); } else im.classList.add('hidden'); };
    document.getElementById('kj-dok').appendChild(d);
};

window.kjSubmit = async function() {
    const v = id => document.getElementById(id).value.trim(), h = kjHasil(), ok = h === KJ_OK, sakit = h === KJ_SAKIT;
    const bertemu = ['Bertemu tapi menolak menandatangani', KJ_OK, KJ_SAKIT].includes(h);
    const T = kj.tugasAktif;
    const pids = T ? (T.petugas_ids || []) : [...document.querySelectorAll('.kj-pet:checked')].map(e => e.value);
    const petugas = T ? (T.petugas || []).map(x => ({ id: x.id, nama: x.nama, nip: x.nip })) : kj.pet.filter(p => pids.includes(p.pid)).map(p => ({ id: p.pid, nama: p.pnama, nip: p.pnip }));
    const cat = [0, 1, 2].map(i => v('kj-c' + i)), hub = v('kj-hub') === 'Lainnya' ? v('kj-hublain') : v('kj-hub');
    const dokF = kj.dok.filter(x => x.file);
    let err = '';
    if (!petugas.length) err = 'Pilih minimal 1 petugas.';
    else if (!kj.sis) err = 'Pilih siswa dari daftar.';
    else if (!v('kj-kelas')) err = 'Kelas wajib diisi.';
    else if (!v('kj-tgl') || v('kj-tgl') > abISO(new Date())) err = 'Tanggal wajib diisi dan tidak boleh di masa depan.';
    else if (!v('kj-alamat')) err = 'Alamat wajib diisi.';
    else if (!h) err = 'Pilih hasil kunjungan.';
    else if (bertemu && (!v('kj-penyambut') || !hub)) err = 'Nama dan hubungan penyambut wajib diisi.';
    else if (cat.some(c => c.length < 40)) err = 'Setiap catatan minimal 40 karakter.';
    else if (cat.some(c => /_{3,}/.test(c) || c.includes('[nama siswa]'))) err = 'Masih ada bagian kosong (___ atau [nama siswa]) di catatan.';
    else if (!kj.foto.kunj) err = ok ? 'Foto kunjungan bersama keluarga wajib ada.' : 'Foto bukti dukung wajib ada.';
    else if (ok && !kj.foto.ttd) err = 'Foto penandatanganan surat wajib ada.';
    else if (ok && !dokF.length) err = 'Minimal 1 foto dokumentasi tambahan wajib ada.';
    if (err) return alert(err);
    const btn = document.getElementById('kj-send'); btn.disabled = true; btn.textContent = 'Memproses foto...';
    try {
        const id = crypto.randomUUID(), b2 = `${kj.sis.nama_lengkap_siswa} | Kelas ${v('kj-kelas')} | ${v('kj-tgl')}`;
        const up = async (key, item, name) => {
            const blob = await (await fetch(await kjFoto(item.file, item.waktu, b2, kj.gps))).blob();
            const { error } = await db.storage.from('kunjungan').upload(`${id}/${name}.jpg`, blob, { contentType: 'image/jpeg' });
            if (error) throw new Error('Upload foto gagal: ' + error.message);
            return `${id}/${name}.jpg`;
        };
        const ttd = ok ? await up('ttd', kj.foto.ttd, 'ttd') : null, kun = await up('kunj', kj.foto.kunj, 'kunjungan');
        const rtrw = (ok && kj.foto.rtrw) ? await up('rtrw', kj.foto.rtrw, 'rtrw') : null;
        const dok = []; for (let i = 0; i < dokF.length; i++) dok.push(await up('dok', dokF[i], 'dok-' + (i + 1)));
        const ke = +v('kj-ke') || null;
        const { error } = await db.from('kunjungan_siswa').insert({
            id, ...(T ? { surat_tugas_id: T.surat_id } : {}), petugas, petugas_pegawai_ids: pids, siswa_id: kj.sis.id, nis: v('kj-nis'), nama_siswa: kj.sis.nama_lengkap_siswa, kelas: v('kj-kelas'),
            tanggal: v('kj-tgl'), ke: sakit ? null : ke, ke_sakit: sakit ? ke : null, alamat: v('kj-alamat'), ayah: v('kj-ayah'), ibu: v('kj-ibu'),
            rtrw_nama: ok ? v('kj-rtrw') : '', penyambut: bertemu ? v('kj-penyambut') : '', hubungan: bertemu ? hub : '', hasil: h,
            alasan: cat[0], kendala: cat[1], tindak: cat[2], gps: kj.gps, foto_ttd: ttd, foto_kunj: kun, foto_rtrw: rtrw, foto_dok: dok,
            st_rtrw: ok ? (rtrw ? 'Sudah ada' : 'Belum ada') : '-', status_dok: sakit ? 'Tidak perlu dokumen' : 'Belum diterima' });
        if (error) throw new Error(error.message);
        kj.tugasAktif = null; alert('Kunjungan tersimpan.' + (ok && !rtrw ? ' Foto RT/RW belum ada, bisa disusulkan.' : ''));
        initKunjungan();
    } catch (e) { alert('Gagal menyimpan: ' + e.message); btn.disabled = false; btn.textContent = 'Simpan kunjungan'; }
};

// ---------- rekap, ekspor, laporan kunjungan ----------
const KJ_TUJUAN = {
    umum: ['Mengetahui secara langsung alasan dan kendala mengapa siswa yang bersangkutan tidak masuk sekolah.', 'Menjalin silaturahmi dan komunikasi yang baik antara pihak sekolah dengan orang tua siswa.', 'Mencari solusi bersama agar siswa dapat kembali aktif mengikuti kegiatan belajar mengajar di sekolah.'],
    sakit: ['Mengetahui secara langsung kondisi kesehatan siswa yang tidak hadir karena sakit.', 'Menjalin silaturahmi dan komunikasi yang baik antara pihak sekolah dengan orang tua siswa.', 'Memastikan siswa mendapat penanganan yang baik dan dapat kembali mengikuti kegiatan belajar mengajar setelah pulih.']
};
window.kjFiltered = function() {
    const q = kj.q.toLowerCase();
    return kj.rows.filter(r => (!q || (r.nama_siswa + ' ' + r.kelas).toLowerCase().includes(q)) && (!kj.bln || r.tanggal.slice(0, 7) === kj.bln) && (!kj.hs || r.hasil === kj.hs));
};
const kjPetNama = r => (r.petugas || []).map(x => x.nama).join(', ');
window.kjCsv = function() {
    const rows = kjFiltered(); if (!rows.length) return alert('Tidak ada data untuk diekspor.');
    const cols = [['Tanggal', 'tanggal'], ['Nama Siswa', 'nama_siswa'], ['NISN', 'nis'], ['Kelas', 'kelas'], ['Kunjungan Ke-', 'ke'], ['Kunjungan Sakit Ke-', 'ke_sakit'], ['Petugas', kjPetNama], ['NIP/No. Induk Petugas', r => (r.petugas || []).map(x => x.nip || '-').join(', ')], ['Alamat', 'alamat'], ['Ayah', 'ayah'], ['Ibu', 'ibu'], ['Unsur RT/RW', 'rtrw_nama'], ['Penyambut', 'penyambut'], ['Hubungan', 'hubungan'], ['Hasil', 'hasil'], ['Alasan', 'alasan'], ['Kendala', 'kendala'], ['Tindak Lanjut', 'tindak'], ['Lokasi GPS', 'gps'], ['Status Foto RT/RW', 'st_rtrw'], ['Dasar Kunjungan', r => r.surat_tugas_id ? 'Surat Tugas ' + (r.surat_nomor || '') : 'Inisiatif guru'], ['Status Dokumen', 'status_dok'], ['Tanggal Terima', 'tgl_terima'], ['Diterima Oleh', 'diterima_oleh']];
    const cell = v => { let s = String(v ?? '').replace(/\r?\n/g, ' '); if (/^[=+\-@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
    const csv = '\ufeff' + [cols.map(c => cell(c[0])).join(';')].concat(rows.map(r => cols.map(c => cell(typeof c[1] === 'function' ? c[1](r) : r[c[1]])).join(';'))).join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = 'rekap-kunjungan-' + (kj.bln || 'semua-periode') + '.csv'; document.body.appendChild(a); a.click(); a.remove();
};
window.kjPrintRekap = async function() {
    const rows = kjFiltered().slice().sort((a, b) => a.tanggal.localeCompare(b.tanggal)); if (!rows.length) return alert('Tidak ada data untuk dicetak.');
    const k = (await getTtd(rows[0].kelas)).kepsek || {};
    const per = kj.bln ? new Date(kj.bln + '-01T00:00:00').toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }) : 'Seluruh periode';
    const cnt = {}; rows.forEach(r => { cnt[r.hasil] = (cnt[r.hasil] || 0) + 1; });
    const tr = rows.map((r, i) => `<tr><td style="text-align:center">${i + 1}</td><td style="white-space:nowrap">${kjTgl(r.tanggal)}</td><td>${escHtml(r.nama_siswa)}</td><td style="text-align:center">${escHtml(r.kelas)}</td><td style="text-align:center">${r.hasil === KJ_SAKIT ? (r.ke_sakit || '-') + ' (sakit)' : (r.ke || '-')}</td><td>${escHtml(kjPetNama(r))}</td><td>${escHtml(r.hasil)}</td><td>${escHtml(r.status_dok)}</td></tr>`).join('');
    document.getElementById('print-container').innerHTML = `<div class="s4-page s4-landscape">${kopHtml()}<div style="text-align:center;font-weight:bold;font-size:11pt;margin-bottom:6px">REKAPITULASI KUNJUNGAN SISWA<br><span style="font-weight:normal;font-size:10pt">Periode: ${per}${kj.hs ? ' &bull; ' + escHtml(kj.hs) : ''}</span></div><table class="s4-table"><tr><th style="width:26px">No</th><th>Tanggal</th><th>Nama Siswa</th><th>Kelas</th><th>Kunjungan Ke-</th><th>Petugas</th><th>Hasil Kunjungan</th><th>Status Dokumen</th></tr>${tr}</table><div style="font-size:9pt;margin-top:6px">Total ${rows.length} kunjungan. ${Object.entries(cnt).map(([h, c]) => escHtml(h) + ': ' + c).join('; ')}.</div><div style="display:flex;justify-content:flex-end;margin-top:18px;font-size:10pt;page-break-inside:avoid"><div style="text-align:center;width:46%">Jakarta, ${tglCetak()}<br>Kepala Sekolah,<div style="height:62px"></div><b><u>${escHtml(k.nama) || '..............................'}</u></b><br>${escHtml(nipLabel(k))}</div></div></div>`;
    printWhenReady();
};
window.kjLaporan = async function(id) {
    const r = kj.rows.find(x => x.id === id); if (!r) return;
    const sakit = r.hasil === KJ_SAKIT, ok = r.hasil === KJ_OK, ph = [];
    if (r.foto_kunj) ph.push([ok ? 'Kunjungan bersama keluarga' : 'Bukti dukung kunjungan', r.foto_kunj]);
    if (r.foto_ttd) ph.push(['Orang tua/wali menandatangani surat pernyataan', r.foto_ttd]);
    if (r.foto_rtrw) ph.push(['RT/RW menandatangani surat pernyataan' + (r.rtrw_nama ? ' (' + r.rtrw_nama + ')' : ''), r.foto_rtrw]);
    (r.foto_dok || []).forEach((d, i) => ph.push(['Dokumentasi tambahan ' + (i + 1), d]));
    const sg = ph.length ? ((await db.storage.from('kunjungan').createSignedUrls(ph.map(p => p[1]), 900)).data || []) : [];
    const jab = pid => (kj.pet.find(p => p.pid === pid) || {}).pjab || '';
    const pet = (r.petugas || []).map(x => `<li>${escHtml(x.nama)}${jab(x.id) ? ' (' + escHtml(jab(x.id)) + ')' : ''}</li>`).join('');
    const row = (l, v) => `<tr><td style="width:18px;vertical-align:top">&bull;</td><td style="width:170px;vertical-align:top"><b>${l}</b></td><td style="width:14px;vertical-align:top"><b>:</b></td><td>${v}</td></tr>`;
    const L = sakit ? ['Jenis sakit & sejak kapan', 'Kondisi siswa & perawatan'] : ['Alasan ketidakhadiran', 'Kendala & kondisi siswa'];
    const ti = String(r.tindak || '').split('\n').map(x => x.trim()).filter(Boolean);
    const h3 = x => `<h3 style="font-size:11pt;margin:14px 0 4px">${x}</h3>`;
    const foto = ph.length ? ph.map((p, i) => `<div style="page-break-inside:avoid;margin:8px 0"><div>${i + 1}. ${escHtml(p[0])}</div>${sg[i] && sg[i].signedUrl ? `<img src="${escHtml(sg[i].signedUrl)}" alt="" style="max-width:100%;max-height:340px;margin-top:4px">` : '<i>(foto tidak dapat dimuat)</i>'}</div>`).join('') : '<p>Tidak ada foto dokumentasi.</p>';
    document.getElementById('print-container').innerHTML = `<div class="s4-page" style="font-family:'Times New Roman',serif;font-size:11pt;line-height:1.45">${kopHtml()}<h1 style="text-align:center;font-size:13pt;margin:4px 0 0">LAPORAN KUNJUNGAN RUMAH (HOME VISIT)</h1><div style="text-align:center;font-weight:bold;margin-bottom:6px">${sakit ? 'SISWA TIDAK HADIR KARENA SAKIT' : 'SISWA TIDAK HADIR / ABANDONED / LONG-TERM ABSENTEE'}</div>
        ${h3('I. Data Siswa')}<table style="width:100%;border-collapse:collapse">${row('Nama Siswa', escHtml(r.nama_siswa))}${row('Kelas / NISN', escHtml(r.kelas) + ' / ' + (escHtml(r.nis) || '-'))}${row('Alamat Rumah', escHtml(r.alamat) || '-')}${row('Nama Orang Tua / Wali', escHtml([r.ayah, r.ibu].filter(Boolean).join(' & ')) || '-')}${row('Tanggal Kunjungan', new Date(r.tanggal + 'T00:00:00').toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}${row('Petugas Kunjungan', '')}</table><ol style="margin:0 0 0 40px;padding-left:10px">${pet}</ol>
        ${h3('II. Tujuan Kunjungan')}<ol style="margin:0 0 0 22px">${(sakit ? KJ_TUJUAN.sakit : KJ_TUJUAN.umum).map(x => `<li>${x}</li>`).join('')}</ol>
        ${h3('III. Hasil Temuan dan Informasi Lapangan')}<p>Berdasarkan hasil wawancara dan pengamatan langsung di kediaman siswa, diperoleh informasi sebagai berikut:</p><ul style="margin:0 0 0 22px">
        <li><b>Hasil kunjungan:</b> ${escHtml(r.hasil)}</li>${r.penyambut ? `<li><b>Pihak yang ditemui:</b> ${escHtml(r.penyambut)}${r.hubungan ? ' (' + escHtml(r.hubungan) + ')' : ''}</li>` : ''}${r.rtrw_nama ? `<li><b>Unsur kewilayahan (RT/RW):</b> ${escHtml(r.rtrw_nama)}</li>` : ''}<li><b>${L[0]}:</b> ${escHtml(r.alasan) || '-'}</li><li><b>${L[1]}:</b> ${escHtml(r.kendala) || '-'}</li></ul>
        ${h3('IV. Kesepakatan / Rencana Tindak Lanjut')}<p>${r.penyambut ? 'Dalam kunjungan tersebut, telah dicapai beberapa kesepakatan antara pihak sekolah, orang tua, dan siswa:' : 'Rencana tindak lanjut dari hasil kunjungan:'}</p>${ti.length > 1 ? `<ol style="margin:0 0 0 22px">${ti.map(x => `<li>${escHtml(x)}</li>`).join('')}</ol>` : `<p style="margin-left:6px">${escHtml(ti[0] || '-')}</p>`}
        ${h3('V. Dokumentasi Pendukung')}${foto}${h3('VI. Penutup')}<p>Demikian laporan kunjungan rumah ini dibuat dengan sebenarnya agar dapat dipergunakan sebagai bahan pertimbangan dan penanganan lebih lanjut oleh pihak sekolah.</p></div>`;
    printWhenReady();
};

// ---------- dokumen fisik & susulan RT/RW ----------
window.kjBukaDok = async function(path) {
    const w = window.open('', '_blank'); const { data, error } = await db.storage.from('kunjungan').createSignedUrl(path, 300);
    if (error || !data) { if (w) w.close(); return alert('Dokumen tidak dapat dibuka.'); }
    if (w) { w.opener = null; w.location = data.signedUrl; } else location.href = data.signedUrl;
};
function kjDokCard(r) {
    const ok = r.hasil === KJ_OK, tu = currentRole === 'admin' || currentRole === 'tendik';
    const cls = { 'Lengkap': 'bg-emerald-50 text-emerald-700', 'Sebagian': 'bg-amber-50 text-amber-700', 'Belum diterima': 'bg-rose-50 text-rose-700' }[r.status_dok] || 'bg-slate-100 text-slate-500';
    const lnk = (l, p) => p ? `<button type="button" onclick="kjBukaDok('${escHtml(p)}')" class="text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-lg">${l}</button>` : `<span class="text-xs text-slate-400">${l}: belum ada</span>`;
    let h = `<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4"><div class="flex items-center justify-between gap-3"><h4 class="font-extrabold text-slate-900">Kelengkapan dokumen</h4><span class="text-[11px] font-bold px-2 py-1 rounded-lg ${cls}">${escHtml(r.status_dok)}</span></div>`;
    if (!r.surat_tugas_id) h += '<p class="text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">Kunjungan atas inisiatif guru (tanpa surat tugas dari TU). Mohon diperiksa sebelum dokumen dikonfirmasi.</p>';
    if (r.hasil === KJ_SAKIT) h += '<p class="text-sm text-slate-500">Kunjungan sakit tidak memerlukan dokumen fisik.</p>';
    else {
        h += `<div class="flex flex-wrap items-center gap-2">${lnk('Surat tugas (scan)', r.surat_tugas)}${ok ? lnk('Surat pernyataan (scan)', r.surat_pern) : ''}</div>`;
        if (r.tgl_terima) h += `<p class="text-xs text-slate-500">Diterima ${kjTgl(r.tgl_terima)} oleh ${escHtml(r.diterima_oleh) || '-'}</p>`;
        if (tu) h += `<div class="grid sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100"><label class="block"><span class="block text-xs font-bold text-slate-600 mb-1">Scan surat tugas (PDF/foto)</span><input id="kj-f-tugas" type="file" accept="application/pdf,image/*" class="${kjIn}"></label>${ok ? `<label class="block"><span class="block text-xs font-bold text-slate-600 mb-1">Scan surat pernyataan (PDF/foto)</span><input id="kj-f-pern" type="file" accept="application/pdf,image/*" class="${kjIn}"></label>` : ''}<label class="block"><span class="block text-xs font-bold text-slate-600 mb-1">Diterima oleh</span><input id="kj-terima" value="${escHtml(r.diterima_oleh || document.getElementById('user-name').textContent.trim())}" class="${kjIn}"></label><label class="block"><span class="block text-xs font-bold text-slate-600 mb-1">Tanggal terima</span><input id="kj-tglterima" type="date" value="${r.tgl_terima || abISO(new Date())}" class="${kjIn}"></label><div class="sm:col-span-2"><button type="button" onclick="kjSimpanDok('${r.id}')" class="${kjBtn}">Simpan dokumen</button></div></div>`;
    }
    if (ok && !r.foto_rtrw) h += `<div class="pt-3 border-t border-slate-100 space-y-2"><p class="text-sm font-bold text-amber-700">Foto RT/RW belum ada. Bisa disusulkan di sini.</p><div class="grid sm:grid-cols-2 gap-3"><label class="block"><span class="block text-xs font-bold text-slate-600 mb-1">Nama unsur kewilayahan (RT/RW)</span><input id="kj-rtrw-nama" value="${escHtml(r.rtrw_nama || '')}" class="${kjIn}"></label><label class="block"><span class="block text-xs font-bold text-slate-600 mb-1">Foto RT/RW menandatangani</span><input id="kj-f-rtrw" type="file" accept="image/*" capture="environment" class="${kjIn}"></label></div><button type="button" onclick="kjSusulRtrw('${r.id}')" class="${kjBtn}">Kirim foto RT/RW</button></div>`;
    return h + '</div>';
}
window.kjSimpanDok = async function(id) {
    const r = kj.rows.find(x => x.id === id); if (!r) return; const ok = r.hasil === KJ_OK;
    const up = async (el, name) => {
        const f = el && el.files[0]; if (!f) return null; if (f.size > 10 * 1024 * 1024) throw new Error('Ukuran file maksimal 10 MB.');
        const ext = ((f.name.split('.').pop() || 'pdf').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5)) || 'pdf', path = `${id}/${name}.${ext}`;
        const { error } = await db.storage.from('kunjungan').upload(path, f, { upsert: true, contentType: f.type || 'application/octet-stream' });
        if (error) throw new Error(error.message); return path;
    };
    try {
        const tugas = (await up(document.getElementById('kj-f-tugas'), 'surat-tugas')) || r.surat_tugas || null;
        const pern = ok ? ((await up(document.getElementById('kj-f-pern'), 'surat-pernyataan')) || r.surat_pern || null) : null;
        const got = (tugas ? 1 : 0) + (ok && pern ? 1 : 0), need = ok ? 2 : 1;
        const patch = { surat_tugas: tugas, surat_pern: pern, status_dok: got === 0 ? 'Belum diterima' : (got >= need ? 'Lengkap' : 'Sebagian'), diterima_oleh: document.getElementById('kj-terima').value.trim(), tgl_terima: document.getElementById('kj-tglterima').value || null };
        const { data, error } = await db.from('kunjungan_siswa').update(patch).eq('id', id).select('id');
        if (error || !data || !data.length) throw new Error(error ? error.message : 'tidak tersimpan (cek izin RLS)');
        Object.assign(r, patch); alert('Dokumen tersimpan. Status: ' + patch.status_dok); kjDetail(id);
    } catch (e) { alert('Gagal menyimpan dokumen: ' + e.message); }
};
window.kjSusulRtrw = async function(id) {
    const r = kj.rows.find(x => x.id === id); if (!r) return;
    const f = document.getElementById('kj-f-rtrw').files[0], nama = document.getElementById('kj-rtrw-nama').value.trim();
    if (!f) return alert('Ambil foto RT/RW dulu.'); if (!nama) return alert('Isi nama unsur kewilayahan (RT/RW).');
    try {
        const gps = await new Promise(res => navigator.geolocation ? navigator.geolocation.getCurrentPosition(p => res(p.coords.latitude.toFixed(6) + ',' + p.coords.longitude.toFixed(6)), () => res(''), { timeout: 8000 }) : res(''));
        const img = await kjFoto(f, new Date(f.lastModified || Date.now()), `${r.nama_siswa} | Kelas ${r.kelas} | ${r.tanggal}`, gps), blob = await (await fetch(img)).blob(), path = `${id}/rtrw.jpg`;
        const u = await db.storage.from('kunjungan').upload(path, blob, { contentType: 'image/jpeg' }); if (u.error) throw new Error(u.error.message);
        const { error } = await db.rpc('susul_rtrw', { kid: id, p_path: path, p_nama: nama }); if (error) throw new Error(error.message);
        Object.assign(r, { foto_rtrw: path, st_rtrw: 'Sudah ada', rtrw_nama: nama }); alert('Foto RT/RW tersimpan.'); kjDetail(id);
    } catch (e) { alert('Gagal mengirim foto RT/RW: ' + e.message); }
};

window.kjPrefill = function(id) { const s = allSiswa.find(x => x.id === id); if (!s) return; document.getElementById('kj-siswa').value = s.nama_lengkap_siswa + ' (' + s.rombel_saat_ini + ')'; kjPilihSiswa(); };
