/**
 * ==========================================================================
 * RIVO PAY - אפליקציית הארנק הדיגיטלי (צד לקוח)
 * מחוברת לשרת ASP.NET Core ולמסד הנתונים SQL Server
 * ==========================================================================
 */

const API_BASE = (window.location.origin && window.location.origin !== 'null' && !window.location.origin.startsWith('file'))
    ? `${window.location.origin}/api`
    : 'https://localhost:5001/api';

// ==========================================================================
// ניהול מצב הארנק מול השרת (RivoStore)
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
        this.isBalanceHidden = localStorage.getItem('rivo_hide_balance') === 'true';
        this.data = {
            balance: 0,
            contacts: [],
            transactions: [],
            cards: [],
            banks: [],
            goals: [],
            notifications: []
        };
    }

    getAuthHeaders() {
        return {
            'Authorization': `Bearer ${this.token || ''}`,
            'Content-Type': 'application/json'
        };
    }

    async init() {
        if (!this.token) {
            window.location.href = 'login.html';
            return false;
        }

        // אימות טוקן מול השרת
        try {
            const meRes = await fetch(`${API_BASE}/me`, {
                headers: { 'Authorization': `Bearer ${this.token}` }
            });

            if (!meRes.ok) {
                localStorage.removeItem('rivo_token');
                localStorage.removeItem('rivo_user');
                window.location.href = 'login.html';
                return false;
            }

            const meJson = await meRes.json();
            if (meJson.success && meJson.user) {
                this.currentUser.id = meJson.user.userID;
                this.currentUser.username = meJson.user.username;
                this.currentUser.fullName = meJson.user.username;
                this.currentUser.email = meJson.user.email || '';
                this.currentUser.phone = meJson.user.phone || '';
                this.currentUser.isAdmin = !!meJson.user.isAdmin;
                localStorage.setItem('rivo_user', JSON.stringify(this.currentUser));
            }
        } catch (err) {
            alert('לא ניתן להתחבר לשרת. אנא ודא שהשרת פועל.');
            window.location.href = 'login.html';
            return false;
        }

        // הפניית מנהל מערכת ללוח הניהול, אלא אם נפתחה תצוגת לקוח מפורשת
        const isClientPreview = window.location.search.includes('view=client') || window.location.search.includes('preview=true');
        if (this.currentUser.isAdmin && !isClientPreview) {
            window.location.href = 'admin.html';
            return false;
        }

        // טעינת נתוני הארנק ממסד הנתונים בשרת
        await this.loadFromServer();
        return true;
    }

    async loadFromServer() {
        const res = await fetch(`${API_BASE}/wallet`, {
            headers: { 'Authorization': `Bearer ${this.token}` }
        });
        if (!res.ok) return;

        const wallet = await res.json();
        if (!wallet.success) return;

        this.data.balance = wallet.balance || 0;
        this.data.contacts = (wallet.contacts || []).map(c => ({
            id: c.id,
            name: c.name,
            phone: c.phone,
            email: c.email || '',
            avatar: UI.getUserAvatar(c.name)
        }));
        this.data.transactions = (wallet.transactions || []).map(t => this.mapTransaction(t));
        this.data.cards = (wallet.cards || []).map(c => ({
            id: c.id,
            brand: c.brand,
            name: c.name,
            digits: c.lastDigits,
            exp: c.expiry,
            holder: c.holderName,
            frozen: c.isFrozen,
            bgGradient: c.bgGradient
        }));
        this.data.banks = (wallet.banks || []).map(b => ({
            id: b.id,
            name: b.bankName,
            branch: b.branch,
            account: b.accountMasked,
            holder: b.holderName,
            verified: b.isVerified
        }));
        this.data.goals = (wallet.goals || []).map(g => ({
            id: g.id,
            title: g.title,
            current: g.currentAmount,
            target: g.targetAmount,
            icon: g.icon || '🎯'
        }));
        this.data.notifications = (wallet.notifications || []).map(n => ({
            id: n.id,
            title: n.title,
            desc: n.description,
            time: this.formatDate(n.createdAt),
            unread: n.isUnread,
            type: n.type
        }));
    }

    formatDate(dateInput) {
        const d = dateInput ? new Date(dateInput) : new Date();
        return d.toLocaleDateString('he-IL');
    }

    formatTime(dateInput) {
        const d = dateInput ? new Date(dateInput) : new Date();
        return d.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' });
    }

    mapTransaction(t) {
        return {
            id: t.id,
            ref: t.referenceId,
            title: t.title,
            category: t.category,
            type: t.type,
            amount: t.amount,
            date: this.formatDate(t.createdAt),
            time: this.formatTime(t.createdAt),
            group: 'תנועות בחשבון',
            status: t.status,
            source: t.source,
            note: t.note || 'ללא הערה',
            avatar: ''
        };
    }

    async executeTransfer(recipient, amount, note, source) {
        amount = parseFloat(amount);
        if (isNaN(amount) || amount <= 0) return { success: false, message: 'סכום לא תקין' };

        const res = await fetch(`${API_BASE}/wallet/transfer`, {
            method: 'POST',
            headers: this.getAuthHeaders(),
            body: JSON.stringify({
                recipientName: recipient.name,
                recipientEmail: recipient.email || null,
                recipientPhone: recipient.phone || null,
                amount: amount,
                note: note || '',
                source: source || 'wallet'
            })
        });

        const data = await res.json();
        if (!res.ok || !data.success) {
            return { success: false, message: data.message || 'שגיאה בביצוע ההעברה' };
        }

        await this.loadFromServer();
        return { success: true, transaction: this.mapTransaction(data.transaction) };
    }

    async executeRequest(recipient, amount, note) {
        amount = parseFloat(amount);
        if (isNaN(amount) || amount <= 0) return { success: false, message: 'סכום לא תקין' };

        const res = await fetch(`${API_BASE}/wallet/request`, {
            method: 'POST',
            headers: this.getAuthHeaders(),
            body: JSON.stringify({
                recipientName: recipient.name,
                amount: amount,
                note: note || ''
            })
        });

        const data = await res.json();
        if (!res.ok || !data.success) {
            return { success: false, message: data.message || 'שגיאה בשליחת הבקשה' };
        }

        await this.loadFromServer();
        return { success: true };
    }

    async executeDeposit(amount, source) {
        amount = parseFloat(amount);
        if (isNaN(amount) || amount <= 0) return { success: false, message: 'סכום לא תקין' };

        const res = await fetch(`${API_BASE}/wallet/deposit`, {
            method: 'POST',
            headers: this.getAuthHeaders(),
            body: JSON.stringify({ amount, source })
        });

        const data = await res.json();
        if (!res.ok || !data.success) {
            return { success: false, message: data.message || 'שגיאה בהפקדה' };
        }

        await this.loadFromServer();
        return { success: true };
    }

    async addContact(name, phone, email) {
        const res = await fetch(`${API_BASE}/wallet/contacts`, {
            method: 'POST',
            headers: this.getAuthHeaders(),
            body: JSON.stringify({ name, phone, email })
        });
        const data = await res.json();
        if (res.ok && data.success) {
            await this.loadFromServer();
        }
        return data;
    }

    async addCard(holder, digits, exp, brand) {
        const res = await fetch(`${API_BASE}/wallet/cards`, {
            method: 'POST',
            headers: this.getAuthHeaders(),
            body: JSON.stringify({ holderName: holder, lastDigits: digits, expiry: exp, brand })
        });
        const data = await res.json();
        if (res.ok && data.success) {
            await this.loadFromServer();
        }
        return data;
    }

    async toggleCardFreeze(cardId) {
        const res = await fetch(`${API_BASE}/wallet/cards/${cardId}/toggle-freeze`, {
            method: 'POST',
            headers: this.getAuthHeaders()
        });
        const data = await res.json();
        if (res.ok && data.success) {
            await this.loadFromServer();
            return data.card.isFrozen;
        }
        return null;
    }

    async addBank(bankName, branch, accountNumber, holder) {
        const res = await fetch(`${API_BASE}/wallet/banks`, {
            method: 'POST',
            headers: this.getAuthHeaders(),
            body: JSON.stringify({ bankName, branch, accountNumber, holderName: holder })
        });
        const data = await res.json();
        if (res.ok && data.success) {
            await this.loadFromServer();
        }
        return data;
    }

    async addGoal(title, target, initial) {
        const res = await fetch(`${API_BASE}/wallet/goals`, {
            method: 'POST',
            headers: this.getAuthHeaders(),
            body: JSON.stringify({
                title,
                targetAmount: parseFloat(target),
                initialAmount: parseFloat(initial) || 0
            })
        });
        const data = await res.json();
        if (res.ok && data.success) {
            await this.loadFromServer();
        }
        return data;
    }

    async depositToGoal(goalId, amount) {
        amount = parseFloat(amount);
        if (isNaN(amount) || amount <= 0) return { success: false, message: 'סכום לא תקין' };

        const res = await fetch(`${API_BASE}/wallet/goals/${goalId}/deposit`, {
            method: 'POST',
            headers: this.getAuthHeaders(),
            body: JSON.stringify({ amount })
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
            return { success: false, message: data.message || 'שגיאה בהפקדה ליעד' };
        }
        await this.loadFromServer();
        return { success: true };
    }

    async markAllNotificationsRead() {
        await fetch(`${API_BASE}/wallet/notifications/read-all`, {
            method: 'POST',
            headers: this.getAuthHeaders()
        });
        await this.loadFromServer();
    }
}

