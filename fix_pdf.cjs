const fs = require('fs');

const filesToFix = [
  'src/components/RekapHarianView.tsx',
  'src/components/RekapMingguanView.tsx',
  'src/components/RekapBulananView.tsx',
  'src/components/RekapGuruMingguanView.tsx',
  'src/components/RekapGuruBulananView.tsx'
];

filesToFix.forEach(filePath => {
  let content = fs.readFileSync(filePath, 'utf8');
  
  // Find "let currentY = 14;" or similar and inject the logo logic after it
  if (content.includes("let currentY = 14;")) {
    const target = "let currentY = 14;";
    const replacement = `let currentY = 14;

    if (schoolProfile?.logoUrl) {
      try {
        const imgType = schoolProfile.logoUrl.startsWith('data:image/png') ? 'PNG' : 'JPEG';
        doc.addImage(schoolProfile.logoUrl, imgType, 15, 10, 22, 22);
      } catch (e) {
        console.warn('Failed to add logo to PDF', e);
      }
    }`;
    
    // Only replace if not already replaced
    if (!content.includes('doc.addImage(schoolProfile.logoUrl')) {
      content = content.replace(target, replacement);
      fs.writeFileSync(filePath, content);
      console.log('Fixed', filePath);
    }
  } else {
    console.log('Skipped', filePath);
  }
});
