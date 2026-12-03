// ==========================================
// RIWAYAT PERUBAHAN (khusus admin): siapa mengubah apa, batalkan, pulihkan
// ==========================================
const rw = { rows: [], f: { tabel: '', aksi: '', q: '', dari: '', sampai: '' }, habis: false };
const RW_TBL = { master_siswa: 'Data siswa', master_pegawai: 'Data pegawai', rombel: 'Rombel', anggota_rombel: 'Anggota rombel', guru_rombel: 'Guru per rombel', tahun_ajaran: 'Tahun ajaran', absensi_siswa: 'Absensi', kunjungan_siswa: 'Kunjungan', kalender_libur: 'Kalender libur', profiles: 'Akun & role', template_catatan: 'Template catatan' };
const rwCls = 'px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white';
window.initRiwayat = function() {
    document.getElementById('rw-body').innerHTML = `<div class="space-y-5"><div><h2 class="text-xl font-extrabold text-slate-900">Riwayat Perubahan</h2><p class="text-xs text-slate-500">Catatan otomatis siapa mengubah apa dan kapan. Perubahan bisa dibatalkan, dan data yang terhapus bisa dipulihkan.</p></div>
        <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 grid sm:grid-cols-3 lg:grid-cols-6 gap-2">
            <select id="rw-tabel" class="${rwCls}" aria-label="Jenis data"><option value="">Semua data</option>${Object.entries(RW_TBL).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
            <select id="rw-aksi" class="${rwCls}" aria-label="Aksi"><option value="">Semua aksi</option><option value="INSERT">Ditambah</option><option value="UPDATE">Diubah</option><option value="DELETE">Dihapus</option></select>
            <input id="rw-q" placeholder="Cari nama data / pengguna" class="${rwCls} sm:col-span-1 lg:col-span-2" aria-label="Cari">
            <input id="rw-dari" type="date" class="${rwCls}" aria-label="Dari tanggal"><input id="rw-sampai" type="date" class="${rwCls}" aria-label="Sampai tanggal">
            <div class="sm:col-span-3 lg:col-span-6 flex flex-wrap gap-2"><button onclick="rwTerapkan()" class="bg-blue-700 hover:bg-blue-800 text-white text-sm font-bold px-5 py-2.5 rounded-xl transition">Terapkan filter</button><button onclick="rwCsv()" class="bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-sm font-bold px-4 py-2.5 rounded-xl transition">Ekspor CSV (yang tampil)</button></div></div>
        <div id="rw-list" class="space-y-2"></div><div class="text-center"><button id="rw-more" onclick="rwMuat(false)" class="hidden bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-sm font-bold px-5 py-2.5 rounded-xl transition">Muat lebih banyak</button></div></div>`;
    rwMuat(true);
};
window.rwTerapkan = function() {
    const g = id => document.getElementById(id).value.trim();
    rw.f = { tabel: g('rw-tabel'), aksi: g('rw-aksi'), q: g('rw-q'), dari: g('rw-dari'), sampai: g('rw-sampai') }; rwMuat(true);
};
window.rwMuat = async function(reset) {
    if (reset) { rw.rows = []; rw.habis = false; }
    const f = rw.f; let q = db.from('audit_log').select('*').order('waktu', { ascending: false }).order('id', { ascending: false }).range(rw.rows.length, rw.rows.length + 49);
    if (f.tabel) q = q.eq('tabel', f.tabel); if (f.aksi) q = q.eq('aksi', f.aksi);
    if (f.dari) q = q.gte('waktu', f.dari + 'T00:00:00+07:00'); if (f.sampai) q = q.lte('waktu', f.sampai + 'T23:59:59+07:00');
    const kw = f.q.replace(/[,()%*]/g, ' ').trim(); if (kw) q = q.or(`label.ilike.%${kw}%,nama_user.ilike.%${kw}%`);
    const { data, error } = await q;
    if (error) { document.getElementById('rw-list').innerHTML = `<div class="p-6 text-sm text-red-600">Gagal memuat: ${escHtml(error.message)}<br>Pastikan r3_riwayat.sql sudah dijalankan.</div>`; return; }
    rw.rows = rw.rows.concat(data || []); if ((data || []).length < 50) rw.habis = true; rwRender();
};
const rwNilai = v => v === null || v === undefined ? '(kosong)' : (typeof v === 'object' ? JSON.stringify(v) : String(v));
const rwPotong = (v, n) => { const s = rwNilai(v); return s.length > n ? s.slice(0, n) + '...' : s; };
const rwKolom = k => k.indexOf('data_tambahan.') === 0 ? 'detail ' + k.slice(14) : k.replace(/_/g, ' ');
function rwRender() {
    const bdg = { INSERT: ['Ditambah', 'bg-emerald-50 text-emerald-700'], UPDATE: ['Diubah', 'bg-blue-50 text-blue-700'], DELETE: ['Dihapus', 'bg-rose-50 text-rose-700'] };
    document.getElementById('rw-list').innerHTML = rw.rows.map(r => {
        const e = Object.entries(r.diff || {}), b = bdg[r.aksi] || [r.aksi, 'bg-slate-100 text-slate-600'];
        const ring = r.aksi === 'INSERT' ? 'Baris baru ditambahkan' : r.aksi === 'DELETE' ? 'Baris dihapus' : e.slice(0, 3).map(([k, v]) => `<div><b>${escHtml(rwKolom(k))}</b>: ${escHtml(rwPotong(v.lama, 50))} &rarr; ${escHtml(rwPotong(v.baru, 50))}</div>`).join('') + (e.length > 3 ? `<div class="text-slate-400">+${e.length - 3} perubahan lain</div>` : '');
        const full = r.aksi === 'UPDATE' ? e.map(([k, v]) => `<div class="py-1 border-t border-slate-100"><b>${escHtml(rwKolom(k))}</b><div class="text-slate-500">Lama: ${escHtml(rwPotong(v.lama, 400))}</div><div>Baru: ${escHtml(rwPotong(v.baru, 400))}</div></div>`).join('') : `<pre class="whitespace-pre-wrap break-all text-[11px] text-slate-600">${escHtml(rwPotong(r.data, 1500))}</pre>`;
        const act = r.aksi === 'UPDATE' ? `<button onclick="rwBatalkan(${r.id})" class="text-xs font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 px-3 py-1.5 rounded-lg">Batalkan perubahan</button>` : r.aksi === 'DELETE' ? `<button onclick="rwPulihkan(${r.id})" class="text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-lg">Pulihkan</button>` : '';
        return `<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-4"><div class="flex flex-wrap items-center gap-2 text-xs"><span class="font-bold px-2 py-1 rounded-lg ${b[1]}">${b[0]}</span><span class="font-bold text-slate-700">${escHtml(RW_TBL[r.tabel] || r.tabel)}</span><span class="text-slate-500">${escHtml(r.label || r.baris_id || '')}</span><span class="ml-auto text-slate-400">${escHtml(new Date(r.waktu).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }))}</span></div>
            <div class="mt-1 text-xs text-slate-500">oleh <b class="text-slate-700">${escHtml(r.nama_user || '-')}</b> (${escHtml(r.peran || '-')})</div><div class="mt-2 text-xs text-slate-700 space-y-0.5">${ring}</div>
            <div class="mt-2 flex flex-wrap items-center gap-3">${act}<details class="text-xs"><summary class="cursor-pointer font-bold text-slate-500">Detail</summary><div class="mt-1">${full}</div></details></div></div>`;
    }).join('') || '<div class="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-400">Belum ada catatan perubahan.</div>';
    document.getElementById('rw-more').classList.toggle('hidden', rw.habis || !rw.rows.length);
}
window.rwBatalkan = async function(id) {
    if (!confirm('Batalkan perubahan ini?\n\nNilai lama dikembalikan. Pembatalan ini juga tercatat di riwayat.')) return;
    const { error } = await db.rpc('batalkan_perubahan', { p_id: id });
    if (error) return alert('Gagal membatalkan: ' + error.message); alert('Perubahan dibatalkan.'); rwMuat(true);
};
window.rwPulihkan = async function(id) {
    if (!confirm('Pulihkan baris yang terhapus ini?')) return;
    const { error } = await db.rpc('pulihkan_baris', { p_id: id });
    if (error) return alert('Gagal memulihkan: ' + error.message); alert('Baris dipulihkan.'); rwMuat(true);
};
window.rwCsv = function() {
    if (!rw.rows.length) return alert('Tidak ada data untuk diekspor.');
    const cell = v => { let s = String(v ?? '').replace(/\r?\n/g, ' '); if (/^[=+\-@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
    const ring = r => r.aksi === 'UPDATE' ? Object.entries(r.diff || {}).map(([k, v]) => `${rwKolom(k)}: ${rwPotong(v.lama, 200)} -> ${rwPotong(v.baru, 200)}`).join(' | ') : (r.aksi === 'INSERT' ? 'baris baru' : 'baris dihapus');
    const csv = '\ufeff' + [['Waktu', 'Pengguna', 'Peran', 'Aksi', 'Data', 'Objek', 'Ringkasan'].map(cell).join(';')].concat(rw.rows.map(r => [new Date(r.waktu).toLocaleString('id-ID'), r.nama_user, r.peran, r.aksi, RW_TBL[r.tabel] || r.tabel, r.label || r.baris_id, ring(r)].map(cell).join(';'))).join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = 'riwayat-perubahan-' + abISO(new Date()) + '.csv'; document.body.appendChild(a); a.click(); a.remove();
};
