const fs = require('fs');

let content = fs.readFileSync('src/components/AbsensiView.tsx', 'utf8');

const strayHtml = `            </div>
              <span className="text-[11px] font-bold flex items-center text-blue-800 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
                {classes.filter((c) => attendance.some((a) => a.date === selectedDate && a.classId === c.id)).length} / {classes.length} Terisi
              </span>
            </div>`;

content = content.replace(strayHtml, '            </div>');
fs.writeFileSync('src/components/AbsensiView.tsx', content);
