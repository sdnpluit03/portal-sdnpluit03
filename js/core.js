// ==========================================
// TEMPEL KUNCI SUPABASE LO DI SINI
// ==========================================


const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

// Daftar Mata Pelajaran. Bawaan di bawah dipakai sampai tabel master_mapel (sql/r13_master_mapel.sql) terbaca;
// setelah itu isinya diganti oleh Master Mapel buatan admin (loadMasterMapel). Urutan array = nomor "slot" di Buku Induk.
// Tiap mapel: { kode (ID angka tetap, berupa teks), kode_lama (kunci teks sebelum r14, hanya untuk membaca data lama), name, status ('Wajib'|'Pilihan'|'Mulok'), kelas [1..6], guru_mapel, aktif, minKelas }
const MAPEL_BAWAAN = [
    ['PAI', 'Pendidikan Agama dan Budi Pekerti', 'Wajib', [1, 2, 3, 4, 5, 6], true],
    ['Pendidikan Pancasila', 'Pendidikan Pancasila', 'Wajib', [1, 2, 3, 4, 5, 6], false],
    ['Bahasa Indonesia', 'Bahasa Indonesia', 'Wajib', [1, 2, 3, 4, 5, 6], false],
    ['Matematika', 'Matematika', 'Wajib', [1, 2, 3, 4, 5, 6], false],
    ['Ilmu Pengetahuan Alam dan Sosial', 'Ilmu Pengetahuan Alam dan Sosial', 'Wajib', [3, 4, 5, 6], false],
    ['PJOK', 'Pendidikan Jasmani Olahraga dan Kesehatan', 'Wajib', [1, 2, 3, 4, 5, 6], true],
    ['Seni dan Budaya', 'Seni dan Budaya', 'Wajib', [1, 2, 3, 4, 5, 6], false],
    ['Bahasa Inggris', 'Bahasa Inggris', 'Wajib', [3, 4, 5, 6], false],
    ['Koding dan Kecerdasan Artifisial', 'Koding dan Kecerdasan Artifisial', 'Pilihan', [5, 6], false],
    ['Muatan Lokal', 'Muatan Lokal', 'Mulok', [1, 2, 3, 4, 5, 6], false]
];
const mapelBentuk = (kode, nameT, status, kelas, guru, aktif, id, slot, kodeLama, agama) => { const name = String(nameT || '').replace(/\s*\{agama\}/g, ''); const k = (kelas || []).map(Number).filter(x => x >= 1 && x <= 6).sort(); return { id, kode, name, status, kelas: k, guru_mapel: !!guru, aktif: aktif !== false, minKelas: k.length ? k[0] : 7, slot, kode_lama: kodeLama || null, nameT, agama: agama === undefined || agama === null ? kodeLama === 'PAI' : !!agama }; };
const MAPEL_LIST = MAPEL_BAWAAN.map((m, i) => mapelBentuk(m[0], m[1], m[2], m[3], m[4], true, null, i, m[0]));
window.loadMasterMapel = async function() {
    try {
        const { data, error } = await db.from('master_mapel').select('*');
        if (error || !data || !data.length) return false;
        const arr = data.slice().sort((a, b) => ((a.urut ?? a.slot) - (b.urut ?? b.slot)) || (a.slot - b.slot)).map(r => mapelBentuk(r.kode, r.nama, r.jenis, r.kelas, r.guru_mapel, r.aktif, r.id, r.slot, r.kode_lama, r.agama));
        MAPEL_LIST.splice(0, MAPEL_LIST.length, ...arr);
        return true;
    } catch (e) { return false; }
};
// ---- nilai mapel di Buku Induk (bagian_g.semester[n]) disimpan menurut KODE mapel: mapel_k = { KODE: { kkm, nilai } }.
// Data lama berupa larik menurut posisi (mapel[slot]) tetap terbaca; baru diubah ke bentuk kode saat disimpan.
function bgMapel(smObj, m) {
    const k = smObj && smObj.mapel_k; if (k && k[m.kode]) return k[m.kode];
    if (k && m.kode_lama && k[m.kode_lama]) return k[m.kode_lama];     // kunci teks lama (sebelum kode jadi angka)
    const lama = smObj && smObj.mapel; return (lama && m.slot !== undefined && m.slot !== null && lama[m.slot]) || {};
}
function bgMigrasi(smObj) {
    if (!smObj.mapel_k) {
        const mk = {}; MAPEL_LIST.forEach(m => { const v = bgMapel(smObj, m); if (v && (v.kkm || v.nilai)) mk[m.kode] = { ...v }; });
        smObj.mapel_k = mk; delete smObj.mapel;
    } else {     // pindahkan kunci teks lama ke kode angka
        MAPEL_LIST.forEach(m => { if (m.kode_lama && m.kode_lama !== m.kode && smObj.mapel_k[m.kode_lama]) { if (!smObj.mapel_k[m.kode]) smObj.mapel_k[m.kode] = smObj.mapel_k[m.kode_lama]; delete smObj.mapel_k[m.kode_lama]; } });
    }
    return smObj.mapel_k;
}
// "Kls 5-6" / "Kls 1, 3" untuk label; kosong bila berlaku di semua kelas
function mapelKelasLabel(m) {
    const k = m.kelas || []; if (k.length === 6) return ''; if (!k.length) return 'belum dipakai';
    const out = []; let i = 0;
    while (i < k.length) { let j = i; while (j + 1 < k.length && k[j + 1] === k[j] + 1) j++; out.push(j > i ? k[i] + '\u2013' + k[j] : String(k[i])); i = j + 1; }
    return 'Kls ' + out.join(', ');
}
// token apa pun (kode, nama, atau penulisan lama seperti "Pendidikan Agama Islam") -> kode mapel, atau null bila tidak dikenal
function mapelKodeDari(token) {
    const x = String(token || '').split('@')[0].trim().toLowerCase(); if (!x) return null;
    const m = MAPEL_LIST.find(v => String(v.kode).toLowerCase() === x) || MAPEL_LIST.find(v => v.kode_lama && v.kode_lama.toLowerCase() === x) || MAPEL_LIST.find(v => v.name.toLowerCase() === x);
    if (m) return m.kode;
    const byId = MAPEL_LIST.find(v => v.id !== null && v.id !== undefined && String(v.id) === x); if (byId) return byId.kode;     // token berupa ID angka
    const lama = k => MAPEL_LIST.find(v => v.kode_lama === k);     // PAI / PJOK bawaan dicari lewat kode lamanya, bukan lewat nama
    if (x === 'pai' || x.includes('agama')) { const v = lama('PAI'); if (v) return v.kode; }
    if (x === 'pjok' || x.includes('jasmani') || x.includes('penjas') || x.includes('olahraga')) { const v = lama('PJOK'); if (v) return v.kode; }
    return null;
}
// ---- mapel agama: satu mapel (satu ID) yang namanya mengikuti agama siswa. Nama di Master Mapel memakai {agama}, mis. "Pendidikan Agama {agama} dan Budi Pekerti".
const AGAMA_LIST = ['Islam', 'Kristen', 'Katolik', 'Hindu', 'Buddha', 'Konghucu'];
function normAgama(v) {
    const x = String(v || '').trim().toLowerCase(); if (!x) return '';
    if (x.includes('islam') || x === 'muslim') return 'Islam';
    if (x.includes('kristen') || x.includes('protestan')) return 'Kristen';
    if (x.includes('katol') || x.includes('katho')) return 'Katolik';
    if (x.includes('hindu')) return 'Hindu';
    if (x.includes('budha') || x.includes('buddha')) return 'Buddha';
    if (x.includes('kong') || x.includes('khong') || x.includes('confuc')) return 'Konghucu';
    return String(v).trim();
}
function agamaSiswa(s) {
    let d = s && s.data_tambahan; if (typeof d === 'string') { try { d = JSON.parse(d); } catch (e) { d = null; } }
    return normAgama(s && s.agama_siswa) || normAgama(d && d.bagian_a && d.bagian_a.agama);     // kolom master_siswa.agama_siswa diutamakan
}
// nama mapel untuk agama tertentu ("" / daftar agama dipisah / bila tak ada agama -> tanpa kata agama)
const mapelNama = (m, agama) => (m.agama && String(m.nameT || '').includes('{agama}')) ? String(m.nameT).replace('{agama}', agama || '').replace(/\s{2,}/g, ' ') : m.name;
// nomor kelas dari nama rombel ("Kelas 3 A" -> 3), null bila tidak terbaca
const kelasDariRombel = nama => { const m = String(nama || '').match(/[1-6]/); return m ? +m[0] : null; };

