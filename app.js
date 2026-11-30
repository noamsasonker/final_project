/**
 * ==========================================================================
 * RIVO PAY - MAIN JAVASCRIPT APPLICATION (app.js)
 * High-performance, reactive, dual desktop & mobile financial wallet
 * ==========================================================================
 */

// Configuration & API Base
const API_BASE = (window.location.origin && window.location.origin !== 'null' && !window.location.origin.startsWith('file')) 
    ? `${window.location.origin}/api` 
    : 'http://localhost:5000/api';

// ==========================================================================
// DEFAULT SEED DATA (Used when user has no existing wallet data)
// ==========================================================================
const DEFAULT_CONTACTS = [
    {
        id: 'c1',
        name: 'נועה לוי',
        phone: '052-841-9921',
        avatar: '',
        email: 'noa.levi@example.com'
    },
    {
        id: 'c2',
        name: 'עומר כהן',
        phone: '054-219-4432',
        avatar: '',
        email: 'omer.c@example.com'
    },
    {
        id: 'c3',
        name: 'דניאל אברהם',
        phone: '050-771-3321',
        avatar: '',
        email: 'daniel.a@example.com'
    },
    {
        id: 'c4',
        name: 'מאיה ששון',
        phone: '053-992-8812',
        avatar: '',
        email: 'maya.sasson@example.com'
    },
    {
        id: 'c5',
        name: 'יובל מזרחי',
        phone: '058-443-1129',
        avatar: '',
        email: 'yuval.m@example.com'
    },
    {
        id: 'c6',
        name: 'איתי ברק',
        phone: '052-334-9988',
        avatar: '',
        email: 'itai.b@example.com'
    }
];

const DEFAULT_TRANSACTIONS = [
    {
        id: 'tx_101',
        ref: 'RIV-91204',
        title: 'עומר כהן',
        category: 'העברה אישית',
        type: 'in', // 'in' or 'out'
        amount: 250.00,
        date: '17/11/2026',
        time: '09:15',
        group: 'היום',
        status: 'completed',
        source: 'ארנק Rivo',
        note: 'חלקך בחשבון המסעדה 🍕',
        avatar: ''
    },
    {
        id: 'tx_102',
        ref: 'RIV-88319',
        title: 'וולט (Wolt)',
        category: 'מסעדות ואוכל',
        type: 'out',
        amount: 142.50,
        date: '16/11/2026',
        time: '20:45',
        group: 'השבוע',
        status: 'completed',
        source: 'כרטיס Rivo Platinum',
        note: 'משלוח ארוחת ערב',
        avatar: ''
    },
    {
        id: 'tx_103',
        ref: 'RIV-74910',
        title: 'נועה לוי',
        category: 'העברה אישית',
        type: 'out',
        amount: 180.00,
        date: '15/11/2026',
        time: '14:20',
        group: 'השבוע',
        status: 'completed',
        source: 'ארנק Rivo',
        note: 'כרטיסים להופעה 🎸',
        avatar: ''
    },
    {
        id: 'tx_104',
        ref: 'RIV-66291',
        title: 'סופר-פארם',
        category: 'קניות ובריאות',
        type: 'out',
        amount: 89.90,
        date: '14/11/2026',
        time: '18:10',
        group: 'השבוע',
        status: 'completed',
        source: 'כרטיס Rivo Platinum',
        note: 'מוצרי טיפוח',
        avatar: ''
    },
    {
        id: 'tx_105',
        ref: 'RIV-55102',
        title: 'הפקדה מבנק לאומי',
        category: 'הפקדה לחשבון',
        type: 'in',
        amount: 2500.00,
        date: '10/11/2026',
        time: '11:00',
        group: 'החודש',
        status: 'completed',
        source: 'חשבון בנק לאומי (•••• 8912)',
        note: 'הטענת ארנק חודשית',
        avatar: ''
    },
    {
        id: 'tx_106',
        ref: 'RIV-44021',
        title: 'שופרסל דיל',
        category: 'קניות וסופרמרקט',
        type: 'out',
        amount: 456.70,
        date: '08/11/2026',
        time: '16:30',
        group: 'החודש',
        status: 'completed',
        source: 'כרטיס Rivo Platinum',
        note: 'קניות שבועיות לבית',
        avatar: ''
    },
    {
        id: 'tx_107',
        ref: 'RIV-33910',
        title: 'מאיה ששון',
        category: 'בקשת כסף',
        type: 'req',
        amount: 75.00,
        date: '05/11/2026',
        time: '13:00',
        group: 'החודש',
        status: 'pending',
        source: 'ארנק Rivo',
        note: 'קפה ומאפה ☕',
        avatar: ''
    }
];

const DEFAULT_CARDS = [
    {
        id: 'card_1',
        brand: 'Visa',
        name: 'Rivo Platinum Visa',
        digits: '7635',
        exp: '09/29',
        holder: 'נועם ששונקר',
        frozen: false,
        bgGradient: 'linear-gradient(135deg, #1e3a8a 0%, #0d9488 100%)'
    },
    {
        id: 'card_2',
        brand: 'Mastercard',
        name: 'Rivo Gold Mastercard',
        digits: '4419',
        exp: '03/28',
        holder: 'נועם ששונקר',
        frozen: false,
        bgGradient: 'linear-gradient(135deg, #0f172a 0%, #334155 100%)'
    }
];

const DEFAULT_BANKS = [
    {
        id: 'bank_1',
        name: 'בנק לאומי (10)',
        branch: '800',
        account: '•••• 8912',
        holder: 'נועם ששונקר',
        verified: true
    },
    {
        id: 'bank_2',
        name: 'בנק הפועלים (12)',
        branch: '612',
        account: '•••• 3341',
        holder: 'נועם ששונקר',
        verified: true
    }
];

const DEFAULT_GOALS = [
    {
        id: 'goal_1',
        title: 'חופשה ביוון ✈️',
        current: 4200,
        target: 6000,
        icon: '✈️'
    },
    {
        id: 'goal_2',
        title: 'קרן חירום 🛡️',
        current: 8500,
        target: 10000,
        icon: '🛡️'
    },
    {
        id: 'goal_3',
        title: 'מחשב גיימינג 💻',
        current: 3000,
        target: 5000,
        icon: '💻'
    }
];

const DEFAULT_NOTIFICATIONS = [
    {
        id: 'notif_1',
        title: 'קיבלת תשלום!',
        desc: 'עומר כהן העביר לך ₪250.00 עבור "חלקך בחשבון המסעדה 🍕"',
        time: 'לפני 15 דקות',
        unread: true,
        type: 'transfer'
    },
    {
        id: 'notif_2',
        title: 'העברה הושלמה בהצלחה',
        desc: 'הועברו ₪180.00 לנועה לוי בהצלחה. אסמכתא: RIV-74910',
        time: 'אתמול ב-14:20',
        unread: true,
        type: 'success'
    },
    {
        id: 'notif_3',
        title: 'אבטחה: התחברות חדשה',
        desc: 'זוהתה התחברות מוצלחת לארנק הדיגיטלי שלך ממכשיר מוכר.',
        time: 'לפני 3 ימים',
        unread: false,
        type: 'security'
    }
];

// ==========================================================================
// STATE MANAGEMENT (RivoApp Store)
// ==========================================================================
class RivoStore {
    constructor() {
        this.token = localStorage.getItem('rivo_token') || null;
        this.currentUser = {
            id: 0,
            username: '',
            fullName: '',
            phone: '',
            email: '',
            isAdmin: false
        };

        this.storageKey = 'rivo_wallet_user_default';
        this.isBalanceHidden = localStorage.getItem('rivo_hide_balance') === 'true';

        this.data = {
            balance: 0.00,
            contacts: [],
            transactions: [],
            cards: [],
            banks: [],
            goals: [],
            notifications: []
        };
    }

