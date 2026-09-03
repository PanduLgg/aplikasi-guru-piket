import { ClassModel, Teacher, Student, PiketScheduleDay, ViolationRule } from '../types';

export const INITIAL_VIOLATION_RULES: ViolationRule[] = [
  // 1. KEDISIPLINAN
  {
    id: 'rule-d01',
    code: 'D01',
    category: 'Kedisiplinan',
    name: 'Terlambat hadir ke sekolah (1 - 15 Menit)',
    points: 5,
    defaultSanction: 'Teguran lisan, pencatatan di piket & pembinaan literasi/merapikan lingkungan',
    description: 'Datang melewati batas bel masuk pukul 07.00 WIB'
  },
  {
    id: 'rule-d02',
    code: 'D02',
    category: 'Kedisiplinan',
    name: 'Terlambat hadir ke sekolah (> 15 Menit)',
    points: 10,
    defaultSanction: 'Surat izin masuk bersyarat, tugas pembersihan area piket, dan peringatan tertulis',
    description: 'Datang lebih dari 15 menit setelah jam pelajaran dimulai'
  },
  {
    id: 'rule-d03',
    code: 'D03',
    category: 'Kedisiplinan',
    name: 'Membolos / Meninggalkan jam pelajaran KBM tanpa izin (Cabut)',
    points: 20,
    defaultSanction: 'Pemanggilan wali kelas, tugas mandiri mata pelajaran terkait, & pembinaan kedisiplinan',
    description: 'Keluar kelas saat jam KBM berlangsung tanpa surat izin guru piket/pengajar'
  },
  {
    id: 'rule-d04',
    code: 'D04',
    category: 'Kedisiplinan',
    name: 'Keluar dari lingkungan/gerbang sekolah tanpa surat izin resmi Guru Piket',
    points: 25,
    defaultSanction: 'Panggilan wali kelas, surat pernyataan tidak mengulangi, dan notifikasi orang tua',
    description: 'Menerobos gerbang sekolah atau memanjat pagar saat jam aktif sekolah'
  },
  {
    id: 'rule-d05',
    code: 'D05',
    category: 'Kedisiplinan',
    name: 'Tidak mengikuti Upacara Bendera / Apel Pagi / Tadarus & Dhuha',
    points: 10,
    defaultSanction: 'Baris di barisan khusus pembinaan upacara & tugas kebersihan',
    description: 'Menghindar atau bersembunyi di kantin/toilet saat kegiatan pembiasaan pagi'
  },
  {
    id: 'rule-d06',
    code: 'D06',
    category: 'Kedisiplinan',
    name: 'Tidak masuk sekolah tanpa keterangan sah (Alfa / Bolos Sekolah)',
    points: 10,
    defaultSanction: 'Peringatan wali kelas & klarifikasi kehadiran dengan orang tua',
    description: 'Absen tanpa surat dokter / surat resmi izin orang tua'
  },

  // 2. KERAPIHAN
  {
    id: 'rule-k01',
    code: 'K01',
    category: 'Kerapihan',
    name: 'Seragam tidak sesuai ketentuan jadwal hari sekolah',
    points: 10,
    defaultSanction: 'Teguran lisan & diminta memakai seragam yang sesuai keesokan harinya',
    description: 'Memakai seragam yang salah jadwal (misal Senin wajib Putih Abu-abu)'
  },
  {
    id: 'rule-k02',
    code: 'K02',
    category: 'Kerapihan',
    name: 'Atribut seragam tidak lengkap (Dasi, Ikat Pinggang, Kaos Kaki, Sepatu Hitam)',
    points: 5,
    defaultSanction: 'Pencatatan pelanggaran atribut & pembinaan kerapihan diri',
    description: 'Tidak memakai dasi sekolah, ikat pinggang standar, atau sepatu tidak sesuai aturan'
  },
  {
    id: 'rule-k03',
    code: 'K03',
    category: 'Kerapihan',
    name: 'Baju seragam dikeluarkan / tidak rapi / rok/celana tidak standar',
    points: 5,
    defaultSanction: 'Merapikan seragam saat itu juga di hadapan guru piket',
    description: 'Seragam ketat/pensil, baju dikeluarkan untuk putra, atau rok terlalu pendek'
  },
  {
    id: 'rule-k04',
    code: 'K04',
    category: 'Kerapihan',
    name: 'Rambut gondrong / tidak rapi / diwarnai / dicat (Siswa Putra)',
    points: 15,
    defaultSanction: 'Peringatan tertulis dengan batas waktu maksimal 2 hari untuk merapikan/menghitamkan',
    description: 'Rambut menyentuh kerah baju, telinga, atau memakai warna rambut non-alami'
  },
  {
    id: 'rule-k05',
    code: 'K05',
    category: 'Kerapihan',
    name: 'Make-up berlebihan / Memakai perhiasan mencolok / Bertindik (Putra)',
    points: 10,
    defaultSanction: 'Menghapus riasan wajah / penahanan aksesoris & diserahkan kepada orang tua',
    description: 'Lipstick/eyeliner tebal, kuteks kuku, anting bagi putra, atau aksesoris berlebihan'
  },
  {
    id: 'rule-k06',
    code: 'K06',
    category: 'Kerapihan',
    name: 'Memakai jaket/sweater/hoodie di dalam area KBM tanpa surat dispensasi medis',
    points: 5,
    defaultSanction: 'Penitipan jaket/hoodie di ruang piket sampai jam pulang sekolah',
    description: 'Menggunakan pakaian luar di area kelas/sekolah saat cuaca normal'
  },

  // 3. ETIKA & PERILAKU
  {
    id: 'rule-e01',
    code: 'E01',
    category: 'Etika & Perilaku',
    name: 'Menggunakan Handphone / Bermain Game saat KBM tanpa instruksi guru',
    points: 10,
    defaultSanction: 'Penyitaan HP sementara di ruang piket sampai jam kepulangan KBM',
    description: 'Membuka media sosial/game saat pembelajaran tatap muka berlangsung'
  },
  {
    id: 'rule-e02',
    code: 'E02',
    category: 'Etika & Perilaku',
    name: 'Membuang sampah sembarangan / Tidak menjaga kebersihan kelas/sekolah',
    points: 5,
    defaultSanction: 'Kerja bakti pembersihan area sekitar / Operasi semut',
    description: 'Membuang plastik makanan di laci meja atau area taman sekolah'
  },
  {
    id: 'rule-e03',
    code: 'E03',
    category: 'Etika & Perilaku',
    name: 'Berbicara kasar, kotor, atau bersikap tidak sopan kepada Guru/Karyawan',
    points: 25,
    defaultSanction: 'Pembinaan khusus guru BK, permohonan maaf tertulis, & panggilan wali kelas',
    description: 'Mengumpat, berkata tidak pantas, atau melawan arahan guru secara sengaja'
  },
  {
    id: 'rule-e04',
    code: 'E04',
    category: 'Etika & Perilaku',
    name: 'Mencoret-coret fasilitas sekolah (Meja, Kursi, Pintu, Dinding Sekolah)',
    points: 20,
    defaultSanction: 'Membersihkan dan mengecat kembali fasilitas yang dirusak',
    description: 'Vandalisme sarana prasarana sekolah'
  },
  {
    id: 'rule-e05',
    code: 'E05',
    category: 'Etika & Perilaku',
    name: 'Membuat keributan / Mengganggu kenyamanan kelas lain saat KBM',
    points: 10,
    defaultSanction: 'Teguran lisan & penugasan edukatif di perpustakaan/ruang piket',
    description: 'Bermain bola di koridor atau berteriak-teriak saat jam belajar'
  },

  // 4. PELANGGARAN BERAT
  {
    id: 'rule-b01',
    code: 'B01',
    category: 'Pelanggaran Berat',
    name: 'Merokok / Membawa Rokok / Vape / Pod di dalam dan radius 100m sekolah',
    points: 50,
    defaultSanction: 'Surat Peringatan 2 (SP 2), Pemanggilan Orang Tua Langsung, & Pembinaan Disiplin',
    description: 'Kedapatan merokok tembakau ataupun rokok elektrik (vape)'
  },
  {
    id: 'rule-b02',
    code: 'B02',
    category: 'Pelanggaran Berat',
    name: 'Berkelahi / Memicu Tawuran Antar Pelajar / Membawa Senjata Tajam',
    points: 100,
    defaultSanction: 'Surat Peringatan 3 (SP 3) / Konferensi Kasus Pleno Dewan Guru / Skorsing Berat',
    description: 'Tindakan kekerasan fisik secara berkelompok atau membawa senjata berbahaya'
  },
  {
    id: 'rule-b03',
    code: 'B03',
    category: 'Pelanggaran Berat',
    name: 'Perundungan (Bullying) Fisik, Verbal, atau Cyberbullying',
    points: 75,
    defaultSanction: 'Surat Peringatan 2 (SP 2), Pendampingan Khusus BK, & Panggilan Orang Tua',
    description: 'Mengintimidasi, mempermalukan, atau menyakiti teman sebaya secara berulang'
  },
  {
    id: 'rule-b04',
    code: 'B04',
    category: 'Pelanggaran Berat',
    name: 'Membawa, Meminum Miras / Membawa / Mengedarkan Narkoba & Obat Terlarang',
    points: 100,
    defaultSanction: 'Konferensi Kasus & Dikembalikan Langsung kepada Orang Tua (Dikeluarkan)',
    description: 'Penyalahgunaan zat psikotropika terlarang di lingkungan sekolah'
  },
  {
    id: 'rule-b05',
    code: 'B05',
    category: 'Pelanggaran Berat',
    name: 'Melakukan Tindakan Asusila / Membawa / Menyebarkan Konten Pornografi',
    points: 100,
    defaultSanction: 'Konferensi Kasus / Penyerahan kepada Orang Tua / Sanksi Berat',
    description: 'Pelecehan seksual atau kepemilikan materi pornografi di lingkungan sekolah'
  },
  {
    id: 'rule-b06',
    code: 'B06',
    category: 'Pelanggaran Berat',
    name: 'Mencuri / Mengambil barang milik teman, guru, atau aset sekolah tanpa izin',
    points: 50,
    defaultSanction: 'Ganti rugi penuh, Surat Peringatan 2 (SP 2), & Pemanggilan Orang Tua',
    description: 'Tindakan pencurian uang, perangkat elektronik, atau perlengkapan sekolah'
  }
];

