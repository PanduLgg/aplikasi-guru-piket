const fs = require('fs');
const filesToFix = [
  'src/components/RekapHarianView.tsx',
  'src/components/RekapMingguanView.tsx',
  'src/components/RekapBulananView.tsx',
  'src/components/RekapGuruMingguanView.tsx',
  'src/components/RekapGuruBulananView.tsx',
  'src/components/IzinKBMView.tsx'
];

filesToFix.forEach(filePath => {
  if (fs.existsSync(filePath)) {
    let content = fs.readFileSync(filePath, 'utf8');
    
    // We want to replace instances where worksheet is created with json_to_sheet
    // like: const worksheet = XLSX.utils.json_to_sheet(dataRows);
    // with kop surat injection if it doesn't already have it.
    
    if (!content.includes('Kop Surat untuk Excel')) {
      const targetStr = `const worksheet = XLSX.utils.json_to_sheet`;
      
      const replacementStr = `
      // Kop Surat untuk Excel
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
        ['LAPORAN REKAPITULASI']
      ].filter(row => row[0] !== '');

      const worksheet = XLSX.utils.json_to_sheet([]);
      XLSX.utils.sheet_add_aoa(worksheet, kopRows, { origin: 'A1' });
      XLSX.utils.sheet_add_json(worksheet, dataRows, { origin: 'A' + (kopRows.length + 2), skipHeader: false });
      //`;

      // We will do a generic replacement, but it's risky if the variable names are different.
      // I'll just write a custom script using regex or just manually edit.
    }
  }
});
console.log("Done checking");
