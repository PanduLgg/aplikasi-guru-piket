import React, { useState, useEffect } from 'react';
import { 
  FileCheck2, 
  Clock, 
  Check, 
  X, 
  Plus, 
  UserCheck, 
  AlertCircle,
  Search
} from 'lucide-react';
import { Student, ClassModel, KBMPermit, UserAccount } from '../types';
import { addPermit, updatePermitStatus } from '../lib/firebase';
import { useTodayDate } from '../utils/date';
import { Pagination } from './Pagination';

interface IzinKBMViewProps {
  students: Student[];
  classes: ClassModel[];
  permits: KBMPermit[];
  currentUser?: UserAccount | null;
}

export const IzinKBMView: React.FC<IzinKBMViewProps> = ({
  students,
  classes,
  permits,
  currentUser
}) => {
  const [showForm, setShowForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Form states per kolom
  const [selectedClassId, setSelectedClassId] = useState('');
  const [studentNameInput, setStudentNameInput] = useState('');
  const [permitType, setPermitType] = useState<'dispen' | 'pulang' | 'keluar_sebentar'>('dispen');
  const [reason, setReason] = useState('');
  const [timeOut, setTimeOut] = useState('');
  const [approvedBy, setApprovedBy] = useState(currentUser ? currentUser.name : 'Guru Piket');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const todayStr = useTodayDate();

  const handleClassChange = (classId: string) => {
    setSelectedClassId(classId);
    setStudentNameInput('');
  };

  const currentClassStudents = students.filter((s) => s.classId === selectedClassId);

  const handleOpenForm = () => {
    setShowForm(true);
    // Set default time to current time
    const now = new Date();
    const timeFormatted = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    setTimeOut(timeFormatted);
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setSelectedClassId('');
    setStudentNameInput('');
    setReason('');
  };

  const handleSavePermit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentNameInput || !reason || !timeOut) {
      alert('Mohon isi semua kolom data izin KBM');
      return;
    }

    const cls = classes.find((c) => c.id === selectedClassId);
    const className = cls ? cls.name : 'Umum';

    setIsSubmitting(true);
    try {
      await addPermit({
        date: todayStr,
        studentName: studentNameInput,
        className,
        type: permitType,
        reason,
        timeOut,
        status: 'aktif',
        approvedBy
      });

      handleCloseForm();
    } catch (err) {
      console.error('Error saving permit:', err);
      alert('Gagal menyimpan surat izin KBM');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleMarkReturned = async (permitId: string) => {
    try {
      await updatePermitStatus(permitId, 'selesai');
    } catch (err) {
      console.error('Error updating permit status:', err);
    }
  };

  const todayPermits = permits.filter((p) => p.date === todayStr);

  const filteredPermits = todayPermits.filter((p) =>
    p.studentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.className.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Pagination State
  const [permitPage, setPermitPage] = useState(1);
  const [permitItemsPerPage, setPermitItemsPerPage] = useState(25);

  useEffect(() => {
    setPermitPage(1);
  }, [searchTerm]);

  const paginatedPermits = React.useMemo(() => {
    const start = (permitPage - 1) * permitItemsPerPage;
    return filteredPermits.slice(start, start + permitItemsPerPage);
  }, [filteredPermits, permitPage, permitItemsPerPage]);

  const permitTotalPages = Math.max(1, Math.ceil(filteredPermits.length / permitItemsPerPage));

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-950 via-blue-900 to-indigo-950 text-white rounded-3xl p-5 sm:p-6 shadow-xl border border-blue-800/60 flex flex-col lg:flex-row lg:items-center justify-between gap-4 overflow-hidden max-w-full">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <FileCheck2 className="w-6 h-6 text-amber-400 shrink-0" />
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              Surat Izin KBM (Dispensasi & Izin Pulang)
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-blue-200 max-w-2xl">
            Penerbitan surat izin resmi untuk siswa yang keluar KBM sementara, dispensasi kegiatan sekolah, atau izin pulang karena sakit/keperluan mendesak.
          </p>
        </div>

        {!showForm && (
          <button
            onClick={handleOpenForm}
            className="px-4.5 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs sm:text-sm rounded-xl transition-all flex items-center justify-center gap-2 shadow-md hover:scale-102 cursor-pointer shrink-0"
          >
            <Plus className="w-4.5 h-4.5" />
            <span>Buat Surat Izin KBM</span>
          </button>
        )}
      </div>

      {/* Structured Input Form (Form Input Per Kolom Rapi) */}
      {showForm && (
        <div className="bg-purple-50/80 border border-purple-200 rounded-2xl p-5 shadow-inner space-y-4">
          <div className="flex items-center justify-between border-b border-purple-200 pb-3">
            <h2 className="text-sm font-bold text-purple-950 flex items-center gap-2">
              <Clock className="w-4 h-4 text-purple-800" /> Form Input Izin KBM Siswa
            </h2>

            {/* Clear Close Button (Bertuliskan Tutup Form / Cancel) */}
            <button
              type="button"
              onClick={handleCloseForm}
              className="px-3.5 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs rounded-xl flex items-center gap-1.5 transition-all"
            >
              <X className="w-4 h-4 text-slate-700" />
              <span>Tutup Form</span>
            </button>
          </div>

          <form onSubmit={handleSavePermit} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {/* Kolom 1: Kelas */}
              <div>
                <label className="block font-bold text-slate-800 mb-1">1. Pilih Kelas</label>
                <select
                  value={selectedClassId}
                  onChange={(e) => handleClassChange(e.target.value)}
                  className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-purple-500"
                >
                  <option value="">-- Pilih Kelas --</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Kolom 2: Nama Siswa */}
              <div>
                <label className="block font-bold text-slate-800 mb-1">2. Nama Siswa</label>
                {selectedClassId && currentClassStudents.length > 0 ? (
                  <select
                    value={studentNameInput}
                    onChange={(e) => setStudentNameInput(e.target.value)}
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-purple-500"
                    required
                  >
                    <option value="">-- Pilih Nama Siswa --</option>
                    {currentClassStudents.map((s) => (
                      <option key={s.id} value={s.name}>
                        {s.name} ({s.nis})
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    placeholder="Ketik nama siswa..."
                    value={studentNameInput}
                    onChange={(e) => setStudentNameInput(e.target.value)}
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-purple-500"
                    required
                  />
                )}
              </div>

              {/* Kolom 3: Jenis Izin */}
              <div>
                <label className="block font-bold text-slate-800 mb-1">3. Jenis Izin KBM</label>
                <select
                  value={permitType}
                  onChange={(e) => setPermitType(e.target.value as 'dispen' | 'pulang' | 'keluar_sebentar')}
                  className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs font-bold text-purple-900 focus:ring-2 focus:ring-purple-500"
                  required
                >
                  <option value="dispen">Dispensasi Kegiatan Sekolah</option>
                  <option value="pulang">Izin Pulang (Sakit / Urgent)</option>
                  <option value="keluar_sebentar">Izin Keluar Sebentar (Kembali)</option>
                </select>
              </div>

              {/* Kolom 4: Jam Keluar */}
              <div>
                <label className="block font-bold text-slate-800 mb-1">4. Jam Keluar (WIB)</label>
                <input
                  type="text"
                  placeholder="e.g. 09:30"
                  value={timeOut}
                  onChange={(e) => setTimeOut(e.target.value)}
                  className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs font-mono font-bold"
                  required
                />
              </div>

              {/* Kolom 5: Guru Piket Penanggung Jawab */}
              <div>
                <label className="block font-bold text-slate-800 mb-1">5. Guru Piket Yang Menyetujui</label>
                <input
                  type="text"
                  placeholder="Nama Guru Piket"
                  value={approvedBy}
                  onChange={(e) => setApprovedBy(e.target.value)}
                  className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs font-semibold"
                  required
                />
              </div>

              {/* Kolom 6: Alasan / Keterangan */}
              <div className="sm:col-span-2 md:col-span-1">
                <label className="block font-bold text-slate-800 mb-1">6. Alasan / Keperluan</label>
                <input
                  type="text"
                  placeholder="e.g. Lomba Futsal / Demam tinggi / Ke Bank"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs font-medium"
                  required
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-purple-200">
              <button
                type="button"
                onClick={handleCloseForm}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold rounded-xl text-xs"
              >
                Batal / Tutup Form
              </button>

              <button
                type="submit"
                disabled={isSubmitting}
                className="px-6 py-2 bg-purple-900 hover:bg-purple-800 text-white font-extrabold rounded-xl text-xs shadow-md"
              >
                {isSubmitting ? 'Menyimpan...' : 'Terbitkan Izin KBM'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Active Permits Today Table */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base font-extrabold text-slate-900">
            Daftar Izin KBM Hari Ini ({todayPermits.length})
          </h2>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Cari siswa / kelas..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
            />
          </div>
        </div>

        {filteredPermits.length === 0 ? (
          <div className="text-center py-10 bg-slate-50 rounded-xl border border-dashed border-slate-200">
            <AlertCircle className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <div className="text-sm font-bold text-slate-700">Belum Ada Izin KBM Diterbitkan Hari Ini</div>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
              Klik tombol 'Buat Surat Izin KBM Baru' di atas untuk mencatat siswa dispen atau izin pulang.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-100 text-slate-700 uppercase text-[11px] font-bold">
                  <tr>
                    <th className="px-4 py-3 whitespace-nowrap">Nama Siswa</th>
                    <th className="px-4 py-3 whitespace-nowrap">Kelas</th>
                    <th className="px-4 py-3 whitespace-nowrap">Jenis Izin</th>
                    <th className="px-4 py-3 whitespace-nowrap">Jam Out / In</th>
                    <th className="px-4 py-3 whitespace-nowrap">Alasan</th>
                    <th className="px-4 py-3 whitespace-nowrap">Status</th>
                    <th className="px-4 py-3 text-right whitespace-nowrap">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                  {paginatedPermits.map((p) => {
                    const isAktif = p.status === 'aktif';
                    return (
                      <tr key={p.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-bold text-slate-900">{p.studentName}</td>
                        <td className="px-4 py-3 font-semibold text-purple-900">{p.className}</td>
                        <td className="px-4 py-3">
                          {p.type === 'dispen' && (
                            <span className="bg-purple-100 text-purple-900 font-bold px-2.5 py-1 rounded-md text-xs">
                              Dispensasi
                            </span>
                          )}
                          {p.type === 'pulang' && (
                            <span className="bg-rose-100 text-rose-800 font-bold px-2.5 py-1 rounded-md text-xs">
                              Izin Pulang
                            </span>
                          )}
                          {p.type === 'keluar_sebentar' && (
                            <span className="bg-amber-100 text-amber-800 font-bold px-2.5 py-1 rounded-md text-xs">
                              Keluar Sebentar
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono">
                          {p.timeOut} {p.timeIn ? `→ ${p.timeIn}` : ''}
                        </td>
                        <td className="px-4 py-3 text-slate-600 italic">{p.reason}</td>
                        <td className="px-4 py-3">
                          {isAktif ? (
                            <span className="bg-amber-100 text-amber-800 font-bold px-2.5 py-0.5 rounded-full text-[11px]">
                              Sedang Izin
                            </span>
                          ) : (
                            <span className="bg-emerald-100 text-emerald-800 font-bold px-2.5 py-0.5 rounded-full text-[11px]">
                              Sudah Kembali
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {isAktif && p.type === 'keluar_sebentar' && (
                            <button
                              onClick={() => handleMarkReturned(p.id)}
                              className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-lg flex items-center gap-1 shadow-2xs ml-auto"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                              <span>Tandai Kembali</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Izin KBM Pagination Controls */}
            <Pagination
              currentPage={permitPage}
              totalPages={permitTotalPages}
              totalItems={filteredPermits.length}
              itemsPerPage={permitItemsPerPage}
              onPageChange={setPermitPage}
              onItemsPerPageChange={(newVal) => {
                setPermitItemsPerPage(newVal);
                setPermitPage(1);
              }}
              itemLabel="surat izin"
            />
          </div>
        )}
      </div>
    </div>
  );
};
