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
// Input nilai (UH/UTS/UAS berbobot) sekarang ada di js/nilai.js