function getKelasFromSemester(sm) {
    return Math.ceil(parseInt(sm, 10) / 2);
}

function isMapelActiveInSemester(mapelObj, sm) {
    return (mapelObj.kelas || []).includes(getKelasFromSemester(sm));
}

const ROLE_ALLOWED_TABS = {
    admin: ['a', 'bcd', 'efjk', 'hi'],
    guru: ['efjk'],
    tendik: ['a', 'bcd', 'hi'],
    siswa: ['a', 'bcd']
};

let currentRole = 'siswa';
let currentAuthUser = null;
let allowedGuruRombelNames = null;
let allSiswa = [];
let filteredSiswa = [];
let allUsers = [];
let allPegawai = [];
let allTahunAjaran = [];
let currentRombelList = [];
let currentPage = 1;
const pageSize = 25;

let activeEditSiswa = null;
let draftExtra = {};
let currentRiwayatKelas = '1';
let currentSemesterG = '1';
let pendingCompressedBlob = null;
let pendingPegawaiFotoBlob = null;
let activePegawaiRecord = null;

const loginView = document.getElementById('login-view');
const dashboardView = document.getElementById('dashboard-view');

window.closeModal = (id) => document.getElementById(id).classList.add('hidden');

window.switchEditTab = function(tabName) {
    const allowed = ROLE_ALLOWED_TABS[currentRole] || ROLE_ALLOWED_TABS.siswa;
    const target = allowed.includes(tabName) ? tabName : allowed[0];
    ['a', 'bcd', 'efjk', 'g', 'hi'].forEach(t => {
        document.getElementById('etab-' + t).classList.toggle('hidden', t !== target);
        document.getElementById('etab-btn-' + t).classList.toggle('active', t === target);
    });
};

