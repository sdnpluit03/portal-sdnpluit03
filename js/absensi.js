// ==========================================
// ABSENSI SISWA
// ==========================================
const AB = { H: ['Hadir', 'has-[:checked]:bg-emerald-600'], S: ['Sakit', 'has-[:checked]:bg-amber-500'], I: ['Izin', 'has-[:checked]:bg-sky-600'], A: ['Alfa', 'has-[:checked]:bg-rose-600'] };
const abS = { rombel: '', ym: '', date: '', view: 'input', libur: {}, rec: {}, sis: [] };
const abISO = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const abCanInput = () => currentRole === 'admin' || currentRole === 'guru';
const abCanLibur = () => currentRole === 'admin' || currentRole === 'tendik';
const abDow = iso => new Date(iso + 'T00:00:00').getDay();
const abWhy = iso => (abDow(iso) === 0 || abDow(iso) === 6) ? 'Akhir pekan' : (abS.libur[iso] || '');
const abInp = 'w-full px-3 py-2 rounded-xl border border-slate-300 text-sm';

window.openAbsensi = function() {
    ['siswa', 'rombel', 'pegawai', 'users', 'profil-pegawai', 'nilai', 'kunjungan', 'csv', 'riwayat', 'surat', 'mutasi', 'dashboard'].forEach(k => { const s = document.getElementById('section-' + k); if (s) s.classList.add('hidden'); });
    document.getElementById('section-absensi').classList.remove('hidden');
    initAbsensi();
    window.scrollTo({ top: 0, behavior: 'smooth' });
};
window.closeAbsensi = function() { navTo('profil'); };

window.initAbsensi = function() {
    const names = [...new Set(allSiswa.filter(s => (s.status_siswa || 'Aktif') === 'Aktif').map(s => s.rombel_saat_ini).filter(Boolean))].sort();
    document.getElementById('ab-rombel').innerHTML = names.map(r => `<option value="${escHtml(r)}">${escHtml(r)}</option>`).join('') || '<option value="">Belum ada rombel</option>';
    if (!abS.date) abS.date = abISO(new Date());
    abS.ym = abS.date.slice(0, 7);
    if (window.__absenRombel) { const o = document.getElementById('ab-rombel'); if ([...o.options].some(x => x.value === window.__absenRombel)) o.value = window.__absenRombel; window.__absenRombel = null; }
    document.getElementById('ab-back').classList.toggle('hidden', currentRole === 'admin');
    abS.warn = {}; db.rpc('dashboard_data').then(r => { (r.data && r.data.peringatan || []).forEach(p => { abS.warn[p.siswa_id] = p; }); if (abS.view === 'input') abPanelInput(); });
    abS.view = abCanInput() ? 'input' : 'rekap';
    abLoadMonth();
};

window.abLoadMonth = async function() {
    abS.rombel = document.getElementById('ab-rombel').value;
    const [y, m] = abS.ym.split('-').map(Number);
    const first = `${abS.ym}-01`, last = abISO(new Date(y, m, 0));
    abS.sis = allSiswa.filter(s => s.rombel_saat_ini === abS.rombel && (s.status_siswa || 'Aktif') === 'Aktif')
        .sort((a, b) => (a.nama_lengkap_siswa || '').localeCompare(b.nama_lengkap_siswa || ''));
    document.getElementById('ab-month-label').textContent = new Date(y, m - 1, 1).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    const [lb, ab] = await Promise.all([
        db.from('kalender_libur').select('tanggal,keterangan').gte('tanggal', first).lte('tanggal', last),
        abS.sis.length ? db.from('absensi_siswa').select('siswa_id,tanggal,status').in('siswa_id', abS.sis.map(s => s.id)).gte('tanggal', first).lte('tanggal', last).range(0, 4999) : Promise.resolve({ data: [] })
    ]);
    if (lb.error || ab.error) alert('Gagal memuat ' + (lb.error ? 'kalender libur' : 'absensi') + ': ' + (lb.error || ab.error).message + '\n\nPastikan absensi_setup.sql sudah dijalankan di Supabase.');
    abS.libur = {}; (lb.data || []).forEach(r => { abS.libur[r.tanggal] = r.keterangan; });
    abS.rec = {}; (ab.data || []).forEach(r => { (abS.rec[r.tanggal] = abS.rec[r.tanggal] || {})[r.siswa_id] = r.status; });
    if (abS.date.slice(0, 7) !== abS.ym) abS.date = first;
    abRender();
};
window.abMonth = function(d) { const [y, m] = abS.ym.split('-').map(Number); abS.ym = abISO(new Date(y, m - 1 + d, 1)).slice(0, 7); abLoadMonth(); };
window.abView = function(v) { abS.view = v; abRender(); };
window.abPick = function(iso) { abS.date = iso; abRender(); };

