import React, { useState, useEffect } from 'react';
import { UserAccount, UserRole } from '../types';
import { Pagination } from './Pagination';
import { 
  Users, 
  UserPlus, 
  ShieldCheck, 
  UserCheck, 
  KeyRound, 
  Pencil, 
  Trash2, 
  Search, 
  X, 
  Check, 
  AlertCircle,
  Eye,
  EyeOff,
  User as UserIcon,
  Sparkles,
  Smartphone,
  Laptop
} from 'lucide-react';
import { addUser, updateUser, deleteUser } from '../lib/firebase';

interface UserManagementViewProps {
  users: UserAccount[];
  currentUser: UserAccount;
}

export const UserManagementView: React.FC<UserManagementViewProps> = ({ users, currentUser }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserAccount | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    username: '',
    password: '',
    role: 'guru_piket' as UserRole
  });
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Filtered users
  const filteredUsers = users.filter((u) => {
    const term = searchTerm.toLowerCase();
    return (
      u.name.toLowerCase().includes(term) ||
      u.username.toLowerCase().includes(term)
    );
  });

  // Pagination State
  const [userPage, setUserPage] = useState(1);
  const [userItemsPerPage, setUserItemsPerPage] = useState(25);

  useEffect(() => {
    setUserPage(1);
  }, [searchTerm]);

  const paginatedUsers = React.useMemo(() => {
    const start = (userPage - 1) * userItemsPerPage;
    return filteredUsers.slice(start, start + userItemsPerPage);
  }, [filteredUsers, userPage, userItemsPerPage]);

  const userTotalPages = Math.max(1, Math.ceil(filteredUsers.length / userItemsPerPage));

  const countSuperAdmin = users.filter((u) => u.role === 'superadmin').length;
  const countGuruPiket = users.filter((u) => u.role === 'guru_piket').length;

  const openAddModal = () => {
    setFormData({
      name: '',
      username: '',
      password: '',
      role: 'guru_piket'
    });
    setErrorMsg('');
    setSuccessMsg('');
    setIsAddModalOpen(true);
  };

  const openEditModal = (user: UserAccount) => {
    setEditingUser(user);
    setFormData({
      name: user.name,
      username: user.username,
      password: user.password,
      role: user.role
    });
    setErrorMsg('');
    setSuccessMsg('');
  };

  const closeModal = () => {
    setIsAddModalOpen(false);
    setEditingUser(null);
    setErrorMsg('');
    setSuccessMsg('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!formData.name.trim() || !formData.username.trim() || !formData.password.trim()) {
      setErrorMsg('Semua bidang (Nama, Username, Password, Role) wajib diisi.');
      return;
    }

    const cleanUsername = formData.username.trim().toLowerCase();

    // Check duplicate username
    const existing = users.find(
      (u) => u.username.toLowerCase() === cleanUsername && u.id !== editingUser?.id
    );
    if (existing) {
      setErrorMsg(`Username "${cleanUsername}" sudah digunakan oleh user lain.`);
      return;
    }

    try {
      setIsSubmitting(true);
      if (editingUser) {
        await updateUser(editingUser.id, {
          name: formData.name.trim(),
          username: cleanUsername,
          password: formData.password.trim(),
          role: formData.role
        });
        setSuccessMsg(`Berhasil memperbarui akun ${formData.name}`);
      } else {
        await addUser({
          name: formData.name.trim(),
          username: cleanUsername,
          password: formData.password.trim(),
          role: formData.role
        });
        setSuccessMsg(`Berhasil menambahkan akun ${formData.name}`);
      }

      setTimeout(() => {
        closeModal();
      }, 1000);
    } catch (err) {
      console.error('Error saving user:', err);
      setErrorMsg('Gagal menyimpan data pengguna. Silakan coba lagi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (user: UserAccount) => {
    if (user.id === currentUser.id) {
      alert('Anda tidak dapat menghapus akun Anda sendiri yang sedang digunakan saat ini.');
      return;
    }

    if (confirm(`Apakah Anda yakin ingin menghapus akun "${user.name}" (${user.username})?`)) {
      try {
        await deleteUser(user.id);
      } catch (err) {
        console.error('Error deleting user:', err);
        alert('Gagal menghapus pengguna.');
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-blue-950 via-slate-900 to-indigo-950 text-white p-6 rounded-2xl shadow-lg border border-blue-900/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 bg-amber-500/20 text-amber-400 rounded-xl border border-amber-500/30">
              <ShieldCheck className="w-6 h-6" />
            </span>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight">
              Kelola Pengguna & Otentikasi
            </h1>
          </div>
          <p className="mt-1.5 text-xs sm:text-sm text-blue-200/90 font-medium max-w-2xl">
            Area khusus <strong className="text-amber-400">Super Admin</strong> untuk menambahkan akun Guru Piket baru, mengubah username & password, serta mengatur hak akses pengguna.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl shadow-md flex items-center gap-2 text-xs sm:text-sm transition-all shrink-0 cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          <span>Tambah User Baru</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Pengguna</span>
            <div className="text-2xl font-black text-slate-900 mt-1">{users.length}</div>
          </div>
          <div className="p-3 bg-slate-100 text-slate-700 rounded-xl">
            <Users className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-amber-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-amber-700 uppercase tracking-wider">Super Admin</span>
            <div className="text-2xl font-black text-amber-950 mt-1">{countSuperAdmin}</div>
          </div>
          <div className="p-3 bg-amber-50 text-amber-700 rounded-xl border border-amber-200">
            <ShieldCheck className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-indigo-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-indigo-700 uppercase tracking-wider">Guru Piket</span>
            <div className="text-2xl font-black text-indigo-950 mt-1">{countGuruPiket}</div>
          </div>
          <div className="p-3 bg-indigo-50 text-indigo-700 rounded-xl border border-indigo-200">
            <UserCheck className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Search & Main Table Card */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200/80 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cari berdasarkan nama atau username..."
              className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-900 focus:border-blue-900 font-medium text-slate-900"
            />
          </div>

          <div className="text-xs text-slate-500 font-semibold self-end sm:self-auto">
            Menampilkan <strong className="text-slate-900">{filteredUsers.length}</strong> dari <strong className="text-slate-900">{users.length}</strong> pengguna
          </div>
        </div>

        {/* Users Table */}
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-100 text-slate-700 uppercase text-[11px] font-bold">
              <tr>
                <th className="px-4 py-3">Nama Lengkap</th>
                <th className="px-4 py-3">Username</th>
                <th className="px-4 py-3">Kata Sandi</th>
                <th className="px-4 py-3">Role / Hak Akses</th>
                <th className="px-4 py-3">Perangkat Aktif (Max 2)</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500 font-semibold">
                    Tidak ditemukan data pengguna.
                  </td>
                </tr>
              ) : (
                paginatedUsers.map((user) => {
                  const isCurrent = user.id === currentUser.id;
                  const activeSessions = user.activeSessions || [];
                  return (
                    <tr key={user.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3 font-bold text-slate-900">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-900 font-bold text-xs flex items-center justify-center shrink-0 uppercase">
                            {user.name.slice(0, 2)}
                          </div>
                          <span>{user.name}</span>
                          {isCurrent && (
                            <span className="text-[10px] bg-emerald-100 text-emerald-900 font-extrabold px-2 py-0.5 rounded-md">
                              Saya
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-600 font-semibold">{user.username}</td>
                      <td className="px-4 py-3 font-mono text-slate-500">
                        <span className="tracking-widest">••••••••</span>
                        <span className="text-[11px] text-slate-400 ml-1 font-sans">({user.password})</span>
                      </td>
                      <td className="px-4 py-3">
                        {user.role === 'superadmin' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100 text-amber-950 font-bold text-xs border border-amber-300">
                            <ShieldCheck className="w-3.5 h-3.5 text-amber-700" />
                            Super Admin
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-100 text-indigo-950 font-bold text-xs border border-indigo-300">
                            <UserCheck className="w-3.5 h-3.5 text-indigo-700" />
                            Guru Piket
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {activeSessions.length === 0 ? (
                            <span className="text-xs text-slate-400 italic">Offline (0 Perangkat)</span>
                          ) : (
                            activeSessions.map((session, sIdx) => (
                              <span 
                                key={session.deviceId || sIdx}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-300"
                                title={`Login: ${new Date(session.loginTime).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}`}
                              >
                                {session.deviceName?.includes('Mobile') || session.deviceName?.includes('Android') || session.deviceName?.includes('iOS') ? (
                                  <Smartphone className="w-3 h-3 text-purple-700" />
                                ) : (
                                  <Laptop className="w-3 h-3 text-blue-700" />
                                )}
                                <span>{session.deviceName || `Perangkat ${sIdx + 1}`}</span>
                              </span>
                            ))
                          )}
                          <span className="text-[10px] text-slate-500 font-extrabold ml-1">
                            ({activeSessions.length}/2)
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => openEditModal(user)}
                            className="p-1.5 text-slate-500 hover:text-blue-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                            title="Edit User"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(user)}
                            disabled={isCurrent}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg disabled:opacity-30 disabled:hover:text-slate-400 transition-colors cursor-pointer"
                            title={isCurrent ? 'Tidak bisa menghapus akun sendiri' : 'Hapus User'}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* User Pagination Controls */}
        <Pagination
          currentPage={userPage}
          totalPages={userTotalPages}
          totalItems={filteredUsers.length}
          itemsPerPage={userItemsPerPage}
          onPageChange={setUserPage}
          onItemsPerPageChange={(newVal) => {
            setUserItemsPerPage(newVal);
            setUserPage(1);
          }}
          itemLabel="pengguna"
        />
      </div>

      {/* Modal Add/Edit User */}
      {(isAddModalOpen || editingUser) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-5 border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-amber-600" />
                <span>{editingUser ? 'Edit Akun Pengguna' : 'Tambah Akun User Baru'}</span>
              </h3>
              <button
                onClick={closeModal}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Nama Lengkap User
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Contoh: Drs. Ahmad Dahlan"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-900 focus:border-blue-900 font-medium text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Username Akun
                </label>
                <input
                  type="text"
                  required
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  placeholder="Contoh: ahmad_piket"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-900 focus:border-blue-900 font-mono font-bold text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Kata Sandi (Password)
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder="Masukkan password..."
                    className="w-full pl-3 pr-10 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-900 focus:border-blue-900 font-mono text-slate-900"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Role / Hak Akses
                </label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value as UserRole })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-900 focus:border-blue-900 font-semibold text-slate-900 bg-white"
                >
                  <option value="guru_piket">Guru Piket (Absensi & Permit, Tanpa Database)</option>
                  <option value="superadmin">Super Admin (Akses Penuh + Kelola Database)</option>
                </select>
              </div>

              {errorMsg && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {successMsg && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{successMsg}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold rounded-xl text-xs transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-blue-950 hover:bg-blue-900 text-white font-bold rounded-xl text-xs transition-colors shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? 'Memproses...' : 'Simpan User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
