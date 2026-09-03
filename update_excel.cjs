const fs = require('fs');

const filesToFix = [
  'src/components/RekapHarianView.tsx',
  'src/components/RekapMingguanView.tsx',
  'src/components/RekapBulananView.tsx',
  'src/components/RekapGuruMingguanView.tsx',
  'src/components/RekapGuruBulananView.tsx',
  'src/components/IzinKBMView.tsx',
  'src/components/RekapPelanggaranView.tsx'
];

function applyKop(content) {
  const kopLogic = `
      // Inject Kop Surat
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
        ['LAPORAN DATA REKAPITULASI']
      ].filter(row => row[0] !== '');

      const worksheet = XLSX.utils.json_to_sheet([]);
      XLSX.utils.sheet_add_aoa(worksheet, kopRows, { origin: 'A1' });
      XLSX.utils.sheet_add_json(worksheet, dataRows, { origin: 'A' + (kopRows.length + 2), skipHeader: false });
  `;

  // We find 'const worksheet = XLSX.utils.json_to_sheet(dataRows);'
  let newContent = content.replace(/const worksheet = XLSX\.utils\.json_to_sheet\(dataRows\);/g, kopLogic);
  newContent = newContent.replace(/const worksheet = XLSX\.utils\.json_to_sheet\(studentRows\);/g, kopLogic.replace('dataRows', 'studentRows'));
  newContent = newContent.replace(/const worksheet = XLSX\.utils\.json_to_sheet\(teacherRows\);/g, kopLogic.replace('dataRows', 'teacherRows'));
  
  return newContent;
}

filesToFix.forEach(f => {
  if (fs.existsSync(f)) {
    const content = fs.readFileSync(f, 'utf8');
    const newContent = applyKop(content);
    if (newContent !== content) {
      fs.writeFileSync(f, newContent);
      console.log('Updated Excel export in', f);
    }
  }
});