export const INITIAL_CLASSES: ClassModel[] = [
  // Kelas X
  { id: 'cls-x-akl', name: 'X AKL', grade: 'X', department: 'AKL' },
  { id: 'cls-x-dkv', name: 'X DKV', grade: 'X', department: 'DKV' },
  { id: 'cls-x-mplb', name: 'X MPLB', grade: 'X', department: 'MPLB' },
  { id: 'cls-x-ph1', name: 'X PH 1', grade: 'X', department: 'PH' },
  { id: 'cls-x-ph2', name: 'X PH 2', grade: 'X', department: 'PH' },
  
  // Kelas XI
  { id: 'cls-xi-akl', name: 'XI AKL', grade: 'XI', department: 'AKL' },
  { id: 'cls-xi-dkv', name: 'XI DKV', grade: 'XI', department: 'DKV' },
  { id: 'cls-xi-mplb', name: 'XI MPLB', grade: 'XI', department: 'MPLB' },
  { id: 'cls-xi-phl', name: 'XI PHL', grade: 'XI', department: 'PH' },

  // Kelas XII
  { id: 'cls-xii-akl', name: 'XII AKL', grade: 'XII', department: 'AKL' },
  { id: 'cls-xii-dkv', name: 'XII DKV', grade: 'XII', department: 'DKV' },
  { id: 'cls-xii-mplb1', name: 'XII MPLB 1', grade: 'XII', department: 'MPLB' },
  { id: 'cls-xii-mplb2', name: 'XII MPLB 2', grade: 'XII', department: 'MPLB' },
  { id: 'cls-xii-ph1', name: 'XII PH 1', grade: 'XII', department: 'PH' },
  { id: 'cls-xii-ph2', name: 'XII PH 2', grade: 'XII', department: 'PH' },
];

