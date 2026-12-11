// ==========================================
// KUNJUNGAN SISWA
// ==========================================
const KJ_OK = 'Bertemu & surat pernyataan ditandatangani', KJ_SAKIT = 'Kunjungan sakit';
const KJ_HASIL = [KJ_OK, KJ_SAKIT, 'Bertemu tapi menolak menandatangani', 'Tidak bertemu (tidak ada orang di rumah)', 'Alamat tidak ditemukan', 'Siswa sudah pindah'];
const KJ_HUB = ['Ayah', 'Ibu', 'Wali', 'Kakek', 'Nenek', 'Paman', 'Bibi', 'Kakak', 'Tetangga', 'Lainnya'];
const kj = { bln: '', hs: '', rows: [], tpl: [], pet: [], gps: '', foto: {}, dok: [], q: '', th: '', sis: null, info: null, ed: null, pre: null, keLocked: false, tugas: [], tugasErr: '', tugasAktif: null };
const kjTh = r => r.tahap || 'selesai';
const kjTU = () => currentRole === 'admin' || currentRole === 'tendik';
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

const KJ_TAHAP = { bukti: ['Menunggu laporan guru', 'bg-amber-50 text-amber-700'], dikirim: ['Menunggu TU', 'bg-blue-50 text-blue-700'], selesai: ['Selesai', 'bg-emerald-50 text-emerald-700'] };
const kjTahBadge = r => { const t = KJ_TAHAP[kjTh(r)] || KJ_TAHAP.selesai; return `<span class="text-[11px] font-bold px-2 py-1 rounded-lg whitespace-nowrap ${t[1]}">${t[0]}</span>`; };
// kartu "Lengkapi laporan": kunjungan yang baru ada foto buktinya (tahap 2, guru)
function kjLaporHtml() {
    if (!kjCan()) return '';
    const rows = kj.rows.filter(r => kjTh(r) === 'bukti'); if (!rows.length) return '';
    return `<div class="bg-white rounded-2xl border border-amber-300 shadow-sm p-5"><div class="flex items-center gap-2"><h3 class="font-extrabold text-slate-900">Lengkapi laporan kunjungan</h3><span class="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">${rows.length}</span></div><p class="text-xs text-slate-500 mb-1">Foto bukti sudah terkirim. Lengkapi data laporan lalu kirim ke TU.</p>${rows.map(r => `<div class="flex flex-wrap items-center justify-between gap-3 py-3 border-t border-slate-100 first:border-t-0"><div class="min-w-0"><div class="font-bold text-slate-900">${escHtml(r.nama_siswa)} <span class="text-xs font-semibold text-slate-500">Kelas ${escHtml(r.kelas)}</span></div><div class="text-xs text-slate-500">${escHtml(kjTgl(r.tanggal))} &bull; ${r.surat_tugas_id ? 'ST ' + escHtml(r.surat_nomor || '') : 'inisiatif guru'}${currentRole === 'admin' ? ' &bull; ' + escHtml(kjPetNama(r)) : ''}</div>${r.catatan_tu ? `<div class="text-xs font-bold text-rose-700 mt-1">Dikembalikan TU: ${escHtml(r.catatan_tu)}</div>` : ''}</div><button onclick="kjLapor('${r.id}')" class="${kjBtn}">Lengkapi laporan</button></div>`).join('')}</div>`;
}
// kartu untuk TU: laporan yang sudah dikirim guru dan menunggu diterima
function kjMasukHtml() {
    if (!kjTU()) return '';
    const rows = kj.rows.filter(r => kjTh(r) === 'dikirim'), tunggu = kj.rows.filter(r => kjTh(r) === 'bukti').length;
    return `<div class="bg-white rounded-2xl border border-blue-200 shadow-sm p-5"><div class="flex items-center gap-2"><h3 class="font-extrabold text-slate-900">Laporan masuk, menunggu diterima TU</h3><span class="text-[11px] font-bold px-2 py-0.5 rounded-full ${rows.length ? 'bg-blue-100 text-blue-800' : 'bg-slate-100 text-slate-500'}">${rows.length}</span></div>${tunggu ? `<p class="text-xs text-slate-500">${tunggu} kunjungan masih menunggu guru melengkapi laporan.</p>` : ''}${rows.map(r => `<div class="flex flex-wrap items-center justify-between gap-3 py-3 border-t border-slate-100 first:border-t-0"><div class="min-w-0"><div class="font-bold text-slate-900">${escHtml(r.nama_siswa)} <span class="text-xs font-semibold text-slate-500">Kelas ${escHtml(r.kelas)}</span></div><div class="text-xs text-slate-500">${escHtml(kjTgl(r.tanggal))} &bull; ${escHtml(r.hasil || '')} &bull; ${escHtml(kjPetNama(r))}</div></div><button onclick="kjDetail('${r.id}')" class="${kjBtn}">Periksa & terima</button></div>`).join('') || '<p class="text-sm text-slate-400 py-3">Tidak ada laporan yang menunggu.</p>'}</div>`;
}