    async init() {
        // 1. קריאת פרטי משתמש שמורים מקומית תחילה אם ישנם
        const cachedUserStr = localStorage.getItem('rivo_user');
        if (cachedUserStr) {
            try {
                const u = JSON.parse(cachedUserStr);
                this.currentUser.id = u.userID || u.id || 0;
                this.currentUser.username = u.username || '';
                this.currentUser.fullName = u.fullName || u.username || '';
                this.currentUser.email = u.email || '';
                this.currentUser.phone = u.phone || '';
                this.currentUser.isAdmin = !!u.isAdmin;
            } catch (e) {}
        }

        // 2. אם אין טוקן ואין משתמש שמור - מפנים מיידית להתחברות
        if (!this.token && !this.currentUser.username) {
            window.location.href = 'login.html';
            return false;
        }

        // 3. אימות משתמש עדכני מול השרת
        if (this.token) {
            try {
                const res = await fetch(`${API_BASE}/me`, {
                    headers: { 'Authorization': `Bearer ${this.token}` }
                });
                if (res.ok) {
                    const json = await res.json();
                    if (json.success && json.user) {
                        this.currentUser.id = json.user.userID;
                        this.currentUser.username = json.user.username;
                        this.currentUser.fullName = json.user.username;
                        this.currentUser.email = json.user.email || this.currentUser.email;
                        this.currentUser.phone = json.user.phone || this.currentUser.phone || '050-1234567';
                        this.currentUser.isAdmin = !!json.user.isAdmin;
                        localStorage.setItem('rivo_user', JSON.stringify(this.currentUser));
                    }
                } else if (res.status === 401) {
                    localStorage.removeItem('rivo_token');
                    localStorage.removeItem('rivo_user');
                    window.location.href = 'login.html';
                    return false;
                }
            } catch (err) {
                console.warn('Backend unavailable, running with local user session:', err);
            }
        }

        // 4. אם המשתמש המחובר הוא אדמין (Admin) - מפנים מיידית לפאנל הניהול של האדמין,
        // אלא אם המנהל בחר לצפות בממשק הלקוח (לדוגמה בלחיצה על כפתור תצוגת לקוח בלוח האדמין עם פרמטר view=client)
        const isClientPreview = window.location.search.includes('view=client') || window.location.search.includes('preview=true');
        if (this.currentUser.isAdmin && !isClientPreview) {
            window.location.href = 'admin.html';
            return false;
        }

        // 5. טעינת נתוני הארנק האישיים של הלקוח הספציפי
        this.storageKey = `rivo_wallet_user_${this.currentUser.id || this.currentUser.username}`;
        const saved = localStorage.getItem(this.storageKey);

        if (saved) {
            try {
                this.data = JSON.parse(saved);
                // ניקוי מזהי דמה ישנים במידה והיו
                if (this.data.balance === 12450.00 && this.data.transactions?.some(t => t.title === 'וולט (Wolt)')) {
                    this.initNewUserWallet();
                } else {
                    // וידוא שלכרטיס הדיגיטלי יש את שם הלקוח המחובר
                    if (this.data.cards && this.data.cards.length > 0) {
                        this.data.cards[0].holder = this.currentUser.fullName || this.currentUser.username;
                    }
                }
            } catch (e) {
                this.initNewUserWallet();
            }
        } else {
            this.initNewUserWallet();
        }

        return true;
    }

    initNewUserWallet() {
        const uName = this.currentUser.fullName || this.currentUser.username || 'לקוח Rivo';
        this.data = {
            balance: 0.00,
            contacts: [],
            transactions: [],
            cards: [
                {
                    id: 'card_digital_' + (this.currentUser.id || '1'),
                    brand: 'Visa',
                    name: 'כרטיס Rivo Digital',
                    digits: '5821',
                    exp: '12/29',
                    holder: uName,
                    frozen: false,
                    bgGradient: 'linear-gradient(135deg, #0d9488 0%, #1e3a8a 100%)'
                }
            ],
            banks: [],
            goals: [],
            notifications: [
                {
                    id: 'notif_welcome',
                    title: 'ברוכים הבאים ל-RIVO! 🎉',
                    desc: `שלום ${uName}, שמחים שהצטרפת לארנק הדיגיטלי. החשבון שלך פעיל ומוכן לשימוש.`,
                    time: 'עכשיו',
                    unread: true,
                    type: 'security'
                }
            ]
        };
        this.save();
    }

    save() {
        try {
            localStorage.setItem(this.storageKey, JSON.stringify(this.data));
        } catch (e) {
            console.error('Failed to save to localStorage', e);
        }
    }

    // Core Business Operations
    executeTransfer(recipient, amount, note, source) {
        amount = parseFloat(amount);
        if (isNaN(amount) || amount <= 0) return { success: false, message: 'סכום לא תקין' };
        if (amount > this.data.balance && source === 'wallet') {
            return { success: false, message: 'יתרת הארנק אינה מספיקה להעברה זו' };
        }

        if (source === 'wallet') {
            this.data.balance -= amount;
        }

        const now = new Date();
        const refId = 'RIV-' + Math.floor(100000 + Math.random() * 900000);
        const dateStr = now.toLocaleDateString('he-IL');
        const timeStr = now.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' });

        const tx = {
            id: 'tx_' + Date.now(),
            ref: refId,
            title: recipient.name,
            category: 'העברה אישית',
            type: 'out',
            amount: amount,
            date: dateStr,
            time: timeStr,
            group: 'היום',
            status: 'completed',
            source: source === 'wallet' ? 'ארנק דיגיטלי' : source,
            note: note || 'ללא הערה',
            avatar: recipient.avatar || ''
        };

        this.data.transactions.unshift(tx);

        // Add to notifications
        this.data.notifications.unshift({
            id: 'notif_' + Date.now(),
            title: 'העברה בוצעה בהצלחה',
            desc: `העברת ₪${amount.toFixed(2)} ל${recipient.name}. אסמכתא: ${refId}`,
            time: 'הרגע',
            unread: true,
            type: 'transfer'
        });

        this.save();
        return { success: true, transaction: tx };
    }

    executeRequest(recipient, amount, note) {
        amount = parseFloat(amount);
        if (isNaN(amount) || amount <= 0) return { success: false, message: 'סכום לא תקין' };

        const now = new Date();
        const refId = 'REQ-' + Math.floor(100000 + Math.random() * 900000);
        const dateStr = now.toLocaleDateString('he-IL');
        const timeStr = now.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' });

        const tx = {
            id: 'tx_' + Date.now(),
            ref: refId,
            title: recipient.name,
            category: 'דרישת תשלום',
            type: 'req',
            amount: amount,
            date: dateStr,
            time: timeStr,
            group: 'היום',
            status: 'pending',
            source: 'ארנק Rivo',
            note: note || 'בקשת תשלום',
            avatar: recipient.avatar || ''
        };

        this.data.transactions.unshift(tx);

        this.data.notifications.unshift({
            id: 'notif_' + Date.now(),
            title: 'בקשת תשלום נשלחה',
            desc: `נשלחה בקשה ע"ס ₪${amount.toFixed(2)} ל${recipient.name}`,
            time: 'הרגע',
            unread: true,
            type: 'request'
        });

        this.save();
        return { success: true, transaction: tx };
    }

    executeDeposit(amount, source) {
        amount = parseFloat(amount);
        if (isNaN(amount) || amount <= 0) return { success: false, message: 'סכום לא תקין' };

        this.data.balance += amount;

        const now = new Date();
        const refId = 'DEP-' + Math.floor(100000 + Math.random() * 900000);
        const dateStr = now.toLocaleDateString('he-IL');
        const timeStr = now.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' });

        const tx = {
            id: 'tx_' + Date.now(),
            ref: refId,
            title: 'הפקדה לארנק',
            category: 'הפקדה',
            type: 'in',
            amount: amount,
            date: dateStr,
            time: timeStr,
            group: 'היום',
            status: 'completed',
            source: source,
            note: 'טעינת יתרה בארנק',
            avatar: ''
        };

        this.data.transactions.unshift(tx);

        this.data.notifications.unshift({
            id: 'notif_' + Date.now(),
            title: 'יתרת הארנק עודכנה',
            desc: `הפקדת ₪${amount.toFixed(2)} בהצלחה לארנק שלך.`,
            time: 'הרגע',
            unread: true,
            type: 'deposit'
        });

        this.save();
        return { success: true, transaction: tx };
    }

    addContact(name, phone, email) {
        const contact = {
            id: 'c_' + Date.now(),
            name: name.trim(),
            phone: phone.trim(),
            email: email ? email.trim() : '',
            avatar: UI.getUserAvatar(name)
        };
        this.data.contacts.unshift(contact);
        this.save();
        return contact;
    }

    syncContacts() {
        const sampleSynced = [
            { id: 'c_s1', name: 'שירה גולדשטיין', phone: '050-449-1122', avatar: UI.getUserAvatar('שירה גולדשטיין') },
            { id: 'c_s2', name: 'יוסי פרידמן', phone: '052-881-3344', avatar: UI.getUserAvatar('יוסי פרידמן') },
            { id: 'c_s3', name: 'ליאן אדרי', phone: '054-992-5566', avatar: UI.getUserAvatar('ליאן אדרי') },
            { id: 'c_s4', name: 'דניאל כהן', phone: '058-771-4433', avatar: UI.getUserAvatar('דניאל כהן') }
        ];

        sampleSynced.forEach(sc => {
            if (!this.data.contacts.some(c => c.phone === sc.phone)) {
                this.data.contacts.push(sc);
            }
        });

        this.save();
        return sampleSynced.length;
    }

    addCard(holder, digits, exp, brand) {
        const newCard = {
            id: 'card_' + Date.now(),
            brand: brand || 'Visa',
            name: `כרטיס ${brand || 'Visa'}`,
            digits: digits,
            exp: exp,
            holder: holder,
            frozen: false,
            bgGradient: 'linear-gradient(135deg, #0d9488 0%, #0284c7 100%)'
        };
        this.data.cards.push(newCard);
        this.save();
        return newCard;
    }

    addBank(bankName, branch, account, holder) {
        const newBank = {
            id: 'bank_' + Date.now(),
            name: bankName,
            branch: branch,
            account: '•••• ' + account.slice(-4),
            holder: holder,
            verified: true
        };
        this.data.banks.push(newBank);
        this.save();
        return newBank;
    }

    addGoal(title, target, initial) {
        target = parseFloat(target);
        initial = parseFloat(initial) || 0;
        const goal = {
            id: 'goal_' + Date.now(),
            title: title,
            current: initial,
            target: target,
            icon: '🎯'
        };
        this.data.goals.push(goal);
        this.save();
        return goal;
    }