function abRender() {
    const v = abS.view, perm = { input: abCanInput(), rekap: true, semester: true, libur: abCanLibur() };
    ['input', 'rekap', 'semester', 'libur'].forEach(k => {
        const el = document.getElementById('ab-tab-' + k);
        el.className = 'px-3.5 py-2 rounded-xl text-xs font-bold transition ' + (k === v ? 'bg-blue-700 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100');
        el.classList.toggle('hidden', !perm[k]);
    });
    const [y, m] = abS.ym.split('-').map(Number), today = abISO(new Date());
    const lead = (new Date(y, m - 1, 1).getDay() + 6) % 7, days = new Date(y, m, 0).getDate();
    let h = '<div class="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-slate-400 mb-1">' + ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(d => `<div>${d}</div>`).join('') + '</div><div class="grid grid-cols-7 gap-1">' + '<div></div>'.repeat(lead);
    for (let d = 1; d <= days; d++) {
        const iso = `${abS.ym}-${String(d).padStart(2, '0')}`, why = abWhy(iso);
        const done = abS.rec[iso] && Object.keys(abS.rec[iso]).length;
        const base = why ? (abS.libur[iso] ? 'bg-red-50 text-red-700' : 'bg-slate-100 text-slate-400') : 'bg-white text-slate-800 hover:bg-blue-50 border border-slate-200';
        h += `<button type="button" onclick="abPick('${iso}')" title="${escHtml(why)}" class="relative aspect-square rounded-lg text-sm font-bold ${base} ${iso === abS.date ? 'ring-2 ring-amber-400' : ''} ${iso === today ? 'underline decoration-2 decoration-blue-600' : ''}">${d}${done ? '<span class="absolute bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-emerald-500"></span>' : ''}</button>`;
    }
    document.getElementById('ab-cal').innerHTML = h + '</div>';
    const lib = Object.entries(abS.libur).sort().map(([k, x]) => `<div><b class="text-red-700">${+k.slice(8)}</b> ${escHtml(x)}</div>`).join('');
    document.getElementById('ab-legend').innerHTML = (lib || 'Tidak ada hari libur terdaftar bulan ini.') + '<div class="pt-1">Titik hijau = sudah diabsen.</div>';
    document.getElementById('ab-calwrap').classList.toggle('hidden', v === 'rekap' || v === 'semester');
    const panel = document.getElementById('ab-panel');
    panel.classList.toggle('lg:col-span-5', v === 'rekap' || v === 'semester'); panel.classList.toggle('lg:col-span-3', v !== 'rekap' && v !== 'semester');
    if (v === 'input') abPanelInput(); else if (v === 'rekap') abPanelRekap(); else if (v === 'semester') abPanelSemester(); else abPanelLibur();
}