window.kjList = function() {
    kjShell(`<div class="space-y-5"><div class="flex flex-wrap items-center justify-between gap-3"><div><h2 class="text-xl font-extrabold text-slate-900">Kunjungan Siswa</h2><p class="text-xs text-slate-500">Catatan kunjungan rumah beserta foto dan lokasi.</p></div><div class="flex flex-wrap gap-2"><button onclick="kjPrintRekap()" class="bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-sm font-bold px-4 py-2.5 rounded-xl transition">Cetak rekap</button><button onclick="kjCsv()" class="bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-sm font-bold px-4 py-2.5 rounded-xl transition">Ekspor CSV</button>${kjTU() ? `<button onclick="kjLama()" class="bg-white border border-amber-300 hover:bg-amber-50 text-amber-800 text-sm font-bold px-4 py-2.5 rounded-xl transition">Input kunjungan lama</button>` : ''}${kjCan() ? `<button onclick="kjForm()" class="bg-white border border-blue-300 hover:bg-blue-50 text-blue-800 text-sm font-bold px-4 py-2.5 rounded-xl transition">Kunjungan inisiatif sendiri</button>` : ''}</div></div>
        ${kjTugasHtml()}${kjLaporHtml()}${kjMasukHtml()}
        <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"><div class="p-3 border-b border-slate-200 grid sm:grid-cols-2 lg:grid-cols-4 gap-2"><input oninput="kj.q=this.value;kjRows()" value="${escHtml(kj.q)}" placeholder="Cari nama siswa atau kelas..." class="${kjIn}" aria-label="Cari"><input type="month" value="${kj.bln}" onchange="kj.bln=this.value;kjRows()" class="${kjIn}" aria-label="Bulan"><select onchange="kj.hs=this.value;kjRows()" class="${kjIn}" aria-label="Hasil"><option value="">Semua hasil</option>${KJ_HASIL.map(h => `<option ${kj.hs === h ? 'selected' : ''}>${escHtml(h)}</option>`).join('')}</select><select onchange="kj.th=this.value;kjRows()" class="${kjIn}" aria-label="Tahap"><option value="">Semua tahap</option>${Object.entries(KJ_TAHAP).map(([k, v]) => `<option value="${k}" ${kj.th === k ? 'selected' : ''}>${v[0]}</option>`).join('')}</select></div><div id="kj-sum" class="px-3 py-2 text-xs text-slate-500 border-b border-slate-100"></div>
        <div class="overflow-x-auto"><table class="w-full text-left text-sm"><thead class="bg-slate-50 text-xs text-slate-500 border-b border-slate-200"><tr><th class="px-3 py-2">Tanggal</th><th class="px-3 py-2">Siswa</th><th class="px-3 py-2">Tahap</th><th class="px-3 py-2">Hasil</th><th class="px-3 py-2">Petugas</th><th class="px-3 py-2">Dokumen</th><th></th></tr></thead><tbody id="kj-tb"></tbody></table></div></div></div>`);
    kjRows();
};
window.kjRows = function() {
    const q = kj.q.toLowerCase(), cls = s => ({ 'Lengkap': 'bg-emerald-50 text-emerald-700', 'Sebagian': 'bg-amber-50 text-amber-700', 'Belum diterima': 'bg-rose-50 text-rose-700' })[s] || 'bg-slate-100 text-slate-500';
    const rows = kjFiltered();
    document.getElementById('kj-tb').innerHTML = rows.map(r => `<tr class="border-t border-slate-100"><td class="px-3 py-2 whitespace-nowrap">${kjTgl(r.tanggal)}</td><td class="px-3 py-2 font-bold text-slate-900">${escHtml(r.nama_siswa)}<div class="text-[11px] font-normal text-slate-500">Kelas ${escHtml(r.kelas)} ${kjTh(r) === 'bukti' ? '' : ' &bull; ke-' + (r.hasil === KJ_SAKIT ? (r.ke_sakit || '-') + ' (sakit)' : (r.ke || '-'))} &bull; ${r.surat_tugas_id ? 'ST ' + escHtml(r.surat_nomor || '') : (r.input_lama ? '<span class="text-slate-500">data lama (input TU)</span>' : '<span class="text-amber-700">inisiatif guru</span>')}</div></td><td class="px-3 py-2">${kjTahBadge(r)}</td><td class="px-3 py-2 text-xs">${r.hasil ? escHtml(r.hasil) : '<span class="text-slate-400">Menunggu laporan</span>'}</td><td class="px-3 py-2 text-xs">${escHtml((r.petugas || []).map(x => x.nama).join(', '))}</td><td class="px-3 py-2"><span class="text-[11px] font-bold px-2 py-1 rounded-lg ${cls(r.status_dok)}">${escHtml(r.status_dok)}</span></td><td class="px-3 py-2"><button onclick="kjDetail('${r.id}')" class="text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 px-2.5 py-1.5 rounded-lg">Lihat</button></td></tr>`).join('') || '<tr><td colspan="7" class="p-10 text-center text-slate-400">Belum ada data kunjungan.</td></tr>';
    const cnt = {}; rows.forEach(r => { const k = r.hasil || 'Menunggu laporan'; cnt[k] = (cnt[k] || 0) + 1; });
    document.getElementById('kj-sum').innerHTML = `<b class="text-slate-700">${rows.length} kunjungan</b>` + Object.entries(cnt).map(([h, c]) => ` &bull; ${escHtml(h)}: ${c}`).join('') + ` &bull; dokumen belum lengkap: ${rows.filter(r => kjTh(r) !== 'bukti' && ['Belum diterima', 'Sebagian'].includes(r.status_dok)).length}`;
};

function kjAksiHtml(r, th, tu) {
    const b = (f, l, c) => `<button onclick="${f}('${r.id}')" class="${c || 'bg-white border border-slate-300 hover:bg-slate-100 text-slate-700'} text-sm font-bold px-4 py-2.5 rounded-xl transition">${l}</button>`;
    let a = '', n = '';
    if (r.catatan_tu && th === 'bukti') n = `<p class="text-sm font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">Dikembalikan TU: ${escHtml(r.catatan_tu)}</p>`;
    if (th === 'bukti') {
        n = (n || '<p class="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">Baru ada foto bukti. Laporan belum dilengkapi guru.</p>');
        a = (kjCan() ? b('kjLapor', 'Lengkapi laporan', kjBtn) : '') + (tu ? b('kjEdit', 'Edit hasil kunjungan') + b('kjTerima', 'Terima & selesaikan') : '');
    } else if (tu) {
        a = b('kjEdit', 'Edit hasil kunjungan') + (th === 'dikirim' ? b('kjTerima', 'Terima & selesaikan', kjBtn) : '') + b('kjKembali', 'Kembalikan ke guru');
        n = th === 'selesai' ? `<p class="text-xs text-slate-500">Diterima${r.selesai_oleh ? ' oleh ' + escHtml(r.selesai_oleh) : ''}${r.selesai_pada ? ' pada ' + escHtml(new Date(r.selesai_pada).toLocaleString('id-ID')) : ''}. Hasil tetap bisa diedit.</p>` : '<p class="text-xs text-slate-500">Laporan dari guru sudah masuk. Periksa, edit bila perlu, lalu terima.</p>';
    } else if (th === 'dikirim') n = '<p class="text-xs text-slate-500">Laporan sudah dikirim ke TU dan menunggu diterima.</p>';
    return (a || n) ? `<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3">${n}${a ? `<div class="flex flex-wrap gap-2">${a}</div>` : ''}</div>` : '';
}

window.kjDetail = async function(id) {
    const r = kj.rows.find(x => x.id === id); if (!r) return;
    const ok = r.hasil === KJ_OK, ph = [], th = kjTh(r), tu = kjTU();
    if (r.foto_kunj) ph.push([ok ? 'Kunjungan bersama keluarga' : 'Bukti dukung kunjungan', r.foto_kunj]);
    if (r.foto_ttd) ph.push(['Orang tua/wali menandatangani surat pernyataan', r.foto_ttd]);
    if (r.foto_rtrw) ph.push(['RT/RW menandatangani' + (r.rtrw_nama ? ' (' + r.rtrw_nama + ')' : ''), r.foto_rtrw]);
    (r.foto_dok || []).forEach((d, i) => ph.push(['Dokumentasi tambahan ' + (i + 1), d]));
    const it = (l, v) => `<div><dt class="text-[11px] font-semibold text-slate-500">${l}</dt><dd class="text-sm font-bold text-slate-900 mt-0.5 break-words whitespace-pre-line">${escHtml(v) || '-'}</dd></div>`;
    const gps = r.gps ? `<a class="text-blue-700 underline" target="_blank" rel="noopener" href="https://www.google.com/maps?q=${encodeURIComponent(r.gps)}">${escHtml(r.gps)}</a>` : '-';
    kjShell(`<div class="space-y-5"><div class="flex items-center justify-between"><button onclick="kjList()" class="text-sm font-bold text-slate-600 hover:text-blue-700">&larr; Kembali ke daftar</button><div class="flex flex-wrap gap-2">${th !== 'bukti' ? `<button onclick="kjLaporan(\'${r.id}\')" class="bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-sm font-bold px-4 py-2.5 rounded-xl transition">Cetak laporan</button>` : ''}</div></div>
        ${kjAksiHtml(r, th, tu)}
        <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6"><h3 class="text-lg font-extrabold text-slate-900">${escHtml(r.nama_siswa)} <span class="text-sm font-semibold text-slate-500">Kelas ${escHtml(r.kelas)}</span> ${kjTahBadge(r)}</h3>
        <dl class="grid sm:grid-cols-2 gap-x-6 gap-y-3 mt-4">${it('Tanggal', kjTgl(r.tanggal))}${it('Dasar kunjungan', r.surat_tugas_id ? 'Surat Tugas No. ' + (r.surat_nomor || '-') : r.input_lama ? 'Data lama (diinput TU)' : 'Inisiatif guru (tanpa surat tugas)')}${it('Hasil', r.hasil || 'Menunggu laporan guru')}${it('Petugas', (r.petugas || []).map(x => x.nama + (x.nip ? ' (' + x.nip + ')' : '')).join('\n'))}${it('Alamat', r.alamat)}${it('Ayah / Ibu', [r.ayah, r.ibu].filter(Boolean).join(' / '))}${it('Penyambut', [r.penyambut, r.hubungan && '(' + r.hubungan + ')'].filter(Boolean).join(' '))}${it('Alasan', r.alasan)}${it('Kendala & kondisi', r.kendala)}${it('Tindak lanjut', r.tindak)}${it('Status dokumen', r.status_dok)}</dl>
        <p class="text-xs text-slate-500 mt-3">Lokasi GPS: ${gps}</p></div>
        ${th === 'bukti' ? '' : kjDokCard(r)}<div id="kj-fotos" class="grid sm:grid-cols-2 gap-4"><p class="text-sm text-slate-400">Memuat foto...</p></div></div>`);
    if (!ph.length) { document.getElementById('kj-fotos').innerHTML = ''; return; }
    const { data } = await db.storage.from('kunjungan').createSignedUrls(ph.map(p => p[1]), 900);
    document.getElementById('kj-fotos').innerHTML = ph.map((p, i) => `<figure class="bg-white rounded-2xl border border-slate-200 p-3"><figcaption class="text-xs font-bold text-slate-600 mb-2">${i + 1}. ${escHtml(p[0])}</figcaption>${data && data[i] && data[i].signedUrl ? `<img src="${escHtml(data[i].signedUrl)}" alt="${escHtml(p[0])}" class="w-full rounded-xl">` : '<p class="text-xs text-red-500">Foto tidak dapat dimuat.</p>'}</figure>`).join('');
};

