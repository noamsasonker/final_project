module.exports = {
    getHead: () => `
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Rivo – מחברת פרויקט מקצועית להגנה ומבחן מה"ט</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Assistant:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500;700&display=swap" rel="stylesheet">
    <style>
        :root {
            --primary: #0f172a;
            --primary-accent: #1e3a8a;
            --blue: #2563eb;
            --blue-light: #eff6ff;
            --blue-border: #bfdbfe;
            --teal: #0d9488;
            --teal-light: #f0fdfa;
            --teal-border: #99f6e4;
            --text-main: #1e293b;
            --text-secondary: #475569;
            --text-muted: #64748b;
            --bg-page: #f8fafc;
            --bg-card: #ffffff;
            --border: #e2e8f0;
            --border-light: #f1f5f9;
            --success-bg: #ecfdf5;
            --success-text: #065f46;
            --success-border: #a7f3d0;
            --amber-bg: #fffbeb;
            --amber-text: #92400e;
            --amber-border: #fde68a;
            --purple-bg: #faf5ff;
            --purple-text: #6b21a8;
            --purple-border: #e9d5ff;
            --danger-bg: #fef2f2;
            --danger-text: #991b1b;
            --danger-border: #fecaca;
            --shadow-sm: 0 1px 3px rgba(0,0,0,0.05);
            --shadow-md: 0 4px 12px rgba(0,0,0,0.05);
            --shadow-lg: 0 10px 25px rgba(0,0,0,0.08);
            --radius-md: 10px;
            --radius-lg: 16px;
        }

        * {
            box-sizing: border-box;
            font-family: 'Assistant', sans-serif;
            margin: 0;
            padding: 0;
        }

        body {
            background-color: var(--bg-page);
            color: var(--text-main);
            line-height: 1.65;
            direction: rtl;
        }

        /* Top Sticky Banner */
        .top-navbar {
            background: linear-gradient(135deg, #09132b 0%, #0d1e45 60%, #1e3a8a 100%);
            color: white;
            padding: 18px 32px;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.2);
            position: sticky;
            top: 0;
            z-index: 1000;
        }

        .header-content {
            max-width: 1500px;
            margin: auto;
            display: flex;
            justify-content: space-between;
            align-items: center;
            flex-wrap: wrap;
            gap: 16px;
        }

        .brand-title {
            font-size: 1.6rem;
            font-weight: 800;
            display: flex;
            align-items: center;
            gap: 12px;
            letter-spacing: -0.5px;
        }

        .brand-badge {
            background: rgba(255, 255, 255, 0.15);
            border: 1px solid rgba(255, 255, 255, 0.25);
            padding: 4px 12px;
            border-radius: 20px;
            font-size: 0.8rem;
            font-weight: 600;
        }

        .header-actions {
            display: flex;
            gap: 12px;
            align-items: center;
        }

        .search-box-top {
            position: relative;
        }

        .search-box-top input {
            padding: 8px 16px 8px 36px;
            border-radius: 20px;
            border: 1px solid rgba(255, 255, 255, 0.3);
            background: rgba(255, 255, 255, 0.15);
            color: white;
            outline: none;
            font-size: 0.9rem;
            width: 260px;
            transition: all 0.2s ease;
        }

        .search-box-top input::placeholder {
            color: rgba(255, 255, 255, 0.7);
        }

        .search-box-top input:focus {
            background: rgba(255, 255, 255, 0.25);
            border-color: #60a5fa;
            width: 320px;
        }

        .btn-action-top {
            background: #2563eb;
            color: white;
            border: none;
            padding: 8px 16px;
            border-radius: 8px;
            font-weight: 700;
            font-size: 0.88rem;
            cursor: pointer;
            display: flex;
            align-items: center;
            gap: 8px;
            transition: all 0.2s;
        }

        .btn-action-top:hover {
            background: #1d4ed8;
            transform: translateY(-1px);
        }

        /* Layout Grid: Sidebar + Main Content */
        .layout-wrap {
            max-width: 1560px;
            margin: auto;
            display: grid;
            grid-template-columns: 290px 1fr;
            gap: 32px;
            padding: 28px 24px 80px;
            align-items: start;
        }

        /* Sidebar Navigation */
        .notebook-sidebar {
            position: sticky;
            top: 96px;
            background: white;
            border: 1px solid var(--border);
            border-radius: var(--radius-lg);
            padding: 20px 16px;
            box-shadow: var(--shadow-sm);
            max-height: calc(100vh - 120px);
            overflow-y: auto;
        }

        .sidebar-title {
            font-size: 0.95rem;
            font-weight: 800;
            color: var(--text-main);
            text-transform: uppercase;
            letter-spacing: 0.5px;
            margin-bottom: 12px;
            padding-bottom: 8px;
            border-bottom: 2px solid var(--border-light);
            display: flex;
            align-items: center;
            justify-content: space-between;
        }

        .sidebar-nav-list {
            list-style: none;
            display: flex;
            flex-direction: column;
            gap: 4px;
        }

        .sidebar-link {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 9px 12px;
            border-radius: 8px;
            color: var(--text-secondary);
            text-decoration: none;
            font-size: 0.9rem;
            font-weight: 600;
            transition: all 0.15s ease;
        }

        .sidebar-link:hover {
            background: var(--blue-light);
            color: var(--blue);
        }

        .sidebar-link.active {
            background: var(--primary-accent);
            color: white;
            font-weight: 700;
        }

        .sidebar-link .badge-num {
            font-size: 0.75rem;
            padding: 2px 7px;
            border-radius: 12px;
            background: #e2e8f0;
            color: var(--text-main);
        }

        .sidebar-link.active .badge-num {
            background: rgba(255, 255, 255, 0.25);
            color: white;
        }

        /* Main Content Sections */
        .content-main {
            min-width: 0;
        }

        .chapter-card {
            background: white;
            border: 1px solid var(--border);
            border-radius: var(--radius-lg);
            padding: 34px 36px;
            margin-bottom: 40px;
            box-shadow: var(--shadow-sm);
            scroll-margin-top: 100px;
        }

        .chapter-header {
            margin-bottom: 24px;
            border-bottom: 2px solid var(--border-light);
            padding-bottom: 18px;
        }

        .chapter-pill {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            background: var(--blue-light);
            color: var(--primary-accent);
            padding: 4px 12px;
            border-radius: 6px;
            font-size: 0.8rem;
            font-weight: 700;
            margin-bottom: 10px;
            border: 1px solid var(--blue-border);
        }

        .chapter-title {
            font-size: 1.8rem;
            font-weight: 800;
            color: var(--primary);
            line-height: 1.3;
        }

        .chapter-subtitle {
            font-size: 1.05rem;
            color: var(--text-muted);
            margin-top: 6px;
        }

        /* Speech/Oral Defense Card */
        .speech-box {
            background: linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%);
            border-right: 5px solid #d97706;
            border-radius: 10px;
            padding: 18px 22px;
            margin: 22px 0;
            box-shadow: 0 2px 8px rgba(217, 119, 6, 0.08);
        }

        .speech-box-title {
            font-weight: 800;
            color: #92400e;
            font-size: 1rem;
            margin-bottom: 6px;
            display: flex;
            align-items: center;
            gap: 8px;
        }

        .speech-box-text {
            color: #78350f;
            font-size: 0.96rem;
            line-height: 1.6;
        }

        /* Tables */
        .table-wrap {
            overflow-x: auto;
            margin: 20px 0;
            border-radius: 10px;
            border: 1px solid var(--border);
        }

        .custom-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 0.92rem;
            text-align: right;
        }

        .custom-table th {
            background: #f8fafc;
            color: var(--text-secondary);
            font-weight: 700;
            padding: 12px 16px;
            border-bottom: 2px solid var(--border);
        }

        .custom-table td {
            padding: 12px 16px;
            border-bottom: 1px solid var(--border-light);
            vertical-align: top;
        }

        .custom-table tr:hover {
            background: #fbfcfe;
        }

        /* Code Blocks & Pre */
        .code-block-container {
            margin: 20px 0;
            border: 1px solid var(--border);
            border-radius: 12px;
            overflow: hidden;
            background: #0f172a;
            color: #f8fafc;
        }

        .code-block-header {
            background: #1e293b;
            padding: 10px 18px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-family: 'JetBrains Mono', monospace;
            font-size: 0.85rem;
            color: #94a3b8;
            border-bottom: 1px solid #334155;
        }

        .code-block-content {
            padding: 16px 20px;
            font-family: 'JetBrains Mono', monospace;
            font-size: 0.88rem;
            line-height: 1.7;
            overflow-x: auto;
            direction: ltr;
            text-align: left;
            white-space: pre-wrap;
        }

        .code-inline {
            font-family: 'JetBrains Mono', monospace;
            background: #f1f5f9;
            color: #0f172a;
            padding: 2px 6px;
            border-radius: 4px;
            font-size: 0.85rem;
            border: 1px solid #e2e8f0;
            direction: ltr;
            display: inline-block;
        }

        /* Badges */
        .method-badge {
            display: inline-block;
            font-family: 'JetBrains Mono', monospace;
            font-size: 0.75rem;
            font-weight: 800;
            padding: 3px 8px;
            border-radius: 6px;
            letter-spacing: 0.5px;
        }

        .method-badge.get { background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; }
        .method-badge.post { background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe; }
        .method-badge.put { background: #fffbeb; color: #b45309; border: 1px solid #fde68a; }
        .method-badge.delete { background: #fef2f2; color: #b91c1c; border: 1px solid #fecaca; }

        .type-badge {
            font-family: 'JetBrains Mono', monospace;
            font-size: 0.75rem;
            background: #f1f5f9;
            color: #475569;
            padding: 2px 6px;
            border-radius: 4px;
        }

        /* Q&A Accordion Cards */
        .qa-grid {
            display: flex;
            flex-direction: column;
            gap: 16px;
            margin: 20px 0;
        }

        .qa-card {
            background: white;
            border: 1px solid var(--border);
            border-radius: 12px;
            padding: 20px 24px;
            transition: all 0.2s ease;
        }

        .qa-card:hover {
            border-color: #93c5fd;
            box-shadow: 0 4px 12px rgba(37, 99, 235, 0.05);
        }

        .qa-q {
            font-size: 1.05rem;
            font-weight: 700;
            color: var(--primary);
            margin-bottom: 8px;
            display: flex;
            align-items: center;
            gap: 10px;
        }

        .qa-meta {
            font-size: 0.8rem;
            color: var(--text-muted);
            margin-bottom: 10px;
        }

        .qa-a {
            color: var(--text-secondary);
            font-size: 0.95rem;
            line-height: 1.7;
            padding-right: 12px;
            border-right: 3px solid var(--blue);
        }

        /* Flowcharts (HTML Visual Cards) */
        .flow-container {
            display: flex;
            flex-direction: column;
            gap: 12px;
            margin: 24px 0;
        }

        .flow-step {
            display: flex;
            align-items: flex-start;
            gap: 16px;
            background: #ffffff;
            border: 1px solid var(--border);
            border-radius: 12px;
            padding: 16px 20px;
            box-shadow: var(--shadow-sm);
        }

        .flow-step-num {
            width: 38px;
            height: 38px;
            border-radius: 50%;
            background: var(--primary-accent);
            color: white;
            display: flex;
            align-items: center;
            justify-content: center;
            font-weight: 800;
            font-size: 1rem;
            flex-shrink: 0;
        }

        .flow-step-body {
            flex: 1;
        }

        .flow-step-title {
            font-weight: 700;
            font-size: 1.05rem;
            color: var(--primary);
            margin-bottom: 4px;
        }

        .flow-step-details {
            font-size: 0.92rem;
            color: var(--text-secondary);
            line-height: 1.6;
        }

        .flow-connector {
            width: 2px;
            height: 16px;
            background: #cbd5e1;
            margin: -4px auto -4px 19px;
        }

        /* Responsive */
        @media (max-width: 1024px) {
            .layout-wrap {
                grid-template-columns: 1fr;
            }
            .notebook-sidebar {
                position: static;
                max-height: none;
            }
        }

        @media print {
            .top-navbar, .notebook-sidebar, .header-actions {
                display: none !important;
            }
            .layout-wrap {
                grid-template-columns: 1fr;
                padding: 0;
            }
            .chapter-card {
                box-shadow: none;
                border: 1px solid #ccc;
                page-break-after: always;
            }
        }
    </style>
    `,
    getScripts: () => `
    <script>
        // Live search filter across sections, tables, and Q&As
        function filterAll() {
            const query = document.getElementById('globalSearch').value.toLowerCase().trim();
            const cards = document.querySelectorAll('.chapter-card, .qa-card, .custom-table tbody tr');
            
            if (!query) {
                cards.forEach(c => c.style.display = '');
                return;
            }

            cards.forEach(card => {
                const text = card.innerText.toLowerCase();
                card.style.display = text.includes(query) ? '' : 'none';
            });
        }

        // Active link scroll spy
        window.addEventListener('scroll', () => {
            const sections = document.querySelectorAll('.chapter-card');
            const links = document.querySelectorAll('.sidebar-link');
            let current = '';

            sections.forEach(sec => {
                const top = sec.offsetTop - 120;
                if (window.pageYOffset >= top) {
                    current = sec.getAttribute('id');
                }
            });

            links.forEach(l => {
                l.classList.remove('active');
                if (l.getAttribute('href') === '#' + current) {
                    l.classList.add('active');
                }
            });
        });
    </script>
    `
};
