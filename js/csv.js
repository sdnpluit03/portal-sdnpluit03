// ==========================================
// IMPOR / EKSPOR CSV (khusus admin)
// ==========================================
const CSV_SET = {
    master_siswa: ['Data Peserta Didik', 'id'], master_pegawai: ['Data Pegawai', 'id'], rombel: ['Rombel', 'id'], tahun_ajaran: ['Tahun Ajaran', 'id'],
    anggota_rombel: ['Anggota Rombel', 'id'], guru_rombel: ['Guru per Rombel', 'id'], absensi_siswa: ['Absensi Siswa', 'id'],
    kalender_libur: ['Kalender Libur', 'tanggal', 'natural'], kunjungan_siswa: ['Kunjungan Siswa', 'id'], template_catatan: ['Template Catatan Kunjungan', 'id'],
    profiles: ['User & Role (hanya ubah, tidak bisa tambah)', 'id', 'noinsert']
};
let csvPlan = null;
const csvBtn = 'bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-sm font-bold px-4 py-2.5 rounded-xl transition';
window.initCsv = function() {
    csvPlan = null;
    document.getElementById('csv-body').innerHTML = `<div class="space-y-5"><div><h2 class="text-xl font-extrabold text-slate-900">Impor / Ekspor Data (CSV)</h2><p class="text-xs text-slate-500">Khusus admin. Ekspor data, perbaiki di Excel, lalu impor lagi untuk memperbarui.</p></div>
        <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
            <label class="block"><span class="block text-xs font-bold text-slate-600 mb-1">Pilih data</span><select id="csv-set" class="${kjIn}">${Object.entries(CSV_SET).map(([k, v]) => `<option value="${k}">${escHtml(v[0])}</option>`).join('')}</select></label>
            <div class="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2"><h3 class="font-extrabold text-slate-900 text-sm">1. Ekspor</h3>
                <label class="flex items-center gap-2 text-xs text-slate-600"><input type="checkbox" id="csv-json"> Sertakan kolom JSON/daftar (mis. data_tambahan). Rawan salah ketik, sebaiknya dibiarkan mati.</label>
                <button onclick="csvExport()" class="${kjBtn}">Ekspor CSV</button></div>
            <div class="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2"><h3 class="font-extrabold text-slate-900 text-sm">2. Impor</h3>
                <ul class="text-xs text-slate-500 list-disc pl-5 space-y-0.5"><li>Jangan ubah nama kolom dan jangan ubah kolom <b>id</b>. Baris tanpa id dianggap baris baru.</li><li>Data tidak pernah dihapus lewat impor. Kolom yang tidak ada di file tidak disentuh.</li><li>Tanggal harus berformat YYYY-MM-DD. Simpan file tetap sebagai CSV.</li><li>Ekspor dulu sebagai cadangan sebelum mengimpor.</li></ul>
                <input id="csv-file" type="file" accept=".csv,text/csv" class="${kjIn}"><button onclick="csvCheck()" class="${csvBtn}">Periksa file</button></div>
            <div id="csv-result"></div></div></div>`;
};
async function csvFetchAll(tb) {
    let all = [], from = 0;
    for (;;) {
        const { data, error } = await db.from(tb).select('*').order(CSV_SET[tb][1], { ascending: true }).range(from, from + 999);
        if (error) throw new Error(error.message); all = all.concat(data || []); if (!data || data.length < 1000) return all; from += 1000;
    }
}
const csvIsObj = v => v !== null && typeof v === 'object';
window.csvExport = async function() {
    const tb = document.getElementById('csv-set').value, withJson = document.getElementById('csv-json').checked;
    try {
        const rows = await csvFetchAll(tb); if (!rows.length) return alert('Tabel ini masih kosong, tidak ada yang bisa diekspor.');
        const cols = Object.keys(rows[0]).filter(c => withJson || !rows.some(r => csvIsObj(r[c])));
        const cell = v => { if (v === null || v === undefined) return ''; if (csvIsObj(v)) v = JSON.stringify(v); let s = String(v).replace(/\r?\n/g, ' ');
            if (/^0\d+$/.test(s) || /^\d{9,}$/.test(s)) return '="' + s + '"'; if (/^[=+\-@]/.test(s)) s = "'" + s; return /[";\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
        const csv = '\ufeff' + [cols.join(';')].concat(rows.map(r => cols.map(c => cell(r[c])).join(';'))).join('\r\n');
        const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
        a.download = tb + '-' + abISO(new Date()) + '.csv'; document.body.appendChild(a); a.click(); a.remove();
    } catch (e) { alert('Gagal ekspor: ' + e.message); }
};
function csvParse(text) {
    text = text.replace(/^\ufeff/, ''); const first = text.split(/\r?\n/)[0], d = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : ',';
    const rows = []; let row = [], f = '', q = false;
    for (let i = 0; i < text.length; i++) {
        const c = text[i];
        if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
        else if (c === '"') q = true; else if (c === d) { row.push(f); f = ''; }
        else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; } else f += c;
    }
    if (f !== '' || row.length) { row.push(f); rows.push(row); }
    return rows.filter(r => r.some(x => x.trim() !== ''));
}
window.csvCheck = async function() {
    const tb = document.getElementById('csv-set').value, file = document.getElementById('csv-file').files[0], out = document.getElementById('csv-result');
    if (!file) return alert('Pilih file CSV dulu.'); csvPlan = null; out.innerHTML = '<p class="text-sm text-slate-400">Memeriksa...</p>';
    try {
        const rows = csvParse(await file.text()), head = rows[0].map(h => h.trim()), key = CSV_SET[tb][1], mode = CSV_SET[tb][2] || '';
        const exist = await csvFetchAll(tb); if (!exist.length) throw new Error('Tabel masih kosong, impor tidak bisa dipakai.');
        const known = Object.keys(exist[0]), unknown = head.filter(h => h && !known.includes(h));
        if (unknown.length) throw new Error('Kolom tidak dikenal: ' + unknown.join(', '));
        if (!head.includes(key)) throw new Error('Kolom ' + key + ' harus ada di file.');
        const ref = {}; known.forEach(c => { const r = exist.find(x => x[c] !== null && x[c] !== undefined); ref[c] = r ? r[c] : undefined; });
        const byKey = new Map(exist.map(r => [String(r[key]), r])), skip = [key, 'created_at', 'updated_at'];
        const conv = (c, raw) => {
            let v = String(raw ?? '').trim().replace(/^="(.*)"$/, '$1'), rf = ref[c]; if (v === '') return null;
            if (typeof rf === 'number') { const x = Number(v.replace(',', '.')); if (isNaN(x)) throw new Error(c + ': bukan angka (' + v + ')'); return x; }
            if (typeof rf === 'boolean') return ['true', 'ya', '1', 't', 'benar'].includes(v.toLowerCase());
            if (csvIsObj(rf)) { try { return JSON.parse(v); } catch (e) { throw new Error(c + ': JSON tidak valid'); } }
            if (typeof rf === 'string' && /^\d{4}-\d{2}-\d{2}/.test(rf) && !/^\d{4}-\d{2}-\d{2}/.test(v)) throw new Error(c + ': format tanggal harus YYYY-MM-DD (' + v + ')');
            return v;
        };
        const plan = { upd: [], ins: [], same: 0, err: [], tb, key };
        rows.slice(1).forEach((r, i) => {
            try {
                const rec = {}; head.forEach((h, j) => { if (h) rec[h] = r[j] ?? ''; });
                const k = String(rec[key] ?? '').trim().replace(/^="(.*)"$/, '$1'), cur = k ? byKey.get(k) : null;
                if (cur) {
                    const patch = {}, diff = [];
                    head.forEach(c => { if (!c || skip.includes(c)) return; const nv = conv(c, rec[c]); if (JSON.stringify(nv) !== JSON.stringify(cur[c] ?? null)) { patch[c] = nv; diff.push(`${c}: "${String(cur[c] ?? '').slice(0, 40)}" → "${String(nv ?? '').slice(0, 40)}"`); } });
                    if (diff.length) plan.upd.push({ k, patch, diff, line: i + 2 }); else plan.same++;
                } else if (k && mode !== 'natural') throw new Error(key + ' "' + k + '" tidak ditemukan di database');
                else if (mode === 'noinsert') throw new Error('tabel ini tidak bisa menambah baris baru');
                else { const nr = {}; head.forEach(c => { if (!c || (c === key && !k) || skip.slice(1).includes(c)) return; nr[c] = conv(c, rec[c]); }); if (k && mode === 'natural') nr[key] = k; plan.ins.push(nr); }
            } catch (e) { plan.err.push(`Baris ${i + 2}: ${e.message}`); }
        });
        csvPlan = plan;
        out.innerHTML = `<div class="rounded-xl border border-slate-200 p-4 space-y-3"><div class="flex flex-wrap gap-2 text-xs font-bold"><span class="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700">Diperbarui: ${plan.upd.length}</span><span class="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700">Baris baru: ${plan.ins.length}</span><span class="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600">Tidak berubah: ${plan.same}</span><span class="px-2.5 py-1 rounded-lg ${plan.err.length ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-600'}">Bermasalah: ${plan.err.length}</span></div>
            ${plan.err.length ? `<div class="text-xs text-rose-700 space-y-0.5 max-h-40 overflow-y-auto">${plan.err.slice(0, 30).map(x => `<div>${escHtml(x)}</div>`).join('')}${plan.err.length > 30 ? '<div>...dan lainnya</div>' : ''}<div class="font-bold pt-1">Baris bermasalah dilewati, baris lain tetap bisa diterapkan.</div></div>` : ''}
            ${plan.upd.length ? `<div class="text-xs text-slate-600 space-y-1 max-h-56 overflow-y-auto"><div class="font-bold">Contoh perubahan:</div>${plan.upd.slice(0, 12).map(u => `<div><b>${escHtml(plan.key)} ${escHtml(u.k)}</b> &mdash; ${u.diff.slice(0, 3).map(escHtml).join('; ')}${u.diff.length > 3 ? ' ...' : ''}</div>`).join('')}</div>` : ''}
            ${(plan.upd.length || plan.ins.length) ? `<button onclick="csvApply()" class="${kjBtn}">Terapkan perubahan</button>` : '<p class="text-sm text-slate-500">Tidak ada perubahan untuk diterapkan.</p>'}</div>`;
    } catch (e) { out.innerHTML = `<p class="text-sm text-rose-700">${escHtml(e.message)}</p>`; }
};
window.csvApply = async function() {
    const p = csvPlan; if (!p || !confirm(`Terapkan ${p.upd.length} pembaruan dan ${p.ins.length} baris baru ke "${CSV_SET[p.tb][0]}"?\n\nPastikan sudah punya cadangan (hasil ekspor sebelumnya).`)) return;
    const out = document.getElementById('csv-result'); out.innerHTML = '<p class="text-sm text-slate-400">Menerapkan...</p>'; let ok = 0; const fail = [];
    for (let i = 0; i < p.upd.length; i += 10) {
        await Promise.all(p.upd.slice(i, i + 10).map(async u => {
            const { data, error } = await db.from(p.tb).update(u.patch).eq(p.key, u.k).select(p.key);
            if (error || !data || !data.length) fail.push(`Baris ${u.line}: ${error ? error.message : 'tidak tersimpan (cek izin RLS)'}`); else ok++;
        }));
    }
    let added = 0;
    for (let i = 0; i < p.ins.length; i += 100) {
        const chunk = p.ins.slice(i, i + 100), { data, error } = p.key === 'tanggal' ? await db.from(p.tb).upsert(chunk, { onConflict: p.key }).select(p.key) : await db.from(p.tb).insert(chunk).select();
        if (error) fail.push('Baris baru: ' + error.message); else added += (data || []).length;
    }
    csvPlan = null; initCsv();
    document.getElementById('csv-result').innerHTML = `<div class="rounded-xl border ${fail.length ? 'border-amber-300 bg-amber-50' : 'border-emerald-300 bg-emerald-50'} p-4 text-sm"><b>Selesai.</b> ${ok} diperbarui, ${added} baris baru.${fail.length ? `<div class="text-xs text-rose-700 mt-2">${fail.slice(0, 20).map(escHtml).join('<br>')}</div>` : ''}</div>`;
    if (p.tb === 'master_siswa') loadSiswa();
};
