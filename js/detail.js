// ==========================================
// MODAL DETAIL LENGKAP (A - K)
// ==========================================
window.openDetail = function(id) {
    const s = allSiswa.find(x => x.id === id);
    if (!s) return;
    const ex = getExtra(s);
    const a = ex.bagian_a || {};
    const b = ex.bagian_b || {};
    const c = ex.bagian_c || {};
    const d = ex.bagian_d || {};
    const g = ex.bagian_g || {};
    const sem = g.semester || {};
    const h = ex.bagian_h || {};
    const rk = ex.riwayat_kelas || {};

    document.getElementById('modal-nama').textContent = s.nama_lengkap_siswa || '-';
    document.getElementById('modal-sub').textContent = `${s.rombel_saat_ini || '-'} • No. Urut: ${a.nomor_urut || '-'} • NIPD: ${s.nomor_induk_peserta_didik || '-'} • NISN: ${s.nomor_induk_siswa_nasional || '-'}`;

    const printBtn = document.getElementById('btn-detail-print');
    printBtn.classList.toggle('hidden', currentRole === 'siswa');
    printBtn.onclick = () => printBukuInduk(s.id);

    const fotoGrid = [1, 2, 3, 4, 5, 6].map(k => {
        const url = getFotoUrlBySlot(s, k);
        return `
            <div class="border border-slate-200 rounded-xl p-2 bg-slate-50 text-center">
                <div class="w-full aspect-[3/4] rounded-lg bg-white border border-slate-200 overflow-hidden flex items-center justify-center mb-1.5">
                    ${url
                        ? `<img src="${escHtml(url)}?t=${Date.now()}" alt="Kelas ${k}" class="w-full h-full object-cover">`
                        : `<span class="text-[10px] text-slate-400">Kosong</span>`
                    }
                </div>
                <span class="text-[11px] font-bold text-slate-600">Kelas ${k}</span>
            </div>
        `;
    }).join('');

    const row = (no, l, v) => `<div class="grid grid-cols-12 gap-2 py-1.5 border-b border-slate-100 items-baseline"><span class="col-span-1 text-slate-400 text-xs font-bold">${no}</span><span class="col-span-4 text-slate-600 text-xs font-semibold">${l}</span><span class="col-span-7 text-slate-900 font-medium">${escHtml(v) || '-'}</span></div>`;

    const saudaraText = `Kandung: ${a.saudara_kandung || '-'} • Tiri: ${a.saudara_tiri || '-'} • Angkat: ${a.saudara_angkat || '-'}`;
    const alamatLengkap = [
        s.alamat_siswa || '-',
        (s.rt_siswa || s.rw_siswa) ? `RT ${s.rt_siswa || '-'} / RW ${s.rw_siswa || '-'}` : '',
        a.kelurahan ? `Kel. ${a.kelurahan}` : '',
        a.kecamatan ? `Kec. ${a.kecamatan}` : '',
        a.kabupaten || '',
        a.provinsi || '',
        a.kodepos ? `(${a.kodepos})` : ''
    ].filter(Boolean).join(', ');

    const riwayatRows = [1, 2, 3, 4, 5, 6].map(k => {
        const item = rk[String(k)] || {};
        return `
            <tr class="border-b border-slate-100">
                <td class="px-2.5 py-2 font-bold">Kls ${k}</td>
                <td class="px-2.5 py-2">${escHtml(item.ta) || '-'}</td>
                <td class="px-2.5 py-2">${escHtml(item.bb) || '-'} kg / ${escHtml(item.tb) || '-'} cm</td>
                <td class="px-2.5 py-2">${escHtml([item.bea1, item.bea2, item.bea3].filter(Boolean).join(', ')) || '-'}</td>
                <td class="px-2.5 py-2 text-xs">${escHtml(item.perilaku) || '-'}</td>
            </tr>
        `;
    }).join('');

    const raporCards = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(sm => {
        const smObj = sem[String(sm)] || {};
        let sum = 0, cnt = 0;
        const mapelItems = MAPEL_LIST.map((mObj, idx) => {
            const active = isMapelActiveInSemester(mObj, sm);
            if (!active) return '';
            const mv = bgMapel(smObj, mObj);
            const num = parseFloat(mv.nilai);
            if (!isNaN(num)) { sum += num; cnt++; }
            return `<div class="flex justify-between py-0.5 border-b border-slate-100 text-xs">
                <span class="text-slate-600 truncate pr-2">${escHtml(mObj.agama ? mapelNama(mObj, mv.agama || agamaSiswa(s)) : mObj.name)}</span>
                <span class="font-bold text-slate-900 shrink-0">${escHtml(mv.nilai) || '-'}</span>
            </div>`;
        }).join('');

        const hasAnyData = cnt > 0 || smObj.ta || smObj.sakit || smObj.ijin || smObj.alfa;
        const avgStr = cnt > 0 ? (sum / cnt).toFixed(1) : '-';

        return `
            <div class="border border-slate-200 rounded-xl p-3 bg-slate-50/70">
                <div class="flex items-center justify-between mb-1.5">
                    <span class="text-xs font-extrabold text-blue-900">SM ${sm} ${smObj.ta ? `(${escHtml(smObj.ta)})` : ''}</span>
                    <span class="text-[11px] font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-800">Rata-rata: ${avgStr}</span>
                </div>
                ${hasAnyData ? `
                    <div class="mb-2">${mapelItems}</div>
                    <div class="text-[11px] text-slate-600 flex flex-wrap gap-x-3 gap-y-0.5">
                        <span>S: <b>${escHtml(smObj.sakit || '0')}</b></span>
                        <span>I: <b>${escHtml(smObj.ijin || '0')}</b></span>
                        <span>A: <b>${escHtml(smObj.alfa || '0')}</b></span>
                        ${smObj.naik ? `<span>• <b>${escHtml(smObj.naik)}</b></span>` : ''}
                    </div>
                ` : `<p class="text-xs text-slate-400 italic">Belum ada nilai pada semester ini.</p>`}
            </div>
        `;
    }).join('');

    document.getElementById('modal-body').innerHTML = `
        <div>
            <h4 class="text-xs font-extrabold uppercase text-blue-700 mb-2">Pas Foto 3x4 per Jenjang</h4>
            <div class="grid grid-cols-3 sm:grid-cols-6 gap-2.5">${fotoGrid}</div>
        </div>
        <div>
            <h4 class="text-xs font-extrabold uppercase text-blue-700 mb-2">A. Keterangan Siswa</h4>
            ${row('1.', 'Nama Lengkap', s.nama_lengkap_siswa)}
            ${row('1b.', 'Nama Panggilan', a.nama_panggilan)}
            ${row('2.', 'Jenis Kelamin', s.jenis_kelamin_siswa)}
            ${row('3.', 'Tempat, Tgl Lahir', `${s.tempat_lahir_siswa || '-'}, ${s.tanggal_lahir_siswa || '-'}`)}
            ${row('4.', 'Agama', a.agama || s.agama_siswa)}
            ${row('5.', 'NIK Siswa', s.nomor_induk_kependudukan_siswa)}
            ${row('6.', 'Kewarganegaraan', a.kewarganegaraan)}
            ${row('7.', 'Jumlah Saudara', saudaraText)}
            ${row('8.', 'Bahasa Sehari-hari', a.bahasa_sehari_hari)}
            ${row('9.', 'Keadaan Jasmani', `BB: ${s.berat_badan_siswa || '-'} kg | TB: ${s.tinggi_badan_siswa || '-'} cm | Gol. Darah: ${s.golongan_darah_siswa || '-'}`)}
            ${row('10.', 'Penyakit Diderita', a.penyakit_diderita)}
            ${row('11.', 'Alamat', alamatLengkap)}
            ${row('12.', 'Tinggal Pada', a.tinggal_pada)}
            ${row('13.', 'Transportasi', a.transportasi)}
            ${row('14.', 'Jarak & Waktu', `Jarak: ${a.jarak_km || '-'} km • Waktu: ${a.waktu_tempuh_menit || '-'} menit`)}
            ${row('15.', 'No. KJP / PIP', a.no_kjp_pip)}
            ${row('16.', 'Nomor Kontak', s.nomor_telepon_siswa)}
        </div>
        <div>
            <h4 class="text-xs font-extrabold uppercase text-blue-700 mb-2">B. Keterangan Ayah Kandung</h4>
            ${row('1.', 'Nama Ayah', s.nama_ayah)}
            ${row('2.', 'Tempat, Tgl Lahir', `${b.tempat_lahir || '-'}, ${b.tanggal_lahir || '-'}`)}
            ${row('3.', 'Agama', b.agama)}
            ${row('4.', 'NIK Ayah', b.nik)}
            ${row('5.', 'Pendidikan', b.pendidikan)}
            ${row('6.', 'Kebutuhan Khusus', b.kebutuhan_khusus)}
            ${row('7.', 'Pekerjaan & HP', `${s.pekerjaan_ayah || '-'} • HP: ${s.nomor_telepon_ayah || '-'}`)}
            ${row('8.', 'Penghasilan/Bln', b.penghasilan)}
        </div>
        <div>
            <h4 class="text-xs font-extrabold uppercase text-blue-700 mb-2">C. Keterangan Ibu Kandung</h4>
            ${row('1.', 'Nama Ibu', s.nama_ibu)}
            ${row('2.', 'Tempat, Tgl Lahir', `${c.tempat_lahir || '-'}, ${c.tanggal_lahir || '-'}`)}
            ${row('3.', 'Agama', c.agama)}
            ${row('4.', 'NIK Ibu', c.nik)}
            ${row('5.', 'Pendidikan', c.pendidikan)}
            ${row('6.', 'Kebutuhan Khusus', c.kebutuhan_khusus)}
            ${row('7.', 'Pekerjaan & HP', `${s.pekerjaan_ibu || '-'} • HP: ${s.nomor_telepon_ibu || '-'}`)}
            ${row('8.', 'Penghasilan/Bln', c.penghasilan)}
        </div>
        <div>
            <h4 class="text-xs font-extrabold uppercase text-blue-700 mb-2">D. Keterangan Wali Siswa</h4>
            ${row('1.', 'Nama Wali', d.nama)}
            ${row('2.', 'Tempat, Tgl Lahir', `${d.tempat_lahir || '-'}, ${d.tanggal_lahir || '-'}`)}
            ${row('3.', 'Agama', d.agama)}
            ${row('4.', 'NIK Wali', d.nik)}
            ${row('5.', 'Pendidikan', d.pendidikan)}
            ${row('6.', 'Kebutuhan Khusus', d.kebutuhan_khusus)}
            ${row('7.', 'Pekerjaan & HP', `${d.pekerjaan || '-'} • HP: ${d.hp || '-'}`)}
            ${row('8.', 'Penghasilan/Bln', d.penghasilan)}
        </div>
        <div>
            <h4 class="text-xs font-extrabold uppercase text-blue-700 mb-2">G. Rekap Nilai Rapor &amp; Kehadiran (SM 1–12)</h4>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">${raporCards}</div>
        </div>
        <div>
            <h4 class="text-xs font-extrabold uppercase text-blue-700 mb-2">E, F, J, K. Ringkasan Riwayat Kelas 1–6</h4>
            <div class="overflow-x-auto border border-slate-200 rounded-xl">
                <table class="w-full text-left text-xs">
                    <thead class="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                        <tr>
                            <th class="px-2.5 py-2">Kls</th>
                            <th class="px-2.5 py-2">TA</th>
                            <th class="px-2.5 py-2">BB / TB</th>
                            <th class="px-2.5 py-2">Beasiswa</th>
                            <th class="px-2.5 py-2">Perilaku</th>
                        </tr>
                    </thead>
                    <tbody>${riwayatRows}</tbody>
                </table>
            </div>
        </div>
        <div>
            <h4 class="text-xs font-extrabold uppercase text-blue-700 mb-2">H &amp; I. Meninggalkan Sekolah &amp; Catatan</h4>
            ${row('H.1', 'Mutasi Keluar', h.mutasi_sekolah ? `${h.mutasi_sekolah} (Surat: ${h.mutasi_surat || '-'}, Tgl: ${h.mutasi_tgl || '-'})` : '-')}
            ${row('H.2', 'Tamat / Lulus', h.lulus_ijazah ? `No. Ijazah: ${h.lulus_ijazah} • Lanjut: ${h.lulus_sekolah || '-'}` : '-')}
            ${row('H.3', 'Putus Sekolah', h.do_tgl ? `Tgl: ${h.do_tgl} (Kelas ${h.do_kelas || '-'})` : '-')}
            ${row('I.', 'Catatan Penting', ex.catatan_penting)}
        </div>`;
    document.getElementById('detail-modal').classList.remove('hidden');
};
