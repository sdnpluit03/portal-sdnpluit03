// ==========================================
// INPUT NILAI + CETAK (TTD, KOP)
// ==========================================
const px = v => { try { return typeof v === 'string' ? JSON.parse(v || '{}') : (v || {}); } catch (e) { return {}; } };
const tglCetak = () => new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
async function getTtd(rombel) { const { data, error } = await db.rpc('info_ttd', { p_rombel: rombel }); return error ? {} : (data || {}); }
const nipLabel = o => { const v = String(o.nip || '').replace(/\D/g, ''); return v ? (v.length >= 18 ? 'NIP. ' : 'No. Induk KKI. ') + o.nip : '-'; };
function ttdHtml(ttd) {
    const w = ttd.wali || {}, k = ttd.kepsek || {};
    const col = (head, o) => `<div style="text-align:center;width:46%">${head}<div style="height:62px"></div><b><u>${escHtml(o.nama) || '..............................'}</u></b><br>${escHtml(nipLabel(o))}</div>`;
    return `<div style="display:flex;justify-content:space-between;margin-top:18px;font-size:10pt;page-break-inside:avoid"><div style="width:46%"><div style="height:1.3em"></div>${col('Wali Kelas,', w)}</div><div style="width:46%;text-align:center">Jakarta, ${tglCetak()}<br>${col('Kepala Sekolah,', k).replace('width:46%', 'width:100%')}</div></div>`;
}
function kopHtml() {
    return `<div style="display:flex;align-items:center;gap:12px;font-family:Arial,sans-serif;text-align:center"><img src="logo-dki-jakarta-hitam-putih.png" alt="" style="height:76px"><div style="flex:1;line-height:1.25"><div style="font-size:13pt">PEMERINTAH PROVINSI DAERAH KHUSUS IBU KOTA JAKARTA</div><div style="font-size:12pt">DINAS PENDIDIKAN</div><div style="font-size:15pt;font-weight:bold">SD NEGERI PLUIT 03</div><div style="font-size:9pt">Jl. Komp. Nelayan Muara Angke Rt.001/001, Pluit, Penjaringan, Jakarta Utara 14450</div><div style="font-size:9pt">Web: sdnpluit03.com Telp. (021) 22668199 E-mail: sdnpluitnol3@gmail.com</div><div style="font-size:9pt;letter-spacing:3px">J A K A R T A</div></div><div style="width:68px"></div></div><div style="text-align:right;font-family:Arial,sans-serif;font-size:9pt">Kode Pos 14450</div><div style="border-top:3px double #000;margin:2px 0 10px"></div>`;
}
function printWhenReady() {
    const imgs = [...document.querySelectorAll('#print-container img')];
    Promise.all(imgs.map(im => im.complete ? 0 : new Promise(r => { im.onload = im.onerror = r; }))).then(() => setTimeout(() => window.print(), 100));
}
window.abPrint = async function() {
    const [y, m] = abS.ym.split('-').map(Number), days = [];
    for (let d = 1; d <= new Date(y, m, 0).getDate(); d++) { const iso = `${abS.ym}-${String(d).padStart(2, '0')}`; if (!abWhy(iso)) days.push(iso); }
    const ttd = await getTtd(abS.rombel);
    const bulan = new Date(y, m - 1, 1).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    const rows = abS.sis.map((s, i) => {
        const c = { H: 0, S: 0, I: 0, A: 0 };
        const cells = days.map(d => { const st = (abS.rec[d] || {})[s.id]; if (st) c[st]++; return `<td style="text-align:center;font-size:7pt">${st || ''}</td>`; }).join('');
        return `<tr><td style="text-align:center">${i + 1}</td><td style="padding:2px 4px;white-space:nowrap">${escHtml(s.nama_lengkap_siswa)}</td>${cells}<td style="text-align:center">${c.H}</td><td style="text-align:center">${c.S}</td><td style="text-align:center">${c.I}</td><td style="text-align:center">${c.A}</td></tr>`;
    }).join('');
    document.getElementById('print-container').innerHTML = `<div class="s4-page s4-landscape">${kopHtml()}<div style="text-align:center;font-weight:bold;font-size:11pt;margin-bottom:6px">REKAPITULASI ABSENSI SISWA<br><span style="font-weight:normal;font-size:10pt">Kelas ${escHtml(abS.rombel)} &bull; Bulan ${bulan}</span></div><table class="s4-table"><tr><th rowspan="2" style="width:26px">No</th><th rowspan="2">Nama Siswa</th><th colspan="${days.length}">Tanggal</th><th colspan="4">Jumlah</th></tr><tr>${days.map(d => `<th style="width:19px;font-size:7pt">${+d.slice(8)}</th>`).join('')}<th>H</th><th>S</th><th>I</th><th>A</th></tr>${rows}</table><div style="font-size:8pt;margin-top:4px">H = Hadir, S = Sakit, I = Izin, A = Alfa. Kolom tanggal hanya memuat hari sekolah (tanpa akhir pekan dan hari libur).</div>${ttdHtml(ttd)}</div>`;
    printWhenReady();
};