// ---------- alur 3 tahap ----------
// 1) bukti   : guru di lapangan hanya foto (kjForm)
// 2) dikirim : guru melengkapi laporan di sekolah lalu kirim ke TU (kjLapor)
// 3) selesai : TU menerima. TU boleh mengedit kapan saja, tidak dikunci (kjEdit)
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
const kjHasil = () => { const e = document.getElementById('kj-hasil'); return e ? e.value : ''; };
const kjNama = () => (kj.sis && kj.sis.nama_lengkap_siswa) || '[nama siswa]';
const kjUser = () => (document.getElementById('user-name').textContent || '').trim();
const kjFld = (l, x) => `<label class="block"><span class="block text-xs font-bold text-slate-600 mb-1">${l}</span>${x}</label>`;
const kjCam = (k, l) => `<div>${kjFld(l, `<input type="file" accept="image/*" capture="environment" onchange="kjPick('${k}',this)" class="${kjIn}">`)}<img id="kj-pv-${k}" class="hidden mt-2 max-h-40 rounded-lg" alt=""></div>`;
const kjGpsTrack = () => {
    const el = () => document.getElementById('kj-gps');
    if (navigator.geolocation) navigator.geolocation.getCurrentPosition(p => { kj.gps = p.coords.latitude.toFixed(6) + ',' + p.coords.longitude.toFixed(6); if (el()) el().textContent = 'Lokasi GPS: ' + kj.gps; }, () => { if (el()) el().textContent = 'Lokasi GPS: tidak tersedia (izin ditolak)'; }, { enableHighAccuracy: true, timeout: 10000 });
    else if (el()) el().textContent = 'Lokasi GPS: tidak didukung perangkat ini';
};