// Kolom asli master_siswa yang punya padanan di data_tambahan: [bagian, kunci di data_tambahan, kolom]. Isi data_tambahan didahulukan; bila kosong dipakai isi kolom.
const SISWA_KOLOM_EXTRA = [
    ['bagian_a', 'agama', 'agama_siswa'], ['bagian_a', 'kewarganegaraan', 'kewarganegaraan_siswa'],
    ['bagian_a', 'saudara_kandung', 'jumlah_saudara_kandung_siswa'], ['bagian_a', 'saudara_tiri', 'jumlah_saudara_tiri_siswa'], ['bagian_a', 'saudara_angkat', 'jumlah_saudara_angkat_siswa'],
    ['bagian_a', 'penyakit_diderita', 'penyakit_yang_pernah_diderita_siswa'],
    ['bagian_b', 'nik', 'nomor_induk_kependudukan_ayah'], ['bagian_b', 'agama', 'agama_ayah'], ['bagian_b', 'pendidikan', 'pendidikan_ayah'], ['bagian_b', 'penghasilan', 'penghasilan_per_bulan_ayah'], ['bagian_b', 'tanggal_lahir', 'tahun_lahir_ayah'],
    ['bagian_c', 'nik', 'nomor_induk_kependudukan_ibu'], ['bagian_c', 'agama', 'agama_ibu'], ['bagian_c', 'pendidikan', 'pendidikan_ibu'], ['bagian_c', 'penghasilan', 'penghasilan_per_bulan_ibu'], ['bagian_c', 'tanggal_lahir', 'tahun_lahir_ibu']
];
function getExtra(siswa) {
    const ex = (siswa && typeof siswa.data_tambahan === 'object' && siswa.data_tambahan !== null) ? siswa.data_tambahan : {};
    if (!siswa) return ex;
    let out = null;
    SISWA_KOLOM_EXTRA.forEach(([bag, kunci, kol]) => {
        const v = siswa[kol]; if (v === undefined || v === null || String(v).trim() === '') return;
        const cur = (out || ex)[bag], ada = cur && cur[kunci]; if (ada !== undefined && ada !== null && String(ada).trim() !== '') return;
        if (!out) out = { ...ex }; out[bag] = { ...(out[bag] || {}), [kunci]: v };
    });
    return out || ex;
}

