// ==========================================
// KOMPRESI & UPLOAD PAS FOTO
// ==========================================
window.renderFotoSlotPreview = function() {
    pendingCompressedBlob = null;
    document.getElementById('input-foto-siswa').value = '';
    const slot = document.getElementById('foto-kelas-slot').value;
    const url = getFotoUrlBySlot(activeEditSiswa, slot);
    const img = document.getElementById('preview-foto-siswa');
    const ph = document.getElementById('placeholder-foto-siswa');
    const statusEl = document.getElementById('foto-status-text');

    if (url) {
        img.src = url + '?t=' + Date.now();
        img.classList.remove('hidden');
        ph.classList.add('hidden');
        statusEl.textContent = `Foto Slot Kelas ${slot} sudah tersimpan. Pilih file baru jika ingin mengganti.`;
    } else {
        img.src = '';
        img.classList.add('hidden');
        ph.classList.remove('hidden');
        statusEl.textContent = `Belum ada foto untuk Slot Kelas ${slot}.`;
    }
};

function compressImageToPasFoto(file, maxW = 450, maxH = 600, quality = 0.78) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (ev) => {
            const image = new Image();
            image.onload = () => {
                let { width, height } = image;
                const ratio = Math.min(maxW / width, maxH / height, 1);
                width = Math.round(width * ratio);
                height = Math.round(height * ratio);

                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, width, height);
                ctx.drawImage(image, 0, 0, width, height);

                canvas.toBlob((blob) => {
                    if (!blob) return reject(new Error('Gagal mengompres gambar.'));
                    resolve({ blob, width, height });
                }, 'image/jpeg', quality);
            };
            image.onerror = () => reject(new Error('File bukan gambar yang valid.'));
            image.src = ev.target.result;
        };
        reader.onerror = () => reject(new Error('Gagal membaca file.'));
        reader.readAsDataURL(file);
    });
}

document.getElementById('input-foto-siswa').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const statusEl = document.getElementById('foto-status-text');

    if (file.size > 10 * 1024 * 1024) {
        statusEl.textContent = 'Ukuran file terlalu besar (maksimal 10 MB). Pilih foto lain.';
        e.target.value = '';
        return;
    }

    statusEl.textContent = 'Mengompres foto...';
    try {
        const { blob, width, height } = await compressImageToPasFoto(file);
        pendingCompressedBlob = blob;

        const previewUrl = URL.createObjectURL(blob);
        const img = document.getElementById('preview-foto-siswa');
        img.src = previewUrl;
        img.classList.remove('hidden');
        document.getElementById('placeholder-foto-siswa').classList.add('hidden');

        const origKB = (file.size / 1024).toFixed(0);
        const compKB = (blob.size / 1024).toFixed(0);
        statusEl.textContent = `Siap diunggah (${width}x${height}px): ${origKB} KB → ${compKB} KB. Klik "Simpan Perubahan".`;
    } catch (err) {
        statusEl.textContent = err.message;
        e.target.value = '';
    }
});

function saveCurrentRiwayatKelasToDraft() {
    if (!draftExtra.riwayat_kelas) draftExtra.riwayat_kelas = {};
    draftExtra.riwayat_kelas[currentRiwayatKelas] = {
        ta: document.getElementById('rk-ta').value.trim(),
        bb: document.getElementById('rk-bb').value.trim(),
        tb: document.getElementById('rk-tb').value.trim(),
        penyakit: document.getElementById('rk-penyakit').value.trim(),
        kelainan: document.getElementById('rk-kelainan').value.trim(),
        bea1: document.getElementById('rk-bea1').value.trim(),
        bea2: document.getElementById('rk-bea2').value.trim(),
        bea3: document.getElementById('rk-bea3').value.trim(),
        bea_jml: document.getElementById('rk-bea-jml').value.trim(),
        perilaku: document.getElementById('rk-perilaku').value.trim(),
        pengembangan: document.getElementById('rk-pengembangan').value.trim(),
        wali_rombel: document.getElementById('rk-wali-rombel').value.trim()
    };
}