// ----- TAHAP 1: bukti foto di lapangan (hanya foto, tanpa isian laporan) -----
window.kjForm = function(tugasId) {
    kj.foto = {}; kj.dok = []; kj.gps = ''; kj.info = null; kj.ed = null;
    const t = tugasId ? kj.tugas.find(x => x.surat_id === tugasId) : null; kj.tugasAktif = t || null;
    kj.sis = t ? { id: t.siswa_id, nama_lengkap_siswa: t.nama_siswa, rombel_saat_ini: t.kelas } : null;
    if (t) kj.info = { kelas: t.kelas || '', nis: t.nisn || '', ayah: t.ayah || '', ibu: t.ibu || '', alamat: t.alamat || '' };
    const me = kjUser().toLowerCase(), sis = allSiswa.filter(s => (s.status_siswa || 'Aktif') === 'Aktif');
    const petBlock = t
        ? `<div><span class="block text-xs font-bold text-slate-600 mb-1">Petugas kunjungan (sesuai surat tugas)</span><div class="flex flex-wrap gap-2">${(t.petugas || []).map(x => `<span class="text-sm font-bold bg-blue-50 text-blue-800 rounded-lg px-3 py-1.5">${escHtml(x.nama)}</span>`).join('')}</div></div>`
        : `<div><span class="block text-xs font-bold text-slate-600 mb-1">Petugas kunjungan *</span><div class="max-h-40 overflow-y-auto rounded-xl border border-slate-300 p-2 grid sm:grid-cols-2 gap-1">${kj.pet.map(p => `<label class="flex items-center gap-2 text-sm"><input type="checkbox" class="kj-pet" value="${escHtml(p.pid)}" ${(p.pnama || '').trim().toLowerCase() === me ? 'checked' : ''}> ${escHtml(p.pnama)}</label>`).join('')}</div></div>`;
    const banner = t ? `<div class="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-900"><b>Surat Tugas No. ${escHtml(t.nomor)}</b> &bull; ${escHtml(t.tentang)}<div class="text-xs mt-0.5">Data siswa dan petugas sudah terisi dari surat tugas. Di lapangan cukup ambil foto bukti, laporan dilengkapi nanti setelah kembali ke sekolah.</div></div>` : '<div class="rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs text-amber-900">Kunjungan atas inisiatif sendiri (tanpa surat tugas). Di lapangan cukup ambil foto bukti, laporan dilengkapi di sekolah. TU akan memeriksa dan mengonfirmasinya.</div>';
    kjShell(`<div class="space-y-5"><button onclick="kjList()" class="text-sm font-bold text-slate-600 hover:text-blue-700">&larr; Batal</button>
        <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4"><div><span class="text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">Tahap 1 dari 3 &bull; Bukti foto</span><h2 class="text-lg font-extrabold text-slate-900 mt-2">${t ? 'Bukti foto kunjungan' : 'Kunjungan atas inisiatif sendiri'}</h2></div>${banner}
        ${petBlock}
        <div class="grid sm:grid-cols-2 gap-3">${t ? kjFld('Siswa', `<input id="kj-siswa" value="${escHtml(t.nama_siswa)}" disabled class="${kjIn} bg-slate-100">`) : kjFld('Siswa *', `<input id="kj-siswa" list="kj-dl" oninput="kjPilihSiswa()" placeholder="Ketik nama siswa..." class="${kjIn}" autocomplete="off"><datalist id="kj-dl">${sis.map(s => `<option value="${escHtml(s.nama_lengkap_siswa)} (${escHtml(s.rombel_saat_ini)})"></option>`).join('')}</datalist>`)}
        ${kjFld('Tanggal kunjungan *', `<input id="kj-tgl" type="date" max="${abISO(new Date())}" value="${abISO(new Date())}" class="${kjIn}">`)}</div>
        <p id="kj-info" class="text-xs text-slate-500">${t ? 'Kelas ' + escHtml(t.kelas || '-') + (t.alamat ? ' &bull; ' + escHtml(t.alamat) : '') : ''}</p>
        <div class="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3"><p class="text-xs text-slate-600">Ambil foto langsung dengan kamera (otomatis diberi cap waktu dan lokasi). Isi yang sempat saja, <b>minimal 1 foto</b>. Foto lain bisa ditambahkan nanti saat melengkapi laporan.</p>
        <div class="grid sm:grid-cols-2 gap-3">${kjCam('kunj', 'Foto kunjungan (bersama keluarga / bukti di lokasi)')}${kjCam('ttd', 'Foto orang tua/wali menandatangani surat pernyataan')}${kjCam('rtrw', 'Foto RT/RW menandatangani surat pernyataan')}</div>
        <div><span class="block text-xs font-bold text-slate-600 mb-1">Foto dokumentasi tambahan</span><div id="kj-dok" class="space-y-2"></div><button type="button" onclick="kjAddDok()" class="mt-2 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 px-3 py-2 rounded-lg">+ Tambah foto</button></div></div>
        <p id="kj-gps" class="text-xs text-slate-500">Lokasi GPS: mencari...</p>
        <button id="kj-send" onclick="kjSubmit()" class="${kjBtn}">Kirim bukti foto</button></div></div>`);
    kjGpsTrack();
};
window.kjPilihSiswa = function() {
    const el = document.getElementById('kj-siswa'), box = document.getElementById('kj-info'); if (!el) return;
    const s = allSiswa.find(x => (x.nama_lengkap_siswa + ' (' + x.rombel_saat_ini + ')') === el.value);
    kj.sis = s || null; kj.info = null; if (box) box.textContent = ''; if (!s) return;
    const a = getExtra(s).bagian_a || {};
    kj.info = { kelas: s.rombel_saat_ini || '', nis: s.nomor_induk_siswa_nasional || '', ayah: s.nama_ayah || '', ibu: s.nama_ibu || '', alamat: [s.alamat_siswa, a.kelurahan, a.kecamatan].filter(Boolean).join(', ') };
    if (box) box.textContent = 'Kelas ' + (kj.info.kelas || '-') + ' • ' + (kj.info.alamat || 'alamat belum tercatat (diisi saat melengkapi laporan)');
};
window.kjPick = function(k, el) {
    const f = el.files[0], pv = document.getElementById('kj-pv-' + k);
    if (!f) { delete kj.foto[k]; pv.classList.add('hidden'); return; }
    kj.foto[k] = { file: f, waktu: new Date(f.lastModified || Date.now()) }; pv.src = URL.createObjectURL(f); pv.classList.remove('hidden');
};
window.kjAddDok = function() {
    const ada = kj.ed && kj.ed.r ? (kj.ed.r.foto_dok || []).length : 0;
    if (kj.dok.length + ada >= 15) return alert('Maksimal 15 foto dokumentasi.');
    const o = { file: null }, d = document.createElement('div'); kj.dok.push(o);
    d.innerHTML = `<input type="file" accept="image/*" capture="environment" class="${kjIn}"><img class="hidden mt-2 max-h-32 rounded-lg" alt="">`;
    d.firstChild.onchange = e => { const f = e.target.files[0]; o.file = f || null; o.waktu = f ? new Date(f.lastModified || Date.now()) : null; const im = d.querySelector('img'); if (f) { im.src = URL.createObjectURL(f); im.classList.remove('hidden'); } else im.classList.add('hidden'); };
    document.getElementById('kj-dok').appendChild(d);
};
const kjHintR10 = m => /tahap|hasil|lengkapi_kunjungan|catatan_tu|schema cache/i.test(m || '') ? '\n\nSepertinya SQL tahap kunjungan belum dijalankan. Jalankan sql/r10_kunjungan_tahap.sql di Supabase (SQL Editor) lalu coba lagi.' : '';
window.kjSubmit = async function() {
    const v = id => document.getElementById(id).value.trim(), T = kj.tugasAktif;
    const pids = T ? (T.petugas_ids || []) : [...document.querySelectorAll('.kj-pet:checked')].map(e => e.value);
    const petugas = T ? (T.petugas || []).map(x => ({ id: x.id, nama: x.nama, nip: x.nip })) : kj.pet.filter(p => pids.includes(p.pid)).map(p => ({ id: p.pid, nama: p.pnama, nip: p.pnip }));
    const dokF = kj.dok.filter(x => x.file), nFoto = Object.keys(kj.foto).length + dokF.length;
    let err = '';
    if (!petugas.length) err = 'Pilih minimal 1 petugas.';
    else if (!kj.sis || !kj.info) err = 'Pilih siswa dari daftar.';
    else if (!v('kj-tgl') || v('kj-tgl') > abISO(new Date())) err = 'Tanggal wajib diisi dan tidak boleh di masa depan.';
    else if (!nFoto) err = 'Ambil minimal 1 foto bukti kunjungan.';
    if (err) return alert(err);
    const btn = document.getElementById('kj-send'); btn.disabled = true; btn.textContent = 'Memproses foto...';
    try {
        const id = crypto.randomUUID(), I = kj.info, b2 = `${kj.sis.nama_lengkap_siswa} | Kelas ${I.kelas} | ${v('kj-tgl')}`;
        const up = async (item, name) => {
            const blob = await (await fetch(await kjFoto(item.file, item.waktu, b2, kj.gps))).blob();
            const { error } = await db.storage.from('kunjungan').upload(`${id}/${name}.jpg`, blob, { contentType: 'image/jpeg' });
            if (error) throw new Error('Upload foto gagal: ' + error.message);
            return `${id}/${name}.jpg`;
        };
        const kun = kj.foto.kunj ? await up(kj.foto.kunj, 'kunjungan') : null, ttd = kj.foto.ttd ? await up(kj.foto.ttd, 'ttd') : null, rtrw = kj.foto.rtrw ? await up(kj.foto.rtrw, 'rtrw') : null;
        const dok = []; for (let i = 0; i < dokF.length; i++) dok.push(await up(dokF[i], 'dok-' + (i + 1)));
        const { error } = await db.from('kunjungan_siswa').insert({
            id, ...(T ? { surat_tugas_id: T.surat_id } : {}), petugas, petugas_pegawai_ids: pids, siswa_id: kj.sis.id, nis: I.nis, nama_siswa: kj.sis.nama_lengkap_siswa, kelas: I.kelas,
            tanggal: v('kj-tgl'), alamat: I.alamat, ayah: I.ayah, ibu: I.ibu, gps: kj.gps, foto_ttd: ttd, foto_kunj: kun, foto_rtrw: rtrw, foto_dok: dok,
            tahap: 'bukti', alasan: '', kendala: '', tindak: '', st_rtrw: '-', status_dok: 'Belum diterima' });
        if (error) throw new Error(error.message);
        kj.tugasAktif = null; alert('Bukti foto terkirim. Setelah kembali ke sekolah, buka menu Kunjungan Siswa lalu lengkapi laporannya di bagian "Lengkapi laporan kunjungan".');
        initKunjungan();
    } catch (e) { alert('Gagal menyimpan: ' + e.message + kjHintR10(e.message)); btn.disabled = false; btn.textContent = 'Kirim bukti foto'; }
};