const nl = { sis: [], sm: 1 };
window.initNilai = function() {
    const names = [...new Set(allSiswa.filter(s => (s.status_siswa || 'Aktif') === 'Aktif').map(s => s.rombel_saat_ini).filter(Boolean))].sort();
    document.getElementById('nl-rombel').innerHTML = names.map(r => `<option value="${escHtml(r)}">${escHtml(r)}</option>`).join('') || '<option value="">Belum ada rombel</option>';
    nlLoad();
};
window.nlLoad = function() {
    const r = document.getElementById('nl-rombel').value, k = parseInt((r.match(/[1-6]/) || [''])[0]);
    const sems = k ? [2 * k - 1, 2 * k] : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
    document.getElementById('nl-sem').innerHTML = sems.map(sm => `<option value="${sm}">Semester ${sm % 2 ? 'Ganjil' : 'Genap'} (Kelas ${getKelasFromSemester(sm)})</option>`).join('');
    nl.sis = allSiswa.filter(s => s.rombel_saat_ini === r && (s.status_siswa || 'Aktif') === 'Aktif').sort((a, b) => (a.nama_lengkap_siswa || '').localeCompare(b.nama_lengkap_siswa || ''));
    nlRender();
};
const nlMapel = sm => MAPEL_LIST.map((m, i) => [m, i]).filter(([m]) => isMapelActiveInSemester(m, sm));
window.nlRender = function() {
    const sm = +document.getElementById('nl-sem').value || 1, ms = nlMapel(sm), inp = 'w-16 text-center px-1.5 py-1 rounded border border-slate-300 text-sm';
    const val = (s, i, f) => (((px(s.data_tambahan).bagian_g || {}).semester || {})[sm] || {}).mapel?.[i]?.[f] || '';
    const head = ms.map(([m]) => `<th class="px-2 py-2 text-[11px] font-bold text-slate-600 align-bottom" style="min-width:84px">${escHtml(m.name)}</th>`).join('');
    const kkm = ms.map(([m, i]) => `<td class="px-2 py-1 text-center"><input class="nl-kkm ${inp} bg-amber-50" data-m="${i}" value="${escHtml(nl.sis.map(s => val(s, i, 'kkm')).find(Boolean) || '')}" placeholder="KKM" aria-label="KKM ${escHtml(m.name)}"></td>`).join('');
    const body = nl.sis.map((s, n) => `<tr class="border-t border-slate-100"><td class="px-3 py-1.5 text-slate-400">${n + 1}</td><td class="px-3 py-1.5 font-bold text-slate-900 whitespace-nowrap">${escHtml(s.nama_lengkap_siswa)}</td>${ms.map(([m, i]) => `<td class="px-2 py-1 text-center"><input class="nl-in ${inp}" data-sid="${s.id}" data-m="${i}" value="${escHtml(val(s, i, 'nilai'))}" inputmode="decimal" aria-label="Nilai ${escHtml(m.name)}"></td>`).join('')}</tr>`).join('');
    document.getElementById('nl-grid').innerHTML = nl.sis.length ? `<table class="w-full text-left text-sm"><thead class="bg-slate-50 border-b border-slate-200"><tr><th class="px-3 py-2 text-xs text-slate-500">No</th><th class="px-3 py-2 text-xs text-slate-500">Nama</th>${head}</tr><tr class="bg-amber-50/60"><td></td><td class="px-3 py-1 text-xs font-bold text-amber-800">KKM</td>${kkm}</tr></thead><tbody>${body}</tbody></table>` : '<div class="p-10 text-center text-sm text-slate-400">Belum ada siswa aktif di kelas ini.</div>';
};
window.nlSave = async function() {
    const sm = +document.getElementById('nl-sem').value || 1, ms = nlMapel(sm);
    const ins = [...document.querySelectorAll('#nl-grid .nl-in')], kk = {};
    document.querySelectorAll('#nl-grid .nl-kkm').forEach(e => { kk[e.dataset.m] = e.value.trim(); });
    const bad = [...ins, ...document.querySelectorAll('#nl-grid .nl-kkm')].find(e => e.value.trim() !== '' && !(+e.value.replace(',', '.') >= 0 && +e.value.replace(',', '.') <= 100));
    if (bad) { bad.focus(); return alert('Nilai harus berupa angka 0-100.'); }
    const btn = document.getElementById('nl-save'); btn.disabled = true; btn.textContent = 'Menyimpan...';
    const ids = nl.sis.map(s => s.id);
    const { data: fresh, error: e1 } = await db.from('master_siswa').select('id,data_tambahan').in('id', ids);
    if (e1) { btn.disabled = false; btn.textContent = 'Simpan nilai'; return alert('Gagal memuat data: ' + e1.message); }
    let fail = 0;
    await Promise.all((fresh || []).map(async f => {
        const ex = px(f.data_tambahan); ex.bagian_g = ex.bagian_g || {}; ex.bagian_g.semester = ex.bagian_g.semester || {};
        const so = ex.bagian_g.semester[sm] = ex.bagian_g.semester[sm] || {}; so.mapel = so.mapel || [];
        ms.forEach(([m, i]) => { const cur = so.mapel[i] || {}; const nv = (document.querySelector(`#nl-grid .nl-in[data-sid="${f.id}"][data-m="${i}"]`) || {}).value; so.mapel[i] = { ...cur, kkm: kk[i] ?? cur.kkm ?? '', nilai: (nv ?? cur.nilai ?? '').trim() }; });
        for (let i = 0; i < so.mapel.length; i++) if (!so.mapel[i]) so.mapel[i] = {};
        const { data, error } = await db.from('master_siswa').update({ data_tambahan: ex }).eq('id', f.id).select('id');
        if (error || !data || !data.length) fail++; else { const loc = allSiswa.find(x => x.id === f.id); if (loc) loc.data_tambahan = ex; }
    }));
    btn.disabled = false; btn.textContent = 'Simpan nilai';
    alert(fail ? `${fail} siswa gagal disimpan (cek izin RLS).` : 'Nilai tersimpan.');
};