function getFotoUrlBySlot(siswa, slot) {
    const extra = getExtra(siswa);
    const fotos = extra.pas_foto || {};
    return fotos[`kelas_${slot}`] || '';
}

function escHtml(str) {
    return String(str ?? '').replace(/[&<>"']/g, m => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[m]));
}

async function checkSession() {
    const { data: { session } } = await db.auth.getSession();
    if (session) showDashboard(session.user);
    else {
        loginView.classList.remove('hidden');
        dashboardView.classList.add('hidden');
    }
}

document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const loginError = document.getElementById('login-error');
    const btnLogin = document.getElementById('btn-login');
    loginError.classList.add('hidden');
    btnLogin.textContent = 'Memproses...';
    btnLogin.disabled = true;

    let inputId = document.getElementById('email').value.trim();
    if (!inputId.includes('@')) {
        const digit = inputId.replace(/\s/g, '');
        inputId = digit + (/^(\d{7}|\d{18})$/.test(digit) ? '@pegawai.sdnpluit03.sch.id' : '@siswa.sdnpluit03.sch.id');
    }
    const password = document.getElementById('password').value;

    const { data, error } = await db.auth.signInWithPassword({ email: inputId, password });
    if (error) {
        loginError.textContent = 'Login gagal: NISN/NIP/NIKKI atau password salah.';
        loginError.classList.remove('hidden');
        btnLogin.textContent = 'Masuk ke Portal →';
        btnLogin.disabled = false;
    } else {
        showDashboard(data.user);
    }
});

function applyRoleDashboardChrome() {
    const isAdmin = currentRole === 'admin';
    const isGuru = currentRole === 'guru';
    const isTendik = currentRole === 'tendik';
    const isSiswa = currentRole === 'siswa';

    document.getElementById('admin-tabs').classList.toggle('hidden', !isAdmin);
    document.getElementById('stats-row').classList.toggle('hidden', isSiswa);
    document.getElementById('siswa-list-card').classList.toggle('hidden', isSiswa);
    document.getElementById('siswa-profile-card').classList.toggle('hidden', !isSiswa);
    const heroName = (document.getElementById('user-name').textContent || '').trim().split(/\s+/)[0];
    const heroMsg = { admin: 'Kelola seluruh data sekolah dari satu tempat.', guru: 'Isi nilai dan pantau data siswa di kelas Anda.', tendik: 'Kelola administrasi dan mutasi siswa.', siswa: 'Lihat dan lengkapi data diri Anda di sini.' }[currentRole] || '';
    document.getElementById('welcome-hero').innerHTML = `<div class="relative overflow-hidden rounded-2xl text-white bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-900 shadow-md"><img src="foto1.jpg" alt="" class="absolute inset-0 w-full h-full object-cover" onerror="this.remove()"><div class="absolute inset-0 bg-gradient-to-r from-blue-950/90 via-blue-900/65 to-blue-900/20"></div><div class="relative z-10 px-6 sm:px-8 pt-10 pb-20"><span class="inline-block bg-blue-700/60 backdrop-blur-sm border border-blue-300/30 text-blue-100 text-xs font-semibold px-3 py-1 rounded-full mb-3">SDN Pluit 03 &bull; Penjaringan, Jakarta Utara</span><h2 class="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">Halo, ${escHtml(heroName)}</h2><p class="text-blue-100 text-sm sm:text-base mt-2 max-w-xl">${heroMsg}</p></div><svg class="wave-back absolute bottom-0 left-0 w-[200%] h-8 text-slate-50/50 pointer-events-none" viewBox="0 0 2880 80" preserveAspectRatio="none" aria-hidden="true"><path fill="currentColor" d="M0,40 C360,80 360,0 720,40 C1080,80 1080,0 1440,40 C1800,80 1800,0 2160,40 C2520,80 2520,0 2880,40 V80 H0Z"/></svg><svg class="wave-front absolute bottom-0 left-0 w-[200%] h-6 text-slate-50 pointer-events-none" viewBox="0 0 2880 80" preserveAspectRatio="none" aria-hidden="true"><path fill="currentColor" d="M0,40 C360,0 360,80 720,40 C1080,0 1080,80 1440,40 C1800,0 1800,80 2160,40 C2520,0 2520,80 2880,40 V80 H0Z"/></svg></div>`;
    document.getElementById('toolbar-filter-siswa').classList.toggle('hidden', isSiswa);
    

    const badgeText = {
        admin: 'Role: ADMIN (Super Akses)',
        guru: 'Role: GURU (Penilaian & Kelas)',
        tendik: 'Role: TENDIK (Administrasi & Mutasi)',
        siswa: 'Role: SISWA / ORTU (Profil & Rapor)'
    }[currentRole] || ('Role: ' + currentRole);

    document.getElementById('user-role-badge').textContent = badgeText;

    if (isSiswa) {
        document.getElementById('judul-daftar-siswa').textContent = 'Profil & Nilai Rapor Siswa';
        document.getElementById('stat-role-info').innerHTML = '<span class="w-2.5 h-2.5 rounded-full bg-blue-500"></span> Akses Siswa / Orang Tua';
    } else if (isGuru) {
        document.getElementById('judul-daftar-siswa').textContent = 'Data Peserta Didik';
        document.getElementById('stat-role-info').innerHTML = '<span class="w-2.5 h-2.5 rounded-full bg-amber-500"></span> Mode Guru Kelas';
    } else if (isTendik) {
        document.getElementById('judul-daftar-siswa').textContent = 'Data Peserta Didik';
        document.getElementById('stat-role-info').innerHTML = '<span class="w-2.5 h-2.5 rounded-full bg-indigo-500"></span> Mode Tata Usaha (Tendik)';
    } else {
        document.getElementById('judul-daftar-siswa').textContent = 'Data Peserta Didik';
        document.getElementById('stat-role-info').innerHTML = '<span class="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> Supabase RLS Aktif';
    }
}