// ----- TAHAP 2 (guru) dan edit TU: formulir laporan lengkap -----
window.kjLapor = function(id) { const r = kj.rows.find(x => x.id === id); if (r) kjLapForm(r, 'guru'); };
window.kjEdit = function(id) { const r = kj.rows.find(x => x.id === id); if (r) kjLapForm(r, 'tu'); };
function kjLapForm(r, mode) {
    const lama = mode === 'lama', tu = mode !== 'guru';
    kj.ed = { r, mode }; kj.foto = {}; kj.dok = []; kj.gps = ''; kj.pre = [r.alasan, r.kendala, r.tindak]; kj.keLocked = !!r.hasil || lama; kjSakitPrev = null;
    kj.sis = { id: r.siswa_id, nama_lengkap_siswa: r.nama_siswa, rombel_saat_ini: r.kelas };
    const hubLain = r.hubungan && !KJ_HUB.includes(r.hubungan);
    const bukti = kjTh(r) === 'bukti', tahapLbl = lama ? 'Input kunjungan lama' : { bukti: 'Tahap 2 dari 3 • Lengkapi laporan', dikirim: 'Edit oleh TU • menunggu diterima', selesai: 'Edit oleh TU • sudah selesai' }[kjTh(r)];
    const note = !tu && r.catatan_tu ? `<div class="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800"><b>Dikembalikan TU:</b> ${escHtml(r.catatan_tu)}</div>` : '';
    const info = lama ? '<div class="rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs text-amber-900">Untuk memasukkan kunjungan lama yang dulu dicatat manual. Langsung berstatus selesai. Foto boleh kosong. <b>Kunjungan ke-</b> diisi otomatis berdasarkan urutan tanggal kunjungan siswa ini, jadi nomor kunjungan lain ikut menyesuaikan.</div>' : tu ? '<div class="rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs text-amber-900">Anda mengedit sebagai TU. Hasil kunjungan tidak dikunci, bisa diubah kapan saja. Foto yang sudah ada bisa dihapus atau diganti.</div>' : '<div class="rounded-xl bg-blue-50 border border-blue-200 px-4 py-2.5 text-xs text-blue-900">Lengkapi data sesuai kunjungan tadi. Gunakan <b>Simpan draft</b> bila belum selesai, dan <b>Kirim ke TU</b> bila sudah lengkap. Setelah dikirim, laporan tidak bisa diubah guru kecuali dikembalikan TU.</div>';
    const showKunj = tu || !r.foto_kunj, showTtd = tu || !r.foto_ttd, showRtrw = tu || !r.foto_rtrw;
    const sfx = x => tu ? x.replace('Foto', 'Ganti/tambah foto') : x;
    kjShell(`<div class="space-y-5"><button onclick="${tu && !lama ? `kjDetail('${r.id}')` : 'kjList()'}" class="text-sm font-bold text-slate-600 hover:text-blue-700">&larr; Kembali</button>
        <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4"><div><span class="text-[11px] font-bold px-2 py-0.5 rounded-full ${tu ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'}">${tahapLbl}</span>${lama ? '<h2 class="text-lg font-extrabold text-slate-900 mt-2">Input kunjungan lama</h2></div>' : `<h2 class="text-lg font-extrabold text-slate-900 mt-2">${escHtml(r.nama_siswa)} <span class="text-sm font-semibold text-slate-500">Kelas ${escHtml(r.kelas)}</span></h2><p class="text-xs text-slate-500">${r.surat_tugas_id ? 'Surat Tugas No. ' + escHtml(r.surat_nomor || '-') : r.input_lama ? 'Data lama (input TU)' : 'Kunjungan inisiatif guru'} &bull; Petugas: ${escHtml(kjPetNama(r))}</p></div>`}${note}${info}${lama ? kjLamaBlok() : ''}
        <div class="grid sm:grid-cols-2 gap-3">
        ${kjFld('Tanggal kunjungan *', `<input id="kj-tgl" type="date" max="${abISO(new Date())}" value="${escHtml(r.tanggal)}" class="${kjIn}">`)}
        ${kjFld(tu ? 'Kunjungan ke- (otomatis menurut tanggal)' : 'Kunjungan ke-', `<input id="kj-ke" type="number" min="1" ${tu ? 'readonly placeholder="otomatis"' : ''} class="${kjIn}${tu ? ' bg-slate-100' : ''}">`)}
        ${kjFld('Ayah', `<input id="kj-ayah" value="${escHtml(r.ayah)}" class="${kjIn}">`)}${kjFld('Ibu', `<input id="kj-ibu" value="${escHtml(r.ibu)}" class="${kjIn}">`)}
        <div class="sm:col-span-2">${kjFld('Alamat dikunjungi *', `<textarea id="kj-alamat" rows="2" class="${kjIn}">${escHtml(r.alamat)}</textarea>`)}</div>
        <div class="sm:col-span-2">${kjFld('Hasil kunjungan *', `<select id="kj-hasil" onchange="kjApply()" class="${kjIn}"><option value="">Pilih hasil...</option>${KJ_HASIL.map(h => `<option ${r.hasil === h ? 'selected' : ''}>${escHtml(h)}</option>`).join('')}</select>`)}</div></div>
        <div id="kj-bertemu" class="hidden grid sm:grid-cols-2 gap-3">${kjFld('Orang yang menyambut *', `<input id="kj-penyambut" value="${escHtml(r.penyambut)}" class="${kjIn}">`)}${kjFld('Hubungan dengan siswa *', `<select id="kj-hub" onchange="document.getElementById('kj-hublain').classList.toggle('hidden',this.value!=='Lainnya')" class="${kjIn}"><option value="">Pilih...</option>${KJ_HUB.map(h => `<option ${(hubLain ? 'Lainnya' : r.hubungan) === h ? 'selected' : ''}>${h}</option>`).join('')}</select><input id="kj-hublain" value="${hubLain ? escHtml(r.hubungan) : ''}" placeholder="Sebutkan hubungan" class="${hubLain ? '' : 'hidden '}mt-2 ${kjIn}">`)}</div>
        <div id="kj-notes" class="space-y-3"></div>
        <div class="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3"><h4 class="text-sm font-extrabold text-slate-800">Foto</h4><div id="kj-exist" class="grid sm:grid-cols-2 gap-3"><p class="text-xs text-slate-400">Memuat foto...</p></div>
        <div class="grid sm:grid-cols-2 gap-3"><div id="kj-okblok" class="hidden sm:col-span-2 grid sm:grid-cols-2 gap-3">${kjFld('Nama unsur kewilayahan (RT/RW)', `<input id="kj-rtrw" value="${escHtml(r.rtrw_nama)}" class="${kjIn}">`)}${showTtd ? kjCam('ttd', sfx('Foto orang tua/wali menandatangani *')) : ''}${showRtrw ? kjCam('rtrw', sfx('Foto RT/RW menandatangani (boleh menyusul)')) : ''}</div>
        ${showKunj ? kjCam('kunj', `<span id="kj-lblkunj">${sfx('Foto bukti kunjungan *')}</span>`) : '<span id="kj-lblkunj" class="hidden"></span>'}</div>
        <div><span id="kj-lbldok" class="block text-xs font-bold text-slate-600 mb-1">Tambah foto dokumentasi</span><div id="kj-dok" class="space-y-2"></div><button type="button" onclick="kjAddDok()" class="mt-2 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 px-3 py-2 rounded-lg">+ Tambah foto</button></div></div>
        <div class="flex flex-wrap gap-2">${tu ? `<button id="kj-send" onclick="kjLapSubmit(false)" class="${kjBtn}">${lama ? 'Simpan kunjungan lama' : 'Simpan perubahan'}</button>` : `<button id="kj-draft" onclick="kjLapSubmit(false)" class="bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-sm font-bold px-5 py-2.5 rounded-xl transition">Simpan draft</button><button id="kj-send" onclick="kjLapSubmit(true)" class="${kjBtn}">Kirim ke TU</button>`}</div></div></div>`);
    kjSakitPrev = r.hasil === KJ_SAKIT;
    if (r.hasil) document.getElementById('kj-ke').value = r.hasil === KJ_SAKIT ? (r.ke_sakit || '') : (r.ke || '');
    kjApply(true); kjExist();
}
window.kjApply = function(force) {
    const h = kjHasil(), ok = h === KJ_OK, sakit = h === KJ_SAKIT, $ = id => document.getElementById(id);
    $('kj-bertemu').classList.toggle('hidden', !['Bertemu tapi menolak menandatangani', KJ_OK, KJ_SAKIT].includes(h));
    $('kj-okblok').classList.toggle('hidden', !ok);
    $('kj-lblkunj').textContent = ok ? 'Foto kunjungan bersama keluarga *' : 'Foto bukti dukung kunjungan *';
    $('kj-lbldok').textContent = ok ? 'Tambah foto dokumentasi (total minimal 1)' : 'Tambah foto dokumentasi (opsional)';
    if (force || sakit !== kjSakitPrev) { kjSakitPrev = sakit; kjNotes(); kjKe(); }
};
let kjSakitPrev = null;
function kjNotes() {
    const tp = kjTopik(kjSakitPrev ? 'Sakit' : 'Umum');
    document.getElementById('kj-notes').innerHTML = tp.map((x, i) => `<div><span class="block text-xs font-bold text-slate-600 mb-1">${escHtml(x.topik)} *</span>${x.items.length ? `<select onchange="kjTpl(${i},this)" class="${kjIn} mb-2"><option value="">Pilih template (opsional)...</option>${x.items.map((m, j) => `<option value="${j}">${escHtml(m.label)}</option>`).join('')}</select>` : ''}<textarea id="kj-c${i}" rows="3" oninput="document.getElementById('kj-n${i}').textContent=this.value.trim().length+'/40 karakter minimal'" class="${kjIn}"></textarea><p id="kj-n${i}" class="text-[11px] text-slate-400 mt-0.5">0/40 karakter minimal</p></div>`).join('');
    kj.tops = tp;
    if (kj.pre) { kj.pre.forEach((x, i) => { const ta = document.getElementById('kj-c' + i); ta.value = x || ''; ta.oninput(); }); kj.pre = null; }
}
window.kjTpl = function(i, sel) {
    if (sel.value === '') return;
    const ta = document.getElementById('kj-c' + i); ta.value = kj.tops[i].items[+sel.value].isi.split('{siswa}').join(kjNama()); ta.oninput();
};
async function kjKe() {
    if (!kj.sis || kj.keLocked) return;
    const { data } = await db.rpc('hitung_kunjungan', { sid: kj.sis.id, sakit: kjHasil() === KJ_SAKIT });
    const el = document.getElementById('kj-ke'); if (data && el) el.value = data;
}
// daftar foto yang sudah ada (TU boleh menghapus)
function kjFotoList(r) {
    const ok = r.hasil === KJ_OK, ph = [];
    if (r.foto_kunj) ph.push({ s: 'kunj', l: ok ? 'Kunjungan bersama keluarga' : 'Bukti dukung kunjungan', p: r.foto_kunj });
    if (r.foto_ttd) ph.push({ s: 'ttd', l: 'Orang tua/wali menandatangani', p: r.foto_ttd });
    if (r.foto_rtrw) ph.push({ s: 'rtrw', l: 'RT/RW menandatangani', p: r.foto_rtrw });
    (r.foto_dok || []).forEach((d, i) => ph.push({ s: 'dok', i, l: 'Dokumentasi tambahan ' + (i + 1), p: d }));
    return ph;
}
async function kjExist() {
    const E = kj.ed; if (!E) return; const r = E.r, tu = E.mode === 'tu', box = document.getElementById('kj-exist'); if (!box) return;
    const ph = kjFotoList(r);
    if (!ph.length) { box.innerHTML = '<p class="text-xs text-slate-400 sm:col-span-2">Belum ada foto.</p>'; return; }
    const { data } = await db.storage.from('kunjungan').createSignedUrls(ph.map(p => p.p), 900);
    if (!kj.ed || kj.ed.r !== r) return;
    box.innerHTML = ph.map((p, i) => `<figure class="bg-white rounded-xl border border-slate-200 p-2"><figcaption class="text-[11px] font-bold text-slate-600 mb-1 flex items-center justify-between gap-2"><span>${escHtml(p.l)}</span>${tu ? `<button type="button" onclick="kjHapusFoto('${r.id}','${p.s}',${p.i === undefined ? -1 : p.i})" class="text-[11px] font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 px-2 py-1 rounded-lg">Hapus</button>` : ''}</figcaption>${data && data[i] && data[i].signedUrl ? `<img src="${escHtml(data[i].signedUrl)}" alt="${escHtml(p.l)}" class="w-full max-h-48 object-contain rounded-lg">` : '<p class="text-xs text-red-500">Foto tidak dapat dimuat.</p>'}</figure>`).join('');
}
window.kjHapusFoto = async function(id, slot, idx) {
    const E = kj.ed; if (!E || E.r.id !== id || E.mode !== 'tu') return; const r = E.r;
    const path = slot === 'dok' ? (r.foto_dok || [])[idx] : r['foto_' + slot]; if (!path) return;
    if (!confirm('Hapus foto ini dari laporan? Tindakan ini tidak bisa dibatalkan.')) return;
    const patch = slot === 'dok' ? { foto_dok: r.foto_dok.filter((_, i) => i !== idx) } : { ['foto_' + slot]: null };
    if (slot === 'rtrw') patch.st_rtrw = r.hasil === KJ_OK ? 'Belum ada' : '-';
    try {
        const { data, error } = await db.from('kunjungan_siswa').update(patch).eq('id', id).select('id');
        if (error || !data || !data.length) throw new Error(error ? error.message : 'tidak tersimpan (cek izin RLS)');
        await db.storage.from('kunjungan').remove([path]);
        Object.assign(r, patch); kjExist();
    } catch (e) { alert('Gagal menghapus foto: ' + e.message); }
};
window.kjLama = function() {
    kjLapForm({ id: crypto.randomUUID(), tahap: 'selesai', siswa_id: null, nama_siswa: '', kelas: '', tanggal: '', hasil: null, alamat: '', ayah: '', ibu: '', penyambut: '', hubungan: '', rtrw_nama: '', alasan: '', kendala: '', tindak: '', foto_dok: [], petugas: [], status_dok: 'Belum diterima' }, 'lama');
};
function kjLamaBlok() {
    return `<div class="grid sm:grid-cols-2 gap-3">${kjFld('Siswa *', `<input id="kj-siswa" list="kj-dl" oninput="kjPilihLama()" placeholder="Ketik nama siswa..." class="${kjIn}" autocomplete="off"><datalist id="kj-dl">${allSiswa.map(x => `<option value="${escHtml(x.nama_lengkap_siswa)} (${escHtml(x.rombel_saat_ini)})"></option>`).join('')}</datalist>`)}<p id="kj-info" class="text-xs text-slate-500 self-end pb-2"></p></div>
        <div><span class="block text-xs font-bold text-slate-600 mb-1">Petugas kunjungan *</span><div class="max-h-40 overflow-y-auto rounded-xl border border-slate-300 p-2 grid sm:grid-cols-2 gap-1">${kj.pet.map(x => `<label class="flex items-center gap-2 text-sm"><input type="checkbox" class="kj-pet" value="${escHtml(x.pid)}"> ${escHtml(x.pnama)}</label>`).join('')}</div></div>`;
}
window.kjPilihLama = function() {
    const E = kj.ed; if (!E || E.mode !== 'lama') return; const r = E.r, el = document.getElementById('kj-siswa'), box = document.getElementById('kj-info');
    const sw = allSiswa.find(x => (x.nama_lengkap_siswa + ' (' + x.rombel_saat_ini + ')') === el.value);
    r.siswa_id = sw ? sw.id : null; r.nama_siswa = sw ? sw.nama_lengkap_siswa : ''; r.kelas = sw ? (sw.rombel_saat_ini || '') : '';
    kj.sis = sw ? { id: sw.id, nama_lengkap_siswa: sw.nama_lengkap_siswa, rombel_saat_ini: sw.rombel_saat_ini } : null;
    box.textContent = sw ? 'Kelas ' + r.kelas + ((sw.status_siswa || 'Aktif') !== 'Aktif' ? ' • status: ' + sw.status_siswa : '') : ''; if (!sw) return;
    const a = getExtra(sw).bagian_a || {}, set = (id, x) => { const e = document.getElementById(id); if (e && !e.value.trim()) e.value = x || ''; };
    set('kj-alamat', [sw.alamat_siswa, a.kelurahan, a.kecamatan].filter(Boolean).join(', ')); set('kj-ayah', sw.nama_ayah); set('kj-ibu', sw.nama_ibu);
};
// nomor "ke-" disusun ulang menurut tanggal setelah ada perubahan; diabaikan bila r11 belum dijalankan
async function kjSusun(siswaId) { if (siswaId) { try { await db.rpc('susun_ulang_ke', { sid: siswaId }); } catch (e) { /* r11 belum dijalankan */ } } }