export const INITIAL_TEACHERS: Teacher[] = [
  { id: 'tch-1', code: '1', name: 'Mardiana, S.Pd.I., M.Pd', subject: 'Pendidikan Agama Islam' },
  { id: 'tch-2', code: '2', name: 'Abdul Alim, S.Pd.I., M.Pd', subject: 'Pendidikan Agama Islam' },
  { id: 'tch-3', code: '3', name: 'Pano Sanusi, S.Pd.I', subject: 'Pendidikan Agama Islam' },
  { id: 'tch-4', code: '4', name: 'Blasus Pangestu, M.Pd', subject: 'Pendidikan Pancasila' },
  { id: 'tch-5', code: '5', name: 'Gojali, S.Pd.', subject: 'Pendidikan Pancasila' },
  { id: 'tch-6', code: '6', name: 'Dantri Anjani, S.Hum', subject: 'Bahasa Indonesia' },
  { id: 'tch-7', code: '7', name: 'Eti Susanti, S.Pd.I', subject: 'Bahasa Indonesia' },
  { id: 'tch-8', code: '8', name: 'Diah Ayu Iestari, S.Pd', subject: 'IPAS' },
  { id: 'tch-9', code: '9', name: 'Somaji, S.Pd', subject: 'Pendidikan Jasmani, Olahraga, dan Kesehatan' },
  { id: 'tch-10', code: '10', name: 'Restu Adigunawan, S.Pd', subject: 'Pendidikan Jasmani, Olahraga, dan Kesehatan' },
  { id: 'tch-11', code: '11', name: 'Ana K. Karolina, SS', subject: 'Bahasa Inggris' },
  { id: 'tch-12', code: '12', name: 'Andi Setiawan', subject: 'Bahasa Inggris' },
  { id: 'tch-13', code: '13', name: 'Putut Djatmiko B., M.Pd', subject: 'Matematika' },
  { id: 'tch-14', code: '14', name: 'Dewi Agustia Ningsih, M.Pd', subject: 'Matematika' },
  { id: 'tch-15', code: '15', name: 'Alya Alfianti W., S.Pd', subject: 'Matematika' },
  { id: 'tch-16', code: '16', name: 'Drs. Hamdan Fahmi', subject: 'Matematika / Sejarah' },
  { id: 'tch-17', code: '17', name: 'Ahmad Fauzi', subject: 'Informatika / Koding & AI' },
  { id: 'tch-18', code: '18', name: 'Pandu Linggar Kumara', subject: 'Spreadsheet / Akuntansi / Mulok' },
  { id: 'tch-19', code: '19', name: 'Noval Darisman', subject: 'Komputer Akuntansi (Accurate)' },
  { id: 'tch-20', code: '20', name: 'Eli Priyanti, SE', subject: 'Akuntansi Keuangan / K3LH' },
  { id: 'tch-21', code: '21', name: 'Arfa Rayda, SE', subject: 'Ekonomi Bisnis & Administrasi' },
  { id: 'tch-22', code: '22', name: 'Yulyati Amalia, SE, M.Pd', subject: 'Akuntansi Dasar & Keuangan' },
  { id: 'tch-23', code: '23', name: 'Hamiah Ardiyani, S.Sos', subject: 'Pengelolaan Sarpras / Sejarah' },
  { id: 'tch-24', code: '24', name: 'Sofyati, S.Pd', subject: 'Pengelolaan SDM & Ekonomi Bisnis' },
  { id: 'tch-25', code: '25', name: 'Bana Yunita Anggraeni, M.Pd', subject: 'Humas & Protokolan / Mulok' },
  { id: 'tch-26', code: '26', name: 'Suprihatin, M.Pd', subject: 'Pengelolaan Administrasi Umum' },
  { id: 'tch-27', code: '27', name: 'Chef Diki', subject: 'Pilihan (F&B Product)' },
  { id: 'tch-28', code: '28', name: 'Irvan, SS.', subject: 'Bahasa Jepang' },
  { id: 'tch-29', code: '29', name: 'Rica Fathiya, S.Tr.Par.', subject: 'Food & Beverage Service' },
  { id: 'tch-30', code: '30', name: 'Rizki Kurniawan', subject: 'Sanitasi & Hygiene / Laundry' },
  { id: 'tch-31', code: '31', name: 'Muhammad Faisal, SE', subject: 'Housekeeping / F&B Service' },
  { id: 'tch-32', code: '32', name: 'Zainuri Wajir, S.Tr.Par', subject: 'Front Office / Editing Digital' },
  { id: 'tch-33', code: '33', name: 'Diyoto, S.Kom', subject: 'Fotografi / PJOK / Informatika' },
  { id: 'tch-34', code: '34', name: 'Irwanto, S.Kom', subject: 'Desain Publikasi / Teknologi Perkatoran' },
  { id: 'tch-35', code: '35', name: 'Fajar Fadlilah Salya', subject: 'Videografi / Komputer Grafis' },
  { id: 'tch-36', code: '36', name: 'Dimas Gidane, S.Kom', subject: 'Perangkat Lunak UI/UX' },
];