async function showDashboard(user) {
    currentAuthUser = user;
    loginView.classList.add('hidden');
    dashboardView.classList.remove('hidden');

    const { data: profile } = await db
        .from('profiles')
        .select('nama_lengkap, role, perlu_aktivasi, terverifikasi, gagal_verifikasi')
        .eq('id', user.id)
        .maybeSingle();

    if (profile && profile.perlu_aktivasi) { tampilAktivasi(profile, user); return; }
    if (profile) {
        currentRole = (profile.role || 'siswa').toLowerCase();
        document.getElementById('user-name').textContent = profile.nama_lengkap || user.email;
    } else {
        currentRole = 'siswa';
        document.getElementById('user-name').textContent = user.email;
    }

    await loadMasterMapel();
    applyRoleDashboardChrome();
    buildNavMenu();
    document.getElementById('app-footer').classList.remove('hidden');
    loadSiswa();
    navTo('profil');
}

window.switchTab = function(tab) {
    if (currentRole !== 'admin') return;
    const tabs = ['siswa', 'rombel', 'mapel', 'pegawai', 'users', 'profil-pegawai', 'absensi', 'nilai', 'kunjungan', 'csv', 'riwayat', 'surat', 'mutasi', 'dashboard'];
    tabs.forEach(t => {
        const sec = document.getElementById('section-' + t);
        const btn = document.getElementById('tab-btn-' + t);
        if (sec) sec.classList.toggle('hidden', t !== tab);
        if (btn) {
            btn.className = (t === tab)
                ? 'px-4 py-2 rounded-xl text-sm font-bold bg-blue-700 text-white transition'
                : 'px-4 py-2 rounded-xl text-sm font-bold bg-white text-slate-600 hover:bg-slate-100 border border-slate-200 transition';
        }
    });
    if (tab === 'users') loadUsers();
    if (tab === 'pegawai') loadPegawai();
    if (tab === 'rombel') initRombelManagement();
    if (tab === 'absensi') initAbsensi();
};