window.kjLapSubmit = async function(kirim) {
    const E = kj.ed; if (!E) return; const r = E.r, lama = E.mode === 'lama', tu = E.mode !== 'guru', id = r.id;
    const v = x => document.getElementById(x).value.trim(), h = kjHasil(), ok = h === KJ_OK, sakit = h === KJ_SAKIT;
    const bertemu = ['Bertemu tapi menolak menandatangani', KJ_OK, KJ_SAKIT].includes(h);
    const cat = [0, 1, 2].map(i => v('kj-c' + i)), hub = v('kj-hub') === 'Lainnya' ? v('kj-hublain') : v('kj-hub');
    const dokF = kj.dok.filter(x => x.file), nDok = (r.foto_dok || []).length + dokF.length;
    const strict = kirim || lama || (tu && kjTh(r) !== 'bukti');
    const pidsL = lama ? [...document.querySelectorAll('.kj-pet:checked')].map(e => e.value) : [];
    let err = '';
    if (lama && !r.siswa_id) err = 'Pilih siswa dari daftar.';
    else if (lama && !pidsL.length) err = 'Pilih minimal 1 petugas.';
    else if (!v('kj-tgl') || v('kj-tgl') > abISO(new Date())) err = 'Tanggal wajib diisi dan tidak boleh di masa depan.';
    else if (strict) {
        if (!v('kj-alamat')) err = 'Alamat wajib diisi.';
        else if (!h) err = 'Pilih hasil kunjungan.';
        else if (bertemu && (!v('kj-penyambut') || !hub)) err = 'Nama dan hubungan penyambut wajib diisi.';
        else if (cat.some(c => c.length < 40)) err = 'Setiap catatan minimal 40 karakter.';
        else if (cat.some(c => /_{3,}/.test(c) || c.includes('[nama siswa]'))) err = 'Masih ada bagian kosong (___ atau [nama siswa]) di catatan.';
        else if (kirim && !r.foto_kunj && !kj.foto.kunj) err = ok ? 'Foto kunjungan bersama keluarga wajib ada.' : 'Foto bukti dukung wajib ada.';
        else if (kirim && ok && !r.foto_ttd && !kj.foto.ttd) err = 'Foto penandatanganan surat wajib ada.';
        else if (kirim && ok && !nDok) err = 'Minimal 1 foto dokumentasi tambahan wajib ada.';
    }
    if (err) return alert(err);
    const btns = [...document.querySelectorAll('#kj-send,#kj-draft')], lbl = btns.map(b => b.textContent); btns.forEach(b => { b.disabled = true; }); document.getElementById('kj-send').textContent = 'Memproses...';
    const pulih = () => btns.forEach((b, i) => { b.disabled = false; b.textContent = lbl[i]; });
    try {
        const ts = Date.now(), b2 = `${r.nama_siswa} | Kelas ${r.kelas} | ${v('kj-tgl')}`;
        const up = async (item, lama, nama) => {
            const path = (tu && lama) ? lama : `${id}/${nama}-${ts}.jpg`;
            const blob = await (await fetch(await kjFoto(item.file, item.waktu, b2, ''))).blob();
            const { error } = await db.storage.from('kunjungan').upload(path, blob, { contentType: 'image/jpeg', upsert: tu && !lama });
            if (error) throw new Error('Upload foto gagal: ' + error.message);
            return path;
        };
        const nk = kj.foto.kunj ? await up(kj.foto.kunj, r.foto_kunj, 'kunjungan') : null, nt = kj.foto.ttd ? await up(kj.foto.ttd, r.foto_ttd, 'ttd') : null, nr = kj.foto.rtrw ? await up(kj.foto.rtrw, r.foto_rtrw, 'rtrw') : null;
        const dok = (r.foto_dok || []).slice(); for (let i = 0; i < dokF.length; i++) dok.push(await up(dokF[i], null, 'dok-' + i));
        const ke = +v('kj-ke') || null;
        const f = {
            tanggal: v('kj-tgl'), alamat: v('kj-alamat'), ayah: v('kj-ayah'), ibu: v('kj-ibu'), hasil: h, penyambut: bertemu ? v('kj-penyambut') : '', hubungan: bertemu ? hub : '',
            rtrw_nama: ok ? v('kj-rtrw') : '', alasan: cat[0], kendala: cat[1], tindak: cat[2] };
        if (lama) {
            const pet = kj.pet.filter(x => pidsL.includes(x.pid)).map(x => ({ id: x.pid, nama: x.pnama, nip: x.pnip }));
            const p = { ...f, siswa_id: r.siswa_id, petugas: pet, foto_kunj: nk, foto_ttd: nt, foto_rtrw: nr, foto_dok: dok, oleh: kjUser() };
            const { data, error } = await db.rpc('input_kunjungan_lama', { p_id: id, p });
            if (error) throw new Error(error.message);
            alert('Kunjungan lama tersimpan' + (data && (data.ke || data.ke_sakit) ? '. Tercatat sebagai kunjungan ke-' + (data.ke_sakit || data.ke) + (data.ke_sakit ? ' (sakit)' : '') + ' untuk siswa ini.' : '.'));
            await initKunjungan(); kjDetail(id);
        } else if (tu) {
            const rt = nr || r.foto_rtrw;
            const patch = { ...f, hasil: h || null, ke: sakit ? null : ke, ke_sakit: sakit ? ke : null, foto_kunj: nk || r.foto_kunj || null, foto_ttd: nt || r.foto_ttd || null, foto_rtrw: rt || null, foto_dok: dok,
                st_rtrw: ok ? (rt ? 'Sudah ada' : 'Belum ada') : '-', status_dok: sakit ? 'Tidak perlu dokumen' : (r.status_dok === 'Tidak perlu dokumen' ? 'Belum diterima' : r.status_dok) };
            const { data, error } = await db.from('kunjungan_siswa').update(patch).eq('id', id).select('id');
            if (error || !data || !data.length) throw new Error(error ? error.message : 'tidak tersimpan (cek izin RLS)');
            Object.assign(r, patch); await kjSusun(r.siswa_id); alert('Perubahan tersimpan.'); await initKunjungan(); kjDetail(id);
        } else {
            const p = { ...f, ...(sakit ? { ke_sakit: ke } : { ke }), ...(nk ? { foto_kunj: nk } : {}), ...(nt ? { foto_ttd: nt } : {}), ...(nr ? { foto_rtrw: nr } : {}), foto_dok: dok };
            const { data, error } = await db.rpc('lengkapi_kunjungan', { p_id: id, p, p_kirim: !!kirim });
            if (error) throw new Error(error.message);
            if (data) Object.assign(r, data);
            alert(kirim ? 'Laporan terkirim ke TU. Terima kasih.' + (ok && !(nr || r.foto_rtrw) ? ' Foto RT/RW belum ada, bisa disusulkan.' : '') : 'Draft tersimpan. Lanjutkan kapan saja dari bagian "Lengkapi laporan kunjungan".');
            initKunjungan();
        }
    } catch (e) { alert('Gagal menyimpan: ' + e.message + kjHintR10(e.message)); pulih(); }
};