export const INITIAL_STUDENTS: Student[] = [
  // Sample students for X AKL
  { id: 'std-101', nis: '26271001', name: 'Aditya Pratama', classId: 'cls-x-akl', className: 'X AKL', gender: 'L' },
  { id: 'std-102', nis: '26271002', name: 'Anisa Rahmawati', classId: 'cls-x-akl', className: 'X AKL', gender: 'P' },
  { id: 'std-103', nis: '26271003', name: 'Bagus Setyo', classId: 'cls-x-akl', className: 'X AKL', gender: 'L' },
  { id: 'std-104', nis: '26271004', name: 'Citra Dewi', classId: 'cls-x-akl', className: 'X AKL', gender: 'P' },
  { id: 'std-105', nis: '26271005', name: 'Daffa Rizky', classId: 'cls-x-akl', className: 'X AKL', gender: 'L' },

  // Sample students for X DKV
  { id: 'std-106', nis: '26271006', name: 'Eka Putri', classId: 'cls-x-dkv', className: 'X DKV', gender: 'P' },
  { id: 'std-107', nis: '26271007', name: 'Fajar Nugraha', classId: 'cls-x-dkv', className: 'X DKV', gender: 'L' },
  { id: 'std-108', nis: '26271008', name: 'Gita Gutawa', classId: 'cls-x-dkv', className: 'X DKV', gender: 'P' },
  { id: 'std-109', nis: '26271009', name: 'Haikal Azhar', classId: 'cls-x-dkv', className: 'X DKV', gender: 'L' },

  // Sample students for XI AKL
  { id: 'std-110', nis: '25261010', name: 'Indah Permata', classId: 'cls-xi-akl', className: 'XI AKL', gender: 'P' },
  { id: 'std-111', nis: '25261011', name: 'Joko Susilo', classId: 'cls-xi-akl', className: 'XI AKL', gender: 'L' },
  { id: 'std-112', nis: '25261012', name: 'Kania Safitri', classId: 'cls-xi-akl', className: 'XI AKL', gender: 'P' },

  // Sample students for XII DKV
  { id: 'std-113', nis: '24251013', name: 'Lutfi Hakim', classId: 'cls-xii-dkv', className: 'XII DKV', gender: 'L' },
  { id: 'std-114', nis: '24251014', name: 'Maya Nabila', classId: 'cls-xii-dkv', className: 'XII DKV', gender: 'P' },
  { id: 'std-115', nis: '24251015', name: 'Naufal Faris', classId: 'cls-xii-dkv', className: 'XII DKV', gender: 'L' },
];