const store = new RivoStore();

// ==========================================================================
// בקר ממשק המשתמש (UI)
// ==========================================================================
const UI = {
    currentView: 'home',
    selectedTransferRecipient: null,
    homeFilter: 'all',
    activityFilter: 'all',
    activitySearch: '',

    init() {
        this.bindNavigation();
        this.bindBalanceEye();
        this.bindActivityFilters();
        this.bindTransferFlow();
        this.bindRequestFlow();
        this.bindDepositFlow();
        this.bindContactsEvents();
        this.bindPaymentsEvents();
        this.bindGoalsEvents();
        this.bindSettingsEvents();
        this.renderAll();

        window.addEventListener('hashchange', () => {
            const hash = window.location.hash.replace('#', '') || 'home';
            this.switchView(hash);
        });

        const initialHash = window.location.hash.replace('#', '') || 'home';
        this.switchView(initialHash);

        setTimeout(() => {
            const loader = document.getElementById('appLoader');
            if (loader) loader.classList.add('hidden');
        }, 250);
    },

    // ניקוי תווים מסוכנים למניעת XSS לפני הכנסה ל-HTML
    escapeHtml(text) {
        if (text === null || text === undefined) return '';
        return String(text)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    },

    // פתיחת חלון מודאלי בצורה מרכזית
    openModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal && typeof modal.showModal === 'function') {
            modal.showModal();
        }
    },

    switchView(viewName) {
        const targetView = document.getElementById(`view-${viewName}`);
        if (!targetView) {
            viewName = 'home';
        }

        document.querySelectorAll('.app-view').forEach(v => v.classList.remove('active'));
        document.getElementById(`view-${viewName}`).classList.add('active');

        document.querySelectorAll('.sidebar-nav .nav-item').forEach(item => {
            item.classList.toggle('active', item.dataset.view === viewName);
        });

        document.querySelectorAll('.mobile-bottom-dock .dock-item').forEach(item => {
            item.classList.toggle('active', item.dataset.view === viewName);
        });

        this.currentView = viewName;
        window.scrollTo({ top: 0, behavior: 'smooth' });

        if (viewName === 'analytics') this.renderAnalytics();
        if (viewName === 'activity') this.renderActivityFeed(this.activityFilter, this.activitySearch);
        if (viewName === 'contacts') this.renderContactsList();
        if (viewName === 'payments') this.renderPayments();
        if (viewName === 'goals') this.renderGoals();
        if (viewName === 'notifications') this.renderNotifications();
    },

    showToast(message, type = 'info') {
        const container = document.getElementById('toastContainer');
        if (!container) return;

        const pill = document.createElement('div');
        pill.className = `toast-pill ${type}`;
        const iconSpan = document.createElement('span');
        iconSpan.textContent = type === 'success' ? '✅' : type === 'error' ? '❌' : 'ℹ️';
        const textSpan = document.createElement('span');
        textSpan.textContent = message;

        pill.appendChild(iconSpan);
        pill.appendChild(document.createTextNode(' '));
        pill.appendChild(textSpan);
        container.appendChild(pill);

        setTimeout(() => {
            pill.style.opacity = '0';
            pill.style.transform = 'translateY(10px)';
            setTimeout(() => pill.remove(), 300);
        }, 3500);
    },

    formatCurrency(amount) {
        return (amount || 0).toLocaleString('he-IL', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    },

    getUserAvatar(name) {
        name = (name || '').trim();
        const words = name ? name.split(' ') : [];
        let initials = '';
        for (let i = 0; i < words.length && initials.length < 2; i++) {
            if (words[i]) initials += words[i][0];
        }
        if (!initials) initials = 'R';

        const colors = ['#0d9488', '#0284c7', '#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981'];
        let hash = 0;
        for (let i = 0; i < initials.length; i++) hash += initials.charCodeAt(i);
        const bg = colors[hash % colors.length];

        return `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="${encodeURIComponent(bg)}"/><text x="50" y="58" font-size="34" font-weight="700" fill="%23ffffff" text-anchor="middle" dominant-baseline="middle" font-family="Assistant, sans-serif">${encodeURIComponent(initials)}</text></svg>`;
    },

    // ==========================================================================
    // רינדור מסכים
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
        this.renderSuggestedRecipients();
        this.populateRequestRecipients();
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

        const sourceSelect = document.getElementById('transferFundingSource');
        if (sourceSelect && sourceSelect.options[0]) {
            sourceSelect.options[0].text = `ארנק Rivo דיגיטלי (יתרה: ₪${formatted})`;
        }
    },

    renderRecentRecipients() {
        const scroll = document.getElementById('homeRecentsScroll');
        if (!scroll) return;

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

        const limit = Math.min(8, store.data.contacts.length);
        for (let i = 0; i < limit; i++) {
            const c = store.data.contacts[i];
            const item = document.createElement('div');
            item.className = 'recent-item';
            item.innerHTML = `
                <div class="avatar-circle">
                    <img src="${c.avatar || UI.getUserAvatar(c.name)}" alt="">
                </div>
                <span class="name">${this.escapeHtml(c.name.split(' ')[0])}</span>
            `;
            item.onclick = () => UI.startTransferWithRecipient(c);
            scroll.appendChild(item);
        }
    },

    // פונקציית עזר משותפת ליצירת שורת תנועה (למניעת כפילות קוד)
    createTransactionRow(tx, showTime) {
        const row = document.createElement('div');
        row.className = 'activity-row';
        const isIncoming = tx.type === 'in';
        const sign = isIncoming ? '+' : tx.type === 'out' ? '-' : '';
        const amountClass = isIncoming ? 'in' : tx.type === 'out' ? 'out' : '';
        const metaDate = showTime ? `${this.escapeHtml(tx.date)} ${this.escapeHtml(tx.time)}` : this.escapeHtml(tx.date);

        row.innerHTML = `
            <div class="act-right">
                <div class="act-avatar">
                    <img src="${UI.getUserAvatar(tx.title)}" alt="">
                </div>
                <div>
                    <div class="act-title">${this.escapeHtml(tx.title)}</div>
                    <div class="act-meta">${this.escapeHtml(tx.category)} • ${metaDate}</div>
                </div>
            </div>
            <div class="act-left">
                <div class="act-amount ${amountClass}">₪${this.formatCurrency(tx.amount)} ${sign}</div>
                <span class="act-status-badge ${this.escapeHtml(tx.status)}">${tx.status === 'completed' ? 'הושלם' : 'ממתין'}</span>
            </div>
        `;
        row.onclick = () => UI.openReceiptModal(tx);
        return row;
    },

    renderHomeActivity() {
        const list = document.getElementById('homeActivityList');
        if (!list) return;

        list.innerHTML = '';
        const filtered = [];
        for (let i = 0; i < store.data.transactions.length; i++) {
            const tx = store.data.transactions[i];
            if (this.homeFilter === 'all' || tx.type === this.homeFilter) {
                filtered.push(tx);
                if (filtered.length >= 5) break;
            }
        }

        if (filtered.length === 0) {
            list.innerHTML = `
                <div class="empty-state" style="padding: 26px 12px; text-align: center; color: var(--text-muted);">
                    <div style="font-size: 1.8rem; margin-bottom: 6px;">💳</div>
                    <div style="font-weight: 600; color: var(--text-main); margin-bottom: 4px;">אין עדיין תנועות להצגה</div>
                    <div style="font-size: 0.85rem;">בצע העברה, בקש תשלום או טען כסף כדי לראות פעילות כאן.</div>
                </div>
            `;
            return;
        }

        for (let i = 0; i < filtered.length; i++) {
            list.appendChild(this.createTransactionRow(filtered[i], false));
        }
    },

    renderDigitalCard() {
        const card = store.data.cards[0];
        if (!card) return;

        const cardHolderEl = document.getElementById('creditCardHolderName');
        if (cardHolderEl) cardHolderEl.textContent = card.holder || store.currentUser.username || 'לקוח Rivo';
        const cardDetailsHolder = document.getElementById('cardDetailsHolderName');
        if (cardDetailsHolder) cardDetailsHolder.textContent = card.holder || store.currentUser.username || 'לקוח Rivo';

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
        for (let i = 0; i < store.data.transactions.length; i++) {
            const t = store.data.transactions[i];
            if (t.type === 'in') totalIn += t.amount;
            if (t.type === 'out') totalOut += t.amount;
        }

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

        const limit = Math.min(2, store.data.goals.length);
        for (let i = 0; i < limit; i++) {
            const g = store.data.goals[i];
            const percent = g.target > 0 ? Math.min(100, Math.round((g.current / g.target) * 100)) : 0;
            const item = document.createElement('div');
            item.className = 'goal-mini-item';
            item.innerHTML = `
                <div class="goal-meta-row">
                    <span>${this.escapeHtml(g.title)}</span>
                    <span class="green-text">${percent}%</span>
                </div>
                <div class="progress-track">
                    <div class="progress-fill" style="width: ${percent}%;"></div>
                </div>
            `;
            item.onclick = () => UI.switchView('goals');
            container.appendChild(item);
        }
    },

    renderNotificationsBadge() {
        let unreadCount = 0;
        for (let i = 0; i < store.data.notifications.length; i++) {
            if (store.data.notifications[i].unread) unreadCount++;
        }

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

    renderContactsList(filterText = '') {
        const grid = document.getElementById('contactsGrid');
        if (!grid) return;

        grid.innerHTML = '';
        const contacts = [];
        for (let i = 0; i < store.data.contacts.length; i++) {
            const c = store.data.contacts[i];
            if (!filterText || c.name.includes(filterText) || c.phone.includes(filterText)) {
                contacts.push(c);
            }
        }

        if (contacts.length === 0) {
            grid.innerHTML = `
                <div class="empty-state" style="grid-column: 1 / -1; padding: 40px 20px; text-align: center; background: white; border-radius: 16px; border: 1px dashed var(--border);">
                    <div style="font-size: 2.5rem; margin-bottom: 12px;">👥</div>
                    <h3 style="font-size: 1.15rem; color: var(--text-main); margin-bottom: 6px;">אין עדיין אנשי קשר שמורים</h3>
                    <p style="color: var(--text-muted); font-size: 0.9rem; margin-bottom: 18px;">תוכל להוסיף איש קשר חדש כדי לבצע העברות מהירות.</p>
                    <button type="button" class="btn btn-primary" id="btnEmptyAddContact">➕ הוסף איש קשר</button>
                </div>
            `;
            document.getElementById('btnEmptyAddContact')?.addEventListener('click', () => UI.openModal('newContactModal'));
            return;
        }

        for (let i = 0; i < contacts.length; i++) {
            const c = contacts[i];
            const card = document.createElement('div');
            card.className = 'contact-card';
            card.innerHTML = `
                <div class="contact-card-info">
                    <div class="contact-card-avatar">
                        <img src="${c.avatar || UI.getUserAvatar(c.name)}" alt="">
                    </div>
                    <div>
                        <div class="contact-card-name">${this.escapeHtml(c.name)}</div>
                        <div class="contact-card-phone">${this.escapeHtml(c.phone)}</div>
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
        }
    },

    renderPayments() {
        const cardsGrid = document.getElementById('cardsDisplayGrid');
        if (cardsGrid) {
            cardsGrid.innerHTML = '';
            if (store.data.cards.length === 0) {
                cardsGrid.innerHTML = `
                    <div class="empty-state" style="padding: 30px; text-align: center; background: white; border-radius: 16px; border: 1px dashed var(--border);">
                        <p style="color: var(--text-muted); margin-bottom: 12px;">אין כרטיס אשראי שמור</p>
                        <button type="button" class="btn btn-primary" id="btnEmptyAddCard">➕ הוסף כרטיס אשראי</button>
                    </div>
                `;
                document.getElementById('btnEmptyAddCard')?.addEventListener('click', () => UI.openModal('addCardModal'));
            } else {
                for (let i = 0; i < store.data.cards.length; i++) {
                    const card = store.data.cards[i];
                    const item = document.createElement('div');
                    item.className = 'credit-card-canvas';
                    item.style.background = card.bgGradient;
                    item.innerHTML = `
                        <div class="card-bg-mesh"></div>
                        <div class="card-top">
                            <div class="card-chip">
                                <svg viewBox="0 0 40 30" width="36" height="26"><rect width="40" height="30" rx="4" fill="#fbbf24"/><path d="M0 10h40M0 20h40M15 0v30M25 0v30" stroke="#b45309" stroke-width="1.5"/></svg>
                            </div>
                            <div class="card-brand-logo"><span>${this.escapeHtml(card.brand)}</span></div>
                        </div>
                        <div class="card-number">•••• •••• •••• ${this.escapeHtml(card.digits)}</div>
                        <div class="card-bottom">
                            <div class="card-holder"><span class="label">בעל הכרטיס</span><span class="val">${this.escapeHtml(card.holder)}</span></div>
                            <div class="card-expires"><span class="label">תוקף</span><span class="val">${this.escapeHtml(card.exp)}</span></div>
                            <div>${card.frozen ? '<span class="banner-pill" style="background:#fee2e2;color:#dc2626;">מוקפא</span>' : '<span class="banner-pill">פעיל</span>'}</div>
                        </div>
                    `;
                    cardsGrid.appendChild(item);
                }
            }
        }

        const banksGrid = document.getElementById('banksDisplayGrid');
        if (banksGrid) {
            banksGrid.innerHTML = '';
            if (store.data.banks.length === 0) {
                banksGrid.innerHTML = `
                    <div class="empty-state" style="padding: 30px; text-align: center; background: white; border-radius: 16px; border: 1px dashed var(--border);">
                        <p style="color: var(--text-muted); margin-bottom: 12px;">אין חשבון בנק מקושר</p>
                        <button type="button" class="btn btn-primary" id="btnEmptyAddBank">➕ קשר חשבון בנק</button>
                    </div>
                `;
                document.getElementById('btnEmptyAddBank')?.addEventListener('click', () => UI.openModal('addBankModal'));
            } else {
                for (let i = 0; i < store.data.banks.length; i++) {
                    const bank = store.data.banks[i];
                    const item = document.createElement('div');
                    item.className = 'bank-account-card';
                    item.innerHTML = `
                        <div class="bank-card-top">
                            <span class="bank-name-badge">${this.escapeHtml(bank.name)}</span>
                            <span class="bank-status-pill">מאומת ומחובר</span>
                        </div>
                        <div class="bank-card-details">
                            <span class="bank-holder">${this.escapeHtml(bank.holder)}</span>
                            <span class="bank-numbers">סניף: ${this.escapeHtml(bank.branch)} | חשבון: ${this.escapeHtml(bank.account)}</span>
                        </div>
                    `;
                    banksGrid.appendChild(item);
                }
            }
        }
    },

    renderActivityFeed(filter = 'all', search = '') {
        const feed = document.getElementById('activityFullFeed');
        if (!feed) return;

        feed.innerHTML = '';
        const s = (search || '').trim().toLowerCase();
        const filtered = [];

        for (let i = 0; i < store.data.transactions.length; i++) {
            const t = store.data.transactions[i];
            if (filter !== 'all' && t.type !== filter) continue;
            if (s) {
                const matchTitle = t.title.toLowerCase().includes(s);
                const matchCat = t.category.toLowerCase().includes(s);
                const matchRef = t.ref.toLowerCase().includes(s);
                const matchAmt = String(t.amount).includes(s);
                if (!matchTitle && !matchCat && !matchRef && !matchAmt) continue;
            }
            filtered.push(t);
        }

        if (filtered.length === 0) {
            feed.innerHTML = `
                <div class="empty-state" style="padding: 40px 16px; text-align: center; color: var(--text-muted);">
                    <div style="font-size: 2.2rem; margin-bottom: 8px;">📜</div>
                    <div style="font-weight: 700; color: var(--text-main); margin-bottom: 4px;">לא נמצאו תנועות להצגה</div>
                    <div style="font-size: 0.9rem;">כל פעולה שתבצע תופיע כאן מתוך מסד הנתונים.</div>
                </div>
            `;
            return;
        }

        const listWrap = document.createElement('div');
        listWrap.className = 'activity-list';
        for (let i = 0; i < filtered.length; i++) {
            listWrap.appendChild(this.createTransactionRow(filtered[i], true));
        }
        feed.appendChild(listWrap);
    },

    renderAnalytics() {
        let totalIn = 0;
        let totalOut = 0;
        const catMap = {};
        const catColors = ['#0d9488', '#0284c7', '#6366f1', '#f59e0b', '#ec4899', '#10b981'];
        let colorIdx = 0;

        for (let i = 0; i < store.data.transactions.length; i++) {
            const t = store.data.transactions[i];
            if (t.type === 'in') totalIn += t.amount;
            if (t.type === 'out') {
                totalOut += t.amount;
                const c = t.category || 'כללי';
                if (!catMap[c]) {
                    catMap[c] = { sum: 0, color: catColors[colorIdx % catColors.length] };
                    colorIdx++;
                }
                catMap[c].sum += t.amount;
            }
        }

        const net = totalIn - totalOut;
        document.getElementById('anaTotalIn').textContent = `₪${this.formatCurrency(totalIn)}`;
        document.getElementById('anaTotalOut').textContent = `₪${this.formatCurrency(totalOut)}`;
        document.getElementById('anaTotalNet').textContent = `${net >= 0 ? '+' : ''}₪${this.formatCurrency(net)}`;

        const catContainer = document.getElementById('anaCategoryList');
        if (catContainer) {
            catContainer.innerHTML = '';
            const catKeys = Object.keys(catMap);
            let totalCat = 0;
            for (let i = 0; i < catKeys.length; i++) {
                totalCat += catMap[catKeys[i]].sum;
            }

            if (totalCat === 0) {
                catContainer.innerHTML = `<div style="text-align: center; color: var(--text-muted); padding: 24px; font-size: 0.9rem;">אין עדיין הוצאות להצגה.</div>`;
            } else {
                for (let i = 0; i < catKeys.length; i++) {
                    const catName = catKeys[i];
                    const item = catMap[catName];
                    const pct = Math.round((item.sum / totalCat) * 100);
                    const row = document.createElement('div');
                    row.className = 'cat-item-row';
                    row.innerHTML = `
                        <div class="cat-info-row">
                            <span>${this.escapeHtml(catName)}</span>
                            <span>₪${UI.formatCurrency(item.sum)} (${pct}%)</span>
                        </div>
                        <div class="cat-bar-track">
                            <div class="cat-bar-fill" style="width: ${pct}%; background: ${item.color};"></div>
                        </div>
                    `;
                    catContainer.appendChild(row);
                }
            }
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
                    <p style="color: var(--text-muted); font-size: 0.9rem; margin-bottom: 16px;">הגדר יעד חיסכון אישי והתחל להפקיד אליו כסף מהארנק.</p>
                    <button type="button" class="btn btn-primary" id="btnEmptyAddGoal">➕ פתיחת יעד חיסכון חדש</button>
                </div>
            `;
            document.getElementById('btnEmptyAddGoal')?.addEventListener('click', () => UI.openModal('addGoalModal'));
            return;
        }

        for (let i = 0; i < store.data.goals.length; i++) {
            const goal = store.data.goals[i];
            const percent = goal.target > 0 ? Math.min(100, Math.round((goal.current / goal.target) * 100)) : 0;
            const card = document.createElement('div');
            card.className = 'goal-card-full';
            card.innerHTML = `
                <div class="goal-card-header">
                    <span class="goal-title">${this.escapeHtml(goal.title)}</span>
                    <span class="goal-percent-badge">${percent}%</span>
                </div>
                <div class="goal-numbers-row">
                    <span class="current">₪${UI.formatCurrency(goal.current)}</span>
                    <span class="target">מתוך ₪${UI.formatCurrency(goal.target)}</span>
                </div>
                <div class="progress-track" style="height: 10px;">
                    <div class="progress-fill" style="width: ${percent}%;"></div>
                </div>
                <button type="button" class="btn-goal-deposit">+ הפקדה לקופת חיסכון זו</button>
            `;
            card.querySelector('.btn-goal-deposit').onclick = () => UI.openDepositToGoalModal(goal);
            grid.appendChild(card);
        }
    },

    renderNotifications() {
        const list = document.getElementById('notificationsFullList');
        if (!list) return;

        list.innerHTML = '';
        if (store.data.notifications.length === 0) {
            list.innerHTML = `<div class="empty-state" style="padding: 40px; text-align: center; color: #64748b;">אין התראות חדשות</div>`;
            return;
        }

        for (let i = 0; i < store.data.notifications.length; i++) {
            const n = store.data.notifications[i];
            const card = document.createElement('div');
            card.className = `activity-row ${n.unread ? 'unread-bg' : ''}`;
            card.style.cursor = 'default';
            card.innerHTML = `
                <div class="act-right">
                    <div class="act-avatar" style="background: rgba(2, 132, 199, 0.12); color: #0284c7;">
                        <svg viewBox="0 0 24 24"><path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.89 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z"/></svg>
                    </div>
                    <div>
                        <div class="act-title">${this.escapeHtml(n.title)}</div>
                        <div class="act-meta">${this.escapeHtml(n.desc)}</div>
                    </div>
                </div>
                <div class="act-left">
                    <span class="act-meta">${this.escapeHtml(n.time)}</span>
                </div>
            `;
            list.appendChild(card);
        }
    },

    // ==========================================================================
    // חיבור אירועים
    // ==========================================================================
    bindNavigation() {
        document.querySelectorAll('.sidebar-nav .nav-item, .mobile-bottom-dock .dock-item').forEach(link => {
            link.addEventListener('click', (e) => {
                const view = link.dataset.view;
                if (view) {
                    e.preventDefault();
                    window.location.hash = view;
                }
            });
        });

        const dockTransfer = document.getElementById('btnDockTransfer');
        if (dockTransfer) dockTransfer.onclick = () => window.location.hash = 'transfer';

        document.querySelectorAll('.btn-back').forEach(btn => {
            btn.onclick = () => {
                window.location.hash = btn.dataset.back || 'home';
            };
        });

        document.getElementById('btnActionDeposit')?.addEventListener('click', () => window.location.hash = 'deposit');
        document.getElementById('btnActionTransfer')?.addEventListener('click', () => window.location.hash = 'transfer');
        document.getElementById('btnActionRequest')?.addEventListener('click', () => window.location.hash = 'request');
        document.getElementById('subAccountBanner')?.addEventListener('click', () => window.location.hash = 'payments');
        document.getElementById('btnSeeAllContacts')?.addEventListener('click', () => window.location.hash = 'contacts');
        document.getElementById('btnViewFullActivity')?.addEventListener('click', () => window.location.hash = 'activity');
        document.getElementById('btnGoToAnalytics')?.addEventListener('click', () => window.location.hash = 'analytics');
        document.getElementById('btnGoToGoals')?.addEventListener('click', () => window.location.hash = 'goals');
        document.getElementById('topbarBellBtn')?.addEventListener('click', () => window.location.hash = 'notifications');
        document.getElementById('topbarAvatarBtn')?.addEventListener('click', () => window.location.hash = 'settings');

        const searchInput = document.getElementById('globalSearchInput');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                const val = e.target.value.trim();
                this.activitySearch = val;
                if (val.length > 0 && UI.currentView !== 'activity') {
                    window.location.hash = 'activity';
                    setTimeout(() => {
                        const actSearch = document.getElementById('activitySearchInput');
                        if (actSearch) {
                            actSearch.value = val;
                            UI.renderActivityFeed(UI.activityFilter, val);
                        }
                    }, 80);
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

    bindActivityFilters() {
        // סינון פעילות במסך הבית
        document.querySelectorAll('.filter-pills-wrap .pill-btn[data-filter]').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.filter-pills-wrap .pill-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                UI.homeFilter = btn.dataset.filter || 'all';
                UI.renderHomeActivity();
            });
        });

        // סינון במסך הפעילות המלא
        document.querySelectorAll('.filter-pills-row .filter-pill[data-act-filter]').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.filter-pills-row .filter-pill').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                UI.activityFilter = btn.dataset.actFilter || 'all';
                UI.renderActivityFeed(UI.activityFilter, UI.activitySearch);
            });
        });

        const actSearch = document.getElementById('activitySearchInput');
        if (actSearch) {
            actSearch.addEventListener('input', (e) => {
                UI.activitySearch = e.target.value.trim();
                UI.renderActivityFeed(UI.activityFilter, UI.activitySearch);
            });
        }
    },

    bindTransferFlow() {
        this.renderSuggestedRecipients();

        const recSearch = document.getElementById('transferRecipientSearch');
        if (recSearch) {
            recSearch.addEventListener('input', (e) => {
                this.renderSuggestedRecipients(e.target.value.trim());
            });
        }

        const showManualBtn = document.getElementById('btnShowManualPhone');
        const manualGroup = document.getElementById('manualPhoneGroup');
        if (showManualBtn && manualGroup) {
            showManualBtn.onclick = () => {
                manualGroup.style.display = manualGroup.style.display === 'none' ? 'flex' : 'none';
            };
        }

        const btnSelectManual = document.getElementById('btnSelectManualRecipient');
        if (btnSelectManual) {
            btnSelectManual.onclick = () => {
                const phone = document.getElementById('transferManualPhone').value.trim();
                const name = document.getElementById('transferManualName').value.trim() || phone;
                if (!phone && !name) {
                    UI.showToast('נא להזין שם או מספר טלפון', 'error');
                    return;
                }
                UI.selectRecipientForTransfer({ id: 0, name, phone, email: '', avatar: '' });
            };
        }

        document.getElementById('btnChangeRecipient')?.addEventListener('click', () => UI.showTransferStep(1));

        document.querySelectorAll('.quick-chips-row .chip[data-amount]').forEach(chip => {
            chip.onclick = () => {
                const input = document.getElementById('transferAmountInput');
                if (input) input.value = chip.dataset.amount;
            };
        });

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

            document.getElementById('confirmRecipientName').textContent = UI.selectedTransferRecipient.name;
            document.getElementById('confirmRecipientPhone').textContent = UI.selectedTransferRecipient.phone || 'משתמש Rivo';
            document.getElementById('confirmNote').textContent = document.getElementById('transferNoteInput')?.value.trim() || 'ללא הערה';
            document.getElementById('confirmTotalAmount').textContent = `₪${UI.formatCurrency(amt)}`;
            UI.showTransferStep(3);
        });

        document.getElementById('btnBackToStep2')?.addEventListener('click', () => UI.showTransferStep(2));

        document.getElementById('btnExecuteTransfer')?.addEventListener('click', async () => {
            const amt = parseFloat(document.getElementById('transferAmountInput')?.value);
            const note = document.getElementById('transferNoteInput')?.value.trim();
            const source = document.getElementById('transferFundingSource')?.value;

            const res = await store.executeTransfer(UI.selectedTransferRecipient, amt, note, source);
            if (!res.success) {
                UI.showToast(res.message, 'error');
                return;
            }

            document.getElementById('successAmountPill').textContent = `₪${UI.formatCurrency(amt)}`;
            document.getElementById('successRecipientName').textContent = UI.selectedTransferRecipient.name;
            document.getElementById('successReferenceId').textContent = res.transaction.ref;
            document.getElementById('successTimestamp').textContent = `${res.transaction.date} ${res.transaction.time}`;
            document.getElementById('successSource').textContent = res.transaction.source;

            UI.showTransferStep(4);
            UI.renderAll();
            UI.showToast('ההעברה הושלמה בהצלחה!', 'success');
        });

        document.getElementById('btnTransferBackHome')?.addEventListener('click', () => {
            UI.resetTransferFlow();
            window.location.hash = 'home';
        });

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
        for (let i = 0; i < store.data.contacts.length; i++) {
            const c = store.data.contacts[i];
            if (filterText && !c.name.includes(filterText) && !c.phone.includes(filterText)) continue;

            const row = document.createElement('div');
            row.className = 'recipient-select-row';
            row.innerHTML = `
                <div class="rec-right">
                    <div class="rec-avatar"><img src="${c.avatar}" alt=""></div>
                    <div>
                        <div class="rec-name">${this.escapeHtml(c.name)}</div>
                        <div class="rec-phone">${this.escapeHtml(c.phone)}</div>
                    </div>
                </div>
                <div class="rec-radio"></div>
            `;
            row.onclick = () => UI.selectRecipientForTransfer(c);
            list.appendChild(row);
        }
    },

    selectRecipientForTransfer(recipient) {
        this.selectedTransferRecipient = recipient;
        document.getElementById('transferSelectedAvatar').src = recipient.avatar || this.getUserAvatar(recipient.name);
        document.getElementById('transferSelectedName').textContent = recipient.name;
        document.getElementById('transferSelectedPhone').textContent = recipient.phone || '';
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

    populateRequestRecipients() {
        const select = document.getElementById('requestRecipientSelect');
        if (!select) return;
        select.innerHTML = '';
        for (let i = 0; i < store.data.contacts.length; i++) {
            const c = store.data.contacts[i];
            const opt = document.createElement('option');
            opt.value = c.id;
            opt.textContent = `${c.name} (${c.phone})`;
            select.appendChild(opt);
        }
    },

    bindRequestFlow() {
        this.populateRequestRecipients();

        document.querySelectorAll('[data-req-amount]').forEach(chip => {
            chip.onclick = () => {
                const input = document.getElementById('requestAmountInput');
                if (input) input.value = chip.dataset.reqAmount;
            };
        });

        document.getElementById('btnSendRequest')?.addEventListener('click', async () => {
            const selectEl = document.getElementById('requestRecipientSelect');
            const contactId = parseInt(selectEl?.value, 10);
            let recipient = null;
            for (let i = 0; i < store.data.contacts.length; i++) {
                if (store.data.contacts[i].id === contactId) {
                    recipient = store.data.contacts[i];
                    break;
                }
            }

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

            const res = await store.executeRequest(recipient, amt, note);
            if (res.success) {
                UI.showToast(`בקשת תשלום ע"ס ₪${amt} נשלחה בהצלחה ל${recipient.name}!`, 'success');
                amtInput.value = '';
                document.getElementById('requestNoteInput').value = '';
                UI.renderAll();
                setTimeout(() => window.location.hash = 'activity', 400);
            } else {
                UI.showToast(res.message, 'error');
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

    bindDepositFlow() {
        document.querySelectorAll('[data-dep-amount]').forEach(chip => {
            chip.onclick = () => {
                const input = document.getElementById('depositAmountInput');
                if (input) input.value = chip.dataset.depAmount;
            };
        });

        document.getElementById('btnConfirmDeposit')?.addEventListener('click', async () => {
            const amtInput = document.getElementById('depositAmountInput');
            const amt = parseFloat(amtInput?.value);
            const sourceSelect = document.getElementById('depositSourceSelect');
            const sourceName = sourceSelect ? sourceSelect.options[sourceSelect.selectedIndex].text : 'בנק ישראלי';

            if (isNaN(amt) || amt <= 0) {
                UI.showToast('נא להזין סכום להפקדה', 'error');
                amtInput?.focus();
                return;
            }

            const res = await store.executeDeposit(amt, sourceName);
            if (res.success) {
                UI.showToast(`₪${amt} הופקדו בהצלחה לארנק שלך! 💳`, 'success');
                amtInput.value = '';
                UI.renderAll();
                setTimeout(() => window.location.hash = 'home', 400);
            } else {
                UI.showToast(res.message, 'error');
            }
        });
    },

    bindContactsEvents() {
        const searchInput = document.getElementById('contactsSearchInput');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                UI.renderContactsList(e.target.value.trim());
            });
        }

        document.getElementById('btnQuickAddContact')?.addEventListener('click', () => UI.openModal('newContactModal'));
        document.getElementById('btnOpenNewContactModal')?.addEventListener('click', () => UI.openModal('newContactModal'));

        document.getElementById('newContactForm')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const name = document.getElementById('newContactName').value;
            const phone = document.getElementById('newContactPhone').value;
            const email = document.getElementById('newContactEmail').value;

            await store.addContact(name, phone, email);
            document.getElementById('newContactModal')?.close();
            e.target.reset();

            UI.renderAll();
            UI.renderContactsList();
            UI.showToast(`איש הקשר ${name} נוסף בהצלחה!`, 'success');
        });
    },

    bindPaymentsEvents() {
        document.querySelectorAll('.segmented-control .segment-btn').forEach(btn => {
            btn.onclick = () => {
                document.querySelectorAll('.segmented-control .segment-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                const tab = btn.dataset.tab;
                document.getElementById('pane-cards').classList.toggle('active', tab === 'cards');
                document.getElementById('pane-banks').classList.toggle('active', tab === 'banks');
            };
        });

        document.getElementById('btnFreezeCardToggle')?.addEventListener('click', async () => {
            const card = store.data.cards[0];
            if (!card) return;
            const frozen = await store.toggleCardFreeze(card.id);
            if (frozen !== null) {
                UI.renderDigitalCard();
                UI.renderPayments();
                UI.showToast(frozen ? 'הכרטיס הוקפא בהצלחה ❄️' : 'הקפאת הכרטיס בוטלה בהצלחה ✅', frozen ? 'info' : 'success');
            }
        });

        document.getElementById('btnCardDetailsModal')?.addEventListener('click', () => {
            const card = store.data.cards[0];
            if (card) {
                document.getElementById('cardDetailsHolderName').textContent = card.holder;
            }
            UI.openModal('cardDetailsModal');
        });

        document.getElementById('btnOpenAddCardModal')?.addEventListener('click', () => UI.openModal('addCardModal'));

        document.getElementById('addCardForm')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const holder = document.getElementById('addCardHolder').value;
            const digits = document.getElementById('addCardDigits').value;
            const exp = document.getElementById('addCardExp').value;
            const brand = document.getElementById('addCardBrand').value;

            await store.addCard(holder, digits, exp, brand);
            document.getElementById('addCardModal')?.close();
            e.target.reset();
            UI.renderPayments();
            UI.showToast('כרטיס האשראי נשמר במסד הנתונים!', 'success');
        });

        document.getElementById('btnOpenAddBankModal')?.addEventListener('click', () => UI.openModal('addBankModal'));

        document.getElementById('addBankForm')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const bank = document.getElementById('addBankName').value;
            const branch = document.getElementById('addBankBranch').value;
            const acc = document.getElementById('addBankAccount').value;
            const holder = document.getElementById('addBankHolder').value;

            await store.addBank(bank, branch, acc, holder);
            document.getElementById('addBankModal')?.close();
            e.target.reset();
            UI.renderPayments();
            UI.showToast(`חשבון ${bank} חובר בהצלחה!`, 'success');
        });
    },

    bindGoalsEvents() {
        document.getElementById('btnOpenNewGoalModal')?.addEventListener('click', () => UI.openModal('addGoalModal'));

        document.getElementById('addGoalForm')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const title = document.getElementById('newGoalTitle').value;
            const target = document.getElementById('newGoalTarget').value;
            const initial = document.getElementById('newGoalInitial').value;

            const res = await store.addGoal(title, target, initial);
            if (!res.success) {
                UI.showToast(res.message || 'שגיאה ביצירת היעד', 'error');
                return;
            }
            document.getElementById('addGoalModal')?.close();
            e.target.reset();
            UI.renderAll();
            UI.renderGoals();
            UI.showToast(`יעד החיסכון "${title}" נוצר בהצלחה! 🎯`, 'success');
        });

        document.getElementById('depositToGoalForm')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const goalId = document.getElementById('depGoalId').value;
            const amt = document.getElementById('depGoalAmountInput').value;

            const res = await store.depositToGoal(goalId, amt);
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
        UI.openModal('depositToGoalModal');
    },

    sanitizeCsvCell(val) {
        const str = String(val || '');
        const safe = /^[=+\-@]/.test(str) ? "'" + str : str;
        return `"${safe.replace(/"/g, '""')}"`;
    },

    bindSettingsEvents() {
        document.getElementById('btnOpenTermsModal')?.addEventListener('click', () => UI.openModal('termsModal'));
        document.getElementById('btnOpenPrivacyModal')?.addEventListener('click', () => UI.openModal('privacyModal'));

        document.getElementById('btnExportActivityCsv')?.addEventListener('click', () => {
            let csv = 'מזהה,תאריך,שעה,נמען/שולח,סוג,סכום,מקור,סטטוס\n';
            for (let i = 0; i < store.data.transactions.length; i++) {
                const t = store.data.transactions[i];
                csv += `${this.sanitizeCsvCell(t.ref)},${this.sanitizeCsvCell(t.date)},${this.sanitizeCsvCell(t.time)},${this.sanitizeCsvCell(t.title)},${this.sanitizeCsvCell(t.category)},${t.amount},${this.sanitizeCsvCell(t.source)},${this.sanitizeCsvCell(t.status)}\n`;
            }

            const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
            const link = document.createElement('a');
            link.href = URL.createObjectURL(blob);
            link.download = `Rivo_Transactions_${Date.now()}.csv`;
            link.click();
            UI.showToast('קובץ CSV הורד בהצלחה 📥', 'success');
        });

        document.getElementById('btnMarkAllNotificationsRead')?.addEventListener('click', async () => {
            await store.markAllNotificationsRead();
            UI.renderNotifications();
            UI.renderNotificationsBadge();
            UI.showToast('כל ההתראות סומנו כנקראו', 'info');
        });

        // התנתקות מלאה: ביטול הטוקן בשרת לפני מחיקה מקומית
        const doLogout = async () => {
            const token = localStorage.getItem('rivo_token');
            if (token) {
                try {
                    await fetch(`${API_BASE}/logout`, {
                        method: 'POST',
                        headers: { 'Authorization': `Bearer ${token}` }
                    });
                } catch (e) {}
            }
            localStorage.removeItem('rivo_token');
            localStorage.removeItem('rivo_user');
            window.location.href = 'login.html?logout=true';
        };

        document.getElementById('sidebarLogoutBtn')?.addEventListener('click', doLogout);
        document.getElementById('settingsLogoutBtn')?.addEventListener('click', doLogout);
    },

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
                <div style="font-size: 1.1rem; font-weight: 700; color: var(--text-primary); margin-top: 4px;">${this.escapeHtml(tx.title)}</div>
                <span class="act-status-badge ${this.escapeHtml(tx.status)}">${tx.status === 'completed' ? 'הושלם בהצלחה' : 'ממתין לאישור'}</span>
            </div>
            <div class="receipt-card">
                <div class="receipt-row">
                    <span>מספר אסמכתא:</span>
                    <strong>${this.escapeHtml(tx.ref)}</strong>
                </div>
                <div class="receipt-row">
                    <span>תאריך ושעה:</span>
                    <span>${this.escapeHtml(tx.date)} ${this.escapeHtml(tx.time)}</span>
                </div>
                <div class="receipt-row">
                    <span>קטגוריה:</span>
                    <span>${this.escapeHtml(tx.category)}</span>
                </div>
                <div class="receipt-row">
                    <span>מקור חיוב/זיכוי:</span>
                    <span>${this.escapeHtml(tx.source)}</span>
                </div>
                <div class="receipt-row">
                    <span>הערה:</span>
                    <span>${this.escapeHtml(tx.note || 'ללא הערה')}</span>
                </div>
            </div>
        `;

        UI.openModal('receiptModal');
    }
};

document.addEventListener('DOMContentLoaded', async () => {
    const token = localStorage.getItem('rivo_token');
    if (!token) {
        window.location.href = 'login.html';
        return;
    }

    const ok = await store.init();
    if (ok) {
        UI.init();
    }
});