function loadRiwayatKelasFromDraft(kls) {
    currentRiwayatKelas = String(kls);
    const item = (draftExtra.riwayat_kelas && draftExtra.riwayat_kelas[currentRiwayatKelas]) || {};
    document.getElementById('rk-ta').value = item.ta || '';
    document.getElementById('rk-bb').value = item.bb || '';
    document.getElementById('rk-tb').value = item.tb || '';
    document.getElementById('rk-penyakit').value = item.penyakit || '';
    document.getElementById('rk-kelainan').value = item.kelainan || '';
    document.getElementById('rk-bea1').value = item.bea1 || '';
    document.getElementById('rk-bea2').value = item.bea2 || '';
    document.getElementById('rk-bea3').value = item.bea3 || '';
    document.getElementById('rk-bea-jml').value = item.bea_jml || '';
    document.getElementById('rk-perilaku').value = item.perilaku || '';
    document.getElementById('rk-pengembangan').value = item.pengembangan || '';
    document.getElementById('rk-wali-rombel').value = item.wali_rombel || '';
}

window.switchRiwayatKelas = function() {
    saveCurrentRiwayatKelasToDraft();
    loadRiwayatKelasFromDraft(document.getElementById('riwayat-kelas-select').value);
};

function saveCurrentSemesterGToDraft() {
    if (!draftExtra.bagian_g) draftExtra.bagian_g = {};
    if (!draftExtra.bagian_g.semester) draftExtra.bagian_g.semester = {};
    const prevSm = draftExtra.bagian_g.semester[currentSemesterG] || {}, mapelK = {};
    MAPEL_LIST.forEach((m, idx) => {
        const kkm = document.getElementById(`gs-kkm-${idx}`).value.trim(), nilai = document.getElementById(`gs-val-${idx}`).value.trim();
        if (kkm || nilai) { const lama = bgMapel(prevSm, m); mapelK[m.kode] = { ...lama, ...(m.agama && !lama.agama ? { agama: normAgama((document.getElementById('f-agama') || {}).value) || agamaSiswa(activeEditSiswa) } : {}), kkm, nilai }; }
    });
    draftExtra.bagian_g.semester[currentSemesterG] = {
        ta: document.getElementById('gs-ta').value.trim(),
        titimangsa: document.getElementById('gs-titimangsa').value.trim(),
        naik: document.getElementById('gs-naik').value.trim(),
        mapel_k: mapelK,
        peringkat: document.getElementById('gs-peringkat').value.trim(),
        sakit: document.getElementById('gs-sakit').value.trim(),
        ijin: document.getElementById('gs-ijin').value.trim(),
        alfa: document.getElementById('gs-alfa').value.trim(),
        ekskul1: document.getElementById('gs-ekskul1').value.trim(),
        ekskul2: document.getElementById('gs-ekskul2').value.trim(),
        ekskul3: document.getElementById('gs-ekskul3').value.trim(),
        sikap: document.getElementById('gs-sikap').value.trim(),
        kerajinan: document.getElementById('gs-kerajinan').value.trim(),
        kerapihan: document.getElementById('gs-kerapihan').value.trim(),
        guru: document.getElementById('gs-guru').value.trim(),
        nip: document.getElementById('gs-nip').value.trim()
    };
}

