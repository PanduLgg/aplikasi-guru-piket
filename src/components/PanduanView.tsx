import React, { useState } from 'react';
import { 
  HelpCircle, 
  Clock, 
  UserX, 
  ClipboardCheck, 
  FileCheck2, 
  FileSpreadsheet, 
  Database, 
  Users, 
  Bell, 
  CheckCircle2, 
  BookOpen, 
  Download, 
  Printer, 
  Sparkles,
  ChevronRight,
  ShieldAlert,
  Wifi,
  Search
} from 'lucide-react';

type SectionKey = 'all' | 'piket' | 'absen_guru' | 'absensi_siswa' | 'rekap' | 'admin';

export const PanduanView: React.FC = () => {
  const [activeCategory, setActiveCategory] = useState<SectionKey>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const guides = [
    {
      id: 'dashboard',
      category: 'piket',
      title: '1. Dashboard & Bel Sekolah Otomatis',
      icon: Clock,
      iconColor: 'text-amber-500',
      badge: 'Guru Piket & Admin',
      summary: 'Pemantauan jadwal KBM aktif, daftar petugas guru piket hari ini, jam digital, serta sirine bel sekolah.',
      steps: [
        'Lihat status KBM aktif hari ini pada Jam Digital Real-time di bagian atas Dashboard.',
        'Sistem secara otomatis menampilkan Jam KBM ke-berapa yang sedang berlangsung beserta sisa waktu sesi.',
        'Klik tombol "Bunyikan Bel Piket" atau "Pilih Bel Khusus" untuk memperdengarkan sirine pergantian jam ke seluruh area sekolah.',
        'Pantau Ringkasan Statistik Harian: Total Siswa Izin/Sakit/Alfa, Jumlah Guru Tidak Hadir, dan Persentase Kehadiran Siswa.',
        'Gunakan Pratinjau Jadwal Hari Ini / Besok untuk melihat alokasi sesi KBM dan daftar Guru Piket yang bertugas.'
      ]
    },
    {
      id: 'absen_guru',
      category: 'absen_guru',
      title: '2. Pencatatan Guru Tidak Hadir (Absen Guru)',
      icon: UserX,
      iconColor: 'text-rose-500',
      badge: 'Menu Utama Guru Piket',
      summary: 'Mencatat guru mata pelajaran yang berhalangan hadir, kelas yang ditinggalkan, alasan, serta tugas pengganti.',
      steps: [
        'Buka menu "Absen Guru" yang terletak langsung setelah Dashboard di bilah navigasi utama.',
        'Klik tombol "Tambah Catatan Guru Tidak Hadir" untuk membuka form pencatatan.',
        'Pilih Nama Guru dari daftar guru yang telah terdata di sistem, lalu tentukan Mata Pelajaran & Kelas yang terdampak.',
        'Pilih Alasan Berhalangan (Izin, Sakit, Tugas Luar, Dinas) dan isi rincian Tugas Pengganti/Instruksi Siswa.',
        'Klik "Simpan Data Guru Absen". Data akan langsung tersimpan di Cloud Firestore dan muncul di Dashboard & Rekap Harian.'
      ]
    },
    {
      id: 'absensi_siswa',
      category: 'absensi_siswa',
      title: '3. Presensi Harian Siswa per Kelas',
      icon: ClipboardCheck,
      iconColor: 'text-emerald-600',
      badge: 'Alur Pagi Hari',
      summary: 'Pencatatan absensi harian siswa sekolah secara cepat dan akurat dengan sistem Auto-Hadir.',
      steps: [
        'Pilih menu "Absensi Siswa" pada bilah navigasi topbar.',
        'Gunakan Dropdown Pilih Kelas (contoh: X AKL 1, XI DKV 2, XII BDP 1).',
        'Secara default, seluruh siswa pada kelas tersebut diset berstatus HADIR (Auto-Hadir).',
        'Cukup klik tombol status S (Sakit), I (Izin), atau A (Alfa) bagi siswa yang tidak hadir, lalu isi keterangan bila perlu.',
        'Klik "Simpan Absensi Kelas". Sistem langsung memperbarui statistik rekap secara nasional di Cloud.'
      ]
    },
    {
      id: 'izin_kbm',
      category: 'absensi_siswa',
      title: '4. Penerbitan Surat Izin KBM & Dispensasi',
      icon: FileCheck2,
      iconColor: 'text-indigo-600',
      badge: 'Layanan Siswa',
      summary: 'Mencetak atau menyimpan surat izin keluar kelas, izin pulang awal, maupun dispensasi kegiatan siswa.',
      steps: [
        'Buka menu "Absensi Siswa" -> pilih "Surat Izin KBM".',
        'Ketikkan Nama Siswa atau NIS pada pencarian cepat untuk memilih data siswa.',
        'Tentukan Jenis Izin (Izin Keluar Lingkungan Sekolah, Dispensasi Organisasi/Lomba, atau Pulang Lebih Awal).',
        'Isi Alasan Izin & Jam Berlaku Izin.',
        'Klik "Cetak Surat Izin" untuk langsung mencetak nota fisik atau klik "Simpan & Buat Baru" untuk mengarsipkan ke database.'
      ]
    },
    {
      id: 'rekap',
      category: 'rekap',
      title: '5. Rekap Laporan Harian & Bulanan (Export PDF / Excel)',
      icon: FileSpreadsheet,
      iconColor: 'text-blue-600',
      badge: 'Pelaporan & Arsip',
      summary: 'Monitoring laporan kehadiran harian, rekap ketidakhadiran per bulan, serta ekspor dokumen resmi.',
      steps: [
        'Buka menu "Rekap Laporan" -> "Rekap Harian Piket" atau "Rekap Bulanan".',
        'Filter laporan berdasarkan Tanggal, Bulan, atau Kelas spesifik.',
        'Tinjau Rincian Siswa Tidak Masuk, Guru Absen, serta Prosentase Kehadiran per Tingkat/Jurusan.',
        'Klik tombol "Export Excel (.xlsx)" atau "Cetak / Download PDF" untuk mencetak dokumen resmi laporan piket sekolah.',
        'Dokumen yang dicetak sudah dilengkapi KOP Sekolah SMK EKONOMIKA DEPOK dan kolom tanda tangan Guru Piket.'
      ]
    },
    {
      id: 'master_data',
      category: 'admin',
      title: '6. Kelola Database (Master Data & Impor CSV)',
      icon: Database,
      iconColor: 'text-emerald-700',
      badge: 'Super Admin Only',
      summary: 'Pengelolaan data induk Siswa, Guru, Jam KBM, Jadwal Guru Piket, dan fasilitas Impor CSV masal.',
      steps: [
        'Akses menu "Kelola Pengaturan" -> "Kelola Database" (Khusus akun Super Admin).',
        'Kelola Data Siswa & Guru: Tambah manual, edit nama/NIS/NIP/Mata Pelajaran, atau hapus data.',
        'Atur Jadwal KBM & Guru Piket: Tentukan jam KBM per hari serta daftar Guru Piket bertugas (Senin - Sabtu).',
        'Impor Masal via CSV: Unduh Template CSV resmi, isi data puluhan/ratusan siswa/guru di Microsoft Excel, lalu unggah file ke sistem.',
        'Gunakan tombol "Simpan Perubahan Guru Piket" untuk menyinkronkan seluruh perubahan ke Dashboard secara instan.'
      ]
    },
    {
      id: 'users',
      category: 'admin',
      title: '7. Kelola Pengguna System & Keamanan',
      icon: Users,
      iconColor: 'text-purple-600',
      badge: 'Super Admin Only',
      summary: 'Manajemen akun login Guru Piket dan Super Admin beserta kontrol otentikasi password.',
      steps: [
        'Buka menu "Kelola Pengaturan" -> "Kelola Pengguna System".',
        'Tambah Akun Baru untuk Guru Piket atau Super Admin dengan mengisikan Nama, Username, dan Password.',
        'Reset Password atau Ubah Hak Akses (Role) pengguna bila terjadi kepengurusan/rotasi piket baru.',
        'Hapus akun pengguna yang sudah tidak aktif atau lulus.'
      ]
    }
  ];

  const filteredGuides = guides.filter((g) => {
    const matchesCategory = activeCategory === 'all' || g.category === activeCategory;
    const matchesSearch = 
      g.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      g.summary.toLowerCase().includes(searchQuery.toLowerCase()) ||
      g.steps.some(s => s.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-blue-950 via-blue-900 to-indigo-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-blue-800/80 relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/20 text-amber-300 text-xs font-black tracking-wider uppercase border border-amber-400/30">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Panduan Resmi Sistem</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              Panduan Operasional Aplikasi Guru Piket
            </h1>
            <p className="text-xs sm:text-sm text-blue-200 leading-relaxed font-medium">
              Petunjuk penggunaan lengkap, alur kerja harian, dan tata cara pengelolaan presensi siswa, catatan guru absen, serta pangkalan data sekolah SMK EKONOMIKA DEPOK.
            </p>
          </div>

          <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/15 text-xs space-y-1.5 shrink-0 max-w-xs">
            <div className="flex items-center gap-2 text-amber-300 font-extrabold">
              <Wifi className="w-4 h-4" />
              <span>Sinkronisasi Otomatis</span>
            </div>
            <p className="text-blue-100 text-[11px] leading-tight">
              Semua input data dari HP atau laptop Guru Piket tersimpan di Cloud Database Firestore secara real-time.
            </p>
          </div>
        </div>
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-2.5 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
          <button
            onClick={() => setActiveCategory('all')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer whitespace-nowrap ${
              activeCategory === 'all'
                ? 'bg-blue-950 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            Semua Panduan
          </button>
          <button
            onClick={() => setActiveCategory('piket')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer whitespace-nowrap ${
              activeCategory === 'piket'
                ? 'bg-blue-950 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            Dashboard & Bel
          </button>
          <button
            onClick={() => setActiveCategory('absen_guru')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer whitespace-nowrap ${
              activeCategory === 'absen_guru'
                ? 'bg-blue-950 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            Absen Guru
          </button>
          <button
            onClick={() => setActiveCategory('absensi_siswa')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer whitespace-nowrap ${
              activeCategory === 'absensi_siswa'
                ? 'bg-blue-950 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            Absensi Siswa & Izin
          </button>
          <button
            onClick={() => setActiveCategory('rekap')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer whitespace-nowrap ${
              activeCategory === 'rekap'
                ? 'bg-blue-950 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            Rekap Laporan
          </button>
          <button
            onClick={() => setActiveCategory('admin')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer whitespace-nowrap ${
              activeCategory === 'admin'
                ? 'bg-blue-950 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            Pengaturan Database
          </button>
        </div>
      </div>

      {/* Guide Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filteredGuides.length === 0 ? (
          <div className="md:col-span-2 bg-white p-8 rounded-3xl border border-slate-200 text-center space-y-2">
            <HelpCircle className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-700">Panduan tidak ditemukan</p>
            <p className="text-xs text-slate-500">Coba gunakan kata kunci pencarian yang lain.</p>
          </div>
        ) : (
          filteredGuides.map((guide) => {
            const IconComponent = guide.icon;
            return (
              <div 
                key={guide.id} 
                className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 bg-slate-100 rounded-2xl">
                        <IconComponent className={`w-6 h-6 ${guide.iconColor}`} />
                      </div>
                      <div>
                        <h3 className="text-base font-extrabold text-slate-900 leading-snug">
                          {guide.title}
                        </h3>
                        <span className="text-[10px] font-black text-amber-700 uppercase tracking-wide bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200/60 inline-block mt-0.5">
                          {guide.badge}
                        </span>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed font-medium">
                    {guide.summary}
                  </p>

                  <div className="bg-slate-50/80 rounded-2xl p-4 border border-slate-100 space-y-2.5">
                    <span className="text-[11px] font-black uppercase text-slate-700 tracking-wider block">
                      Langkah-langkah Pelaksanaan:
                    </span>
                    <ul className="space-y-2">
                      {guide.steps.map((step, idx) => (
                        <li key={idx} className="flex items-start gap-2.5 text-xs text-slate-700">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <span className="leading-snug">{step}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Checklist Ringkasan Alur Kerja Harian */}
      <div className="bg-gradient-to-br from-slate-900 to-blue-950 text-white rounded-3xl p-6 sm:p-8 shadow-lg border border-slate-800 space-y-4">
        <div className="flex items-center gap-2 text-amber-400 font-extrabold text-sm uppercase tracking-wider">
          <BookOpen className="w-5 h-5" />
          <span>Checklist Alur Kerja Harian Guru Piket (SMK EKONOMIKA DEPOK)</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          <div className="bg-white/5 border border-white/10 p-4 rounded-2xl space-y-2">
            <div className="flex items-center gap-2 font-bold text-xs text-amber-300">
              <span className="w-5 h-5 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center font-black text-[11px]">1</span>
              <span>Pagi Hari (06.30 - 07.15)</span>
            </div>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              Login ke sistem, pantau Jam Digital & Bel Sekolah, lalu rekap data absensi siswa yang dikirimkan masing-masing ketua kelas di menu <strong>Absensi Siswa</strong>.
            </p>
          </div>

          <div className="bg-white/5 border border-white/10 p-4 rounded-2xl space-y-2">
            <div className="flex items-center gap-2 font-bold text-xs text-blue-300">
              <span className="w-5 h-5 rounded-full bg-blue-400 text-slate-950 flex items-center justify-center font-black text-[11px]">2</span>
              <span>Saat KBM Berlangsung</span>
            </div>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              Catat nama guru yang tidak hadir di menu <strong>Absen Guru</strong> beserta tugasnya, serta terbitkan <strong>Surat Izin KBM</strong> bagi siswa yang berkepentingan keluar.
            </p>
          </div>

          <div className="bg-white/5 border border-white/10 p-4 rounded-2xl space-y-2">
            <div className="flex items-center gap-2 font-bold text-xs text-emerald-300">
              <span className="w-5 h-5 rounded-full bg-emerald-400 text-slate-950 flex items-center justify-center font-black text-[11px]">3</span>
              <span>Akhir Hari Piket</span>
            </div>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              Cetak atau ekspor <strong>Rekap Harian Piket</strong> ke PDF/Excel sebagai laporan pertanggungjawaban kegiatan piket harian kepada Kepala Sekolah / Waka Kurikulum.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
