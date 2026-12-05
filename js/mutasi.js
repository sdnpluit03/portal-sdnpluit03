// ==========================================
// MUTASI SISWA & KENAIKAN KELAS
// ==========================================
const mt = { tab: 'mutasi', log: [], tas: [], ta: null, rombel: [], batch: [], tinggal: [], q: '', jenis: '', kn: null };
const mtIn = 'w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white';
const mtOut = 'bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-sm font-bold px-4 py-2.5 rounded-xl transition';
const mtBtn = 'bg-blue-700 hover:bg-blue-800 text-white text-sm font-bold px-5 py-2.5 rounded-xl transition';
const mtNat = (a, b) => String(a).localeCompare(String(b), 'id', { numeric: true });
const mtJenis = { masuk: ['Masuk', 'bg-emerald-50 text-emerald-700'], keluar: ['Keluar', 'bg-rose-50 text-rose-700'], pindah_kelas: ['Pindah kelas', 'bg-blue-50 text-blue-700'], naik_kelas: ['Naik kelas', 'bg-indigo-50 text-indigo-700'], tinggal_kelas: ['Tinggal kelas', 'bg-amber-50 text-amber-700'], lulus: ['Lulus', 'bg-slate-100 text-slate-700'] };
const mtShell = h => { document.getElementById('mt-body').innerHTML = h; };
const mtAktif = () => allSiswa.filter(s => (s.status_siswa || 'Aktif') === 'Aktif');
const mtLabel = s => s.nama_lengkap_siswa + ' (' + s.rombel_saat_ini + ')';
const mtCari = v => mtAktif().find(s => mtLabel(s) === v);

window.initMutasi = async function() {
    mt.tab = 'mutasi'; mt.kn = null; mt.tinggal = [];
    mtShell('<p class="p-6 text-sm text-slate-400">Memuat...</p>');
    const [l, ta, ro, bt] = await Promise.all([
        db.from('mutasi_siswa').select('*').order('waktu', { ascending: false }).order('id', { ascending: false }).limit(150),
        db.from('tahun_ajaran').select('*').order('id', { ascending: true }), db.from('rombel').select('id,nama_rombel,tahun_ajaran_id'),
        currentRole === 'admin' ? db.from('kenaikan_batch').select('*').order('id', { ascending: false }).limit(20) : Promise.resolve({ data: [] })]);
    if (l.error) return mtShell(`<div class="p-6 text-sm text-red-600">Gagal memuat: ${escHtml(l.error.message)}<br>Pastikan r5_mutasi.sql sudah dijalankan.</div>`);
    mt.log = l.data || []; mt.tas = ta.data || []; mt.ta = mt.tas.find(x => x.is_aktif) || null; mt.batch = bt.data || [];
    mt.rombel = (ro.data || []).filter(r => mt.ta && r.tahun_ajaran_id === mt.ta.id).map(r => r.nama_rombel).sort(mtNat);
    mtRender();
};
function mtRender() {
    const adm = currentRole === 'admin', tb = (k, l) => `<button onclick="mtTab('${k}')" class="px-4 py-2 rounded-xl text-sm font-bold transition ${mt.tab === k ? 'bg-blue-700 text-white' : 'bg-white border border-slate-300 text-slate-600 hover:bg-slate-100'}">${l}</button>`;
    mtShell(`<div class="space-y-5"><div class="flex flex-wrap items-center justify-between gap-3"><div><h2 class="text-xl font-extrabold text-slate-900">Mutasi &amp; Kenaikan Kelas</h2><p class="text-xs text-slate-500">Tahun ajaran aktif: <b>${escHtml(mt.ta ? mt.ta.nama_ta : '-')}</b></p></div><div class="flex gap-2">${tb('mutasi', 'Mutasi siswa')}${adm ? tb('kenaikan', 'Kenaikan kelas') : ''}</div></div><div id="mt-isi"></div></div>`);
    if (mt.tab === 'kenaikan' && adm) mtKenaikan(); else mtMutasi();
}
window.mtTab = function(k) { mt.tab = k; mtRender(); };