export const PIKET_SCHEDULE: Record<string, PiketScheduleDay> = {
  SENIN: {
    dayName: 'SENIN',
    teachers: ['Dantri Anjani, S.Hum.', 'Pano Sanusi, S.Pd.I.', 'Arfa Rayda, SE.'],
    periods: [
      { periodNumber: 0, timeRange: '06.30 - 07.00', startTime: '06:30', endTime: '07:00', activityName: 'Upacara Pengibaran Bendera' },
      { periodNumber: 1, timeRange: '07.00 - 07.40', startTime: '07:00', endTime: '07:40' },
      { periodNumber: 2, timeRange: '07.40 - 08.20', startTime: '07:40', endTime: '08:20' },
      { periodNumber: 3, timeRange: '08.20 - 09.00', startTime: '08:20', endTime: '09:00' },
      { periodNumber: 4, timeRange: '09.00 - 09.40', startTime: '09:00', endTime: '09:40' },
      { periodNumber: -1, timeRange: '09.40 - 10.00', startTime: '09:40', endTime: '10:00', activityName: 'Istirahat' },
      { periodNumber: 5, timeRange: '10.00 - 10.40', startTime: '10:00', endTime: '10:40' },
      { periodNumber: 6, timeRange: '10.40 - 11.20', startTime: '10:40', endTime: '11:20' },
      { periodNumber: 7, timeRange: '11.20 - 12.00', startTime: '11:20', endTime: '12:00' },
      { periodNumber: -2, timeRange: '12.00 - 13.00', startTime: '12:00', endTime: '13:00', activityName: 'Sholat Dzuhur' },
      { periodNumber: 8, timeRange: '13.00 - 13.35', startTime: '13:00', endTime: '13:35' },
      { periodNumber: 9, timeRange: '13.35 - 14.10', startTime: '13:35', endTime: '14:10' },
      { periodNumber: 10, timeRange: '14.10 - 14.45', startTime: '14:10', endTime: '14:45' },
    ],
  },
  SELASA: {
    dayName: 'SELASA',
    teachers: ['Eti Susanti, S.Pd.', 'Hamiah Ardiyani, S.Sos.', 'Eli Priyanti, S.E.'],
    periods: [
      { periodNumber: 0, timeRange: '06.30 - 07.00', startTime: '06:30', endTime: '07:00', activityName: 'Dhuha, Tadarus, Sarapan' },
      { periodNumber: 1, timeRange: '07.00 - 07.40', startTime: '07:00', endTime: '07:40' },
      { periodNumber: 2, timeRange: '07.40 - 08.20', startTime: '07:40', endTime: '08:20' },
      { periodNumber: 3, timeRange: '08.20 - 09.00', startTime: '08:20', endTime: '09:00' },
      { periodNumber: 4, timeRange: '09.00 - 09.40', startTime: '09:00', endTime: '09:40' },
      { periodNumber: -1, timeRange: '09.40 - 10.00', startTime: '09:40', endTime: '10:00', activityName: 'Istirahat' },
      { periodNumber: 5, timeRange: '10.00 - 10.40', startTime: '10:00', endTime: '10:40' },
      { periodNumber: 6, timeRange: '10.40 - 11.20', startTime: '10:40', endTime: '11:20' },
      { periodNumber: 7, timeRange: '11.20 - 12.00', startTime: '11:20', endTime: '12:00' },
      { periodNumber: -2, timeRange: '12.00 - 13.00', startTime: '12:00', endTime: '13:00', activityName: 'Sholat Dzuhur' },
      { periodNumber: 8, timeRange: '13.00 - 13.35', startTime: '13:00', endTime: '13:35' },
      { periodNumber: 9, timeRange: '13.35 - 14.10', startTime: '13:35', endTime: '14:10' },
      { periodNumber: 10, timeRange: '14.10 - 14.45', startTime: '14:10', endTime: '14:45' },
    ],
  },
  RABU: {
    dayName: 'RABU',
    teachers: ['Yulyati Amalia, M.Pd.', 'Ana Karolina, SS.', 'Diyoto, S.Kom.'],
    periods: [
      { periodNumber: 0, timeRange: '06.30 - 07.00', startTime: '06:30', endTime: '07:00', activityName: 'Dhuha, Tadarus, Sarapan' },
      { periodNumber: 1, timeRange: '07.00 - 07.40', startTime: '07:00', endTime: '07:40' },
      { periodNumber: 2, timeRange: '07.40 - 08.20', startTime: '07:40', endTime: '08:20' },
      { periodNumber: 3, timeRange: '08.20 - 09.00', startTime: '08:20', endTime: '09:00' },
      { periodNumber: 4, timeRange: '09.00 - 09.40', startTime: '09:00', endTime: '09:40' },
      { periodNumber: -1, timeRange: '09.40 - 10.00', startTime: '09:40', endTime: '10:00', activityName: 'Istirahat' },
      { periodNumber: 5, timeRange: '10.00 - 10.40', startTime: '10:00', endTime: '10:40' },
      { periodNumber: 6, timeRange: '10.40 - 11.20', startTime: '10:40', endTime: '11:20' },
      { periodNumber: 7, timeRange: '11.20 - 12.00', startTime: '11:20', endTime: '12:00' },
      { periodNumber: -2, timeRange: '12.00 - 13.00', startTime: '12:00', endTime: '13:00', activityName: 'Sholat Dzuhur' },
      { periodNumber: 8, timeRange: '13.00 - 13.35', startTime: '13:00', endTime: '13:35' },
      { periodNumber: 9, timeRange: '13.35 - 14.10', startTime: '13:35', endTime: '14:10' },
      { periodNumber: 10, timeRange: '14.10 - 14.45', startTime: '14:10', endTime: '14:45' },
    ],
  },
  KAMIS: {
    dayName: 'KAMIS',
    teachers: ['Dewi Agustia, M.Pd.', 'Bana Yunita, M.Pd.', 'Mardianah, M.Pd.'],
    periods: [
      { periodNumber: 0, timeRange: '06.30 - 07.00', startTime: '06:30', endTime: '07:00', activityName: 'Senam Anak Indonesia Sehat' },
      { periodNumber: 1, timeRange: '07.00 - 07.40', startTime: '07:00', endTime: '07:40' },
      { periodNumber: 2, timeRange: '07.40 - 08.20', startTime: '07:40', endTime: '08:20' },
      { periodNumber: 3, timeRange: '08.20 - 09.00', startTime: '08:20', endTime: '09:00' },
      { periodNumber: 4, timeRange: '09.00 - 09.40', startTime: '09:00', endTime: '09:40' },
      { periodNumber: -1, timeRange: '09.40 - 10.00', startTime: '09:40', endTime: '10:00', activityName: 'Istirahat' },
      { periodNumber: 5, timeRange: '10.00 - 10.40', startTime: '10:00', endTime: '10:40' },
      { periodNumber: 6, timeRange: '10.40 - 11.20', startTime: '10:40', endTime: '11:20' },
      { periodNumber: 7, timeRange: '11.20 - 12.00', startTime: '11:20', endTime: '12:00' },
      { periodNumber: -2, timeRange: '12.00 - 13.00', startTime: '12:00', endTime: '13:00', activityName: 'Sholat Dzuhur' },
      { periodNumber: 8, timeRange: '13.00 - 13.35', startTime: '13:00', endTime: '13:35' },
      { periodNumber: 9, timeRange: '13.35 - 14.10', startTime: '13:35', endTime: '14:10' },
      { periodNumber: 10, timeRange: '14.10 - 14.45', startTime: '14:10', endTime: '14:45' },
    ],
  },
  JUMAT: {
    dayName: 'JUMAT',
    teachers: ['Sofyati, M.M.', 'Suprihatin, M.Pd.', 'Diah Ayu, S.Pd.'],
    periods: [
      { periodNumber: 0, timeRange: '06.30 - 07.00', startTime: '06:30', endTime: '07:00', activityName: 'Dhuha, Tadarus, Sarapan' },
      { periodNumber: 1, timeRange: '07.00 - 07.35', startTime: '07:00', endTime: '07:35' },
      { periodNumber: 2, timeRange: '07.35 - 08.10', startTime: '07:35', endTime: '08:10' },
      { periodNumber: 3, timeRange: '08.10 - 08.45', startTime: '08:10', endTime: '08:45' },
      { periodNumber: 4, timeRange: '08.45 - 09.20', startTime: '08:45', endTime: '09:20' },
      { periodNumber: -1, timeRange: '09.20 - 09.40', startTime: '09:20', endTime: '09:40', activityName: 'Istirahat' },
      { periodNumber: 5, timeRange: '09.40 - 10.15', startTime: '09:40', endTime: '10:15' },
      { periodNumber: 6, timeRange: '10.15 - 10.50', startTime: '10:15', endTime: '10:50' },
      { periodNumber: 7, timeRange: '10.50 - 11.15', startTime: '10:50', endTime: '11:15' },
      { periodNumber: 8, timeRange: '11.15 - 12.00', startTime: '11:15', endTime: '12:00' },
      { periodNumber: -2, timeRange: '12.00 - 13.00', startTime: '12:00', endTime: '13:00', activityName: "Sholat Jum'at" },
      { periodNumber: 9, timeRange: '13.00 - 13.35', startTime: '13:00', endTime: '13:35' },
      { periodNumber: 10, timeRange: '13.35 - 14.10', startTime: '13:35', endTime: '14:10' },
    ],
  },
  SABTU: {
    dayName: 'SABTU',
    teachers: ['Andi Setiawan', 'Ahmad Fauzi'],
    periods: [
      { periodNumber: 0, timeRange: '07.00 - 07.30', startTime: '07:00', endTime: '07:30', activityName: 'Ekstrakulikuler / Pembinaan' },
      { periodNumber: 1, timeRange: '07.30 - 08.10', startTime: '07:30', endTime: '08:10' },
      { periodNumber: 2, timeRange: '08.10 - 08.50', startTime: '08:10', endTime: '08:50' },
      { periodNumber: 3, timeRange: '08.50 - 09.30', startTime: '08:50', endTime: '09:30' },
      { periodNumber: -1, timeRange: '09.30 - 10.00', startTime: '09:30', endTime: '10:00', activityName: 'Istirahat' },
      { periodNumber: 4, timeRange: '10.00 - 10.40', startTime: '10:00', endTime: '10:40' },
      { periodNumber: 5, timeRange: '10.40 - 11.20', startTime: '10:40', endTime: '11:20' },
    ],
  },
};