// ----- TAHAP 3: TU menerima / mengembalikan -----
window.kjTerima = async function(id) {
    const r = kj.rows.find(x => x.id === id); if (!r) return;
    if (!r.hasil || !(r.alamat || '').trim() || !(r.alasan || '').trim() || !(r.kendala || '').trim() || !(r.tindak || '').trim()) return alert('Laporan belum lengkap. Lengkapi lewat "Edit hasil kunjungan" atau kembalikan ke guru.');
    if (!confirm('Terima hasil kunjungan ini dan tandai selesai? Hasil tetap bisa diedit setelahnya.')) return;
    const patch = { tahap: 'selesai', selesai_pada: new Date().toISOString(), selesai_oleh: kjUser(), catatan_tu: null };
    const { data, error } = await db.from('kunjungan_siswa').update(patch).eq('id', id).select('id');
    if (error || !data || !data.length) return alert('Gagal: ' + (error ? error.message : 'tidak tersimpan (cek izin RLS)') + (error ? kjHintR10(error.message) : ''));
    Object.assign(r, patch); await kjSusun(r.siswa_id); await initKunjungan(); kjDetail(id);
};
window.kjKembali = async function(id) {
    const r = kj.rows.find(x => x.id === id); if (!r) return;
    const msg = prompt('Catatan untuk guru (apa yang perlu dilengkapi/diperbaiki):'); if (msg === null) return;
    if (!msg.trim()) return alert('Catatan untuk guru wajib diisi.');
    const patch = { tahap: 'bukti', catatan_tu: msg.trim(), selesai_pada: null, selesai_oleh: null };
    const { data, error } = await db.from('kunjungan_siswa').update(patch).eq('id', id).select('id');
    if (error || !data || !data.length) return alert('Gagal: ' + (error ? error.message : 'tidak tersimpan (cek izin RLS)') + (error ? kjHintR10(error.message) : ''));
    Object.assign(r, patch); alert('Dikembalikan ke guru.'); kjDetail(id);
};