// ---------- mutasi ----------
function mtMutasi() {
    document.getElementById('mt-isi').innerHTML = `<div class="space-y-4"><div class="flex flex-wrap gap-2"><button onclick="mtForm('masuk')" class="${mtBtn}">Siswa masuk</button><button onclick="mtForm('keluar')" class="${mtOut}">Siswa keluar</button><button onclick="mtForm('pindah')" class="${mtOut}">Pindah kelas</button></div><div id="mt-form"></div>
        <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"><div class="p-3 border-b border-slate-200 grid sm:grid-cols-2 gap-2"><input oninput="mt.q=this.value;mtRows()" value="${escHtml(mt.q)}" placeholder="Cari nama siswa" class="${mtIn}" aria-label="Cari"><select onchange="mt.jenis=this.value;mtRows()" class="${mtIn}" aria-label="Jenis"><option value="">Semua jenis</option>${Object.entries(mtJenis).map(([k, v]) => `<option value="${k}" ${mt.jenis === k ? 'selected' : ''}>${v[0]}</option>`).join('')}</select></div>
        <div class="overflow-x-auto"><table class="w-full text-left text-sm"><thead class="bg-slate-50 text-xs text-slate-500 border-b border-slate-200"><tr><th class="px-3 py-2">Tanggal</th><th class="px-3 py-2">Siswa</th><th class="px-3 py-2">Jenis</th><th class="px-3 py-2">Rombel</th><th class="px-3 py-2">Keterangan</th></tr></thead><tbody id="mt-tb"></tbody></table></div></div></div>`;
    mtRows();
}
window.mtRows = function() {
    const q = mt.q.toLowerCase(), rows = mt.log.filter(r => (!q || (r.nama_siswa || '').toLowerCase().includes(q)) && (!mt.jenis || r.jenis === mt.jenis));
    document.getElementById('mt-tb').innerHTML = rows.map(r => { const j = mtJenis[r.jenis] || [r.jenis, 'bg-slate-100 text-slate-600'];
        return `<tr class="border-t border-slate-100"><td class="px-3 py-2 whitespace-nowrap">${escHtml(r.tanggal)}</td><td class="px-3 py-2 font-bold text-slate-900">${escHtml(r.nama_siswa)}</td><td class="px-3 py-2"><span class="text-[11px] font-bold px-2 py-1 rounded-lg ${j[1]}">${j[0]}</span></td><td class="px-3 py-2 text-xs">${escHtml([r.rombel_lama, r.rombel_baru].filter(Boolean).join(' → '))}</td><td class="px-3 py-2 text-xs text-slate-500">${escHtml([r.status_baru && r.jenis === 'keluar' ? r.status_baru : '', r.sekolah, r.alasan, r.nomor_surat].filter(Boolean).join(' | '))}</td></tr>`; }).join('') || '<tr><td colspan="5" class="p-10 text-center text-slate-400">Belum ada catatan mutasi.</td></tr>';
};
window.mtForm = function(jenis) {
    const f = (l, x, c) => `<label class="block ${c || ''}"><span class="block text-xs font-bold text-slate-600 mb-1">${l}</span>${x}</label>`, today = abISO(new Date());
    const dl = `<datalist id="mt-dl">${mtAktif().map(s => `<option value="${escHtml(mtLabel(s))}"></option>`).join('')}</datalist>`;
    const rom = `<select id="mf-rombel" class="${mtIn}"><option value="">Pilih rombel...</option>${mt.rombel.map(r => `<option>${escHtml(r)}</option>`).join('')}</select>`;
    const body = jenis === 'masuk' ? `${f('Nama lengkap *', `<input id="mf-nama" class="${mtIn}">`, 'sm:col-span-2')}${f('NISN * (10 digit)', `<input id="mf-nisn" inputmode="numeric" maxlength="10" class="${mtIn}">`)}${f('NIPD', `<input id="mf-nipd" class="${mtIn}">`)}${f('Jenis kelamin', `<select id="mf-jk" class="${mtIn}"><option value="">-</option><option>L</option><option>P</option></select>`)}${f('Tempat lahir', `<input id="mf-tmp" class="${mtIn}">`)}${f('Tanggal lahir', `<input id="mf-tgl-lahir" type="date" class="${mtIn}">`)}${f('Tanggal masuk *', `<input id="mf-tgl" type="date" value="${today}" class="${mtIn}">`)}${f('Rombel tujuan *', rom)}${f('Sekolah asal', `<input id="mf-sekolah" class="${mtIn}">`)}${f('Nomor surat pindah', `<input id="mf-surat" class="${mtIn}">`)}`
        : jenis === 'keluar' ? `${f('Siswa *', `<input id="mf-siswa" list="mt-dl" placeholder="Ketik nama siswa..." class="${mtIn}" autocomplete="off">${dl}`, 'sm:col-span-2')}${f('Status *', `<select id="mf-status" class="${mtIn}"><option>Pindah</option><option>Keluar</option><option>Meninggal</option></select>`)}${f('Tanggal *', `<input id="mf-tgl" type="date" value="${today}" class="${mtIn}">`)}${f('Sekolah tujuan', `<input id="mf-sekolah" class="${mtIn}">`)}${f('Nomor surat', `<input id="mf-surat" class="${mtIn}">`)}${f('Alasan', `<input id="mf-alasan" class="${mtIn}">`, 'sm:col-span-2')}`
        : `${f('Siswa *', `<input id="mf-siswa" list="mt-dl" placeholder="Ketik nama siswa..." class="${mtIn}" autocomplete="off">${dl}`, 'sm:col-span-2')}${f('Rombel baru *', rom)}${f('Tanggal *', `<input id="mf-tgl" type="date" value="${today}" class="${mtIn}">`)}`;
    document.getElementById('mt-form').innerHTML = `<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3"><h3 class="font-extrabold text-slate-900">${{ masuk: 'Siswa masuk (baru / pindahan)', keluar: 'Siswa keluar', pindah: 'Pindah kelas' }[jenis]}</h3><div class="grid sm:grid-cols-2 gap-3">${body}</div><div class="flex gap-2"><button id="mf-simpan" onclick="mtSimpan('${jenis}')" class="${mtBtn}">Simpan</button><button onclick="document.getElementById('mt-form').innerHTML=''" class="${mtOut}">Batal</button></div></div>`;
};
window.mtSimpan = async function(jenis) {
    const v = id => (document.getElementById(id) || {}).value ? document.getElementById(id).value.trim() : '', btn = document.getElementById('mf-simpan'); let rpc, args, ok;
    if (jenis === 'masuk') {
        if (!v('mf-nama') || !v('mf-rombel') || !v('mf-tgl')) return alert('Nama, tanggal masuk, dan rombel tujuan wajib diisi.'); if (!/^\d{10}$/.test(v('mf-nisn'))) return alert('NISN harus 10 digit.');
        rpc = 'mutasi_masuk'; args = { p: { nama: v('mf-nama'), nisn: v('mf-nisn'), nipd: v('mf-nipd'), jk: v('mf-jk'), tempat_lahir: v('mf-tmp'), tanggal_lahir: v('mf-tgl-lahir'), tanggal: v('mf-tgl'), rombel: v('mf-rombel'), sekolah_asal: v('mf-sekolah'), nomor_surat: v('mf-surat') } }; ok = 'Siswa baru ditambahkan.';
    } else {
        const s = mtCari(v('mf-siswa')); if (!s) return alert('Pilih siswa dari daftar.'); if (!v('mf-tgl')) return alert('Tanggal wajib diisi.');
        if (jenis === 'keluar') { if (!confirm(`Catat ${s.nama_lengkap_siswa} sebagai "${v('mf-status')}"?\n\nStatusnya berubah dan tidak muncul lagi di daftar aktif.`)) return; rpc = 'mutasi_keluar'; args = { p_siswa: s.id, p_status: v('mf-status'), p_tanggal: v('mf-tgl'), p_sekolah: v('mf-sekolah'), p_alasan: v('mf-alasan'), p_surat: v('mf-surat') }; ok = 'Mutasi keluar tercatat.'; }
        else { if (!v('mf-rombel')) return alert('Pilih rombel baru.'); rpc = 'mutasi_pindah_kelas'; args = { p_siswa: s.id, p_rombel: v('mf-rombel'), p_tanggal: v('mf-tgl') }; ok = 'Siswa dipindahkan ke ' + v('mf-rombel') + '.'; }
    }
    btn.disabled = true; const { error } = await db.rpc(rpc, args); btn.disabled = false;
    if (error) return alert('Gagal: ' + error.message); alert(ok); await loadSiswa(); initMutasi();
};