async function resolveGuruAssignedRombels() {
    if (currentRole !== 'guru' || !currentAuthUser) {
        allowedGuruRombelNames = null;
        return;
    }
    const { data: pgList } = await db.from('master_pegawai').select('*');
    const myName = (document.getElementById('user-name').textContent || '').toLowerCase().trim();
    const myEmail = (currentAuthUser.email || '').toLowerCase().trim();
    const myPg = (pgList || []).find(r => r.user_id === currentAuthUser.id || r.profile_id === currentAuthUser.id)
        || (pgList || []).find(r => (r.email || '').toLowerCase().trim() === myEmail)
        || (pgList || []).find(r => (r.nama_lengkap || r.nama || '').toLowerCase().trim() === myName);

    const candidateIds = [String(currentAuthUser.id)];
    if (myPg && myPg.id !== undefined && myPg.id !== null) {
        candidateIds.push(String(myPg.id));
    }

    const { data: taList } = await db.from('tahun_ajaran').select('*');
    const activeTA = (taList || []).find(t => t.is_aktif) || (taList || [])[0];

    let rombelQuery = db.from('rombel').select('*');
    if (activeTA) rombelQuery = rombelQuery.eq('tahun_ajaran_id', activeTA.id);
    const { data: rombels } = await rombelQuery;

    const assignedSet = new Set();
    const rombelById = {};
    (rombels || []).forEach(r => {
        rombelById[String(r.id)] = r.nama_rombel;
        if (candidateIds.includes(String(r.wali_kelas_id))) {
            assignedSet.add(r.nama_rombel);
        }
    });

    if (myPg && myPg.id !== undefined && myPg.id !== null) {
        const { data: grRows } = await db
            .from('guru_rombel')
            .select('rombel_id')
            .eq('pegawai_id', myPg.id);
        (grRows || []).forEach(gr => {
            const rName = rombelById[String(gr.rombel_id)];
            if (rName) assignedSet.add(rName);
        });
    }

    allowedGuruRombelNames = [...assignedSet];
}

async function loadSiswa() {
    const tbody = document.getElementById('tabel-siswa');
    tbody.innerHTML = '<tr><td colspan="6" class="px-5 py-10 text-center text-slate-400">Menarik data dari Supabase...</td></tr>';

    await resolveGuruAssignedRombels();

    let hasil = [];
    let from = 0;
    const step = 1000;

    while (true) {
        const { data, error } = await db
            .from('master_siswa')
            .select('*')
            .order('rombel_saat_ini', { ascending: true })
            .order('nama_lengkap_siswa', { ascending: true })
            .order('id', { ascending: true })
            .range(from, from + step - 1);

        if (error) {
            tbody.innerHTML = `<tr><td colspan="6" class="px-5 py-10 text-center text-red-500">Error: ${error.message}</td></tr>`;
            return;
        }
        hasil = hasil.concat(data);
        if (data.length < step) break;
        from += step;
    }

    if (currentRole === 'guru' && Array.isArray(allowedGuruRombelNames)) {
        hasil = hasil.filter(s => allowedGuruRombelNames.includes(s.rombel_saat_ini));
        const infoEl = document.getElementById('stat-role-info');
        if (allowedGuruRombelNames.length > 0) {
            infoEl.innerHTML = `<span class="w-2.5 h-2.5 rounded-full bg-amber-500"></span> Tanggungan: ${escHtml(allowedGuruRombelNames.join(', '))}`;
        } else {
            infoEl.innerHTML = `<span class="w-2.5 h-2.5 rounded-full bg-red-500"></span> Belum ada rombel ditugaskan`;
        }
    }

    allSiswa = hasil;
    document.getElementById('stat-siswa').textContent = allSiswa.length.toLocaleString('id-ID');

    const rombelSet = [...new Set(allSiswa.map(s => s.rombel_saat_ini).filter(Boolean))].sort();
    document.getElementById('stat-rombel').textContent = rombelSet.length;

    const selectRombel = document.getElementById('filter-rombel');
    const currentVal = selectRombel.value;
    selectRombel.innerHTML = '<option value="">Semua Rombel (' + rombelSet.length + ')</option>' +
        rombelSet.map(r => `<option value="${escHtml(r)}">${escHtml(r)}</option>`).join('');
    selectRombel.value = currentVal;

    applyFilter();
}