// ---------- rekap, ekspor, laporan kunjungan ----------
const KJ_TUJUAN = {
    umum: ['Mengetahui secara langsung alasan dan kendala mengapa siswa yang bersangkutan tidak masuk sekolah.', 'Menjalin silaturahmi dan komunikasi yang baik antara pihak sekolah dengan orang tua siswa.', 'Mencari solusi bersama agar siswa dapat kembali aktif mengikuti kegiatan belajar mengajar di sekolah.'],
    sakit: ['Mengetahui secara langsung kondisi kesehatan siswa yang tidak hadir karena sakit.', 'Menjalin silaturahmi dan komunikasi yang baik antara pihak sekolah dengan orang tua siswa.', 'Memastikan siswa mendapat penanganan yang baik dan dapat kembali mengikuti kegiatan belajar mengajar setelah pulih.']
};
window.kjFiltered = function() {
    const q = kj.q.toLowerCase();
    return kj.rows.filter(r => (!q || (r.nama_siswa + ' ' + r.kelas).toLowerCase().includes(q)) && (!kj.bln || r.tanggal.slice(0, 7) === kj.bln) && (!kj.hs || r.hasil === kj.hs) && (!kj.th || kjTh(r) === kj.th));
};
const kjPetNama = r => (r.petugas || []).map(x => x.nama).join(', ');
window.kjCsv = function() {
    const rows = kjFiltered(); if (!rows.length) return alert('Tidak ada data untuk diekspor.');
    const cols = [['Tanggal', 'tanggal'], ['Nama Siswa', 'nama_siswa'], ['NISN', 'nis'], ['Kelas', 'kelas'], ['Kunjungan Ke-', 'ke'], ['Kunjungan Sakit Ke-', 'ke_sakit'], ['Petugas', kjPetNama], ['NIP/No. Induk Petugas', r => (r.petugas || []).map(x => x.nip || '-').join(', ')], ['Alamat', 'alamat'], ['Ayah', 'ayah'], ['Ibu', 'ibu'], ['Unsur RT/RW', 'rtrw_nama'], ['Penyambut', 'penyambut'], ['Hubungan', 'hubungan'], ['Tahap', r => (KJ_TAHAP[kjTh(r)] || [''])[0]], ['Hasil', 'hasil'], ['Alasan', 'alasan'], ['Kendala', 'kendala'], ['Tindak Lanjut', 'tindak'], ['Lokasi GPS', 'gps'], ['Status Foto RT/RW', 'st_rtrw'], ['Dasar Kunjungan', r => r.surat_tugas_id ? 'Surat Tugas ' + (r.surat_nomor || '') : r.input_lama ? 'Data lama (input TU)' : 'Inisiatif guru'], ['Status Dokumen', 'status_dok'], ['Tanggal Terima', 'tgl_terima'], ['Diterima Oleh', 'diterima_oleh']];
    const cell = v => { let s = String(v ?? '').replace(/\r?\n/g, ' '); if (/^[=+\-@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
    const csv = '\ufeff' + [cols.map(c => cell(c[0])).join(';')].concat(rows.map(r => cols.map(c => cell(typeof c[1] === 'function' ? c[1](r) : r[c[1]])).join(';'))).join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = 'rekap-kunjungan-' + (kj.bln || 'semua-periode') + '.csv'; document.body.appendChild(a); a.click(); a.remove();
};
window.kjPrintRekap = async function() {
    const rows = kjFiltered().slice().sort((a, b) => a.tanggal.localeCompare(b.tanggal)); if (!rows.length) return alert('Tidak ada data untuk dicetak.');
    const k = (await getTtd(rows[0].kelas)).kepsek || {};
    const per = kj.bln ? new Date(kj.bln + '-01T00:00:00').toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }) : 'Seluruh periode';
    const cnt = {}; rows.forEach(r => { const k = r.hasil || 'Menunggu laporan'; cnt[k] = (cnt[k] || 0) + 1; });
    const tr = rows.map((r, i) => `<tr><td style="text-align:center">${i + 1}</td><td style="white-space:nowrap">${kjTgl(r.tanggal)}</td><td>${escHtml(r.nama_siswa)}</td><td style="text-align:center">${escHtml(r.kelas)}</td><td style="text-align:center">${r.hasil === KJ_SAKIT ? (r.ke_sakit || '-') + ' (sakit)' : (r.ke || '-')}</td><td>${escHtml(kjPetNama(r))}</td><td>${escHtml(r.hasil || 'Menunggu laporan')}</td><td>${escHtml(r.status_dok)}</td></tr>`).join('');
    document.getElementById('print-container').innerHTML = `<div class="s4-page s4-landscape">${kopHtml()}<div style="text-align:center;font-weight:bold;font-size:11pt;margin-bottom:6px">REKAPITULASI KUNJUNGAN SISWA<br><span style="font-weight:normal;font-size:10pt">Periode: ${per}${kj.hs ? ' &bull; ' + escHtml(kj.hs) : ''}</span></div><table class="s4-table"><tr><th style="width:26px">No</th><th>Tanggal</th><th>Nama Siswa</th><th>Kelas</th><th>Kunjungan Ke-</th><th>Petugas</th><th>Hasil Kunjungan</th><th>Status Dokumen</th></tr>${tr}</table><div style="font-size:9pt;margin-top:6px">Total ${rows.length} kunjungan. ${Object.entries(cnt).map(([h, c]) => escHtml(h) + ': ' + c).join('; ')}.</div><div style="display:flex;justify-content:flex-end;margin-top:18px;font-size:10pt;page-break-inside:avoid"><div style="text-align:center;width:46%">Jakarta, ${tglCetak()}<br>Kepala Sekolah,<div style="height:62px"></div><b><u>${escHtml(k.nama) || '..............................'}</u></b><br>${escHtml(nipLabel(k))}</div></div></div>`;
    printWhenReady();
};
window.kjLaporan = async function(id) {
    const r = kj.rows.find(x => x.id === id); if (!r) return;
    if (kjTh(r) === 'bukti') return alert('Laporan belum dilengkapi guru, belum bisa dicetak.');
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
    if (!r.surat_tugas_id && !r.input_lama) h += '<p class="text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">Kunjungan atas inisiatif guru (tanpa surat tugas dari TU). Mohon diperiksa sebelum dokumen dikonfirmasi.</p>';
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