// ---------- kenaikan kelas (admin) ----------
function mtNaik(nama) { const t = parseInt((String(nama).match(/[1-6]/) || [''])[0], 10); return t ? (t === 6 ? 'LULUS' : String(nama).replace(/[1-6]/, String(t + 1))) : ''; }
function mtKenaikan() {
    if (!mt.ta) { document.getElementById('mt-isi').innerHTML = '<div class="bg-white rounded-2xl border border-slate-200 p-8 text-sm text-amber-700">Belum ada tahun ajaran aktif. Atur dulu di menu Rombel.</div>'; return; }
    if (!mt.kn) { const m = String(mt.ta.nama_ta).match(/(\d{4})\D+(\d{4})/); mt.kn = { tujuan: m ? (+m[1] + 1) + '/' + (+m[2] + 1) : '', aktif: true, lulus: m ? m[2] : '' }; }
    const grp = {}; mtAktif().forEach(s => { grp[s.rombel_saat_ini] = (grp[s.rombel_saat_ini] || 0) + 1; });
    mt.kn.rows = Object.keys(grp).sort(mtNat).map(r => ({ dari: r, n: grp[r], ke: (mt.kn.ke && mt.kn.ke[r] !== undefined) ? mt.kn.ke[r] : mtNaik(r) }));
    const last = mt.batch.find(b => !b.dibatalkan), taN = id => (mt.tas.find(t => t.id === id) || {}).nama_ta || id;
    document.getElementById('mt-isi').innerHTML = `<div class="space-y-4"><div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4"><div><h3 class="font-extrabold text-slate-900">Kenaikan kelas massal</h3><p class="text-xs text-slate-500">Seluruh siswa AKTIF dipindahkan sekaligus. Siswa dengan status Pindah, Keluar, atau Lulus tidak ikut. Seluruh proses bisa dibatalkan (kenaikan terakhir).</p></div>
        <div class="grid sm:grid-cols-3 gap-3"><label class="block"><span class="block text-xs font-bold text-slate-600 mb-1">Tahun ajaran tujuan</span><input id="kn-tujuan" value="${escHtml(mt.kn.tujuan)}" oninput="mt.kn.tujuan=this.value" class="${mtIn}"></label><label class="block"><span class="block text-xs font-bold text-slate-600 mb-1">Tahun lulus (kelas 6)</span><input id="kn-lulus" value="${escHtml(mt.kn.lulus)}" oninput="mt.kn.lulus=this.value" class="${mtIn}"></label><label class="flex items-end gap-2 text-sm pb-2"><input type="checkbox" id="kn-aktif" ${mt.kn.aktif ? 'checked' : ''} onchange="mt.kn.aktif=this.checked"> Jadikan tahun ajaran aktif</label></div>
        <div class="overflow-x-auto border border-slate-200 rounded-xl"><table class="w-full text-left text-sm"><thead class="bg-slate-50 text-xs text-slate-500 border-b border-slate-200"><tr><th class="px-3 py-2">Rombel asal</th><th class="px-3 py-2">Siswa aktif</th><th class="px-3 py-2">Menjadi rombel (tulis LULUS untuk kelas 6, kosong = jangan proses)</th></tr></thead><tbody>${mt.kn.rows.map((r, i) => `<tr class="border-t border-slate-100"><td class="px-3 py-2 font-bold text-blue-900">${escHtml(r.dari)}</td><td class="px-3 py-2">${r.n}</td><td class="px-3 py-2"><input value="${escHtml(r.ke)}" oninput="mtKe(${i}, this.value)" class="${mtIn}" aria-label="Tujuan ${escHtml(r.dari)}"></td></tr>`).join('')}</tbody></table></div>
        <div><span class="block text-xs font-bold text-slate-600 mb-1">Tinggal kelas (tetap di tingkat yang sama)</span><div class="flex gap-2"><input id="kn-cari" list="mt-dl" placeholder="Ketik nama siswa..." class="${mtIn}" autocomplete="off"><button onclick="mtTambahTinggal()" class="${mtOut}">Tambah</button></div><datalist id="mt-dl">${mtAktif().map(s => `<option value="${escHtml(mtLabel(s))}"></option>`).join('')}</datalist><div id="kn-tinggal" class="mt-2 flex flex-wrap gap-2"></div></div>
        <div id="kn-preview" class="rounded-xl bg-blue-50 border border-blue-100 px-4 py-3 text-sm text-blue-900"></div><button onclick="mtJalankan()" class="${mtBtn}">Jalankan kenaikan kelas</button></div>
        <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5"><h3 class="font-extrabold text-slate-900 mb-2">Riwayat kenaikan kelas</h3>${mt.batch.length ? mt.batch.map(b => `<div class="flex flex-wrap items-center justify-between gap-2 py-2 border-t border-slate-100 text-sm"><div><b>${escHtml(taN(b.ta_asal))} → ${escHtml(taN(b.ta_tujuan))}</b> <span class="text-xs text-slate-500">${escHtml(new Date(b.waktu).toLocaleString('id-ID'))}</span><div class="text-xs text-slate-500">${b.ringkasan ? `naik ${b.ringkasan.naik}, tinggal ${b.ringkasan.tinggal}, lulus ${b.ringkasan.lulus}` : ''}${b.dibatalkan ? ' &bull; <span class="text-rose-600 font-bold">dibatalkan</span>' : ''}</div></div>${last && last.id === b.id ? `<button onclick="mtBatalkan(${b.id})" class="text-xs font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 px-3 py-1.5 rounded-lg">Batalkan kenaikan ini</button>` : ''}</div>`).join('') : '<p class="text-sm text-slate-400">Belum ada.</p>'}</div></div>`;
    mtPreview();
}
window.mtKe = function(i, v) { mt.kn.rows[i].ke = v; mt.kn.ke = mt.kn.ke || {}; mt.kn.ke[mt.kn.rows[i].dari] = v; mtPreview(); };
window.mtTambahTinggal = function() { const el = document.getElementById('kn-cari'), s = mtCari(el.value); if (!s) return alert('Pilih siswa dari daftar.'); if (!mt.tinggal.some(x => x.id === s.id)) mt.tinggal.push({ id: s.id, label: mtLabel(s) }); el.value = ''; mtPreview(); };
window.mtHapusTinggal = function(id) { mt.tinggal = mt.tinggal.filter(x => x.id !== id); mtPreview(); };
function mtHitung() {
    let naik = 0, tinggal = 0, lulus = 0; const baru = new Set(), tg = new Set(mt.tinggal.map(x => x.id)), skip = [];
    mt.kn.rows.forEach(r => { const ke = String(r.ke || '').trim(); if (!ke) { skip.push(r.dari); return; }
        const t = mtAktif().filter(s => s.rombel_saat_ini === r.dari && tg.has(s.id)).length, sisa = r.n - t; tinggal += t; if (t) baru.add(r.dari);
        if (ke.toUpperCase() === 'LULUS') lulus += sisa; else { naik += sisa; baru.add(ke); } });
    return { naik, tinggal, lulus, baru: [...baru], skip };
}
function mtPreview() {
    const c = mtHitung(); document.getElementById('kn-preview').innerHTML = `Naik kelas: <b>${c.naik}</b> &bull; Tinggal kelas: <b>${c.tinggal}</b> &bull; Lulus: <b>${c.lulus}</b> &bull; Rombel di tahun ajaran baru: <b>${c.baru.length}</b> (${escHtml(c.baru.sort(mtNat).join(', ') || '-')})${c.skip.length ? `<div class="text-amber-700 text-xs mt-1">Tidak diproses: ${escHtml(c.skip.join(', '))}</div>` : ''}`;
    document.getElementById('kn-tinggal').innerHTML = mt.tinggal.map(x => `<span class="inline-flex items-center gap-1 bg-amber-50 text-amber-800 text-xs font-bold rounded-lg px-2 py-1">${escHtml(x.label)} <button onclick="mtHapusTinggal(${x.id})" aria-label="Hapus">&times;</button></span>`).join('');
}
window.mtJalankan = async function() {
    const c = mtHitung(); if (!mt.kn.tujuan.trim()) return alert('Isi tahun ajaran tujuan.'); if (c.naik + c.tinggal + c.lulus === 0) return alert('Tidak ada siswa yang diproses.');
    if (mt.kn.rows.some(r => String(r.ke || '').trim() && String(r.ke).trim().toUpperCase() !== 'LULUS' && String(r.ke).trim() === r.dari)) return alert('Ada rombel yang tujuannya sama dengan asal. Ubah, atau isi nama siswa tinggal kelas di bagian bawah.');
    if ((prompt(`Kenaikan kelas ke ${mt.kn.tujuan}:\nnaik ${c.naik}, tinggal ${c.tinggal}, lulus ${c.lulus}.\n\nKetik NAIK untuk melanjutkan.`) || '').trim() !== 'NAIK') return;
    const pem = mt.kn.rows.filter(r => String(r.ke || '').trim()).map(r => ({ dari: r.dari, ke: String(r.ke).trim().toUpperCase() === 'LULUS' ? null : String(r.ke).trim() }));
    const { data, error } = await db.rpc('kenaikan_jalankan', { p_ta_asal: mt.ta.id, p_ta_tujuan: mt.kn.tujuan.trim(), p_aktifkan: !!mt.kn.aktif, p_pemetaan: pem, p_tinggal: mt.tinggal.map(x => x.id), p_tahun_lulus: mt.kn.lulus.trim() });
    if (error) return alert('Gagal: ' + error.message); alert('Kenaikan kelas selesai. Periksa daftar siswa dan menu Rombel.'); mt.tinggal = []; mt.kn = null; await loadSiswa(); await initMutasi(); mt.tab = 'kenaikan'; mtRender();
};
window.mtBatalkan = async function(id) {
    if (!confirm('Batalkan kenaikan kelas ini?\n\nSemua siswa dikembalikan ke rombel dan status sebelumnya, serta tahun ajaran/rombel yang dibuat ikut dihapus.')) return;
    const { error } = await db.rpc('kenaikan_batalkan', { p_batch: id }); if (error) return alert('Gagal membatalkan: ' + error.message);
    alert('Kenaikan kelas dibatalkan.'); await loadSiswa(); await initMutasi(); mt.tab = 'kenaikan'; mtRender();
};
