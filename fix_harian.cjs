const fs = require('fs');

let content = fs.readFileSync('src/components/RekapHarianView.tsx', 'utf8');

const kopLogic = `
    const schoolNameKop = (schoolProfile?.schoolName || 'SMK EKONOMIKA DEPOK').toUpperCase();
    const schoolAddressKop = schoolProfile?.address || 'Jl. Raya Sawangan No. 34, Depok, Jawa Barat';
    const postalCodeKop = schoolProfile?.postalCode ? \`Kode Pos \${schoolProfile.postalCode}\` : '';
    const schoolPhoneKop = schoolProfile?.phone ? \`Telp: \${schoolProfile.phone}\` : '';
    const schoolEmailKop = schoolProfile?.email ? \`Email: \${schoolProfile.email}\` : '';
    const contactLineKop = [schoolAddressKop, postalCodeKop, schoolPhoneKop, schoolEmailKop].filter(Boolean).join(' | ');
    
    const kopRows = [
      [schoolProfile?.letterheadSubHeader?.toUpperCase() || ''],
      [schoolProfile?.branchOfficeName?.toUpperCase() || ''],
      [schoolNameKop],
      [contactLineKop],
      [''],
      [\`LAPORAN REKAPITULASI HARIAN \${dateFormatted}\`]
    ].filter(row => row[0] !== '');

    const createSheetWithKop = (data) => {
      const ws = XLSX.utils.json_to_sheet([]);
      XLSX.utils.sheet_add_aoa(ws, kopRows, { origin: 'A1' });
      XLSX.utils.sheet_add_json(ws, data, { origin: 'A' + (kopRows.length + 2), skipHeader: false });
      return ws;
    };

    const wsStudents = createSheetWithKop(studentRows.length > 0 ? studentRows : [{ 'STATUS': 'Tidak ada siswa tidak hadir' }]);
    const wsTeachers = createSheetWithKop(teacherRows.length > 0 ? teacherRows : [{ 'STATUS': 'Tidak ada guru tidak hadir' }]);
    const wsClasses = createSheetWithKop(classRows);
`;

content = content.replace(/const wsStudents = XLSX\.utils\.json_to_sheet\([^)]+\);/g, kopLogic);
content = content.replace(/const wsTeachers = XLSX\.utils\.json_to_sheet\([^)]+\);/g, '');
content = content.replace(/const wsClasses = XLSX\.utils\.json_to_sheet\(classRows\);/g, '');

fs.writeFileSync('src/components/RekapHarianView.tsx', content);
console.log('Fixed RekapHarianView');