function applyFilter() {
    const keyword = document.getElementById('search-input').value.toLowerCase().trim();
    const rombel = document.getElementById('filter-rombel').value;

    filteredSiswa = allSiswa.filter(s => {
        const matchRombel = !rombel || s.rombel_saat_ini === rombel;
        const matchKeyword = !keyword ||
            (s.nama_lengkap_siswa || '').toLowerCase().includes(keyword) ||
            (s.nomor_induk_siswa_nasional || '').toLowerCase().includes(keyword) ||
            (s.nomor_induk_peserta_didik || '').toLowerCase().includes(keyword);
        return matchRombel && matchKeyword;
    });

    currentPage = 1;
    renderTable();
}

function getEditButtonLabel() {
    if (currentRole === 'guru') return 'Ubah data';
    if (currentRole === 'tendik') return 'Ubah data';
    if (currentRole === 'siswa') return 'Lengkapi Data';
    return 'Ubah data';
}

function siswaCompleteness(s) {
    const ex = getExtra(s), a = ex.bagian_a || {}, b = ex.bagian_b || {}, c = ex.bagian_c || {};
    const anyFoto = [1, 2, 3, 4, 5, 6].map(k => getFotoUrlBySlot(s, k)).find(Boolean);
    const f = [s.alamat_siswa, s.nomor_telepon_siswa, s.tempat_lahir_siswa, s.tanggal_lahir_siswa, s.nomor_induk_kependudukan_siswa, s.golongan_darah_siswa, s.berat_badan_siswa, s.tinggi_badan_siswa, a.agama, a.kelurahan, a.kecamatan, s.nama_ayah, s.nama_ibu, s.pekerjaan_ayah, s.pekerjaan_ibu, b.nik, c.nik, anyFoto];
    const done = f.filter(v => String(v ?? '').trim() !== '').length;
    return { pct: Math.round(done / f.length * 100), missing: f.length - done };
}

function renderSiswaProfileCards() {
    const box = document.getElementById('siswa-profile-card');
    if (!allSiswa.length) {
        box.innerHTML = '<div class="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">Data siswa belum tertaut ke akun ini. Hubungi Tata Usaha sekolah.</div>';
        return;
    }
    box.innerHTML = allSiswa.map(s => {
        const a = getExtra(s).bagian_a || {};
        const foto = [6, 5, 4, 3, 2, 1].map(k => getFotoUrlBySlot(s, k)).find(Boolean);
        const cp = siswaCompleteness(s);
        const it = (l, v) => `<div><dt class="text-[11px] font-semibold text-slate-500">${l}</dt><dd class="text-sm font-bold text-slate-900 mt-0.5 break-words">${escHtml(v) || '-'}</dd></div>`;
        const alamat = [s.alamat_siswa, a.kelurahan, a.kecamatan].filter(Boolean).join(', ');
        return `<div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div class="p-5 sm:p-6 flex flex-col sm:flex-row gap-5">
                <div class="w-28 h-36 shrink-0 rounded-xl border border-slate-200 bg-slate-50 overflow-hidden flex items-center justify-center mx-auto sm:mx-0">
                    ${foto ? `<img src="${escHtml(foto)}" alt="Pas foto" class="w-full h-full object-cover">` : '<span class="text-[11px] text-slate-400 text-center px-2">Belum ada foto</span>'}
                </div>
                <div class="flex-1 min-w-0">
                    <h3 class="text-xl font-extrabold text-slate-900">${escHtml(s.nama_lengkap_siswa)}</h3>
                    <p class="text-sm text-slate-500 mt-0.5">Kelas ${escHtml(s.rombel_saat_ini) || '-'}</p>
                    <dl class="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 mt-4">
                        ${it('NISN', s.nomor_induk_siswa_nasional)}${it('NIPD', s.nomor_induk_peserta_didik)}
                        ${it('Tempat, tanggal lahir', [s.tempat_lahir_siswa, s.tanggal_lahir_siswa].filter(Boolean).join(', '))}${it('Nomor kontak', s.nomor_telepon_siswa)}
                        ${it('Alamat', alamat)}${it('Orang tua', [s.nama_ayah, s.nama_ibu].filter(Boolean).join(' & '))}
                    </dl>
                </div>
            </div>
            <div class="px-5 sm:px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-col md:flex-row md:items-center gap-4">
                <div class="flex-1">
                    <div class="flex justify-between text-xs font-bold text-slate-600 mb-1.5"><span>Kelengkapan data</span><span>${cp.pct}%</span></div>
                    <div class="pf-bar"><span style="width:${cp.pct}%"></span></div>
                    <p class="text-xs text-slate-500 mt-1.5">${cp.missing > 0 ? `${cp.missing} isian belum lengkap. Tekan Ubah data untuk melengkapinya.` : 'Seluruh isian utama sudah terisi.'}</p>
                </div>
                <div class="flex gap-2">
                    <button onclick="openDetail(${s.id})" class="bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-sm font-bold px-4 py-2.5 rounded-xl transition">Lihat profil &amp; rapor</button>
                    <button onclick="openEdit(${s.id})" class="bg-blue-700 hover:bg-blue-800 text-white text-sm font-bold px-4 py-2.5 rounded-xl transition">Ubah data</button>
                </div>
            </div>
        </div>`;
    }).join('');
}

