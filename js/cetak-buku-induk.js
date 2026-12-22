// ==========================================
// CETAK BUKU INDUK FORMAT S-4 (4 HALAMAN)
// ==========================================
function makeBoxes(val, count) {
    const clean = String(val ?? '').replace(/[^A-Za-z0-9]/g, '');
    let html = '<span class="s4-box-group">';
    for (let i = 0; i < count; i++) {
        html += `<span class="s4-box">${escHtml(clean[i] || '')}</span>`;
    }
    html += '</span>';
    return html;
}

function splitDateBoxes(tglStr) {
    const clean = String(tglStr ?? '').trim();
    let dd = '', mm = '', yyyy = '';
    if (/^\d{4}-\d{2}-\d{2}/.test(clean)) {
        yyyy = clean.slice(0, 4);
        mm = clean.slice(5, 7);
        dd = clean.slice(8, 10);
    } else if (/^\d{2}[-/]\d{2}[-/]\d{4}/.test(clean)) {
        dd = clean.slice(0, 2);
        mm = clean.slice(3, 5);
        yyyy = clean.slice(6, 10);
    }
    return `${makeBoxes(dd, 2)} - ${makeBoxes(mm, 2)} - ${makeBoxes(yyyy, 4)}`;
}

function renderPhotoSlotHtml(siswa, slotNum) {
    const url = getFotoUrlBySlot(siswa, slotNum);
    if (url) {
        return `<div class="s4-photo-slot"><img src="${escHtml(url)}?t=${Date.now()}" alt="Foto ${slotNum}"></div>`;
    }
    return `
        <div class="s4-photo-slot">
            <div style="font-weight:bold;font-size:10pt;margin-bottom:3px;">${slotNum}</div>
            <div>Pasang Pas Foto<br>&amp; Cap Tiga Jari<br>Siswa</div>
        </div>
    `;
}

