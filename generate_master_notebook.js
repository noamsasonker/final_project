const fs = require('fs');
const path = require('path');

const stylesAndScripts = require('./notebook_builder/styles_and_scripts');
const ch1 = require('./notebook_builder/ch1_intro');
const ch2 = require('./notebook_builder/ch2_files');
const ch3 = require('./notebook_builder/ch3_code');
const ch4 = require('./notebook_builder/ch4_classes');
const ch5 = require('./notebook_builder/ch5_methods');
const ch6 = require('./notebook_builder/ch6_tech');
const ch7 = require('./notebook_builder/ch7_flows');
const ch8 = require('./notebook_builder/ch8_qa');
const ch9 = require('./notebook_builder/ch9_dictionary');
const ch10 = require('./notebook_builder/ch10_exam');

console.log('Building Master Project Notebook...');

const htmlContent = `<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
    ${stylesAndScripts.getHead()}
</head>
<body>

    <!-- Sticky Top Navbar -->
    <header class="top-navbar">
        <div class="header-content">
            <div class="brand-title">
                <span>📘 Rivo Master Notebook</span>
                <span class="brand-badge">מחברת הגנה ומבחן מה"ט • גרסה 2026</span>
            </div>
            <div class="header-actions">
                <div class="search-box-top">
                    <input type="text" id="globalSearch" onkeyup="filterAll()" placeholder="🔍 חיפוש קובץ, פונקציה, מושג או שאלה...">
                </div>
                <button type="button" class="btn-action-top" onclick="window.print()">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M19 8H5c-1.66 0-3 1.34-3 3v6h4v4h12v-4h4v-6c0-1.66-1.34-3-3-3zm-3 11H8v-5h8v5zm3-7c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1zm-1-9H6v4h12V3z"/></svg>
                    <span>הדפסה / שמירה כ-PDF</span>
                </button>
            </div>
        </div>
    </header>

    <!-- Layout Grid: Sidebar + Chapters -->
    <div class="layout-wrap">

        <!-- Sidebar Navigation -->
        <aside class="notebook-sidebar">
            <div class="sidebar-title">
                <span>תוכן עניינים אינטראקטיבי</span>
                <span style="font-size: 0.75rem; color: var(--blue);">10 פרקים</span>
            </div>
            <ul class="sidebar-nav-list">
                <li><a href="#ch1" class="sidebar-link active"><span class="badge-num">א'</span> <span>מבוא וארכיטקטורה</span></a></li>
                <li><a href="#ch2" class="sidebar-link"><span class="badge-num">ב'</span> <span>סקירת 17 הקבצים</span></a></li>
                <li><a href="#ch3" class="sidebar-link"><span class="badge-num">ג'</span> <span>הסבר שורה-אחר-שורה</span></a></li>
                <li><a href="#ch4" class="sidebar-link"><span class="badge-num">ד'</span> <span>מחלקות ו-OOP</span></a></li>
                <li><a href="#ch5" class="sidebar-link"><span class="badge-num">ה'</span> <span>פעולות ופונקציות</span></a></li>
                <li><a href="#ch6" class="sidebar-link"><span class="badge-num">ו'</span> <span>מושגים טכנולוגיים</span></a></li>
                <li><a href="#ch7" class="sidebar-link"><span class="badge-num">ז'</span> <span>תרשימי זרימת מידע</span></a></li>
                <li><a href="#ch8" class="sidebar-link"><span class="badge-num">ח'</span> <span>שאלות ותשובות להגנה</span></a></li>
                <li><a href="#ch9" class="sidebar-link"><span class="badge-num">ט'</span> <span>מילון מונחים אלפביתי</span></a></li>
                <li><a href="#ch10" class="sidebar-link"><span class="badge-num">י'</span> <span>הכנה למבחן מעשי בלייב</span></a></li>
            </ul>

            <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid var(--border); font-size: 0.8rem; color: var(--text-muted); line-height: 1.6;">
                <div><strong>פרויקט:</strong> Rivo Digital Wallet</div>
                <div><strong>גרסה:</strong> ASP.NET Core 9.0 + TCP Sockets</div>
                <div><strong>שרת HTTPS:</strong> https://localhost:5001</div>
                <div><strong>שרת TCP:</strong> Port 5555 (RSA + AES-GCM)</div>
            </div>
        </aside>

        <!-- Main Chapters Content -->
        <main class="content-main">
            ${ch1.render()}
            ${ch2.render()}
            ${ch3.render()}
            ${ch4.render()}
            ${ch5.render()}
            ${ch6.render()}
            ${ch7.render()}
            ${ch8.render()}
            ${ch9.render()}
            ${ch10.render()}
        </main>

    </div>

    ${stylesAndScripts.getScripts()}
</body>
</html>
`;

// Target 1: In project folder
const projectOutput = path.join(__dirname, 'notebook.html');
fs.writeFileSync(projectOutput, htmlContent, 'utf8');
console.log('Saved to project:', projectOutput, 'Size:', fs.statSync(projectOutput).size, 'bytes');

// Target 2: On Desktop
const desktopPath = path.join(process.env.USERPROFILE, 'Desktop');
const desktopOutput = path.join(desktopPath, 'מחברת_פרויקט_Rivo_המלאה.html');
fs.writeFileSync(desktopOutput, htmlContent, 'utf8');
console.log('Saved to desktop:', desktopOutput, 'Size:', fs.statSync(desktopOutput).size, 'bytes');

console.log('Master Project Notebook generation complete!');