function loadSemesterGFromDraft(sm) {
    currentSemesterG = String(sm);
    const smObj = (draftExtra.bagian_g && draftExtra.bagian_g.semester && draftExtra.bagian_g.semester[currentSemesterG]) || {};
    document.getElementById('gs-ta').value = smObj.ta || '';
    document.getElementById('gs-titimangsa').value = smObj.titimangsa || '';
    document.getElementById('gs-naik').value = smObj.naik || '';
    document.getElementById('gs-peringkat').value = smObj.peringkat || '';
    document.getElementById('gs-sakit').value = smObj.sakit || '';
    document.getElementById('gs-ijin').value = smObj.ijin || '';
    document.getElementById('gs-alfa').value = smObj.alfa || '';
    document.getElementById('gs-ekskul1').value = smObj.ekskul1 || '';
    document.getElementById('gs-ekskul2').value = smObj.ekskul2 || '';
    document.getElementById('gs-ekskul3').value = smObj.ekskul3 || '';
    document.getElementById('gs-sikap').value = smObj.sikap || '';
    document.getElementById('gs-kerajinan').value = smObj.kerajinan || '';
    document.getElementById('gs-kerapihan').value = smObj.kerapihan || '';
    document.getElementById('gs-guru').value = smObj.guru || '';
    document.getElementById('gs-nip').value = smObj.nip || '';

    const tbody = document.getElementById('gs-mapel-tbody');
    tbody.innerHTML = MAPEL_LIST.map((mObj, idx) => {
        const active = isMapelActiveInSemester(mObj, sm);
        const mVal = bgMapel(smObj, mObj);
        const kl = mapelKelasLabel(mObj), jn = mObj.status === 'Pilihan' ? ['purple', 'Pilihan'] : mObj.status === 'Mulok' ? ['emerald', 'Mulok'] : null;
        const badge = (jn ? `<span class="ml-1.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-${jn[0]}-50 text-${jn[0]}-700">${jn[1]}${kl ? ' (' + kl + ')' : ''}</span>` : (kl ? `<span class="ml-1.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-50 text-blue-700">${kl}</span>` : ''))
            + (mObj.aktif === false ? '<span class="ml-1.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-200 text-slate-600">nonaktif</span>' : '');
        return `
            <tr class="${active ? '' : 'bg-slate-50/80 opacity-55'}">
                <td class="px-3 py-1.5 text-slate-500 font-semibold">${idx + 1}</td>
                <td class="px-3 py-1.5 font-medium text-slate-800">
                    ${escHtml(mObj.agama ? mapelNama(mObj, mVal.agama || normAgama((document.getElementById('f-agama') || {}).value) || agamaSiswa(activeEditSiswa)) : mObj.name)}${badge}
                    ${!active ? `<span class="block text-[10px] text-slate-400 italic">Tidak diajarkan di Kelas ${getKelasFromSemester(sm)}</span>` : ''}
                </td>
                <td class="px-2 py-1 text-center">
                    <input type="text" id="gs-kkm-${idx}" value="${escHtml(mVal.kkm || '')}" placeholder="${active ? '75' : '-'}" ${active ? '' : 'disabled'}
                        class="w-16 text-center px-2 py-1 rounded border border-slate-300 disabled:bg-slate-100">
                </td>
                <td class="px-2 py-1 text-center">
                    <input type="text" id="gs-val-${idx}" value="${escHtml(mVal.nilai || '')}" placeholder="${active ? '0-100' : '-'}" ${active ? '' : 'disabled'}
                        class="w-16 text-center px-2 py-1 rounded border border-slate-300 font-bold disabled:bg-slate-100">
                </td>
            </tr>
        `;
    }).join('');
}

window.switchSemesterG = function() {
    saveCurrentSemesterGToDraft();
    loadSemesterGFromDraft(document.getElementById('g-semester-select').value);
};