function abPanelInput() {
    const iso = abS.date, why = abWhy(iso), rec = abS.rec[iso] || {};
    const label = new Date(iso + 'T00:00:00').toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    let h = `<div class="p-4 border-b border-slate-200"><h3 class="font-extrabold text-slate-900">${label}</h3><p class="text-xs text-slate-500">Kelas ${escHtml(abS.rombel)} &bull; ${abS.sis.length} siswa</p></div>`;
    if (why) h += `<div class="p-10 text-center text-sm font-semibold text-red-600">Bukan hari sekolah: ${escHtml(why)}.</div>`;
    else if (!abS.sis.length) h += '<div class="p-10 text-center text-sm text-slate-400">Belum ada siswa aktif di kelas ini.</div>';
    else {
        h += abS.sis.map(s => {
            const cur = rec[s.id] || 'H';
            return `<div class="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-slate-100"><div class="min-w-0"><div class="text-sm font-bold text-slate-900 truncate">${escHtml(s.nama_lengkap_siswa)}</div>${rec[s.id] ? '' : '<div class="text-[11px] text-amber-600">Belum diabsen</div>'}${abS.warn && abS.warn[s.id] ? `<div class="text-[11px] font-bold text-rose-600">Alfa beruntun ${abS.warn[s.id].beruntun}x (30 hari terakhir: ${abS.warn[s.id].alfa30}x)</div>` : ''}</div><div class="flex gap-1 shrink-0">${Object.entries(AB).map(([k, [l, c]]) => `<label class="cursor-pointer px-2.5 py-1.5 rounded-lg text-xs font-bold bg-slate-100 text-slate-600 ${c} has-[:checked]:text-white has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-amber-400"><input type="radio" class="sr-only" name="ab-${s.id}" value="${k}" ${cur === k ? 'checked' : ''}>${l}</label>`).join('')}</div></div>`;
        }).join('') + `<div class="p-4 bg-slate-50 flex justify-end gap-2"><button type="button" onclick="abAllH()" class="bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-sm font-bold px-4 py-2.5 rounded-xl transition">Hadir semua</button><button type="button" id="ab-save" onclick="abSave()" class="bg-blue-700 hover:bg-blue-800 text-white text-sm font-bold px-5 py-2.5 rounded-xl transition">Simpan absensi</button></div>`;
    }
    document.getElementById('ab-panel').innerHTML = h;
}
window.abAllH = function() { document.querySelectorAll('#ab-panel input[value="H"]').forEach(r => { r.checked = true; }); };
window.abSave = async function() {
    if (!abCanInput() || abWhy(abS.date)) return;
    const rows = abS.sis.map(s => ({ siswa_id: s.id, tanggal: abS.date, status: (document.querySelector(`input[name="ab-${s.id}"]:checked`) || {}).value || 'H' }));
    const btn = document.getElementById('ab-save'); btn.disabled = true; btn.textContent = 'Menyimpan...';
    const { data, error } = await db.from('absensi_siswa').upsert(rows, { onConflict: 'siswa_id,tanggal' }).select('id');
    btn.disabled = false; btn.textContent = 'Simpan absensi';
    if (error) return alert('Gagal menyimpan: ' + error.message);
    if (!data || data.length !== rows.length) return alert('Absensi tidak tersimpan penuh (cek izin RLS).');
    await abLoadMonth();
};

function abPanelRekap() {
    const [y, m] = abS.ym.split('-').map(Number), today = abISO(new Date()), eff = [];
    for (let d = 1; d <= new Date(y, m, 0).getDate(); d++) { const iso = `${abS.ym}-${String(d).padStart(2, '0')}`; if (iso <= today && !abWhy(iso)) eff.push(iso); }
    const tot = { H: 0, S: 0, I: 0, A: 0, B: 0 };
    const rows = abS.sis.map((s, i) => {
        const c = { H: 0, S: 0, I: 0, A: 0 }; let rc = 0;
        eff.forEach(d => { const st = (abS.rec[d] || {})[s.id]; if (st) { c[st]++; rc++; } });
        const bl = eff.length - rc, pct = eff.length ? Math.round(c.H / eff.length * 100) : 0;
        Object.keys(c).forEach(k => { tot[k] += c[k]; }); tot.B += bl;
        return `<tr class="border-b border-slate-100"><td class="px-3 py-2 text-slate-400">${i + 1}</td><td class="px-3 py-2 font-bold text-slate-900">${escHtml(s.nama_lengkap_siswa)}</td><td class="px-3 py-2 text-center">${c.H}</td><td class="px-3 py-2 text-center">${c.S}</td><td class="px-3 py-2 text-center">${c.I}</td><td class="px-3 py-2 text-center ${c.A ? 'text-rose-600 font-bold' : ''}">${c.A}</td><td class="px-3 py-2 text-center text-amber-600">${bl}</td><td class="px-3 py-2 text-center font-bold ${pct < 80 ? 'text-rose-600' : 'text-emerald-700'}">${pct}%</td></tr>`;
    }).join('') || '<tr><td colspan="8" class="p-10 text-center text-slate-400">Belum ada siswa aktif di kelas ini.</td></tr>';
    document.getElementById('ab-panel').innerHTML = `<div class="p-4 border-b border-slate-200 relative"><button type="button" onclick="abPrint()" class="absolute right-4 top-4 bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold px-4 py-2 rounded-xl transition">Cetak rekap</button><h3 class="font-extrabold text-slate-900">Rekap kelas ${escHtml(abS.rombel)}</h3><p class="text-xs text-slate-500">Hari efektif sampai hari ini: <b>${eff.length}</b> hari (tanpa akhir pekan dan hari libur). Kolom Belum = hari efektif yang belum diabsen.</p></div><div class="overflow-x-auto"><table class="w-full text-left text-sm"><thead class="bg-slate-50 text-slate-500 text-xs border-b border-slate-200"><tr><th class="px-3 py-2">No</th><th class="px-3 py-2">Nama</th><th class="px-3 py-2 text-center">Hadir</th><th class="px-3 py-2 text-center">Sakit</th><th class="px-3 py-2 text-center">Izin</th><th class="px-3 py-2 text-center">Alfa</th><th class="px-3 py-2 text-center">Belum</th><th class="px-3 py-2 text-center">% Hadir</th></tr></thead><tbody>${rows}</tbody><tfoot class="bg-slate-50 font-bold text-xs"><tr><td></td><td class="px-3 py-2">Total kelas</td><td class="px-3 py-2 text-center">${tot.H}</td><td class="px-3 py-2 text-center">${tot.S}</td><td class="px-3 py-2 text-center">${tot.I}</td><td class="px-3 py-2 text-center">${tot.A}</td><td class="px-3 py-2 text-center">${tot.B}</td><td></td></tr></tfoot></table></div>`;
}