    depositToGoal(goalId, amount) {
        amount = parseFloat(amount);
        if (isNaN(amount) || amount <= 0) return { success: false, message: 'סכום לא תקין' };
        if (amount > this.data.balance) return { success: false, message: 'יתרת הארנק אינה מספיקה' };

        const goal = this.data.goals.find(g => g.id === goalId);
        if (!goal) return { success: false, message: 'היעד לא נמצא' };

        this.data.balance -= amount;
        goal.current += amount;

        const now = new Date();
        this.data.transactions.unshift({
            id: 'tx_' + Date.now(),
            ref: 'GOAL-' + Math.floor(100000 + Math.random() * 900000),
            title: `הפקדה ליעד: ${goal.title}`,
            category: 'חיסכון',
            type: 'out',
            amount: amount,
            date: now.toLocaleDateString('he-IL'),
            time: now.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' }),
            group: 'היום',
            status: 'completed',
            source: 'ארנק Rivo',
            note: 'העברה לקופת חיסכון',
            avatar: ''
        });

        this.save();
        return { success: true, goal };
    }

    markAllNotificationsRead() {
        this.data.notifications.forEach(n => n.unread = false);
        this.save();
    }
}

// Instantiate Store
const store = new RivoStore();

// ==========================================================================
// UI CONTROLLER & VIEW SWITCHER
// ==========================================================================
const UI = {
    currentView: 'home',
    selectedTransferRecipient: null,

    init() {
        this.bindNavigation();
        this.bindBalanceEye();
        this.bindTransferFlow();
        this.bindRequestFlow();
        this.bindDepositFlow();
        this.bindContactsEvents();
        this.bindPaymentsEvents();
        this.bindGoalsEvents();
        this.bindQrEvents();
        this.bindSettingsEvents();
        this.renderAll();

        // Listen to Hash Changes
        window.addEventListener('hashchange', () => {
            const hash = window.location.hash.replace('#', '') || 'home';
            this.switchView(hash);
        });

        // Initial Route
        const initialHash = window.location.hash.replace('#', '') || 'home';
        this.switchView(initialHash);

        // Hide Loader
        setTimeout(() => {
            const loader = document.getElementById('appLoader');
            if (loader) loader.classList.add('hidden');
        }, 350);
    },

    // View Switcher
    switchView(viewName) {
        const targetView = document.getElementById(`view-${viewName}`);
        if (!targetView) {
            viewName = 'home';
        }

        document.querySelectorAll('.app-view').forEach(v => v.classList.remove('active'));
        document.getElementById(`view-${viewName}`).classList.add('active');

        // Update Desktop Sidebar Active Link
        document.querySelectorAll('.sidebar-nav .nav-item').forEach(item => {
            item.classList.toggle('active', item.dataset.view === viewName);
        });

        // Update Mobile Dock Active Link
        document.querySelectorAll('.mobile-bottom-dock .dock-item').forEach(item => {
            item.classList.toggle('active', item.dataset.view === viewName);
        });

        this.currentView = viewName;
        window.scrollTo({ top: 0, behavior: 'smooth' });

        // View Specific Refreshes
        if (viewName === 'analytics') this.renderAnalytics();
        if (viewName === 'activity') this.renderActivityFeed();
        if (viewName === 'contacts') this.renderContactsList();
        if (viewName === 'payments') this.renderPayments();
        if (viewName === 'goals') this.renderGoals();
        if (viewName === 'notifications') this.renderNotifications();
    },

    // Toast Notification Utility
    showToast(message, type = 'info') {
        const container = document.getElementById('toastContainer');
        if (!container) return;

        const pill = document.createElement('div');
        pill.className = `toast-pill ${type}`;
        pill.innerHTML = `<span>${type === 'success' ? '✅' : type === 'error' ? '❌' : 'ℹ️'}</span> <span>${message}</span>`;
        container.appendChild(pill);

        setTimeout(() => {
            pill.style.opacity = '0';
            pill.style.transform = 'translateY(10px)';
            setTimeout(() => pill.remove(), 300);
        }, 3500);
    },

    // Format Currency Helper
    formatCurrency(amount) {
        return (amount || 0).toLocaleString('he-IL', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    },

    // Generates an inline SVG circle avatar with Hebrew initials
    getUserAvatar(name) {
        name = (name || '').trim();
        const initials = name ? name.split(' ').map(w => w[0]).join('').slice(0, 2) : 'R';
        const colors = ['#0d9488', '#0284c7', '#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981'];
        let hash = 0;
        for (let i = 0; i < initials.length; i++) hash += initials.charCodeAt(i);
        const bg = colors[hash % colors.length];

        return `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="${encodeURIComponent(bg)}"/><text x="50" y="58" font-size="34" font-weight="700" fill="%23ffffff" text-anchor="middle" dominant-baseline="middle" font-family="Assistant, sans-serif">${encodeURIComponent(initials)}</text></svg>`;
    },

    // ==========================================================================
    // RENDERERS
    // ==========================================================================
    renderAll() {
        this.renderUserData();
        this.renderBalance();
        this.renderRecentRecipients();
        this.renderHomeActivity();
        this.renderDigitalCard();
        this.renderHomeAnalyticsWidget();
        this.renderHomeGoalsWidget();
        this.renderNotificationsBadge();
    },

    renderUserData() {
        const u = store.currentUser;
        const avatarUrl = this.getUserAvatar(u.fullName || u.username);

        const sidebarAvatar = document.getElementById('sidebarAvatar');
        if (sidebarAvatar) sidebarAvatar.src = avatarUrl;
        const topbarAvatar = document.getElementById('topbarUserAvatar') || document.getElementById('topbarAvatar');
        if (topbarAvatar) topbarAvatar.src = avatarUrl;
        const settingsAvatar = document.getElementById('settingsAvatar');
        if (settingsAvatar) settingsAvatar.src = avatarUrl;

        const sidebarUserName = document.getElementById('sidebarUserName');
        if (sidebarUserName) sidebarUserName.textContent = u.fullName || u.username || 'לקוח Rivo';
        const sidebarUserHandle = document.getElementById('sidebarUserHandle');
        if (sidebarUserHandle) sidebarUserHandle.textContent = u.phone || u.email || 'משתמש Rivo';
        const topbarGreeting = document.getElementById('topbarGreeting');
        if (topbarGreeting) topbarGreeting.textContent = `היי, ${(u.fullName || u.username || 'אורח').split(' ')[0]} 👋`;
        const creditCardHolderName = document.getElementById('creditCardHolderName');
        if (creditCardHolderName) creditCardHolderName.textContent = u.fullName || u.username || 'לקוח Rivo';
        const settingsFullName = document.getElementById('settingsFullName');
        if (settingsFullName) settingsFullName.textContent = u.fullName || u.username || 'לקוח Rivo';
        const settingsPhone = document.getElementById('settingsPhone');
        if (settingsPhone) settingsPhone.textContent = u.phone || 'לא הוגדר';
        const settingsEmail = document.getElementById('settingsEmail');
        if (settingsEmail) settingsEmail.textContent = u.email || 'לא הוגדר';
        const myQrName = document.getElementById('myQrName');
        if (myQrName) myQrName.textContent = u.fullName || u.username || 'לקוח Rivo';
        const myQrHandle = document.getElementById('myQrHandle');
        if (myQrHandle) myQrHandle.textContent = `@${u.username}`;
        const cardDetailsHolder = document.getElementById('cardDetailsHolderName');
        if (cardDetailsHolder) cardDetailsHolder.textContent = u.fullName || u.username || 'לקוח Rivo';

        if (u.isAdmin) {
            document.querySelectorAll('.admin-only').forEach(el => el.style.display = 'flex');
        }
    },

    renderBalance() {
        const balance = store.data.balance || 0;
        const formatted = this.formatCurrency(balance);
        const parts = formatted.split('.');

        const digitsEl = document.getElementById('homeBalanceDigits');
        const centsEl = document.getElementById('homeBalanceCents');

        if (store.isBalanceHidden) {
            digitsEl.textContent = '••••';
            centsEl.textContent = '';
        } else {
            digitsEl.textContent = parts[0];
            centsEl.textContent = '.' + (parts[1] || '00');
        }

        // Also update source selector in transfer
        const sourceSelect = document.getElementById('transferFundingSource');
        if (sourceSelect && sourceSelect.options[0]) {
            sourceSelect.options[0].text = `ארנק Rivo דיגיטלי (יתרה: ₪${formatted})`;
        }
    },

    renderRecentRecipients() {
        const scroll = document.getElementById('homeRecentsScroll');
        if (!scroll) return;

        // Retain Add New Button
        const addNewBtn = scroll.querySelector('.add-new');
        scroll.innerHTML = '';
        if (addNewBtn) scroll.appendChild(addNewBtn);

        if (store.data.contacts.length === 0) {
            const hint = document.createElement('div');
            hint.className = 'empty-recents-hint';
            hint.style.cssText = 'color: #94a3b8; font-size: 0.88rem; display: flex; align-items: center; padding: 0 12px; white-space: nowrap;';
            hint.textContent = 'אין עדיין אנשי קשר שמורים. לחץ על + להוספה ראשונה';
            scroll.appendChild(hint);
            return;
        }

        store.data.contacts.slice(0, 8).forEach(c => {
            const item = document.createElement('div');
            item.className = 'recent-item';
            item.innerHTML = `
                <div class="avatar-circle">
                    <img src="${c.avatar || UI.getUserAvatar(c.name)}" alt="${c.name}">
                </div>
                <span class="name">${c.name.split(' ')[0]}</span>
            `;
            item.onclick = () => {
                UI.startTransferWithRecipient(c);
            };
            scroll.appendChild(item);
        });
    },

    renderHomeActivity() {
        const list = document.getElementById('homeActivityList');
        if (!list) return;

        list.innerHTML = '';
        const recent = store.data.transactions.slice(0, 5);

        if (recent.length === 0) {
            list.innerHTML = `
                <div class="empty-state" style="padding: 26px 12px; text-align: center; color: var(--text-muted);">
                    <div style="font-size: 1.8rem; margin-bottom: 6px;">💳</div>
                    <div style="font-weight: 600; color: var(--text-main); margin-bottom: 4px;">אין עדיין תנועות בארנק</div>
                    <div style="font-size: 0.85rem;">בצע העברה, בקש תשלום או טען כסף כדי לראות פעילות כאן.</div>
                </div>
            `;
            return;
        }

        recent.forEach(tx => {
            const row = document.createElement('div');
            row.className = 'activity-row';
            const isIncoming = tx.type === 'in';
            const sign = isIncoming ? '+' : tx.type === 'out' ? '-' : '';
            const amountClass = isIncoming ? 'in' : tx.type === 'out' ? 'out' : '';

            row.innerHTML = `
                <div class="act-right">
                    <div class="act-avatar">
                        ${tx.avatar ? `<img src="${tx.avatar}" alt="">` : `<img src="${UI.getUserAvatar(tx.title)}" alt="">`}
                    </div>
                    <div>
                        <div class="act-title">${tx.title}</div>
                        <div class="act-meta">${tx.category} • ${tx.date}</div>
                    </div>
                </div>
                <div class="act-left">
                    <div class="act-amount ${amountClass}">₪${this.formatCurrency(tx.amount)} ${sign}</div>
                    <span class="act-status-badge ${tx.status}">${tx.status === 'completed' ? 'הושלם' : 'ממתין'}</span>
                </div>
            `;
            row.onclick = () => UI.openReceiptModal(tx);
            list.appendChild(row);
        });
    },

    renderDigitalCard() {
        const card = store.data.cards[0];
        if (!card) return;

        const cardHolderEl = document.getElementById('creditCardHolderName');
        if (cardHolderEl) cardHolderEl.textContent = card.holder || store.currentUser.fullName || store.currentUser.username || 'לקוח Rivo';
        const cardDetailsHolder = document.getElementById('cardDetailsHolderName');
        if (cardDetailsHolder) cardDetailsHolder.textContent = card.holder || store.currentUser.fullName || store.currentUser.username || 'לקוח Rivo';

        const freezeBtnText = document.getElementById('freezeCardText');
        const freezeBtn = document.getElementById('btnFreezeCardToggle');

        if (freezeBtn && freezeBtnText) {
            if (card.frozen) {
                freezeBtn.classList.add('frozen');
                freezeBtnText.textContent = 'בטל הקפאה';
            } else {
                freezeBtn.classList.remove('frozen');
                freezeBtnText.textContent = 'הקפאת כרטיס';
            }
        }
    },

    renderHomeAnalyticsWidget() {
        let totalIn = 0;
        let totalOut = 0;

        store.data.transactions.forEach(t => {
            if (t.type === 'in') totalIn += t.amount;
            if (t.type === 'out') totalOut += t.amount;
        });

        const totalInEl = document.getElementById('widgetTotalIn');
        const totalOutEl = document.getElementById('widgetTotalOut');
        if (totalInEl) totalInEl.textContent = `+₪${this.formatCurrency(totalIn)}`;
        if (totalOutEl) totalOutEl.textContent = `-₪${this.formatCurrency(totalOut)}`;
    },

    renderHomeGoalsWidget() {
        const container = document.getElementById('widgetGoalsList');
        if (!container) return;

        container.innerHTML = '';
        if (store.data.goals.length === 0) {
            container.innerHTML = `
                <div style="padding: 14px 10px; text-align: center; color: var(--text-muted); font-size: 0.85rem;">
                    אין יעדי חיסכון פעילים עדיין.<br>
                    <a href="#goals" style="color: var(--primary); font-weight: 700; text-decoration: underline; margin-top: 4px; display: inline-block;">הגדר יעד ראשון 🎯</a>
                </div>
            `;
            return;
        }

        store.data.goals.slice(0, 2).forEach(g => {
            const percent = Math.min(100, Math.round((g.current / g.target) * 100));
            const item = document.createElement('div');
            item.className = 'goal-mini-item';
            item.innerHTML = `
                <div class="goal-meta-row">
                    <span>${g.title}</span>
                    <span class="green-text">${percent}%</span>
                </div>
                <div class="progress-track">
                    <div class="progress-fill" style="width: ${percent}%;"></div>
                </div>
            `;
            item.onclick = () => UI.switchView('goals');
            container.appendChild(item);
        });
    },

    renderNotificationsBadge() {
        const unreadCount = store.data.notifications.filter(n => n.unread).length;
        const sidebarCount = document.getElementById('sidebarBadgeCount');
        const topbarCount = document.getElementById('topbarBadgeCount');

        if (sidebarCount) {
            sidebarCount.textContent = unreadCount;
            sidebarCount.style.display = unreadCount > 0 ? 'inline-block' : 'none';
        }
        if (topbarCount) {
            topbarCount.textContent = unreadCount;
            topbarCount.style.display = unreadCount > 0 ? 'inline-block' : 'none';
        }
    },

    // ==========================================================================
    // SPECIFIC VIEWS RENDERERS
    // ==========================================================================
    renderContactsList(filterText = '') {
        const grid = document.getElementById('contactsGrid');
        if (!grid) return;

        grid.innerHTML = '';
        const contacts = store.data.contacts.filter(c => 
            c.name.includes(filterText) || c.phone.includes(filterText)
        );

        if (contacts.length === 0) {
            grid.innerHTML = `
                <div class="empty-state" style="grid-column: 1 / -1; padding: 40px 20px; text-align: center; background: white; border-radius: 16px; border: 1px dashed var(--border);">
                    <div style="font-size: 2.5rem; margin-bottom: 12px;">👥</div>
                    <h3 style="font-size: 1.15rem; color: var(--text-main); margin-bottom: 6px;">אין עדיין אנשי קשר שמורים</h3>
                    <p style="color: var(--text-muted); font-size: 0.9rem; margin-bottom: 18px;">תוכל להוסיף איש קשר חדש ידנית או לסנכרן אנשי קשר מהטלפון הנייד.</p>
                    <div style="display: flex; gap: 12px; justify-content: center; flex-wrap: wrap;">
                        <button type="button" class="btn btn-primary" onclick="UI.openModal('newContactModal')">➕ הוסף איש קשר</button>
                        <button type="button" class="btn btn-secondary" onclick="UI.openSyncContactsModal()">🔄 סנכרן אנשי קשר</button>
                    </div>
                </div>
            `;
            return;
        }

        contacts.forEach(c => {
            const card = document.createElement('div');
            card.className = 'contact-card';
            card.innerHTML = `
                <div class="contact-card-info">
                    <div class="contact-card-avatar">
                        <img src="${c.avatar || UI.getUserAvatar(c.name)}" alt="${c.name}">
                    </div>
                    <div>
                        <div class="contact-card-name">${c.name}</div>
                        <div class="contact-card-phone">${c.phone}</div>
                    </div>
                </div>
                <div class="contact-card-actions">
                    <button type="button" class="btn-action-icon btn-transfer-contact" title="העבר כסף">
                        <svg viewBox="0 0 24 24"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>
                    </button>
                    <button type="button" class="btn-action-icon btn-request-contact" title="בקש כסף">
                        <svg viewBox="0 0 24 24"><path d="M20 4H4c-1.11 0-1.99.89-1.99 2L2 18c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V6c0-1.11-.89-2-2-2zm0 14H4v-6h16v6zm0-10H4V6h16v2z"/></svg>
                    </button>
                </div>
            `;
            card.querySelector('.btn-transfer-contact').onclick = () => UI.startTransferWithRecipient(c);
            card.querySelector('.btn-request-contact').onclick = () => UI.startRequestWithRecipient(c);
            grid.appendChild(card);
        });
    },

    renderPayments() {
        // Cards
        const cardsGrid = document.getElementById('cardsDisplayGrid');
        if (cardsGrid) {
            cardsGrid.innerHTML = '';
            if (store.data.cards.length === 0) {
                cardsGrid.innerHTML = `
                    <div class="empty-state" style="padding: 30px; text-align: center; background: white; border-radius: 16px; border: 1px dashed var(--border);">
                        <p style="color: var(--text-muted); margin-bottom: 12px;">אין כרטיס אשראי שמור</p>
                        <button type="button" class="btn btn-primary" onclick="UI.openModal('addCardModal')">➕ הוסף כרטיס אשראי</button>
                    </div>
                `;
            } else {
                store.data.cards.forEach(card => {
                    const item = document.createElement('div');
                    item.className = 'credit-card-canvas';
                    item.style.background = card.bgGradient;
                    item.innerHTML = `
                        <div class="card-bg-mesh"></div>
                        <div class="card-top">
                            <div class="card-chip">
                                <svg viewBox="0 0 40 30" width="36" height="26"><rect width="40" height="30" rx="4" fill="#fbbf24"/><path d="M0 10h40M0 20h40M15 0v30M25 0v30" stroke="#b45309" stroke-width="1.5"/></svg>
                            </div>
                            <div class="card-brand-logo"><span>${card.brand}</span></div>
                        </div>
                        <div class="card-number">•••• •••• •••• ${card.digits}</div>
                        <div class="card-bottom">
                            <div class="card-holder"><span class="label">בעל הכרטיס</span><span class="val">${card.holder}</span></div>
                            <div class="card-expires"><span class="label">תוקף</span><span class="val">${card.exp}</span></div>
                            <div>${card.frozen ? '<span class="banner-pill" style="background:#fee2e2;color:#dc2626;">מוקפא</span>' : '<span class="banner-pill">פעיל</span>'}</div>
                        </div>
                    `;
                    cardsGrid.appendChild(item);
                });
            }
        }

        // Banks
        const banksGrid = document.getElementById('banksDisplayGrid');
        if (banksGrid) {
            banksGrid.innerHTML = '';
            if (store.data.banks.length === 0) {
                banksGrid.innerHTML = `
                    <div class="empty-state" style="padding: 30px; text-align: center; background: white; border-radius: 16px; border: 1px dashed var(--border);">
                        <p style="color: var(--text-muted); margin-bottom: 12px;">אין חשבון בנק מקושר</p>
                        <button type="button" class="btn btn-primary" onclick="UI.openModal('addBankModal')">➕ קשר חשבון בנק</button>
                    </div>
                `;
            } else {
                store.data.banks.forEach(bank => {
                    const item = document.createElement('div');
                    item.className = 'bank-account-card';
                    item.innerHTML = `
                        <div class="bank-card-top">
                            <span class="bank-name-badge">${bank.name}</span>
                            <span class="bank-status-pill">מאומת ומחובר</span>
                        </div>
                        <div class="bank-card-details">
                            <span class="bank-holder">${bank.holder}</span>
                            <span class="bank-numbers">סניף: ${bank.branch} | חשבון: ${bank.account}</span>
                        </div>
                    `;
                    banksGrid.appendChild(item);
                });
            }
        }
    },

    renderActivityFeed(filter = 'all', search = '') {
        const feed = document.getElementById('activityFullFeed');
        if (!feed) return;

        feed.innerHTML = '';

        let filtered = store.data.transactions;
        if (filter === 'in') filtered = filtered.filter(t => t.type === 'in');
        if (filter === 'out') filtered = filtered.filter(t => t.type === 'out');
        if (filter === 'req') filtered = filtered.filter(t => t.type === 'req');

        if (search) {
            const s = search.toLowerCase();
            filtered = filtered.filter(t => 
                t.title.toLowerCase().includes(s) || 
                t.category.toLowerCase().includes(s) || 
                t.ref.toLowerCase().includes(s)
            );
        }

        if (filtered.length === 0) {
            feed.innerHTML = `
                <div class="empty-state" style="padding: 40px 16px; text-align: center; color: var(--text-muted);">
                    <div style="font-size: 2.2rem; margin-bottom: 8px;">📜</div>
                    <div style="font-weight: 700; color: var(--text-main); margin-bottom: 4px;">לא נמצאו תנועות להצגה</div>
                    <div style="font-size: 0.9rem;">כל פעולה שתבצע (העברה, טעינה או קבלת כסף) תופיע כאן בזמן אמת.</div>
                </div>
            `;
            return;
        }

        // Group by group label
        const groups = {};
        filtered.forEach(tx => {
            const grp = tx.group || 'תנועות קודמות';
            if (!groups[grp]) groups[grp] = [];
            groups[grp].push(tx);
        });

        Object.keys(groups).forEach(groupName => {
            const groupWrap = document.createElement('div');
            groupWrap.className = 'activity-group-box';
            groupWrap.innerHTML = `<div class="activity-group-title">${groupName}</div>`;

            const listWrap = document.createElement('div');
            listWrap.className = 'activity-list';

            groups[groupName].forEach(tx => {
                const row = document.createElement('div');
                row.className = 'activity-row';
                const isIncoming = tx.type === 'in';
                const sign = isIncoming ? '+' : tx.type === 'out' ? '-' : '';
                const amountClass = isIncoming ? 'in' : tx.type === 'out' ? 'out' : '';

                row.innerHTML = `
                    <div class="act-right">
                        <div class="act-avatar">
                            ${tx.avatar ? `<img src="${tx.avatar}" alt="">` : `<img src="${UI.getUserAvatar(tx.title)}" alt="">`}
                        </div>
                        <div>
                            <div class="act-title">${tx.title}</div>
                            <div class="act-meta">${tx.category} • ${tx.date} ${tx.time}</div>
                        </div>
                    </div>
                    <div class="act-left">
                        <div class="act-amount ${amountClass}">₪${this.formatCurrency(tx.amount)} ${sign}</div>
                        <span class="act-status-badge ${tx.status}">${tx.status === 'completed' ? 'הושלם' : 'ממתין'}</span>
                    </div>
                `;
                row.onclick = () => UI.openReceiptModal(tx);
                listWrap.appendChild(row);
            });

            groupWrap.appendChild(listWrap);
            feed.appendChild(groupWrap);
        });
    },

    renderAnalytics() {
        let totalIn = 0;
        let totalOut = 0;

        store.data.transactions.forEach(t => {
            if (t.type === 'in') totalIn += t.amount;
            if (t.type === 'out') totalOut += t.amount;
        });

        const net = totalIn - totalOut;

        document.getElementById('anaTotalIn').textContent = `₪${this.formatCurrency(totalIn)}`;
        document.getElementById('anaTotalOut').textContent = `₪${this.formatCurrency(totalOut)}`;
        document.getElementById('anaTotalNet').textContent = `${net >= 0 ? '+' : ''}₪${this.formatCurrency(net)}`;

        // Category breakdown from real customer transactions
        const catMap = {};
        const catColors = ['#0d9488', '#0284c7', '#6366f1', '#f59e0b', '#ec4899', '#10b981'];
        let colorIdx = 0;

        store.data.transactions.filter(t => t.type === 'out').forEach(t => {
            const c = t.category || 'כללי';
            if (!catMap[c]) {
                catMap[c] = { sum: 0, color: catColors[colorIdx % catColors.length] };
                colorIdx++;
            }
            catMap[c].sum += t.amount;
        });

        const catContainer = document.getElementById('anaCategoryList');
        if (catContainer) {
            catContainer.innerHTML = '';
            const totalCat = Object.values(catMap).reduce((a, b) => a + b.sum, 0);

            if (totalCat === 0) {
                catContainer.innerHTML = `<div style="text-align: center; color: var(--text-muted); padding: 24px; font-size: 0.9rem;">אין עדיין הוצאות החודש. כל העברה שתבצע תסווג כאן לקטגוריות.</div>`;
            } else {
                Object.keys(catMap).forEach(catName => {
                    const item = catMap[catName];
                    const pct = Math.round((item.sum / totalCat) * 100);
                    const row = document.createElement('div');
                    row.className = 'cat-item-row';
                    row.innerHTML = `
                        <div class="cat-info-row">
                            <span>${catName}</span>
                            <span>₪${UI.formatCurrency(item.sum)} (${pct}%)</span>
                        </div>
                        <div class="cat-bar-track">
                            <div class="cat-bar-fill" style="width: ${pct}%; background: ${item.color};"></div>
                        </div>
                    `;
                    catContainer.appendChild(row);
                });
            }
        }

        // Trend Canvas
        const trendCanvas = document.getElementById('anaTrendCanvas');
        if (trendCanvas) {
            trendCanvas.innerHTML = '';
            const months = [
                { m: 'יוני', val: totalOut > 0 ? 30 : 0 },
                { m: 'יולי', val: totalOut > 0 ? 45 : 0 },
                { m: 'אוג׳', val: totalOut > 0 ? 55 : 0 },
                { m: 'ספט׳', val: totalOut > 0 ? 40 : 0 },
                { m: 'אוק׳', val: totalOut > 0 ? 60 : 0 },
                { m: 'נוב׳', val: totalOut > 0 ? Math.min(100, Math.round((totalOut / 1000) * 100)) : 0 }
            ];
            months.forEach(item => {
                const col = document.createElement('div');
                col.className = 'trend-col';
                col.innerHTML = `
                    <div class="trend-bar" style="height: ${item.val}%;"></div>
                    <span class="trend-month-label">${item.m}</span>
                `;
                trendCanvas.appendChild(col);
            });
        }
    },

    renderGoals() {
        const grid = document.getElementById('goalsCardsGrid');
        if (!grid) return;

        grid.innerHTML = '';
        if (store.data.goals.length === 0) {
            grid.innerHTML = `
                <div class="empty-state" style="grid-column: 1 / -1; padding: 40px 20px; text-align: center; background: white; border-radius: 16px; border: 1px dashed var(--border);">
                    <div style="font-size: 2.5rem; margin-bottom: 10px;">🎯</div>
                    <h3 style="font-size: 1.15rem; color: var(--text-main); margin-bottom: 6px;">אין עדיין יעדי חיסכון</h3>
                    <p style="color: var(--text-muted); font-size: 0.9rem; margin-bottom: 16px;">הגדר יעד חיסכון אישי (חופשה, רכב חדש או קרן חירום) והתחל להפקיד אליו כסף מהארנק.</p>
                    <button type="button" class="btn btn-primary" onclick="UI.openModal('addGoalModal')">➕ פתיחת יעד חיסכון חדש</button>
                </div>
            `;
            return;
        }

        store.data.goals.forEach(goal => {
            const percent = Math.min(100, Math.round((goal.current / goal.target) * 100));
            const card = document.createElement('div');
            card.className = 'goal-card-full';
            card.innerHTML = `
                <div class="goal-card-header">
                    <span class="goal-title">${goal.title}</span>
                    <span class="goal-percent-badge">${percent}%</span>
                </div>
                <div class="goal-numbers-row">
                    <span class="current">₪${UI.formatCurrency(goal.current)}</span>
                    <span class="target">מתוך ₪${UI.formatCurrency(goal.target)}</span>
                </div>
                <div class="progress-track" style="height: 10px;">
                    <div class="progress-fill" style="width: ${percent}%;"></div>
                </div>
                <button type="button" class="btn-goal-deposit">
                    + הפקדה לקופת חיסכון זו
                </button>
            `;
            card.querySelector('.btn-goal-deposit').onclick = () => {
                UI.openDepositToGoalModal(goal);
            };
            grid.appendChild(card);
        });
    },

    renderNotifications() {
        const list = document.getElementById('notificationsFullList');
        if (!list) return;

        list.innerHTML = '';
        if (store.data.notifications.length === 0) {
            list.innerHTML = `<div class="empty-state" style="padding: 40px; text-align: center; color: #64748b;">אין התראות חדשות</div>`;
            return;
        }

        store.data.notifications.forEach(n => {
            const card = document.createElement('div');
            card.className = `activity-row ${n.unread ? 'unread-bg' : ''}`;
            card.style.cursor = 'default';
            card.innerHTML = `
                <div class="act-right">
                    <div class="act-avatar" style="background: rgba(2, 132, 199, 0.12); color: #0284c7;">
                        <svg viewBox="0 0 24 24"><path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.89 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z"/></svg>
                    </div>
                    <div>
                        <div class="act-title">${n.title}</div>
                        <div class="act-meta">${n.desc}</div>
                    </div>
                </div>
                <div class="act-left">
                    <span class="act-meta">${n.time}</span>
                </div>
            `;
            list.appendChild(card);
        });
    },

    // ==========================================================================
    // INTERACTIVE FLOWS & EVENT HANDLERS
    // ==========================================================================
    bindNavigation() {
        // Desktop Nav Items
        document.querySelectorAll('.sidebar-nav .nav-item').forEach(link => {
            link.addEventListener('click', (e) => {
                const view = link.dataset.view;
                if (view) {
                    e.preventDefault();
                    window.location.hash = view;
                }
            });
        });

        // Mobile Dock Items
        document.querySelectorAll('.mobile-bottom-dock .dock-item').forEach(link => {
            link.addEventListener('click', (e) => {
                const view = link.dataset.view;
                if (view) {
                    e.preventDefault();
                    window.location.hash = view;
                }
            });
        });

        // Floating Dock Transfer Button
        const dockTransfer = document.getElementById('btnDockTransfer');
        if (dockTransfer) {
            dockTransfer.onclick = () => window.location.hash = 'transfer';
        }

        // Back Buttons
        document.querySelectorAll('.btn-back').forEach(btn => {
            btn.onclick = () => {
                const target = btn.dataset.back || 'home';
                window.location.hash = target;
            };
        });

        // Direct Quick Buttons on Home
        document.getElementById('btnActionDeposit')?.addEventListener('click', () => window.location.hash = 'deposit');
        document.getElementById('btnActionTransfer')?.addEventListener('click', () => window.location.hash = 'transfer');
        document.getElementById('btnActionRequest')?.addEventListener('click', () => window.location.hash = 'request');
        document.getElementById('btnActionScan')?.addEventListener('click', () => window.location.hash = 'qr');
        document.getElementById('subAccountBanner')?.addEventListener('click', () => window.location.hash = 'payments');
        document.getElementById('btnSeeAllContacts')?.addEventListener('click', () => window.location.hash = 'contacts');
        document.getElementById('btnViewFullActivity')?.addEventListener('click', () => window.location.hash = 'activity');
        document.getElementById('btnGoToAnalytics')?.addEventListener('click', () => window.location.hash = 'analytics');
        document.getElementById('btnGoToGoals')?.addEventListener('click', () => window.location.hash = 'goals');
        document.getElementById('topbarBellBtn')?.addEventListener('click', () => window.location.hash = 'notifications');
        document.getElementById('topbarAvatarBtn')?.addEventListener('click', () => window.location.hash = 'settings');

        // Global Search
        const searchInput = document.getElementById('globalSearchInput');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                const val = e.target.value.trim();
                if (val.length > 0 && UI.currentView !== 'activity' && UI.currentView !== 'contacts') {
                    window.location.hash = 'activity';
                    setTimeout(() => {
                        const actSearch = document.getElementById('activitySearchInput');
                        if (actSearch) {
                            actSearch.value = val;
                            UI.renderActivityFeed('all', val);
                        }
                    }, 100);
                }
            });
        }
    },

    bindBalanceEye() {
        const eyeBtn = document.getElementById('toggleBalanceEye');
        if (!eyeBtn) return;

        eyeBtn.onclick = () => {
            store.isBalanceHidden = !store.isBalanceHidden;
            localStorage.setItem('rivo_hide_balance', store.isBalanceHidden);

            document.getElementById('eyeIconOpen').style.display = store.isBalanceHidden ? 'none' : 'block';
            document.getElementById('eyeIconClosed').style.display = store.isBalanceHidden ? 'block' : 'none';

            UI.renderBalance();
        };
    },

    // --------------------------------------------------------------------------
    // Transfer Flow Handlers
    // --------------------------------------------------------------------------
    bindTransferFlow() {
        this.renderSuggestedRecipients();

        // Search in suggested
        const recSearch = document.getElementById('transferRecipientSearch');
        if (recSearch) {
            recSearch.addEventListener('input', (e) => {
                this.renderSuggestedRecipients(e.target.value.trim());
            });
        }

        // Manual phone trigger
        const showManualBtn = document.getElementById('btnShowManualPhone');
        const manualGroup = document.getElementById('manualPhoneGroup');
        if (showManualBtn && manualGroup) {
            showManualBtn.onclick = () => {
                manualGroup.style.display = manualGroup.style.display === 'none' ? 'flex' : 'none';
            };
        }

        // Select manual recipient
        const btnSelectManual = document.getElementById('btnSelectManualRecipient');
        if (btnSelectManual) {
            btnSelectManual.onclick = () => {
                const phone = document.getElementById('transferManualPhone').value.trim();
                const name = document.getElementById('transferManualName').value.trim() || 'איש קשר חדש';
                if (!phone) {
                    UI.showToast('נא להזין מספר טלפון', 'error');
                    return;
                }
                const customContact = {
                    id: 'custom_' + Date.now(),
                    name: name,
                    phone: phone,
                    avatar: ''
                };
                UI.selectRecipientForTransfer(customContact);
            };
        }

        // Change recipient button
        document.getElementById('btnChangeRecipient')?.addEventListener('click', () => {
            UI.showTransferStep(1);
        });

        // Quick chip amounts
        document.querySelectorAll('.quick-chips-row .chip[data-amount]').forEach(chip => {
            chip.onclick = () => {
                const amt = chip.dataset.amount;
                const input = document.getElementById('transferAmountInput');
                if (input) input.value = amt;
            };
        });

        // Step 2 to Step 3 (Continue to Confirm)
        document.getElementById('btnTransferToConfirm')?.addEventListener('click', () => {
            const amtInput = document.getElementById('transferAmountInput');
            const amt = parseFloat(amtInput?.value);
            if (isNaN(amt) || amt <= 0) {
                UI.showToast('נא להזין סכום העברה תקין', 'error');
                amtInput?.focus();
                return;
            }

            if (!UI.selectedTransferRecipient) {
                UI.showToast('נא לבחור איש קשר להעברה', 'error');
                UI.showTransferStep(1);
                return;
            }

            // Populate Step 3
            document.getElementById('confirmRecipientName').textContent = UI.selectedTransferRecipient.name;
            document.getElementById('confirmRecipientPhone').textContent = UI.selectedTransferRecipient.phone;
            document.getElementById('confirmNote').textContent = document.getElementById('transferNoteInput')?.value.trim() || 'ללא הערה';
            document.getElementById('confirmTotalAmount').textContent = `₪${UI.formatCurrency(amt)}`;

            UI.showTransferStep(3);
        });

        // Back to Step 2
        document.getElementById('btnBackToStep2')?.addEventListener('click', () => {
            UI.showTransferStep(2);
        });

        // Step 3 Execute Transfer
        document.getElementById('btnExecuteTransfer')?.addEventListener('click', () => {
            const amt = parseFloat(document.getElementById('transferAmountInput')?.value);
            const note = document.getElementById('transferNoteInput')?.value.trim();
            const source = document.getElementById('transferFundingSource')?.value;

            const res = store.executeTransfer(UI.selectedTransferRecipient, amt, note, source);
            if (!res.success) {
                UI.showToast(res.message, 'error');
                return;
            }

            // Populate Step 4 Success Screen
            document.getElementById('successAmountPill').textContent = `₪${UI.formatCurrency(amt)}`;
            document.getElementById('successRecipientName').textContent = UI.selectedTransferRecipient.name;
            document.getElementById('successReferenceId').textContent = res.transaction.ref;
            document.getElementById('successTimestamp').textContent = `${res.transaction.date} ${res.transaction.time}`;
            document.getElementById('successSource').textContent = res.transaction.source;

            UI.showTransferStep(4);
            UI.renderAll();
            UI.showToast('ההעברה הושלמה בהצלחה!', 'success');
        });

        // Step 4 Back Home
        document.getElementById('btnTransferBackHome')?.addEventListener('click', () => {
            UI.resetTransferFlow();
            window.location.hash = 'home';
        });

        // Step 4 Share
        document.getElementById('btnShareReceipt')?.addEventListener('click', () => {
            const ref = document.getElementById('successReferenceId')?.textContent;
            navigator.clipboard?.writeText(`אסמכתא להעברת כספים ב-RIVO: ${ref}`);
            UI.showToast('האסמכתא הועתקה ללוח לשיתוף 📋', 'success');
        });
    },

    showTransferStep(stepNumber) {
        document.querySelectorAll('#view-transfer .flow-step').forEach(step => step.classList.remove('active'));
        const target = document.getElementById(`transferStep${stepNumber}`);
        if (target) target.classList.add('active');

        const indicator = document.getElementById('transferStepIndicator');
        if (indicator) {
            indicator.textContent = stepNumber === 4 ? 'הושלם בהצלחה' : `שלב ${stepNumber} מתוך 3`;
        }
    },

    renderSuggestedRecipients(filterText = '') {
        const list = document.getElementById('transferSuggestedList');
        if (!list) return;

        list.innerHTML = '';
        const contacts = store.data.contacts.filter(c => 
            c.name.includes(filterText) || c.phone.includes(filterText)
        );

        contacts.forEach(c => {
            const row = document.createElement('div');
            row.className = 'recipient-select-row';
            row.innerHTML = `
                <div class="rec-right">
                    <div class="rec-avatar"><img src="${c.avatar}" alt=""></div>
                    <div>
                        <div class="rec-name">${c.name}</div>
                        <div class="rec-phone">${c.phone}</div>
                    </div>
                </div>
                <div class="rec-radio"></div>
            `;
            row.onclick = () => {
                UI.selectRecipientForTransfer(c);
            };
            list.appendChild(row);
        });
    },

    selectRecipientForTransfer(recipient) {
        this.selectedTransferRecipient = recipient;
        document.getElementById('transferSelectedAvatar').src = recipient.avatar;
        document.getElementById('transferSelectedName').textContent = recipient.name;
        document.getElementById('transferSelectedPhone').textContent = recipient.phone;
        this.showTransferStep(2);
    },

    startTransferWithRecipient(recipient) {
        window.location.hash = 'transfer';
        this.selectRecipientForTransfer(recipient);
    },

    resetTransferFlow() {
        this.selectedTransferRecipient = null;
        const amtInput = document.getElementById('transferAmountInput');
        if (amtInput) amtInput.value = '';
        const noteInput = document.getElementById('transferNoteInput');
        if (noteInput) noteInput.value = '';
        this.showTransferStep(1);
    },

    // --------------------------------------------------------------------------
    // Request Flow Handlers
    // --------------------------------------------------------------------------
    bindRequestFlow() {
        const select = document.getElementById('requestRecipientSelect');
        if (select) {
            select.innerHTML = '';
            store.data.contacts.forEach(c => {
                const opt = document.createElement('option');
                opt.value = c.id;
                opt.textContent = `${c.name} (${c.phone})`;
                select.appendChild(opt);
            });
        }

        // Quick Chips for Request
        document.querySelectorAll('[data-req-amount]').forEach(chip => {
            chip.onclick = () => {
                const amt = chip.dataset.reqAmount;
                const input = document.getElementById('requestAmountInput');
                if (input) input.value = amt;
            };
        });

        // Send Request
        document.getElementById('btnSendRequest')?.addEventListener('click', () => {
            const selectEl = document.getElementById('requestRecipientSelect');
            const contactId = selectEl?.value;
            const recipient = store.data.contacts.find(c => c.id === contactId);

            const amtInput = document.getElementById('requestAmountInput');
            const amt = parseFloat(amtInput?.value);
            const note = document.getElementById('requestNoteInput')?.value.trim();

            if (!recipient) {
                UI.showToast('נא לבחור איש קשר', 'error');
                return;
            }
            if (isNaN(amt) || amt <= 0) {
                UI.showToast('נא להזין סכום תקין לבקשה', 'error');
                return;
            }

            const res = store.executeRequest(recipient, amt, note);
            if (res.success) {
                UI.showToast(`בקשת תשלום ע"ס ₪${amt} נשלחה בהצלחה ל${recipient.name}!`, 'success');
                amtInput.value = '';
                document.getElementById('requestNoteInput').value = '';
                UI.renderAll();
                setTimeout(() => window.location.hash = 'activity', 500);
            }
        });
    },

    startRequestWithRecipient(recipient) {
        window.location.hash = 'request';
        setTimeout(() => {
            const select = document.getElementById('requestRecipientSelect');
            if (select) select.value = recipient.id;
        }, 100);
    },

    // --------------------------------------------------------------------------
    // Deposit Flow Handlers
    // --------------------------------------------------------------------------
    bindDepositFlow() {
        // Quick Chips for Deposit
        document.querySelectorAll('[data-dep-amount]').forEach(chip => {
            chip.onclick = () => {
                const amt = chip.dataset.depAmount;
                const input = document.getElementById('depositAmountInput');
                if (input) input.value = amt;
            };
        });

        // Confirm Deposit
        document.getElementById('btnConfirmDeposit')?.addEventListener('click', () => {
            const amtInput = document.getElementById('depositAmountInput');
            const amt = parseFloat(amtInput?.value);
            const sourceSelect = document.getElementById('depositSourceSelect');
            const sourceName = sourceSelect ? sourceSelect.options[sourceSelect.selectedIndex].text : 'בנק ישראלי';

            if (isNaN(amt) || amt <= 0) {
                UI.showToast('נא להזין סכום להפקדה', 'error');
                amtInput?.focus();
                return;
            }

            const res = store.executeDeposit(amt, sourceName);
            if (res.success) {
                UI.showToast(`₪${amt} הופקדו בהצלחה לארנק שלך! 💳`, 'success');
                amtInput.value = '';
                UI.renderAll();
                setTimeout(() => window.location.hash = 'home', 500);
            }
        });
    },

    // --------------------------------------------------------------------------
    // Contacts Events
    // --------------------------------------------------------------------------
    bindContactsEvents() {
        const searchInput = document.getElementById('contactsSearchInput');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                UI.renderContactsList(e.target.value.trim());
            });
        }

        // Add Contact Modal
        document.getElementById('btnQuickAddContact')?.addEventListener('click', () => {
            document.getElementById('newContactModal')?.showModal();
        });
        document.getElementById('btnOpenNewContactModal')?.addEventListener('click', () => {
            document.getElementById('newContactModal')?.showModal();
        });

        // Add Contact Form Submit
        document.getElementById('newContactForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('newContactName').value;
            const phone = document.getElementById('newContactPhone').value;
            const email = document.getElementById('newContactEmail').value;

            store.addContact(name, phone, email);
            document.getElementById('newContactModal')?.close();
            e.target.reset();

            UI.renderContactsList();
            UI.renderRecentRecipients();
            UI.renderSuggestedRecipients();
            UI.bindRequestFlow();
            UI.showToast(`איש הקשר ${name} נוסף בהצלחה!`, 'success');
        });

        // Sync Contacts
        document.getElementById('btnSyncContacts')?.addEventListener('click', () => {
            const modal = document.getElementById('syncContactsModal');
            if (modal) {
                document.getElementById('syncProgressBar').style.display = 'none';
                document.getElementById('syncStatusMsg').textContent = 'מוכן לסנכרון';
                document.getElementById('btnStartSyncProcess').style.display = 'block';
                modal.showModal();
            }
        });

        document.getElementById('btnStartSyncProcess')?.addEventListener('click', () => {
            const bar = document.getElementById('syncProgressBar');
            const msg = document.getElementById('syncStatusMsg');
            const btn = document.getElementById('btnStartSyncProcess');

            bar.style.display = 'block';
            bar.querySelector('.bar-fill').style.width = '10%';
            btn.style.display = 'none';
            msg.textContent = 'קורא אנשי קשר מהמכשיר...';

            setTimeout(() => {
                bar.querySelector('.bar-fill').style.width = '65%';
                msg.textContent = 'מזהה משתמשי Rivo פעילים...';
            }, 800);

            setTimeout(() => {
                bar.querySelector('.bar-fill').style.width = '100%';
                const count = store.syncContacts();
                msg.textContent = `סנכרון הושלם! נוספו ${count} אנשי קשר חדשים.`;
                UI.renderContactsList();
                UI.renderRecentRecipients();
                UI.renderSuggestedRecipients();
                UI.showToast(`סונכרנו בהצלחה ${count} אנשי קשר חדשים!`, 'success');

                setTimeout(() => {
                    document.getElementById('syncContactsModal')?.close();
                }, 1200);
            }, 1800);
        });
    },

    // --------------------------------------------------------------------------
    // Payments (Cards & Banks) Events
    // --------------------------------------------------------------------------
    bindPaymentsEvents() {
        // Tab switching
        document.querySelectorAll('.segmented-control .segment-btn').forEach(btn => {
            btn.onclick = () => {
                document.querySelectorAll('.segmented-control .segment-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');

                const tab = btn.dataset.tab;
                document.getElementById('pane-cards').classList.toggle('active', tab === 'cards');
                document.getElementById('pane-banks').classList.toggle('active', tab === 'banks');
            };
        });

        // Freeze Card Toggle
        document.getElementById('btnFreezeCardToggle')?.addEventListener('click', () => {
            const card = store.data.cards[0];
            if (!card) return;
            card.frozen = !card.frozen;
            store.save();
            UI.renderDigitalCard();
            UI.renderPayments();
            UI.showToast(card.frozen ? 'הכרטיס הוקפא בהצלחה ❄️' : 'הקפאת הכרטיס בוטלה בהצלחה ✅', card.frozen ? 'info' : 'success');
        });

        // View Card Details Modal
        document.getElementById('btnCardDetailsModal')?.addEventListener('click', () => {
            const card = store.data.cards[0];
            if (card) {
                document.getElementById('cardDetailsHolderName').textContent = card.holder;
            }
            document.getElementById('cardDetailsModal')?.showModal();
        });

        // Add Card Modal
        document.getElementById('btnOpenAddCardModal')?.addEventListener('click', () => {
            document.getElementById('addCardModal')?.showModal();
        });

        document.getElementById('addCardForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            const holder = document.getElementById('addCardHolder').value;
            const digits = document.getElementById('addCardDigits').value;
            const exp = document.getElementById('addCardExp').value;
            const brand = document.getElementById('addCardBrand').value;

            store.addCard(holder, digits, exp, brand);
            document.getElementById('addCardModal')?.close();
            e.target.reset();
            UI.renderPayments();
            UI.showToast('כרטיס אשראי נוסף בהצלחה לסביבת ההדגמה!', 'success');
        });

        // Add Bank Modal
        document.getElementById('btnOpenAddBankModal')?.addEventListener('click', () => {
            document.getElementById('addBankModal')?.showModal();
        });

        document.getElementById('addBankForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            const bank = document.getElementById('addBankName').value;
            const branch = document.getElementById('addBankBranch').value;
            const acc = document.getElementById('addBankAccount').value;
            const holder = document.getElementById('addBankHolder').value;

            store.addBank(bank, branch, acc, holder);
            document.getElementById('addBankModal')?.close();
            e.target.reset();
            UI.renderPayments();
            UI.showToast(`חשבון ${bank} חובר בהצלחה!`, 'success');
        });
    },

    // --------------------------------------------------------------------------
    // Savings Goals Events
    // --------------------------------------------------------------------------
    bindGoalsEvents() {
        document.getElementById('btnOpenNewGoalModal')?.addEventListener('click', () => {
            document.getElementById('addGoalModal')?.showModal();
        });

        document.getElementById('addGoalForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            const title = document.getElementById('newGoalTitle').value;
            const target = document.getElementById('newGoalTarget').value;
            const initial = document.getElementById('newGoalInitial').value;

            store.addGoal(title, target, initial);
            document.getElementById('addGoalModal')?.close();
            e.target.reset();
            UI.renderGoals();
            UI.renderHomeGoalsWidget();
            UI.showToast(`יעד החיסכון "${title}" נוצר בהצלחה! 🎯`, 'success');
        });

        document.getElementById('depositToGoalForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            const goalId = document.getElementById('depGoalId').value;
            const amt = document.getElementById('depGoalAmountInput').value;

            const res = store.depositToGoal(goalId, amt);
            if (!res.success) {
                UI.showToast(res.message, 'error');
                return;
            }

            document.getElementById('depositToGoalModal')?.close();
            e.target.reset();
            UI.renderAll();
            UI.renderGoals();
            UI.showToast(`₪${amt} הופקדו בהצלחה ליעד החיסכון!`, 'success');
        });
    },

    openDepositToGoalModal(goal) {
        document.getElementById('depGoalId').value = goal.id;
        document.getElementById('depGoalModalTitle').textContent = `הפקדה ל-${goal.title}`;
        document.getElementById('depositToGoalModal')?.showModal();
    },

    // --------------------------------------------------------------------------
    // QR Code Events
    // --------------------------------------------------------------------------
    bindQrEvents() {
        document.querySelectorAll('[data-qr-tab]').forEach(btn => {
            btn.onclick = () => {
                document.querySelectorAll('[data-qr-tab]').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');

                const tab = btn.dataset.qrTab;
                document.getElementById('qrScanTab').classList.toggle('active', tab === 'scan');
                document.getElementById('qrMyTab').classList.toggle('active', tab === 'myqr');
            };
        });

        // Flashlight toggle simulation
        document.getElementById('btnToggleFlash')?.addEventListener('click', function() {
            this.classList.toggle('active');
            UI.showToast(this.classList.contains('active') ? 'פנס המצלמה הופעל 💡' : 'פנס המצלמה כובה', 'info');
        });

        // Simulate Scan
        document.getElementById('btnSimulateScan')?.addEventListener('click', () => {
            const sampleRecipient = store.data.contacts[0] || { name: 'עסק לדוגמה', phone: '050-000-0000', avatar: '' };
            UI.showToast('קוד ה-QR נסרק בהצלחה! מועבר להעברה...', 'success');
            setTimeout(() => {
                UI.startTransferWithRecipient(sampleRecipient);
            }, 600);
        });

        // Copy Pay Link
        document.getElementById('btnCopyPayLink')?.addEventListener('click', () => {
            navigator.clipboard?.writeText(`https://rivo.app/pay/${store.currentUser.username}`);
            UI.showToast('קישור התשלום הועתק ללוח! 📋', 'success');
        });
    },

    // --------------------------------------------------------------------------
    // Settings & Profile Events
    // --------------------------------------------------------------------------
    bindSettingsEvents() {
        document.getElementById('btnOpenTermsModal')?.addEventListener('click', () => {
            document.getElementById('termsModal')?.showModal();
        });
        document.getElementById('btnOpenPrivacyModal')?.addEventListener('click', () => {
            document.getElementById('privacyModal')?.showModal();
        });

        // Activity CSV Export
        document.getElementById('btnExportActivityCsv')?.addEventListener('click', () => {
            let csv = 'מזהה,תאריך,שעה,נמען/שולח,סוג,סכום,מקור,סטטוס\n';
            store.data.transactions.forEach(t => {
                csv += `"${t.ref}","${t.date}","${t.time}","${t.title}","${t.category}","${t.amount}","${t.source}","${t.status}"\n`;
            });

            const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
            const link = document.createElement('a');
            link.href = URL.createObjectURL(blob);
            link.download = `Rivo_Transactions_${Date.now()}.csv`;
            link.click();
            UI.showToast('קובץ CSV הורד בהצלחה 📥', 'success');
        });

        // Mark All Notifications Read
        document.getElementById('btnMarkAllNotificationsRead')?.addEventListener('click', () => {
            store.markAllNotificationsRead();
            UI.renderNotifications();
            UI.renderNotificationsBadge();
            UI.showToast('כל ההתראות סומנו כנקראו', 'info');
        });

        // Logout
        const doLogout = () => {
            localStorage.removeItem('rivo_token');
            window.location.href = 'login.html';
        };

        document.getElementById('sidebarLogoutBtn')?.addEventListener('click', doLogout);
        document.getElementById('settingsLogoutBtn')?.addEventListener('click', doLogout);
    },

    // Receipt Modal Viewer
    openReceiptModal(tx) {
        const body = document.getElementById('receiptModalBody');
        if (!body) return;

        const isIncoming = tx.type === 'in';
        const sign = isIncoming ? '+' : tx.type === 'out' ? '-' : '';

        body.innerHTML = `
            <div style="text-align: center; margin-bottom: 20px;">
                <div style="font-size: 2.2rem; font-weight: 800; color: ${isIncoming ? 'var(--success)' : 'var(--danger)'}">
                    ₪${UI.formatCurrency(tx.amount)} ${sign}
                </div>
                <div style="font-size: 1.1rem; font-weight: 700; color: var(--text-primary); margin-top: 4px;">${tx.title}</div>
                <span class="act-status-badge ${tx.status}">${tx.status === 'completed' ? 'הושלם בהצלחה' : 'ממתין לאישור'}</span>
            </div>
            <div class="receipt-card">
                <div class="receipt-row">
                    <span>מספר אסמכתא:</span>
                    <strong>${tx.ref}</strong>
                </div>
                <div class="receipt-row">
                    <span>תאריך ושעה:</span>
                    <span>${tx.date} ${tx.time}</span>
                </div>
                <div class="receipt-row">
                    <span>קטגוריה:</span>
                    <span>${tx.category}</span>
                </div>
                <div class="receipt-row">
                    <span>מקור חיוב/זיכוי:</span>
                    <span>${tx.source}</span>
                </div>
                <div class="receipt-row">
                    <span>הערה:</span>
                    <span>${tx.note || 'ללא הערה'}</span>
                </div>
            </div>
        `;

        document.getElementById('receiptModal')?.showModal();
    }
};

// ==========================================================================
// STARTUP BOOTSTRAP
// ==========================================================================
document.addEventListener('DOMContentLoaded', async () => {
    // If not authenticated, redirect to login
    const token = localStorage.getItem('rivo_token');
    if (!token && !window.location.search.includes('demo=true')) {
        // Redirect to login if user never logged in
        window.location.href = 'login.html';
        return;
    }

    await store.init();
    UI.init();
});