function applyRoleEditPermissions() {
    const allowedTabs = ROLE_ALLOWED_TABS[currentRole] || ROLE_ALLOWED_TABS.siswa;
    ['a', 'bcd', 'efjk', 'g', 'hi'].forEach(t => {
        document.getElementById('etab-btn-' + t).classList.toggle('hidden', !allowedTabs.includes(t));
    });

    const isAdmin = currentRole === 'admin';
    const isGuru = currentRole === 'guru';
    const isTendik = currentRole === 'tendik';
    const isSiswa = currentRole === 'siswa';

    document.querySelectorAll('.admin-only-field').forEach(el => {
        el.classList.toggle('hidden', !isAdmin);
    });

    document.querySelectorAll('.sacred-field').forEach(el => {
        el.disabled = !(isAdmin || isTendik);
    });

    if (isGuru) {
        document.getElementById('edit-modal-title').textContent = 'Riwayat Kelas (Guru)';
        document.getElementById('edit-note').textContent = 'Mode Guru: Fokus mengisi Jasmani, Beasiswa, Perilaku & Pengembangan Diri (E, F, J, K). Nilai diisi lewat menu Input Nilai.';
    } else if (isTendik) {
        document.getElementById('edit-modal-title').textContent = 'Administrasi, Biodata & Mutasi Siswa (Tendik)';
        document.getElementById('edit-note').textContent = 'Mode Tendik: Mengelola Biodata Siswa (A), Data Ortu/Wali (B–D), Pas Foto, serta Pindah/Mutasi & Catatan (H–I).';
    } else if (isSiswa) {
        document.getElementById('edit-modal-title').textContent = 'Lengkapi Biodata Siswa & Orang Tua / Wali';
        document.getElementById('edit-note').textContent = 'Mode Siswa/Ortu: Lengkapi alamat, kontak, data Ayah/Ibu/Wali, serta Pas Foto. Identitas utama dikunci sekolah; nilai rapor dapat dilihat di menu Lihat Profil & Rapor.';
    } else {
        document.getElementById('edit-modal-title').textContent = 'Ubah Data Peserta Didik (Lengkap)';
        document.getElementById('edit-note').textContent = 'Mode Admin: Akses penuh ke seluruh bagian Buku Induk (A–K) dan Pas Foto.';
    }

    switchEditTab(allowedTabs[0]);
}