function abPanelLibur() {
    const list = Object.entries(abS.libur).sort().map(([k, x]) => `<div class="flex items-center justify-between gap-2 py-1.5 border-b border-slate-100 text-sm"><span><b>${k.slice(8)}</b> ${escHtml(x)}</span><button onclick="abDelLibur('${k}')" class="text-xs font-bold text-red-600 hover:bg-red-50 px-2 py-1 rounded-lg">Hapus</button></div>`).join('') || '<p class="text-sm text-slate-400">Belum ada hari libur di bulan ini.</p>';
    document.getElementById('ab-panel').innerHTML = `<div class="p-4 space-y-4 text-sm">
        <div><h3 class="font-extrabold text-slate-900">Tambah hari libur</h3><p class="text-xs text-slate-500">Libur nasional dan cuti bersama mengikuti SKB 3 Menteri, libur sekolah mengikuti kalender pendidikan. Sabtu dan Minggu sudah otomatis libur.</p></div>
        <div class="grid grid-cols-2 gap-2">
            <input id="lb-from" type="date" value="${abS.date}" class="${abInp}" aria-label="Mulai">
            <input id="lb-to" type="date" class="${abInp}" aria-label="Sampai (opsional)">
            <input id="lb-ket" placeholder="Keterangan, mis. Libur semester" class="col-span-2 ${abInp}">
            <select id="lb-jenis" class="${abInp} bg-white"><option value="sekolah">Libur sekolah</option><option value="nasional">Nasional / cuti bersama</option></select>
            <button onclick="abAddLibur()" class="bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-xl px-4 py-2 transition">Simpan libur</button>
        </div>
        <details class="rounded-xl border border-slate-200 p-3"><summary class="font-bold text-xs cursor-pointer">Tempel banyak tanggal sekaligus</summary>
            <textarea id="lb-paste" rows="5" placeholder="2026-12-24 Cuti bersama Natal&#10;2026-12-25 Hari Raya Natal" class="${abInp} mt-2"></textarea>
            <button onclick="abPasteLibur()" class="mt-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-lg px-4 py-2">Impor sebagai libur nasional</button></details>
        <div><h4 class="font-extrabold text-xs text-slate-500 mb-1">Libur bulan ini</h4>${list}</div></div>`;
}
async function abSaveLibur(rows) {
    if (!rows.length) return alert('Tidak ada tanggal yang valid.');
    const { data, error } = await db.from('kalender_libur').upsert(rows, { onConflict: 'tanggal' }).select('tanggal');
    if (error) return alert('Gagal menyimpan libur: ' + error.message);
    if (!data || data.length !== rows.length) return alert('Libur tidak tersimpan penuh (cek izin RLS).');
    await abLoadMonth();
}
window.abAddLibur = function() {
    const from = document.getElementById('lb-from').value, to = document.getElementById('lb-to').value || from;
    const ket = document.getElementById('lb-ket').value.trim(), jenis = document.getElementById('lb-jenis').value;
    if (!from || !ket) return alert('Isi tanggal dan keterangan libur.');
    const rows = [];
    for (let d = new Date(from + 'T00:00:00'), e = new Date(to + 'T00:00:00'); d <= e && rows.length < 400; d.setDate(d.getDate() + 1)) {
        if (d.getDay() !== 0 && d.getDay() !== 6) rows.push({ tanggal: abISO(d), keterangan: ket, jenis });
    }
    abSaveLibur(rows);
};
window.abPasteLibur = function() {
    const rows = [];
    document.getElementById('lb-paste').value.split('\n').forEach(l => {
        const mt = l.trim().match(/^(\d{4}-\d{2}-\d{2})\s*[-:]?\s*(.+)$/);
        if (mt) rows.push({ tanggal: mt[1], keterangan: mt[2].trim(), jenis: 'nasional' });
    });
    abSaveLibur(rows);
};
window.abDelLibur = async function(iso) {
    if (!confirm('Hapus hari libur tanggal ' + iso + '?')) return;
    const { data, error } = await db.from('kalender_libur').delete().eq('tanggal', iso).select('tanggal');
    if (error) return alert('Gagal menghapus: ' + error.message);
    if (!data || !data.length) return alert('Tidak terhapus (cek izin RLS).');
    await abLoadMonth();
};

