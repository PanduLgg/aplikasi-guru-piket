const fs = require('fs');

let content = fs.readFileSync('src/components/AbsensiView.tsx', 'utf8');

// The section we want to remove starts with {/* Header & Minimalist Class Selector */}
// And ends right before {/* Absensi Action & Student List */}

const blockToRemoveRegex = /\{\/\* Header & Minimalist Class Selector \*\/\}.*?(?=\{\/\* Absensi Action & Student List \*\/\})/s;

const matched = content.match(blockToRemoveRegex);
if (matched) {
    // Before removing, we need to inject the PiketTeacherName input into the Status Absensi Kelas header
    const piketTeacherInject = `
              {/* Petugas Piket Input */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 bg-blue-50/60 p-2 rounded-xl border border-blue-100 mt-3 sm:mt-0 max-w-full overflow-hidden shrink-0">
                <div className="text-xs font-bold text-blue-900 shrink-0">
                  <span>Petugas Piket ({currentDayKey}):</span>
                </div>
                <div className="flex items-center gap-1.5 w-full sm:w-auto min-w-0">
                  <input
                    type="text"
                    value={piketTeacherName}
                    onChange={(e) => setPiketTeacherName(e.target.value)}
                    className="w-full sm:w-56 px-2.5 py-1 bg-white border border-blue-300 rounded-lg text-xs font-extrabold text-blue-950 focus:outline-hidden focus:ring-2 focus:ring-blue-500/30 truncate"
                    placeholder="Nama Guru Piket"
                  />
                  <button
                    onClick={handleResetPiketTeacherName}
                    title="Reset ke Jadwal Piket Hari Tersebut"
                    className="p-1.5 bg-blue-200 hover:bg-blue-300 text-blue-900 rounded-lg text-xs font-bold shrink-0 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>`;

    // The target to inject is inside the Status Absensi Kelas header:
    const headerRegex = /(<div className="flex items-center justify-between border-b border-blue-100 pb-2\.5">[\s\S]*?<\/div>)/;
    
    // Actually wait, let's just replace the header flex container entirely to be a flex-col or keep it flex-row but add it.
    // The current header:
    /*
            <div className="flex items-center justify-between border-b border-blue-100 pb-2.5">
              <div>
                <h2 className="text-sm sm:text-base font-black text-blue-950">
                  Status Absensi Kelas ({formatIndonesianDate(selectedDate)})
                </h2>
                <p className="text-[11px] text-slate-500 font-medium">
                  Klik kartu kelas di bawah untuk membuka daftar siswa dan melakukan absensi.
                </p>
              </div>
              <span className="text-[11px] font-bold flex items-center text-blue-800 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
                {classes.filter((c) => attendance.some((a) => a.date === selectedDate && a.classId === c.id)).length} / {classes.length} Terisi
              </span>
            </div>
    */
    
    const replacementHeader = `
            <div className="flex flex-col lg:flex-row lg:items-center justify-between border-b border-blue-100 pb-3 gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm sm:text-base font-black text-blue-950">
                    Status Absensi Kelas ({formatIndonesianDate(selectedDate)})
                  </h2>
                  <span className="text-[10px] font-bold flex items-center text-blue-800 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
                    {classes.filter((c) => attendance.some((a) => a.date === selectedDate && a.classId === c.id)).length} / {classes.length} Terisi
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                  Klik kartu kelas di bawah untuk membuka daftar siswa dan melakukan absensi.
                </p>
              </div>
              ${piketTeacherInject}
            </div>`;

    let newContent = content.replace(headerRegex, replacementHeader);
    
    // Now remove the old block
    newContent = newContent.replace(blockToRemoveRegex, '');

    fs.writeFileSync('src/components/AbsensiView.tsx', newContent);
    console.log('Patched AbsensiView.tsx successfully');
} else {
    console.log('Failed to match block');
}