window.openEdit = function(id) {
    const s = allSiswa.find(x => x.id === id);
    if (!s) return;
    activeEditSiswa = s;
    draftExtra = JSON.parse(JSON.stringify(getExtra(s)));

    const a = draftExtra.bagian_a || {};
    const b = draftExtra.bagian_b || {};
    const c = draftExtra.bagian_c || {};
    const d = draftExtra.bagian_d || {};
    const g = draftExtra.bagian_g || {};
    const h = draftExtra.bagian_h || {};

    const matchKelas = (s.rombel_saat_ini || '').match(/[1-6]/);
    const defaultKls = matchKelas ? matchKelas[0] : '1';
    document.getElementById('foto-kelas-slot').value = defaultKls;
    renderFotoSlotPreview();

    document.getElementById('edit-id').value = s.id;
    document.getElementById('f-nomor-urut').value = a.nomor_urut || '';
    document.getElementById('f-nama').value = s.nama_lengkap_siswa || '';
    document.getElementById('f-panggilan').value = a.nama_panggilan || '';
    document.getElementById('f-rombel').value = s.rombel_saat_ini || '';
    document.getElementById('f-jk').value = s.jenis_kelamin_siswa || '';
    document.getElementById('f-nipd').value = s.nomor_induk_peserta_didik || '';
    document.getElementById('f-nisn').value = s.nomor_induk_siswa_nasional || '';
    document.getElementById('f-tempat-lahir').value = s.tempat_lahir_siswa || '';
    document.getElementById('f-tgl-lahir').value = s.tanggal_lahir_siswa || '';
    document.getElementById('f-agama').value = a.agama || s.agama_siswa || '';
    document.getElementById('f-nik').value = s.nomor_induk_kependudukan_siswa || '';
    document.getElementById('f-kewarganegaraan').value = a.kewarganegaraan || 'WNI';
    document.getElementById('f-bahasa').value = a.bahasa_sehari_hari || 'Bahasa Indonesia';
    document.getElementById('f-saudara-kandung').value = a.saudara_kandung ?? '';
    document.getElementById('f-saudara-tiri').value = a.saudara_tiri ?? '';
    document.getElementById('f-saudara-angkat').value = a.saudara_angkat ?? '';
    document.getElementById('f-berat').value = s.berat_badan_siswa || '';
    document.getElementById('f-tinggi').value = s.tinggi_badan_siswa || '';
    document.getElementById('f-goldar').value = s.golongan_darah_siswa || '';
    document.getElementById('f-penyakit').value = a.penyakit_diderita || '';
    document.getElementById('f-alamat').value = s.alamat_siswa || '';
    document.getElementById('f-rt').value = s.rt_siswa || '';
    document.getElementById('f-rw').value = s.rw_siswa || '';
    document.getElementById('f-kelurahan').value = a.kelurahan || '';
    document.getElementById('f-kecamatan').value = a.kecamatan || '';
    document.getElementById('f-kabupaten').value = a.kabupaten || '';
    document.getElementById('f-provinsi').value = a.provinsi || '';
    document.getElementById('f-kodepos').value = a.kodepos || '';
    document.getElementById('f-tinggal-pada').value = a.tinggal_pada || '';
    document.getElementById('f-transportasi').value = a.transportasi || '';
    document.getElementById('f-jarak-km').value = a.jarak_km || '';
    document.getElementById('f-waktu-tempuh').value = a.waktu_tempuh_menit || '';
    document.getElementById('f-kjp-pip').value = a.no_kjp_pip || '';
    document.getElementById('f-telp').value = s.nomor_telepon_siswa || '';

    document.getElementById('b-nama').value = s.nama_ayah || '';
    document.getElementById('b-hp').value = s.nomor_telepon_ayah || '';
    document.getElementById('b-tempat').value = b.tempat_lahir || '';
    document.getElementById('b-tgl').value = b.tanggal_lahir || '';
    document.getElementById('b-agama').value = b.agama || '';
    document.getElementById('b-nik').value = b.nik || '';
    document.getElementById('b-pendidikan').value = b.pendidikan || '';
    document.getElementById('b-khusus').value = b.kebutuhan_khusus || '';
    document.getElementById('b-pekerjaan').value = s.pekerjaan_ayah || '';
    document.getElementById('b-penghasilan').value = b.penghasilan || '';

    document.getElementById('c-nama').value = s.nama_ibu || '';
    document.getElementById('c-hp').value = s.nomor_telepon_ibu || '';
    document.getElementById('c-tempat').value = c.tempat_lahir || '';
    document.getElementById('c-tgl').value = c.tanggal_lahir || '';
    document.getElementById('c-agama').value = c.agama || '';
    document.getElementById('c-nik').value = c.nik || '';
    document.getElementById('c-pendidikan').value = c.pendidikan || '';
    document.getElementById('c-khusus').value = c.kebutuhan_khusus || '';
    document.getElementById('c-pekerjaan').value = s.pekerjaan_ibu || '';
    document.getElementById('c-penghasilan').value = c.penghasilan || '';

    document.getElementById('d-nama').value = d.nama || '';
    document.getElementById('d-hp').value = d.hp || '';
    document.getElementById('d-tempat').value = d.tempat_lahir || '';
    document.getElementById('d-tgl').value = d.tanggal_lahir || '';
    document.getElementById('d-agama').value = d.agama || '';
    document.getElementById('d-nik').value = d.nik || '';
    document.getElementById('d-pendidikan').value = d.pendidikan || '';
    document.getElementById('d-khusus').value = d.kebutuhan_khusus || '';
    document.getElementById('d-pekerjaan').value = d.pekerjaan || '';
    document.getElementById('d-penghasilan').value = d.penghasilan || '';

    document.getElementById('riwayat-kelas-select').value = defaultKls;
    loadRiwayatKelasFromDraft(defaultKls);

    document.getElementById('g-seri-rapor').value = g.no_seri_rapor || '';
    document.getElementById('g-no-ujian').value = g.no_peserta_ujian || '';
    const defaultSm = String((parseInt(defaultKls, 10) - 1) * 2 + 1);
    document.getElementById('g-semester-select').value = defaultSm;
    loadSemesterGFromDraft(defaultSm);

    document.getElementById('h1-surat').value = h.mutasi_surat || '';
    document.getElementById('h1-tgl').value = h.mutasi_tgl || '';
    document.getElementById('h1-kelas').value = h.mutasi_kelas || '';
    document.getElementById('h1-alasan').value = h.mutasi_alasan || '';
    document.getElementById('h1-npsn').value = h.mutasi_npsn || '';
    document.getElementById('h1-sekolah').value = h.mutasi_sekolah || '';
    document.getElementById('h1-nss').value = h.mutasi_nss || '';
    document.getElementById('h1-alamat').value = h.mutasi_alamat || '';
    document.getElementById('h1-kec').value = h.mutasi_kec || '';
    document.getElementById('h1-kabprov').value = h.mutasi_kabprov || '';

    document.getElementById('h2-tgl').value = h.lulus_tgl || '';
    document.getElementById('h2-ijazah').value = h.lulus_ijazah || '';
    document.getElementById('h2-skhun').value = h.lulus_skhun || '';
    document.getElementById('h2-sekolah').value = h.lulus_sekolah || '';
    document.getElementById('h2-kec').value = h.lulus_kec || '';
    document.getElementById('h2-kab').value = h.lulus_kab || '';
    document.getElementById('h2-alasan').value = h.lulus_alasan || '';

    document.getElementById('h3-tgl').value = h.do_tgl || '';
    document.getElementById('h3-kelas').value = h.do_kelas || '';
    document.getElementById('h3-alasan').value = h.do_alasan || '';
    document.getElementById('i-catatan').value = draftExtra.catatan_penting || '';

    applyRoleEditPermissions();
    document.getElementById('edit-modal').classList.remove('hidden');
};