// ---------- rekap semester / periode + rekap seluruh sekolah ----------
abS.per = null;
function abPeriode(jenis, ta) {
    const m = String(ta || '').match(/(\d{4})\D+(\d{4})/), now = new Date(), y = now.getFullYear();
    const y1 = m ? +m[1] : (now.getMonth() >= 6 ? y : y - 1), y2 = m ? +m[2] : y1 + 1;
    if (jenis === 'ganjil') return [`${y1}-07-01`, `${y1}-12-31`]; if (jenis === 'genap') return [`${y2}-01-01`, `${y2}-06-30`];
    return [`${abS.ym}-01`, abISO(new Date(+abS.ym.slice(0, 4), +abS.ym.slice(5), 0))];
}
window.abPeriodeSet = async function(jenis) {
    if (abS.taNama === undefined) { const { data } = await db.from('tahun_ajaran').select('nama_ta').eq('is_aktif', true).limit(1); abS.taNama = data && data[0] ? data[0].nama_ta : ''; }
    const [d1, d2] = abPeriode(jenis, abS.taNama); abS.per = { dari: d1, sampai: d2, jenis }; abPanelSemester();
};
async function abPanelSemester() {
    const panel = document.getElementById('ab-panel'); if (!abS.per) { await abPeriodeSet(new Date().getMonth() >= 6 ? 'ganjil' : 'genap'); return; }
    const p = abS.per, btn = (k, l) => `<button onclick="abPeriodeSet('${k}')" class="px-3 py-1.5 rounded-lg text-xs font-bold ${p.jenis === k ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">${l}</button>`;
    panel.innerHTML = `<div class="p-4 border-b border-slate-200 space-y-3"><div class="flex flex-wrap items-center gap-2">${btn('ganjil', 'Semester ganjil')}${btn('genap', 'Semester genap')}${btn('bulan', 'Bulan terpilih')}<span class="text-xs text-slate-400">atau</span><input id="sm-dari" type="date" value="${p.dari}" class="px-2 py-1.5 rounded-lg border border-slate-300 text-xs"><input id="sm-sampai" type="date" value="${p.sampai}" class="px-2 py-1.5 rounded-lg border border-slate-300 text-xs"><button onclick="abPeriodeKustom()" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-white border border-slate-300">Terapkan</button></div>
        <div class="flex flex-wrap gap-2"><button onclick="abSemMode('kelas')" id="sm-m-kelas" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-50 text-blue-700">Per siswa (kelas ${escHtml(abS.rombel)})</button><button onclick="abSemMode('sekolah')" id="sm-m-sekolah" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-100 text-slate-600">Per rombel (seluruh sekolah)</button><button onclick="abSemCetak()" class="ml-auto px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-700 text-white">Cetak</button></div></div><div id="sm-isi" class="overflow-x-auto"><p class="p-6 text-sm text-slate-400">Memuat...</p></div>`;
    abSemMode(abS.semMode || 'kelas');
}
window.abPeriodeKustom = function() { const d = document.getElementById('sm-dari').value, s = document.getElementById('sm-sampai').value; if (!d || !s || s < d) return alert('Rentang tanggal tidak valid.'); abS.per = { dari: d, sampai: s, jenis: 'kustom' }; abPanelSemester(); };
window.abSemMode = async function(mode) {
    abS.semMode = mode; const p = abS.per, isi = document.getElementById('sm-isi'); if (!isi) return;
    ['kelas', 'sekolah'].forEach(k => { const b = document.getElementById('sm-m-' + k); if (b) b.className = 'px-3 py-1.5 rounded-lg text-xs font-bold ' + (k === mode ? 'bg-blue-50 text-blue-700' : 'bg-slate-100 text-slate-600'); });
    isi.innerHTML = '<p class="p-6 text-sm text-slate-400">Memuat...</p>';
    const { data, error } = mode === 'kelas' ? await db.rpc('rekap_absensi', { p_rombel: abS.rombel, p_dari: p.dari, p_sampai: p.sampai }) : await db.rpc('rekap_absensi_sekolah', { p_dari: p.dari, p_sampai: p.sampai });
    if (error || !data) { isi.innerHTML = `<p class="p-6 text-sm text-red-600">Gagal memuat: ${escHtml(error ? error.message : 'tidak ada data')}<br>Pastikan r6_dashboard.sql sudah dijalankan.</p>`; return; }
    abS.semData = data; const ef = data.efektif || 0, pct = (h, n) => n > 0 ? Math.round(h / n * 100) : 0, warna = x => x < 80 ? 'text-rose-600' : 'text-emerald-700';
    const info = `<p class="px-4 pt-3 text-xs text-slate-500">${escHtml(kjTgl(p.dari))} s.d. ${escHtml(kjTgl(p.sampai))} &bull; hari efektif sampai hari ini: <b>${ef}</b> (Senin-Jumat, tanpa hari libur)</p>`;
    if (mode === 'kelas') isi.innerHTML = info + `<table class="w-full text-left text-sm mt-2"><thead class="bg-slate-50 text-xs text-slate-500 border-y border-slate-200"><tr><th class="px-3 py-2">No</th><th class="px-3 py-2">Nama</th><th class="px-3 py-2 text-center">H</th><th class="px-3 py-2 text-center">S</th><th class="px-3 py-2 text-center">I</th><th class="px-3 py-2 text-center">A</th><th class="px-3 py-2 text-center">Belum</th><th class="px-3 py-2 text-center">% Hadir</th></tr></thead><tbody>${(data.baris || []).map((r, i) => { const bl = Math.max(0, ef - r.h - r.s - r.i - r.a), pc = pct(r.h, ef); return `<tr class="border-t border-slate-100"><td class="px-3 py-2 text-slate-400">${i + 1}</td><td class="px-3 py-2 font-bold text-slate-900">${escHtml(r.nama)}</td><td class="px-3 py-2 text-center">${r.h}</td><td class="px-3 py-2 text-center">${r.s}</td><td class="px-3 py-2 text-center">${r.i}</td><td class="px-3 py-2 text-center ${r.a ? 'text-rose-600 font-bold' : ''}">${r.a}</td><td class="px-3 py-2 text-center text-amber-600">${bl}</td><td class="px-3 py-2 text-center font-bold ${warna(pc)}">${pc}%</td></tr>`; }).join('') || '<tr><td colspan="8" class="p-8 text-center text-slate-400">Tidak ada siswa.</td></tr>'}</tbody></table>`;
    else isi.innerHTML = info + `<table class="w-full text-left text-sm mt-2"><thead class="bg-slate-50 text-xs text-slate-500 border-y border-slate-200"><tr><th class="px-3 py-2">Rombel</th><th class="px-3 py-2 text-center">Siswa</th><th class="px-3 py-2 text-center">H</th><th class="px-3 py-2 text-center">S</th><th class="px-3 py-2 text-center">I</th><th class="px-3 py-2 text-center">A</th><th class="px-3 py-2 text-center">% Hadir</th></tr></thead><tbody>${(data.baris || []).map(r => { const pc = pct(r.h, ef * r.siswa); return `<tr class="border-t border-slate-100"><td class="px-3 py-2 font-bold text-blue-900">${escHtml(r.rombel)}</td><td class="px-3 py-2 text-center">${r.siswa}</td><td class="px-3 py-2 text-center">${r.h}</td><td class="px-3 py-2 text-center">${r.s}</td><td class="px-3 py-2 text-center">${r.i}</td><td class="px-3 py-2 text-center ${r.a ? 'text-rose-600 font-bold' : ''}">${r.a}</td><td class="px-3 py-2 text-center font-bold ${warna(pc)}">${pc}%</td></tr>`; }).join('')}</tbody></table>`;
};
window.abSemCetak = async function() {
    const d = abS.semData, p = abS.per; if (!d) return alert('Tidak ada data untuk dicetak.');
    const ef = d.efektif || 0, kelas = abS.semMode !== 'sekolah', ttd = await getTtd(kelas ? abS.rombel : ''), pct = (h, n) => n > 0 ? Math.round(h / n * 100) : 0;
    const rows = kelas ? (d.baris || []).map((r, i) => `<tr><td style="text-align:center">${i + 1}</td><td style="padding:2px 4px">${escHtml(r.nama)}</td><td style="text-align:center">${r.h}</td><td style="text-align:center">${r.s}</td><td style="text-align:center">${r.i}</td><td style="text-align:center">${r.a}</td><td style="text-align:center">${Math.max(0, ef - r.h - r.s - r.i - r.a)}</td><td style="text-align:center">${pct(r.h, ef)}%</td></tr>`).join('')
        : (d.baris || []).map(r => `<tr><td style="padding:2px 4px">${escHtml(r.rombel)}</td><td style="text-align:center">${r.siswa}</td><td style="text-align:center">${r.h}</td><td style="text-align:center">${r.s}</td><td style="text-align:center">${r.i}</td><td style="text-align:center">${r.a}</td><td style="text-align:center">${pct(r.h, ef * r.siswa)}%</td></tr>`).join('');
    const head = kelas ? '<th style="width:28px">No</th><th>Nama Siswa</th><th>Hadir</th><th>Sakit</th><th>Izin</th><th>Alfa</th><th>Belum</th><th>% Hadir</th>' : '<th>Rombel</th><th>Siswa</th><th>Hadir</th><th>Sakit</th><th>Izin</th><th>Alfa</th><th>% Hadir</th>';
    document.getElementById('print-container').innerHTML = `<div class="s4-page">${kopHtml()}<div style="text-align:center;font-weight:bold;font-size:11pt;margin-bottom:6px">REKAPITULASI KEHADIRAN SISWA<br><span style="font-weight:normal;font-size:10pt">${kelas ? 'Kelas ' + escHtml(abS.rombel) + ' &bull; ' : 'Seluruh Rombel &bull; '}${escHtml(kjTgl(p.dari))} s.d. ${escHtml(kjTgl(p.sampai))}</span></div><table class="s4-table"><tr>${head}</tr>${rows}</table><div style="font-size:8pt;margin-top:4px">Hari efektif sampai hari ini: ${ef} hari (Senin-Jumat, tanpa hari libur). Belum = hari efektif yang belum diabsen.</div>${kelas ? ttdHtml(ttd) : `<div style="display:flex;justify-content:flex-end;margin-top:18px;font-size:10pt;page-break-inside:avoid"><div style="text-align:center;width:46%">Jakarta, ${tglCetak()}<br>Kepala Sekolah,<div style="height:62px"></div><b><u>${escHtml((ttd.kepsek || {}).nama) || '..............................'}</u></b><br>${escHtml(nipLabel(ttd.kepsek || {}))}</div></div>`}</div>`;
    printWhenReady();
};