function renderTable() {
    if (currentRole === 'siswa') { renderSiswaProfileCards(); return; }
    const tbody = document.getElementById('tabel-siswa');
    const totalPages = Math.max(1, Math.ceil(filteredSiswa.length / pageSize));
    const start = (currentPage - 1) * pageSize;
    const pageData = filteredSiswa.slice(start, start + pageSize);

    document.getElementById('filter-info').textContent =
        `Menampilkan ${filteredSiswa.length.toLocaleString('id-ID')} dari ${allSiswa.length.toLocaleString('id-ID')} siswa`;
    document.getElementById('page-info').textContent = `Halaman ${currentPage} dari ${totalPages}`;
    document.getElementById('btn-prev').disabled = currentPage <= 1;
    document.getElementById('btn-next').disabled = currentPage >= totalPages;

    if (pageData.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="px-5 py-10 text-center text-slate-400">Data siswa tidak ditemukan.</td></tr>';
        return;
    }

    const editLabel = getEditButtonLabel();
    const canPrint = currentRole !== 'siswa';

    tbody.innerHTML = pageData.map(s => `
        <tr class="hover:bg-slate-50 transition">
            <td class="px-5 py-3 text-xs font-medium text-slate-600">
                <div>${escHtml(s.nomor_induk_peserta_didik) || '-'}</div>
                <div class="text-slate-400">${escHtml(s.nomor_induk_siswa_nasional) || '-'}</div>
            </td>
            <td class="px-5 py-3 font-bold text-slate-900">${escHtml(s.nama_lengkap_siswa) || '-'}</td>
            <td class="px-5 py-3">${escHtml(s.jenis_kelamin_siswa) || '-'}</td>
            <td class="px-5 py-3">
                <span class="px-2.5 py-1 rounded-lg text-xs font-bold bg-blue-50 text-blue-700">${escHtml(s.rombel_saat_ini) || '-'}</span>
            </td>
            <td class="px-5 py-3">
                <span class="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700">${escHtml(s.status_siswa || 'Aktif')}</span>
            </td>
            <td class="px-5 py-3 text-right space-x-1 whitespace-nowrap">
                <button onclick="openDetail(${s.id})" class="text-xs font-bold text-blue-700 hover:bg-blue-100 bg-blue-50 px-2.5 py-1.5 rounded-lg transition">
                    ${currentRole === 'siswa' ? 'Lihat Profil & Rapor' : 'Detail'}
                </button>
                <button onclick="openEdit(${s.id})" class="text-xs font-bold text-amber-700 hover:bg-amber-100 bg-amber-50 px-2.5 py-1.5 rounded-lg transition">
                    ${editLabel}
                </button>
                ${canPrint ? `<button onclick="printBukuInduk(${s.id})" class="text-xs font-bold text-emerald-700 hover:bg-emerald-100 bg-emerald-50 px-2.5 py-1.5 rounded-lg transition">Cetak</button>` : ''}
            </td>
        </tr>
    `).join('');
}