document.getElementById('edit-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btn-save-edit');
    btn.textContent = 'Menyimpan...';
    btn.disabled = true;

    const id = document.getElementById('edit-id').value;
    const slot = document.getElementById('foto-kelas-slot').value;
    const isAdmin = currentRole === 'admin';
    const isGuru = currentRole === 'guru';
    const isTendik = currentRole === 'tendik';
    const isSiswa = currentRole === 'siswa';

    if (isAdmin || isGuru) {
        saveCurrentRiwayatKelasToDraft();
        saveCurrentSemesterGToDraft();
    }

    if ((isAdmin || isTendik || isSiswa) && pendingCompressedBlob) {
        const filePath = `${id}/kelas_${slot}_${crypto.randomUUID().slice(0, 12)}.jpg`;
        const { error: uploadErr } = await db.storage
            .from('foto-siswa')
            .upload(filePath, pendingCompressedBlob, {
                contentType: 'image/jpeg',
                upsert: true
            });

        if (uploadErr) {
            alert('Gagal mengunggah pas foto: ' + uploadErr.message);
            btn.textContent = 'Simpan Perubahan';
            btn.disabled = false;
            return;
        }

        const { data: pub } = db.storage.from('foto-siswa').getPublicUrl(filePath);
        if (!draftExtra.pas_foto) draftExtra.pas_foto = {};
        draftExtra.pas_foto[`kelas_${slot}`] = pub.publicUrl;
    }

    const prevA = draftExtra.bagian_a || {};
    if (isAdmin || isTendik || isSiswa) {
        draftExtra.bagian_a = {
            ...prevA,
            nomor_urut: isAdmin ? document.getElementById('f-nomor-urut').value.trim() : (prevA.nomor_urut || ''),
            nama_panggilan: document.getElementById('f-panggilan').value.trim(),
            agama: document.getElementById('f-agama').value.trim(),
            kewarganegaraan: document.getElementById('f-kewarganegaraan').value.trim(),
            bahasa_sehari_hari: document.getElementById('f-bahasa').value.trim(),
            saudara_kandung: document.getElementById('f-saudara-kandung').value.trim(),
            saudara_tiri: document.getElementById('f-saudara-tiri').value.trim(),
            saudara_angkat: document.getElementById('f-saudara-angkat').value.trim(),
            penyakit_diderita: document.getElementById('f-penyakit').value.trim(),
            kelurahan: document.getElementById('f-kelurahan').value.trim(),
            kecamatan: document.getElementById('f-kecamatan').value.trim(),
            kabupaten: document.getElementById('f-kabupaten').value.trim(),
            provinsi: document.getElementById('f-provinsi').value.trim(),
            kodepos: document.getElementById('f-kodepos').value.trim(),
            tinggal_pada: document.getElementById('f-tinggal-pada').value.trim(),
            transportasi: document.getElementById('f-transportasi').value.trim(),
            jarak_km: document.getElementById('f-jarak-km').value.trim(),
            waktu_tempuh_menit: document.getElementById('f-waktu-tempuh').value.trim(),
            no_kjp_pip: document.getElementById('f-kjp-pip').value.trim()
        };

        draftExtra.bagian_b = {
            tempat_lahir: document.getElementById('b-tempat').value.trim(),
            tanggal_lahir: document.getElementById('b-tgl').value.trim(),
            agama: document.getElementById('b-agama').value.trim(),
            nik: document.getElementById('b-nik').value.trim(),
            pendidikan: document.getElementById('b-pendidikan').value.trim(),
            kebutuhan_khusus: document.getElementById('b-khusus').value.trim(),
            penghasilan: document.getElementById('b-penghasilan').value.trim()
        };

        draftExtra.bagian_c = {
            tempat_lahir: document.getElementById('c-tempat').value.trim(),
            tanggal_lahir: document.getElementById('c-tgl').value.trim(),
            agama: document.getElementById('c-agama').value.trim(),
            nik: document.getElementById('c-nik').value.trim(),
            pendidikan: document.getElementById('c-pendidikan').value.trim(),
            kebutuhan_khusus: document.getElementById('c-khusus').value.trim(),
            penghasilan: document.getElementById('c-penghasilan').value.trim()
        };

        draftExtra.bagian_d = {
            nama: document.getElementById('d-nama').value.trim(),
            hp: document.getElementById('d-hp').value.trim(),
            tempat_lahir: document.getElementById('d-tempat').value.trim(),
            tanggal_lahir: document.getElementById('d-tgl').value.trim(),
            agama: document.getElementById('d-agama').value.trim(),
            nik: document.getElementById('d-nik').value.trim(),
            pendidikan: document.getElementById('d-pendidikan').value.trim(),
            kebutuhan_khusus: document.getElementById('d-khusus').value.trim(),
            pekerjaan: document.getElementById('d-pekerjaan').value.trim(),
            penghasilan: document.getElementById('d-penghasilan').value.trim()
        };
    }

    if (isAdmin) {
        if (!draftExtra.bagian_g) draftExtra.bagian_g = {};
        draftExtra.bagian_g.no_seri_rapor = document.getElementById('g-seri-rapor').value.trim();
        draftExtra.bagian_g.no_peserta_ujian = document.getElementById('g-no-ujian').value.trim();
    }

    if (isAdmin || isTendik) {
        draftExtra.bagian_h = {
            mutasi_surat: document.getElementById('h1-surat').value.trim(),
            mutasi_tgl: document.getElementById('h1-tgl').value.trim(),
            mutasi_kelas: document.getElementById('h1-kelas').value.trim(),
            mutasi_alasan: document.getElementById('h1-alasan').value.trim(),
            mutasi_npsn: document.getElementById('h1-npsn').value.trim(),
            mutasi_sekolah: document.getElementById('h1-sekolah').value.trim(),
            mutasi_nss: document.getElementById('h1-nss').value.trim(),
            mutasi_alamat: document.getElementById('h1-alamat').value.trim(),
            mutasi_kec: document.getElementById('h1-kec').value.trim(),
            mutasi_kabprov: document.getElementById('h1-kabprov').value.trim(),
            lulus_tgl: document.getElementById('h2-tgl').value.trim(),
            lulus_ijazah: document.getElementById('h2-ijazah').value.trim(),
            lulus_skhun: document.getElementById('h2-skhun').value.trim(),
            lulus_sekolah: document.getElementById('h2-sekolah').value.trim(),
            lulus_kec: document.getElementById('h2-kec').value.trim(),
            lulus_kab: document.getElementById('h2-kab').value.trim(),
            lulus_alasan: document.getElementById('h2-alasan').value.trim(),
            do_tgl: document.getElementById('h3-tgl').value.trim(),
            do_kelas: document.getElementById('h3-kelas').value.trim(),
            do_alasan: document.getElementById('h3-alasan').value.trim()
        };
        draftExtra.catatan_penting = document.getElementById('i-catatan').value.trim();
    }

    const payload = { data_tambahan: draftExtra };

    if (isAdmin || isTendik || isSiswa) {
        payload.agama_siswa = document.getElementById('f-agama').value.trim() || null;
        payload.kewarganegaraan_siswa = document.getElementById('f-kewarganegaraan').value.trim() || null;
        payload.jumlah_saudara_kandung_siswa = document.getElementById('f-saudara-kandung').value.trim() || null;
        payload.jumlah_saudara_tiri_siswa = document.getElementById('f-saudara-tiri').value.trim() || null;
        payload.jumlah_saudara_angkat_siswa = document.getElementById('f-saudara-angkat').value.trim() || null;
        payload.penyakit_yang_pernah_diderita_siswa = document.getElementById('f-penyakit').value.trim() || null;
        payload.nomor_induk_kependudukan_ayah = document.getElementById('b-nik').value.trim() || null;
        payload.agama_ayah = document.getElementById('b-agama').value.trim() || null;
        payload.pendidikan_ayah = document.getElementById('b-pendidikan').value.trim() || null;
        payload.penghasilan_per_bulan_ayah = document.getElementById('b-penghasilan').value.trim() || null;
        payload.nomor_induk_kependudukan_ibu = document.getElementById('c-nik').value.trim() || null;
        payload.agama_ibu = document.getElementById('c-agama').value.trim() || null;
        payload.pendidikan_ibu = document.getElementById('c-pendidikan').value.trim() || null;
        payload.nomor_telepon_siswa = document.getElementById('f-telp').value.trim();
        payload.alamat_siswa = document.getElementById('f-alamat').value.trim();
        payload.rt_siswa = document.getElementById('f-rt').value.trim();
        payload.rw_siswa = document.getElementById('f-rw').value.trim();
        payload.golongan_darah_siswa = document.getElementById('f-goldar').value.trim();
        payload.tinggi_badan_siswa = document.getElementById('f-tinggi').value.trim() || null;
        payload.berat_badan_siswa = document.getElementById('f-berat').value.trim() || null;
        payload.nama_ayah = document.getElementById('b-nama').value.trim();
        payload.pekerjaan_ayah = document.getElementById('b-pekerjaan').value.trim();
        payload.nomor_telepon_ayah = document.getElementById('b-hp').value.trim();
        payload.nama_ibu = document.getElementById('c-nama').value.trim();
        payload.pekerjaan_ibu = document.getElementById('c-pekerjaan').value.trim();
        payload.nomor_telepon_ibu = document.getElementById('c-hp').value.trim();
    }

    if (isAdmin || isTendik) {
        payload.nama_lengkap_siswa = document.getElementById('f-nama').value.trim();
        payload.jenis_kelamin_siswa = document.getElementById('f-jk').value;
        payload.tempat_lahir_siswa = document.getElementById('f-tempat-lahir').value.trim();
        payload.tanggal_lahir_siswa = document.getElementById('f-tgl-lahir').value.trim() || null;
        payload.nomor_induk_kependudukan_siswa = document.getElementById('f-nik').value.trim();
    }

    if (isAdmin) {
        payload.rombel_saat_ini = document.getElementById('f-rombel').value.trim();
        payload.nomor_induk_peserta_didik = document.getElementById('f-nipd').value.trim();
        payload.nomor_induk_siswa_nasional = document.getElementById('f-nisn').value.trim();
    }

    const { data: updRows, error } = await db.from('master_siswa').update(payload).eq('id', id).select('id');
    btn.textContent = 'Simpan Perubahan';
    btn.disabled = false;

    if (error) {
        alert('Gagal menyimpan data: ' + error.message);
    } else if (!updRows || updRows.length === 0) {
        alert('Perubahan TIDAK tersimpan: akun ini tidak punya izin mengubah data siswa tersebut (cek policy RLS).');
    } else {
        pendingCompressedBlob = null;
        closeModal('edit-modal');
        loadSiswa();
    }
});
