const fs = require('fs');
const path = require('path');

function walk(dir) {
    let results = [];
    const list = fs.readdirSync(dir);
    list.forEach(function(file) {
        file = dir + '/' + file;
        const stat = fs.statSync(file);
        if (stat && stat.isDirectory()) { 
            results = results.concat(walk(file));
        } else { 
            if (file.endsWith('.tsx')) results.push(file);
        }
    });
    return results;
}

const files = walk('./src');
files.forEach(filePath => {
  let content = fs.readFileSync(filePath, 'utf8');
  let newContent = content;
  
  newContent = newContent.replace(/bg-gradient-to-[a-z]+\s+from-[a-zA-Z0-9/-]+\s+(?:via-[a-zA-Z0-9/-]+\s+)?to-[a-zA-Z0-9/-]+/g, 'bg-slate-900');
  newContent = newContent.replace(/bg-gradient-to-[a-z]+\s+from-[a-zA-Z0-9/-]+\s+to-[a-zA-Z0-9/-]+/g, 'bg-slate-900');
  newContent = newContent.replace(/hover:from-[a-zA-Z0-9/-]+\s+hover:to-[a-zA-Z0-9/-]+/g, 'hover:bg-slate-800');
  
  if (content !== newContent) {
    fs.writeFileSync(filePath, newContent);
    console.log(`Updated ${filePath}`);
  }
});