window.printBukuInduk = async function(id) {
    if (currentRole === 'siswa') return;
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

    const abjad = (s.nama_lengkap_siswa || '').trim().charAt(0).toUpperCase();

    const page1 = `
    <div class="s4-page">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:4px;">
            <div>
                <div style="font-size:16pt;font-weight:bold;letter-spacing:0.5px;">BUKU INDUK SISWA</div>
                <div style="font-size:8.5pt;font-weight:bold;">SDN PLUIT 03 • KECAMATAN PENJARINGAN • JAKARTA UTARA</div>
            </div>
            <div style="text-align:right;">
                <div style="border:1.5px solid #000;padding:2px 8px;font-weight:bold;font-size:10pt;margin-bottom:3px;">format : S-4</div>
                <div style="font-size:8.5pt;font-weight:bold;">Nomor Urut ${makeBoxes(a.nomor_urut, 4)}</div>
            </div>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-size:8.5pt;font-weight:bold;">
            <div>NOMOR INDUK ${makeBoxes(s.nomor_induk_peserta_didik, 10)}</div>
            <div>NISN ${makeBoxes(s.nomor_induk_siswa_nasional, 10)}</div>
            <div>ABJAD ${makeBoxes(abjad, 1)}</div>
        </div>

        <div style="display:flex;gap:8px;align-items:flex-start;">
            <div style="flex:1;">
                <div style="font-weight:bold;font-size:9.5pt;margin:3px 0 2px;">A. KETERANGAN SISWA</div>
                <table style="width:100%;border-collapse:collapse;font-size:8.5pt;">
                    <tr><td style="width:165px;">1. Nama Siswa Lengkap *)</td><td style="width:8px;">:</td><td style="font-weight:bold;">${escHtml(s.nama_lengkap_siswa)}</td></tr>
                    <tr><td style="padding-left:14px;">Nama Panggilan</td><td>:</td><td>${escHtml(a.nama_panggilan)} <span style="float:right;font-size:7pt;font-style:italic;">*) Lihat Akta Lahir</span></td></tr>
                    <tr><td>2. Jenis Kelamin</td><td>:</td><td>${escHtml(s.jenis_kelamin_siswa)}</td></tr>
                    <tr><td>3. Kelahiran Tempat, Tgl Lahir</td><td>:</td><td>${escHtml(s.tempat_lahir_siswa)}, ${splitDateBoxes(s.tanggal_lahir_siswa)}</td></tr>
                    <tr><td>4. Agama</td><td>:</td><td>${escHtml(a.agama || s.agama_siswa)}</td></tr>
                    <tr><td>5. Nomor Induk Kependudukan</td><td>:</td><td>)* ${makeBoxes(s.nomor_induk_kependudukan_siswa, 16)}<div style="font-size:6.8pt;font-style:italic;text-align:right;">)* Lihat NIK dari Kartu Keluarga (KK)</div></td></tr>
                    <tr><td>6. Kewarganegaraan</td><td>:</td><td>${escHtml(a.kewarganegaraan)}</td></tr>
                    <tr><td>7. Jumlah Saudara</td><td>:</td><td>Kandung: <b>${escHtml(a.saudara_kandung || '0')}</b> Org &nbsp;|&nbsp; Tiri: <b>${escHtml(a.saudara_tiri || '0')}</b> Org &nbsp;|&nbsp; Angkat: <b>${escHtml(a.saudara_angkat || '0')}</b> Org</td></tr>
                    <tr><td>8. Bahasa sehari-hari dikeluarga</td><td>:</td><td>${escHtml(a.bahasa_sehari_hari)}</td></tr>
                    <tr><td>9. Keadaan Jasmani</td><td>:</td><td>Berat Badan: <b>${escHtml(s.berat_badan_siswa)}</b> Kg &nbsp;&nbsp; Tinggi Badan: <b>${escHtml(s.tinggi_badan_siswa)}</b> Cm &nbsp;&nbsp; Gol. Darah: <b>${escHtml(s.golongan_darah_siswa)}</b></td></tr>
                    <tr><td>10. Penyakit yang pernah diderita</td><td>:</td><td>${escHtml(a.penyakit_diderita)}</td></tr>
                    <tr><td>11. Alamat Jl/Kampung</td><td>:</td><td>${escHtml(s.alamat_siswa)} &nbsp;&nbsp; RT: <b>${escHtml(s.rt_siswa)}</b> &nbsp; RW: <b>${escHtml(s.rw_siswa)}</b></td></tr>
                    <tr><td style="padding-left:16px;">Desa/Kelurahan</td><td>:</td><td>${escHtml(a.kelurahan)}</td></tr>
                    <tr><td style="padding-left:16px;">Kecamatan</td><td>:</td><td>${escHtml(a.kecamatan)} &nbsp;&nbsp; Kode Pos: ${makeBoxes(a.kodepos, 5)}</td></tr>
                    <tr><td style="padding-left:16px;">Kabupaten / Provinsi</td><td>:</td><td>${escHtml(a.kabupaten)} / ${escHtml(a.provinsi)}</td></tr>
                    <tr><td>12. Bertempat tinggal pada</td><td>:</td><td>${escHtml(a.tinggal_pada)}</td></tr>
                    <tr><td>13. Alat transportasi ke sekolah</td><td>:</td><td>${escHtml(a.transportasi)}</td></tr>
                    <tr><td>14. Jarak tempat tinggal ke sekolah</td><td>:</td><td><b>${escHtml(a.jarak_km)}</b> Km &nbsp;&nbsp;&nbsp; Waktu Tempuh: <b>${escHtml(a.waktu_tempuh_menit)}</b> Menit</td></tr>
                    <tr><td>15. Pemegang KJP / PIP, No.</td><td>:</td><td>${escHtml(a.no_kjp_pip)}</td></tr>
                    <tr><td>16. Nomor Kontak</td><td>:</td><td>${escHtml(s.nomor_telepon_siswa)}</td></tr>
                </table>

                <div style="font-weight:bold;font-size:9.5pt;margin:6px 0 2px;">B. KETERANGAN AYAH KANDUNG SISWA</div>
                <table style="width:100%;border-collapse:collapse;font-size:8.5pt;">
                    <tr><td style="width:165px;">1. Nama Ayah Kandung</td><td style="width:8px;">:</td><td style="font-weight:bold;">${escHtml(s.nama_ayah)}</td></tr>
                    <tr><td>2. Kelahiran Tempat, Tgl Lahir</td><td>:</td><td>${escHtml(b.tempat_lahir)}, ${splitDateBoxes(b.tanggal_lahir)}</td></tr>
                    <tr><td>3. Agama</td><td>:</td><td>${escHtml(b.agama)}</td></tr>
                    <tr><td>4. Nomor Induk Kependudukan</td><td>:</td><td>)* ${makeBoxes(b.nik, 16)}</td></tr>
                    <tr><td>5. Pendidikan Terakhir</td><td>:</td><td>${escHtml(b.pendidikan)} &nbsp;|&nbsp; Keb. Khusus: ${escHtml(b.kebutuhan_khusus)}</td></tr>
                    <tr><td>6. Pekerjaan / No. HP</td><td>:</td><td>${escHtml(s.pekerjaan_ayah)} / ${escHtml(s.nomor_telepon_ayah)}</td></tr>
                    <tr><td>7. Penghasilan Rata-rata Perbulan</td><td>:</td><td>${escHtml(b.penghasilan)}</td></tr>
                </table>

                <div style="font-weight:bold;font-size:9.5pt;margin:6px 0 2px;">C. KETERANGAN IBU KANDUNG SISWA</div>
                <table style="width:100%;border-collapse:collapse;font-size:8.5pt;">
                    <tr><td style="width:165px;">1. Nama Ibu Kandung</td><td style="width:8px;">:</td><td style="font-weight:bold;">${escHtml(s.nama_ibu)}</td></tr>
                    <tr><td>2. Kelahiran Tempat, Tgl Lahir</td><td>:</td><td>${escHtml(c.tempat_lahir)}, ${splitDateBoxes(c.tanggal_lahir)}</td></tr>
                    <tr><td>3. Agama</td><td>:</td><td>${escHtml(c.agama)}</td></tr>
                    <tr><td>4. Nomor Induk Kependudukan</td><td>:</td><td>)* ${makeBoxes(c.nik, 16)}</td></tr>
                    <tr><td>5. Pendidikan Terakhir</td><td>:</td><td>${escHtml(c.pendidikan)} &nbsp;|&nbsp; Keb. Khusus: ${escHtml(c.kebutuhan_khusus)}</td></tr>
                    <tr><td>6. Pekerjaan / No. HP</td><td>:</td><td>${escHtml(s.pekerjaan_ibu)} / ${escHtml(s.nomor_telepon_ibu)}</td></tr>
                    <tr><td>7. Penghasilan Rata-rata Perbulan</td><td>:</td><td>${escHtml(c.penghasilan)}</td></tr>
                </table>

                <div style="font-weight:bold;font-size:9.5pt;margin:6px 0 2px;">D. KETERANGAN WALI SISWA</div>
                <table style="width:100%;border-collapse:collapse;font-size:8.5pt;">
                    <tr><td style="width:165px;">1. Nama Wali</td><td style="width:8px;">:</td><td style="font-weight:bold;">${escHtml(d.nama)}</td></tr>
                    <tr><td>2. Kelahiran Tempat, Tgl Lahir</td><td>:</td><td>${escHtml(d.tempat_lahir)}, ${splitDateBoxes(d.tanggal_lahir)}</td></tr>
                    <tr><td>3. Agama</td><td>:</td><td>${escHtml(d.agama)}</td></tr>
                    <tr><td>4. Nomor Induk Kependudukan</td><td>:</td><td>)* ${makeBoxes(d.nik, 16)}</td></tr>
                    <tr><td>5. Pendidikan Terakhir</td><td>:</td><td>${escHtml(d.pendidikan)} &nbsp;|&nbsp; Keb. Khusus: ${escHtml(d.kebutuhan_khusus)}</td></tr>
                    <tr><td>6. Pekerjaan / No. HP</td><td>:</td><td>${escHtml(d.pekerjaan)} / ${escHtml(d.hp)}</td></tr>
                    <tr><td>7. Penghasilan Rata-rata Perbulan</td><td>:</td><td>${escHtml(d.penghasilan)}</td></tr>
                </table>
            </div>

            <div style="width:29mm;flex-shrink:0;">
                <div style="text-align:center;font-weight:bold;font-size:8pt;margin-bottom:3px;">PAS FOTO : 3x4</div>
                ${[1, 2, 3, 4, 5].map(n => renderPhotoSlotHtml(s, n)).join('')}
            </div>
        </div>
    </div>`;

    const cols1to6 = [1, 2, 3, 4, 5, 6];
    const page2 = `
    <div class="s4-page">
        <div style="font-weight:bold;font-size:9.5pt;margin-bottom:3px;">E. KEADAAN JASMANI</div>
        <table class="s4-table" style="margin-bottom:10px;">
            <tr>
                <th style="width:120px;">TAHUN PELAJARAN</th>
                ${cols1to6.map(k => `<th style="width:13%;">${escHtml((rk[k] || {}).ta)}</th>`).join('')}
            </tr>
            <tr>
                <th>KELAS</th>
                ${cols1to6.map(k => `<th>${k}</th>`).join('')}
            </tr>
            <tr>
                <td>Berat Badan</td>
                ${cols1to6.map(k => `<td style="text-align:right;">${escHtml((rk[k] || {}).bb)} <b>Kg</b></td>`).join('')}
            </tr>
            <tr>
                <td>Tinggi Badan</td>
                ${cols1to6.map(k => `<td style="text-align:right;">${escHtml((rk[k] || {}).tb)} <b>Cm</b></td>`).join('')}
            </tr>
            <tr>
                <td style="height:34px;">Penyakit yang diderita</td>
                ${cols1to6.map(k => `<td>${escHtml((rk[k] || {}).penyakit)}</td>`).join('')}
            </tr>
            <tr>
                <td style="height:34px;">Kelainan Jasmani</td>
                ${cols1to6.map(k => `<td>${escHtml((rk[k] || {}).kelainan)}</td>`).join('')}
            </tr>
        </table>

        <div style="font-weight:bold;font-size:9.5pt;margin-bottom:3px;">F. BEASISWA</div>
        <table class="s4-table" style="margin-bottom:10px;">
            <tr>
                <th style="width:120px;">TAHUN PELAJARAN</th>
                ${cols1to6.map(k => `<th style="width:13%;">${escHtml((rk[k] || {}).ta)}</th>`).join('')}
            </tr>
            <tr>
                <th>KELAS</th>
                ${cols1to6.map(k => `<th>${k}</th>`).join('')}
            </tr>
            <tr>
                <td>Jenis Beasiswa 1</td>
                ${cols1to6.map(k => `<td>${escHtml((rk[k] || {}).bea1)}</td>`).join('')}
            </tr>
            <tr>
                <td>Jenis Beasiswa 2</td>
                ${cols1to6.map(k => `<td>${escHtml((rk[k] || {}).bea2)}</td>`).join('')}
            </tr>
            <tr>
                <td>Jenis Beasiswa 3</td>
                ${cols1to6.map(k => `<td>${escHtml((rk[k] || {}).bea3)}</td>`).join('')}
            </tr>
            <tr>
                <th>JUMLAH</th>
                ${cols1to6.map(k => `<td>${escHtml((rk[k] || {}).bea_jml)}</td>`).join('')}
            </tr>
        </table>

        <div style="font-weight:bold;font-size:9.5pt;margin-bottom:2px;">G. PRESTASI BELAJAR SISWA</div>
        <div style="font-style:italic;font-size:8.5pt;margin-bottom:10px;padding-left:14px;">( Prestasi Belajar Siswa Di Halaman Berikutnya )</div>

        <div style="font-weight:bold;font-size:9.5pt;margin-bottom:3px;">H. MENINGGALKAN SEKOLAH</div>
        <div style="padding-left:10px;font-size:8.5pt;">
            <div style="font-weight:bold;margin-bottom:2px;">1. PINDAH SEKOLAH / MUTASI KELUAR</div>
            <table style="width:100%;border-collapse:collapse;margin-bottom:6px;">
                <tr><td style="width:165px;padding-left:12px;">a. Nomor Surat</td><td style="width:10px;">:</td><td>${escHtml(h.mutasi_surat)}</td></tr>
                <tr><td style="padding-left:12px;">b. Tanggal</td><td>:</td><td>${escHtml(h.mutasi_tgl)}</td></tr>
                <tr><td style="padding-left:12px;">c. Kelas Yang Ditinggalkan</td><td>:</td><td>${escHtml(h.mutasi_kelas)}</td></tr>
                <tr><td style="padding-left:12px;">d. Alasan Pindah / Mutasi</td><td>:</td><td>${escHtml(h.mutasi_alasan)}</td></tr>
                <tr><td style="padding-left:12px;">e. NPSN - Nama Sekolah Tujuan</td><td>:</td><td>${makeBoxes(h.mutasi_npsn, 8)} - ${escHtml(h.mutasi_sekolah)}</td></tr>
                <tr><td style="padding-left:12px;">f. NSS Sekolah Tujuan</td><td>:</td><td>${makeBoxes(h.mutasi_nss, 12)}</td></tr>
                <tr><td style="padding-left:12px;">g. Alamat Sekolah</td><td>:</td><td>${escHtml(h.mutasi_alamat)}</td></tr>
                <tr><td style="padding-left:26px;">Kecamatan</td><td>:</td><td>${escHtml(h.mutasi_kec)}</td></tr>
                <tr><td style="padding-left:26px;">Kabupaten / Provinsi</td><td>:</td><td>${escHtml(h.mutasi_kabprov)}</td></tr>
            </table>

            <div style="font-weight:bold;margin-bottom:2px;">2. TAMAT BELAJAR / LULUS MELANJUTKAN SEKOLAH KE JENJANG BERIKUTNYA</div>
            <table style="width:100%;border-collapse:collapse;margin-bottom:6px;">
                <tr><td style="width:165px;padding-left:12px;">a. Tanggal Tamat Belajar</td><td style="width:10px;">:</td><td>${escHtml(h.lulus_tgl)}</td></tr>
                <tr><td style="padding-left:12px;">b. Nomor Seri Ijazah</td><td>:</td><td>${escHtml(h.lulus_ijazah)}</td></tr>
                <tr><td style="padding-left:12px;">c. Nomor Seri SKHUN</td><td>:</td><td>${escHtml(h.lulus_skhun)}</td></tr>
                <tr><td style="padding-left:12px;">d. Melanjutkan ke sekolah</td><td>:</td><td></td></tr>
                <tr><td style="padding-left:26px;">Nama Sekolah</td><td>:</td><td>${escHtml(h.lulus_sekolah)}</td></tr>
                <tr><td style="padding-left:26px;">Kecamatan</td><td>:</td><td>${escHtml(h.lulus_kec)}</td></tr>
                <tr><td style="padding-left:26px;">Kabupaten</td><td>:</td><td>${escHtml(h.lulus_kab)}</td></tr>
                <tr><td style="padding-left:12px;">e. Alasan Tidak Melanjutkan</td><td>:</td><td>${escHtml(h.lulus_alasan)}</td></tr>
            </table>

            <div style="font-weight:bold;margin-bottom:2px;">3. PUTUS SEKOLAH / DROP OUT</div>
            <table style="width:100%;border-collapse:collapse;margin-bottom:8px;">
                <tr><td style="width:165px;padding-left:12px;">a. Tanggal</td><td style="width:10px;">:</td><td>${escHtml(h.do_tgl)}</td></tr>
                <tr><td style="padding-left:12px;">b. Kelas</td><td>:</td><td>${escHtml(h.do_kelas)}</td></tr>
                <tr><td style="padding-left:12px;">c. Alasan</td><td>:</td><td>${escHtml(h.do_alasan)}</td></tr>
            </table>
        </div>

        <div style="font-weight:bold;font-size:9.5pt;margin-bottom:3px;">I. LAIN-LAIN</div>
        <div style="padding-left:10px;font-size:8.5pt;">
            Catatan Penting : <span class="s4-dotted" style="width:78%;">${escHtml(ex.catatan_penting)}</span>
            <div class="s4-dotted" style="width:98%;margin-top:8px;"></div>
        </div>
    </div>`;

    const sems = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
    const kelasPairs = [
        { label: 'KELAS I', s1: 1, s2: 2 },
        { label: 'KELAS II', s1: 3, s2: 4 },
        { label: 'KELAS III', s1: 5, s2: 6 },
        { label: 'KELAS IV', s1: 7, s2: 8 },
        { label: 'KELAS V', s1: 9, s2: 10 },
        { label: 'KELAS VI', s1: 11, s2: 12 }
    ];

    const semTotals = {};
    const semAvgs = {};
    sems.forEach(sm => {
        let sum = 0, cnt = 0;
        MAPEL_LIST.forEach((mObj, idx) => {
            if (!isMapelActiveInSemester(mObj, sm)) return;
            const num = parseFloat(bgMapel(sem[sm] || {}, mObj).nilai);
            if (!isNaN(num)) { sum += num; cnt++; }
        });
        semTotals[sm] = cnt > 0 ? sum : '';
        semAvgs[sm] = cnt > 0 ? (sum / cnt).toFixed(1) : '';
    });

    const foto6Url = getFotoUrlBySlot(s, 6);
    const foto6CellHtml = foto6Url
        ? `<img src="${foto6Url}?t=${Date.now()}" alt="Foto 6" style="width:26mm;height:34mm;object-fit:cover;margin:0 auto;">`
        : `<div style="font-weight:bold;font-size:11pt;margin-bottom:4px;">6</div><div>Pasang Pas Foto<br>&amp; Cap Tiga Jari<br>Siswa</div>`;

    const page3 = `
    <div class="s4-page s4-landscape">
        <div style="font-weight:bold;font-size:9.5pt;margin-bottom:3px;">G. PRESTASI BELAJAR SISWA</div>
        <table class="s4-table">
            <tr>
                <td colspan="2" style="font-weight:bold;">NAMA SISWA</td>
                <td colspan="12" style="font-weight:bold;">${escHtml(s.nama_lengkap_siswa)}</td>
                <td colspan="6" style="font-weight:bold;">Nomor Induk Sekolah / NISN</td>
                <td colspan="6">${escHtml(s.nomor_induk_peserta_didik)} / ${escHtml(s.nomor_induk_siswa_nasional)}</td>
                <td colspan="2" style="text-align:center;font-weight:bold;">No. Peserta Ujian</td>
            </tr>
            <tr>
                <td colspan="2" style="font-weight:bold;">JENIS KELAMIN</td>
                <td colspan="12">${escHtml(s.jenis_kelamin_siswa)}</td>
                <td colspan="6" style="font-weight:bold;">Nomor Seri Rapor</td>
                <td colspan="6">${escHtml(g.no_seri_rapor)}</td>
                <td colspan="2" style="text-align:center;">${escHtml(g.no_peserta_ujian)}</td>
            </tr>
            <tr>
                <td colspan="2" style="font-weight:bold;">TEMPAT TGL LAHIR</td>
                <td colspan="12">${escHtml(s.tempat_lahir_siswa)}, ${escHtml(s.tanggal_lahir_siswa)}</td>
                <td colspan="6" style="font-weight:bold;">Nomor Seri Ijazah</td>
                <td colspan="6">${escHtml(h.lulus_ijazah)}</td>
                <td colspan="2" style="text-align:center;font-weight:bold;">L U L U S</td>
            </tr>

            <tr>
                <th rowspan="4" style="width:20px;">No</th>
                <th style="text-align:right;">TAHUN PELAJARAN</th>
                ${kelasPairs.map(kp => `<th colspan="4">${escHtml((sem[kp.s1] || {}).ta || (sem[kp.s2] || {}).ta)}</th>`).join('')}
                <th colspan="2" rowspan="3">US / AKHIR</th>
            </tr>
            <tr>
                <th style="text-align:right;">KELAS</th>
                ${kelasPairs.map(kp => `<th colspan="4">${kp.label}</th>`).join('')}
            </tr>
            <tr>
                <th style="text-align:right;">SEMESTER</th>
                ${sems.map(sm => `<th colspan="2">SM ${sm}</th>`).join('')}
            </tr>
            <tr>
                <th>MATA PELAJARAN</th>
                ${sems.map(() => `<th>KKM</th><th>Nilai</th>`).join('')}
                <th>Nilai</th><th>Nilai</th>
            </tr>

            ${MAPEL_LIST.map((mObj, idx) => `
                <tr>
                    <td style="text-align:center;">${idx + 1}</td>
                    <td>${escHtml(mObj.agama ? mapelNama(mObj, [...new Set(sems.filter(sm => isMapelActiveInSemester(mObj, sm)).map(sm => { const v = bgMapel(sem[sm] || {}, mObj); return v.agama || ((v.nilai || v.kkm) ? '' : agamaSiswa(s)); }).filter(Boolean))].join('/') || agamaSiswa(s)) : mObj.name)}${mObj.status === 'Pilihan' ? ' *)' : ''}</td>
                    ${sems.map(sm => {
                        if (!isMapelActiveInSemester(mObj, sm)) {
                            return `<td style="background:#e5e7eb;"></td><td style="background:#e5e7eb;"></td>`;
                        }
                        const mv = bgMapel(sem[sm] || {}, mObj);
                        return `<td style="text-align:center;">${escHtml(mv.kkm)}</td><td style="text-align:center;font-weight:bold;">${escHtml(mv.nilai)}</td>`;
                    }).join('')}
                    <td></td><td></td>
                </tr>
            `).join('')}

            <tr>
                <th colspan="2" style="text-align:right;">Jumlah</th>
                ${sems.map(sm => `<td style="background:#eee;"></td><td style="text-align:center;font-weight:bold;">${semTotals[sm]}</td>`).join('')}
                <td></td><td></td>
            </tr>
            <tr>
                <th colspan="2" style="text-align:right;">Rata-Rata</th>
                ${sems.map(sm => `<td style="background:#eee;"></td><td style="text-align:center;font-weight:bold;">${semAvgs[sm]}</td>`).join('')}
                <td></td><td></td>
            </tr>
            <tr>
                <th colspan="2" style="text-align:right;">Peringkat</th>
                ${sems.map(sm => `<td colspan="2" style="text-align:center;">${escHtml((sem[sm] || {}).peringkat)}</td>`).join('')}
                <td></td><td></td>
            </tr>
            <tr>
                <th colspan="2" style="text-align:right;">Naik Kls / Tidak Naik</th>
                ${kelasPairs.map(kp => `<td colspan="4" style="text-align:center;">${escHtml((sem[kp.s2] || {}).naik || (sem[kp.s1] || {}).naik)}</td>`).join('')}
                <td colspan="2" rowspan="11" style="text-align:center;vertical-align:middle;">${foto6CellHtml}</td>
            </tr>
            <tr>
                <th colspan="2" style="text-align:right;">Titimangsa Rapor</th>
                ${sems.map(sm => `<td colspan="2" style="text-align:center;font-size:6.3pt;">${escHtml((sem[sm] || {}).titimangsa)}</td>`).join('')}
            </tr>

            <tr>
                <th rowspan="3" style="writing-mode:vertical-rl;transform:rotate(180deg);">Absensi</th>
                <td>Sakit</td>
                ${sems.map(sm => `<td colspan="2" style="text-align:center;">${escHtml((sem[sm] || {}).sakit)}</td>`).join('')}
            </tr>
            <tr>
                <td>Ijin</td>
                ${sems.map(sm => `<td colspan="2" style="text-align:center;">${escHtml((sem[sm] || {}).ijin)}</td>`).join('')}
            </tr>
            <tr>
                <td>Alfa</td>
                ${sems.map(sm => `<td colspan="2" style="text-align:center;">${escHtml((sem[sm] || {}).alfa)}</td>`).join('')}
            </tr>

            <tr>
                <th rowspan="3" style="writing-mode:vertical-rl;transform:rotate(180deg);">Ekskul</th>
                <td>1.</td>
                ${sems.map(sm => `<td colspan="2" style="text-align:center;">${escHtml((sem[sm] || {}).ekskul1)}</td>`).join('')}
            </tr>
            <tr>
                <td>2.</td>
                ${sems.map(sm => `<td colspan="2" style="text-align:center;">${escHtml((sem[sm] || {}).ekskul2)}</td>`).join('')}
            </tr>
            <tr>
                <td>3.</td>
                ${sems.map(sm => `<td colspan="2" style="text-align:center;">${escHtml((sem[sm] || {}).ekskul3)}</td>`).join('')}
            </tr>

            <tr>
                <th rowspan="3" style="writing-mode:vertical-rl;transform:rotate(180deg);">Kepribadian</th>
                <td>Sikap</td>
                ${sems.map(sm => `<td colspan="2" style="text-align:center;">${escHtml((sem[sm] || {}).sikap)}</td>`).join('')}
            </tr>
            <tr>
                <td>Kerajinan</td>
                ${sems.map(sm => `<td colspan="2" style="text-align:center;">${escHtml((sem[sm] || {}).kerajinan)}</td>`).join('')}
            </tr>
            <tr>
                <td>Kerapihan &amp; Kebersihan</td>
                ${sems.map(sm => `<td colspan="2" style="text-align:center;">${escHtml((sem[sm] || {}).kerapihan)}</td>`).join('')}
            </tr>

            <tr>
                <th colspan="2" style="text-align:right;">Nama Guru</th>
                ${kelasPairs.map(kp => `<td colspan="4" style="text-align:center;font-weight:bold;">${escHtml((sem[kp.s2] || {}).guru || (sem[kp.s1] || {}).guru)}</td>`).join('')}
                <td colspan="2"></td>
            </tr>
            <tr>
                <th colspan="2" style="text-align:right;">NIP</th>
                ${kelasPairs.map(kp => `<td colspan="4" style="text-align:center;">${escHtml((sem[kp.s2] || {}).nip || (sem[kp.s1] || {}).nip)}</td>`).join('')}
                <td colspan="2"></td>
            </tr>
            <tr>
                <th colspan="2" style="text-align:right;height:28px;">Tanda Tangan</th>
                ${kelasPairs.map(() => `<td colspan="4"></td>`).join('')}
                <td colspan="2"></td>
            </tr>
        </table>
        <div style="font-size:6.5pt;margin-top:3px;font-style:italic;">
            *) Mata pelajaran pilihan (Koding dan Kecerdasan Artifisial) sesuai Permendikdasmen Nomor 13 Tahun 2025 untuk Kelas V dan VI.
        </div>
    </div>`;

    const page4 = `
    <div class="s4-page">
        <div style="font-weight:bold;font-size:9.5pt;margin-bottom:3px;">J. PRILAKU SISWA</div>
        <table class="s4-table" style="margin-bottom:14px;">
            <tr>
                <th style="width:45px;">KELAS</th>
                <th style="width:85px;">TAHUN PELAJARAN</th>
                <th>URAIAN TENTANG PRILAKU SISWA</th>
                <th style="width:125px;">TANDA TANGAN WALI ROMBEL</th>
            </tr>
            ${cols1to6.map(k => {
                const item = rk[k] || {};
                return `
                    <tr>
                        <td style="text-align:center;font-weight:bold;height:44px;">${k}</td>
                        <td style="text-align:center;">${escHtml(item.ta)}</td>
                        <td style="vertical-align:top;padding:4px 6px;">${escHtml(item.perilaku)}</td>
                        <td style="vertical-align:bottom;text-align:center;font-size:7.5pt;padding-bottom:3px;">${escHtml(item.wali_rombel)}</td>
                    </tr>
                `;
            }).join('')}
        </table>

        <div style="font-weight:bold;font-size:9.5pt;margin-bottom:3px;">K. PENGEMBANGAN DIRI</div>
        <table class="s4-table">
            <tr>
                <th style="width:45px;">KELAS</th>
                <th style="width:85px;">TAHUN PELAJARAN</th>
                <th>URAIAN TENTANG PENGEMBANGAN DIRI SISWA</th>
                <th style="width:125px;">TANDA TANGAN WALI ROMBEL</th>
            </tr>
            ${cols1to6.map(k => {
                const item = rk[k] || {};
                return `
                    <tr>
                        <td style="text-align:center;font-weight:bold;height:44px;">${k}</td>
                        <td style="text-align:center;">${escHtml(item.ta)}</td>
                        <td style="vertical-align:top;padding:4px 6px;">${escHtml(item.pengembangan)}</td>
                        <td style="vertical-align:bottom;text-align:center;font-size:7.5pt;padding-bottom:3px;">${escHtml(item.wali_rombel)}</td>
                    </tr>
                `;
            }).join('')}
        </table>
    </div>`;

    const ttd = await getTtd(s.rombel_saat_ini);
    document.getElementById('print-container').innerHTML = page1 + page2 + page3 + page4.replace(/<\/div>\s*$/, ttdHtml(ttd) + '</div>');
    printWhenReady();
};
