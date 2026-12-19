/**
 * RIVO PAY - קוד צד הלקוח של הארנק הדיגיטלי
 * מתקשר עם שרת ASP.NET Core ומסד הנתונים SQL Server
 */

if (window.location.protocol === 'file:') {
    window.location.href = 'https://localhost:5001/index.html';
}

const API_BASE = (window.location.origin && window.location.origin !== 'null' && !window.location.origin.startsWith('file'))
    ? `${window.location.origin}/api`
    : 'https://localhost:5001/api';

// פונקציית עזר מרכזית לשליחת בקשות מאומתות לשרת
async function apiRequest(path, method = 'GET', body = null) {
    const token = localStorage.getItem('rivo_token') || '';
    const options = {
        method,
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        }
    };
    if (body) options.body = JSON.stringify(body);
    const res = await fetch(`${API_BASE}${path}`, options);
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data };
}

// ==========================================================================
// ניהול מצב הארנק מול השרת (RivoStore)
// ==========================================================================
class RivoStore {
    constructor() {
        this.token = localStorage.getItem('rivo_token') || null;
        this.currentUser = { id: 0, username: '', fullName: '', phone: '', email: '', isAdmin: false };
        this.isBalanceHidden = localStorage.getItem('rivo_hide_balance') === 'true';
        this.data = { balance: 0, contacts: [], transactions: [], cards: [], banks: [], goals: [], notifications: [], requests: [] };
    }

/** מוודא שהמשתמש מחובר מול /api/me וטוען את כל נתוני הארנק שלו ממסד הנתונים */
    async init() {
        if (!this.token) {
            window.location.href = 'login.html';
            return false;
        }

        try {
            const res = await apiRequest('/me');
            if (!res.ok || !res.data.success) {
                localStorage.removeItem('rivo_token');
                localStorage.removeItem('rivo_user');
                window.location.href = 'login.html';
                return false;
            }
            const u = res.data.user;
            this.currentUser = { id: u.userID, username: u.username, fullName: u.username, email: u.email || '', phone: u.phone || '', isAdmin: !!u.isAdmin };
            localStorage.setItem('rivo_user', JSON.stringify(this.currentUser));
        } catch {
            alert('לא ניתן להתחבר לשרת. אנא ודא שהשרת פועל.');
            window.location.href = 'login.html';
            return false;
        }

        const isClientPreview = window.location.search.includes('view=client') || window.location.search.includes('preview=true');
        if (this.currentUser.isAdmin && !isClientPreview) {
            window.location.href = 'admin.html';
            return false;
        }

        await this.loadFromServer();
        return true;
    }

    async loadFromServer() {
        const res = await apiRequest('/wallet');
        if (!res.ok || !res.data.success) return;
        const w = res.data;

        this.data.balance = w.balance || 0;
        this.data.contacts = (w.contacts || []).map(c => ({ id: c.id, name: c.name, phone: c.phone, email: c.email || '', avatar: UI.getUserAvatar(c.name) }));
        this.data.transactions = (w.transactions || []).map(t => this.mapTx(t));
        this.data.cards = (w.cards || []).map(c => ({ id: c.id, brand: c.brand, name: c.name, digits: c.lastDigits, exp: c.expiry, holder: c.holderName, frozen: c.isFrozen, bgGradient: c.bgGradient }));
        this.data.banks = (w.banks || []).map(b => ({ id: b.id, name: b.bankName, branch: b.branch, account: b.accountMasked, holder: b.holderName }));
        this.data.goals = (w.goals || []).map(g => ({ id: g.id, title: g.title, current: g.currentAmount, target: g.targetAmount, icon: g.icon || '🎯' }));
        this.data.notifications = (w.notifications || []).map(n => ({ id: n.id, title: n.title, desc: n.description, time: this.fmtDate(n.createdAt), unread: n.isUnread }));
        this.data.requests = (w.requests || []).map(r => ({
            id: r.id, ref: r.referenceId, kind: r.kind || 'request', senderId: r.userID, senderName: r.senderName,
            recipientId: r.recipientUserID, recipientName: r.recipientName,
            amount: r.amount, note: r.note || 'בקשת תשלום', status: r.status,
            direction: r.direction, date: this.fmtDate(r.createdAt), time: this.fmtTime(r.createdAt)
        }));
    }

    fmtDate(d) { return (d ? new Date(d) : new Date()).toLocaleDateString('he-IL'); }
    fmtTime(d) { return (d ? new Date(d) : new Date()).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' }); }

    mapTx(t) {
        return {
            id: t.id, ref: t.referenceId, title: t.title, category: t.category, type: t.type,
            amount: t.amount, date: this.fmtDate(t.createdAt), time: this.fmtTime(t.createdAt),
            status: t.status, source: t.source, note: t.note || 'ללא הערה'
        };
    }

    async postAndReload(path, body) {
        const res = await apiRequest(path, 'POST', body);
        if (!res.ok || !res.data.success) return { success: false, message: res.data.message || 'שגיאה בביצוע הפעולה', data: res.data };
        await this.loadFromServer();
        return { success: true, data: res.data };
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

        window.addEventListener('hashchange', () => this.switchView(window.location.hash.replace('#', '') || 'home'));
        this.switchView(window.location.hash.replace('#', '') || 'home');
        setTimeout(() => document.getElementById('appLoader')?.classList.add('hidden'), 200);
        // רענון אוטומטי כל 10 שניות כדי שבקשות והעברות נכנסות יופיעו מיד
        setInterval(async () => {
            await store.loadFromServer();
            this.renderBalance();
            this.renderHomeActivity();
            this.renderNotificationsBadge();
            this.renderRequests();
        }, 10000);
    },

    /** מנקה תווי HTML מסוכנים לפני הכנסה ל-DOM למניעת התקפות XSS */
    escapeHtml(text) {
        if (text === null || text === undefined) return '';
        return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
    },

    openModal(id) {
        const modal = document.getElementById(id);
        if (modal && typeof modal.showModal === 'function') modal.showModal();
    },

    setText(id, text) {
        const el = document.getElementById(id);
        if (el) el.textContent = text;
    },

    switchView(viewName) {
        if (!document.getElementById(`view-${viewName}`)) viewName = 'home';
        document.querySelectorAll('.app-view').forEach(v => v.classList.remove('active'));
        document.getElementById(`view-${viewName}`).classList.add('active');
        document.querySelectorAll('.sidebar-nav .nav-item, .mobile-bottom-dock .dock-item').forEach(el => {
            el.classList.toggle('active', el.dataset.view === viewName);
        });
        this.currentView = viewName;
        window.scrollTo({ top: 0, behavior: 'smooth' });

        if (viewName === 'analytics') this.renderAnalytics();
        if (viewName === 'activity') this.renderActivityFeed(this.activityFilter, this.activitySearch);
        if (viewName === 'request') this.renderRequests();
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
        pill.textContent = `${type === 'success' ? '✅' : type === 'error' ? '❌' : 'ℹ️'} ${message}`;
        container.appendChild(pill);
        setTimeout(() => { pill.style.opacity = '0'; setTimeout(() => pill.remove(), 300); }, 3500);
    },

    formatCurrency(amount) {
        return (amount || 0).toLocaleString('he-IL', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    },

    getUserAvatar(name) {
        const words = (name || '').trim().split(' ').filter(Boolean);
        const initials = (words[0]?.[0] || '') + (words[1]?.[0] || '') || 'R';
        const colors = ['#0d9488', '#0284c7', '#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981'];
        let hash = 0;
        for (let i = 0; i < initials.length; i++) hash += initials.charCodeAt(i);
        const bg = colors[hash % colors.length];
        return `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="${encodeURIComponent(bg)}"/><text x="50" y="58" font-size="34" font-weight="700" fill="%23ffffff" text-anchor="middle" dominant-baseline="middle" font-family="Assistant, sans-serif">${encodeURIComponent(initials)}</text></svg>`;
    },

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
        this.renderRequests();
    },

    renderUserData() {
        const u = store.currentUser;
        const name = u.fullName || u.username || 'לקוח Rivo';
        const avatar = this.getUserAvatar(name);

        ['sidebarAvatar', 'topbarAvatar', 'settingsAvatar'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.src = avatar;
        });

        this.setText('sidebarUserName', name);
        this.setText('sidebarUserHandle', u.phone || u.email || 'משתמש Rivo');
        this.setText('topbarGreeting', `היי, ${name.split(' ')[0]} 👋`);
        this.setText('creditCardHolderName', name);
        this.setText('settingsFullName', name);
        this.setText('settingsPhone', u.phone || 'לא הוגדר');
        this.setText('settingsEmail', u.email || 'לא הוגדר');
        this.setText('cardDetailsHolderName', name);

        if (u.isAdmin) document.querySelectorAll('.admin-only').forEach(el => el.style.display = 'flex');
    },

    renderBalance() {
        const formatted = this.formatCurrency(store.data.balance || 0);
        const parts = formatted.split('.');
        this.setText('homeBalanceDigits', store.isBalanceHidden ? '••••' : parts[0]);
        this.setText('homeBalanceCents', store.isBalanceHidden ? '' : '.' + (parts[1] || '00'));

        const src = document.getElementById('transferFundingSource');
        if (src && src.options[0]) src.options[0].text = `ארנק Rivo דיגיטלי (יתרה: ₪${formatted})`;
    },

    renderRecentRecipients() {
        const scroll = document.getElementById('homeRecentsScroll');
        if (!scroll) return;
        const addBtn = scroll.querySelector('.add-new');
        scroll.innerHTML = '';
        if (addBtn) scroll.appendChild(addBtn);

        if (store.data.contacts.length === 0) {
            const hint = document.createElement('div');
            hint.className = 'empty-recents-hint';
            hint.style.cssText = 'color:#94a3b8;font-size:0.88rem;display:flex;align-items:center;padding:0 12px;white-space:nowrap;';
            hint.textContent = 'אין עדיין אנשי קשר שמורים. לחץ על + להוספה';
            scroll.appendChild(hint);
            return;
        }

        store.data.contacts.slice(0, 8).forEach(c => {
            const item = document.createElement('div');
            item.className = 'recent-item';
            item.innerHTML = `<div class="avatar-circle"><img src="${c.avatar}" alt=""></div><span class="name">${this.escapeHtml(c.name.split(' ')[0])}</span>`;
            item.onclick = () => UI.startTransferWithRecipient(c);
            scroll.appendChild(item);
        });
    },

    createTransactionRow(tx, showTime) {
        const row = document.createElement('div');
        row.className = 'activity-row';
        const sign = tx.type === 'in' ? '+' : tx.type === 'out' ? '-' : '';
        const amountClass = tx.type === 'in' ? 'in' : tx.type === 'out' ? 'out' : '';
        const dateText = showTime ? `${this.escapeHtml(tx.date)} ${this.escapeHtml(tx.time)}` : this.escapeHtml(tx.date);

        row.innerHTML = `
            <div class="act-right">
                <div class="act-avatar"><img src="${UI.getUserAvatar(tx.title)}" alt=""></div>
                <div>
                    <div class="act-title">${this.escapeHtml(tx.title)}</div>
                    <div class="act-meta">${this.escapeHtml(tx.category)} • ${dateText}</div>
                </div>
            </div>
            <div class="act-left">
                <div class="act-amount ${amountClass}">₪${this.formatCurrency(tx.amount)} ${sign}</div>
                <span class="act-status-badge ${this.escapeHtml(tx.status)}">${tx.status === 'completed' ? 'הושלם' : 'ממתין'}</span>
            </div>`;
        row.onclick = () => UI.openReceiptModal(tx);
        return row;
    },

    renderHomeActivity() {
        const list = document.getElementById('homeActivityList');
        if (!list) return;
        list.innerHTML = '';

        const filtered = store.data.transactions.filter(t => this.homeFilter === 'all' || t.type === this.homeFilter).slice(0, 5);
        if (filtered.length === 0) {
            list.innerHTML = `<div class="empty-state" style="padding:26px 12px;text-align:center;color:var(--text-muted);"><div style="font-size:1.8rem;margin-bottom:6px;">💳</div><div style="font-weight:600;color:var(--text-main);">אין עדיין תנועות להצגה</div></div>`;
            return;
        }
        filtered.forEach(tx => list.appendChild(this.createTransactionRow(tx, false)));
    },

    renderDigitalCard() {
        const card = store.data.cards[0];
        if (!card) return;
        this.setText('creditCardHolderName', card.holder || store.currentUser.username);
        this.setText('cardDetailsHolderName', card.holder || store.currentUser.username);

        const btn = document.getElementById('btnFreezeCardToggle');
        const txt = document.getElementById('freezeCardText');
        if (btn && txt) {
            btn.classList.toggle('frozen', !!card.frozen);
            txt.textContent = card.frozen ? 'בטל הקפאה' : 'הקפאת כרטיס';
        }
    },

    calcTotals() {
        let totalIn = 0, totalOut = 0;
        for (const t of store.data.transactions) {
            if (t.type === 'in') totalIn += t.amount;
            if (t.type === 'out') totalOut += t.amount;
        }
        return { totalIn, totalOut, net: totalIn - totalOut };
    },

    renderHomeAnalyticsWidget() {
        const { totalIn, totalOut } = this.calcTotals();
        this.setText('widgetTotalIn', `+₪${this.formatCurrency(totalIn)}`);
        this.setText('widgetTotalOut', `-₪${this.formatCurrency(totalOut)}`);
        const pct = totalIn > 0 ? Math.min(100, Math.round((totalOut / totalIn) * 100)) : 0;
        this.setText('widgetBudgetPercent', `${pct}%`);
        const fill = document.querySelector('.widget-analytics .progress-fill');
        if (fill) fill.style.width = `${pct}%`;
    },

    renderHomeGoalsWidget() {
        const container = document.getElementById('widgetGoalsList');
        if (!container) return;
        container.innerHTML = '';
        if (store.data.goals.length === 0) {
            container.innerHTML = `<div style="padding:14px 10px;text-align:center;color:var(--text-muted);font-size:0.85rem;">אין יעדי חיסכון עדיין. <a href="#goals" style="color:var(--primary);font-weight:700;">הגדר יעד ראשון 🎯</a></div>`;
            return;
        }
        store.data.goals.slice(0, 2).forEach(g => {
            const pct = g.target > 0 ? Math.min(100, Math.round((g.current / g.target) * 100)) : 0;
            const item = document.createElement('div');
            item.className = 'goal-mini-item';
            item.innerHTML = `<div class="goal-meta-row"><span>${this.escapeHtml(g.title)}</span><span class="green-text">${pct}%</span></div><div class="progress-track"><div class="progress-fill" style="width:${pct}%;"></div></div>`;
            item.onclick = () => UI.switchView('goals');
            container.appendChild(item);
        });
    },

    renderNotificationsBadge() {
        const unread = store.data.notifications.filter(n => n.unread).length;
        ['sidebarBadgeCount', 'topbarBadgeCount'].forEach(id => {
            const el = document.getElementById(id);
            if (el) {
                el.textContent = unread;
                el.style.display = unread > 0 ? 'inline-block' : 'none';
            }
        });
    },

    renderContactsList(filterText = '') {
        const grid = document.getElementById('contactsGrid');
        if (!grid) return;
        grid.innerHTML = '';

        const contacts = store.data.contacts.filter(c => !filterText || c.name.includes(filterText) || c.phone.includes(filterText));
        if (contacts.length === 0) {
            grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;padding:40px 20px;text-align:center;background:white;border-radius:16px;border:1px dashed var(--border);"><h3>אין אנשי קשר שמורים</h3><button type="button" class="btn btn-primary" id="btnEmptyAddContact">➕ הוסף איש קשר</button></div>`;
            document.getElementById('btnEmptyAddContact')?.addEventListener('click', () => document.getElementById('btnOpenNewContactModal')?.click());
            return;
        }

        contacts.forEach(c => {
            const card = document.createElement('div');
            card.className = 'contact-card';
            card.innerHTML = `
                <div class="contact-card-info">
                    <div class="contact-card-avatar"><img src="${c.avatar}" alt=""></div>
                    <div><div class="contact-card-name">${this.escapeHtml(c.name)}</div><div class="contact-card-phone">${this.escapeHtml(c.phone)}</div></div>
                </div>
                <div class="contact-card-actions">
                    <button type="button" class="btn-action-icon btn-transfer-contact" title="העבר כסף"><svg viewBox="0 0 24 24"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg></button>
                    <button type="button" class="btn-action-icon btn-request-contact" title="בקש כסף"><svg viewBox="0 0 24 24"><path d="M20 4H4c-1.11 0-1.99.89-1.99 2L2 18c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V6c0-1.11-.89-2-2-2zm0 14H4v-6h16v6zm0-10H4V6h16v2z"/></svg></button>
                    <button type="button" class="btn-action-icon btn-delete-contact" title="הסר איש קשר" style="color:#ef4444;">✕</button>
                </div>`;
            card.querySelector('.btn-transfer-contact').onclick = () => UI.startTransferWithRecipient(c);
            card.querySelector('.btn-request-contact').onclick = () => UI.startRequestWithRecipient(c);
            card.querySelector('.btn-delete-contact').onclick = async () => {
                const res = await apiRequest(`/wallet/contacts/${c.id}`, 'DELETE');
                if (!res.ok || !res.data.success) return UI.showToast(res.data.message || 'שגיאה במחיקת איש הקשר', 'error');
                await store.loadFromServer();
                UI.renderAll();
                UI.renderContactsList(document.getElementById('contactsSearchInput')?.value.trim() || '');
                UI.showToast(`${c.name} הוסר מאנשי הקשר`, 'info');
            };
            grid.appendChild(card);
        });
    },

    createIncomingRequestCard(r) {
        const isTransfer = r.kind === 'transfer';
        const card = document.createElement('div');
        card.className = 'request-item-card incoming';
        const headline = isTransfer
            ? `${this.escapeHtml(r.senderName)} שלח/ה לך <strong>₪${this.formatCurrency(r.amount)}</strong> (ממתין לאישורך)`
            : `${this.escapeHtml(r.senderName)} מבקש/ת ממך <strong>₪${this.formatCurrency(r.amount)}</strong>`;
        const approveText = isTransfer
            ? `אשר קבלה (₪${this.formatCurrency(r.amount)})`
            : `אשר ושלם ₪${this.formatCurrency(r.amount)}`;

        card.innerHTML = `
            <div class="req-info">
                <div class="req-title">${headline}</div>
                <div class="req-meta">${this.escapeHtml(r.note)} • ${this.escapeHtml(r.date)} ${this.escapeHtml(r.time)} • ${this.escapeHtml(r.ref)}</div>
            </div>
            <div class="req-actions">
                <button type="button" class="btn-primary btn-pay-req">${approveText}</button>
                <button type="button" class="btn-secondary btn-decline-req">דחה</button>
            </div>`;
        card.querySelector('.btn-pay-req').onclick = async () => {
            const res = await store.postAndReload(`/wallet/requests/${r.id}/pay`, {});
            if (!res.success) return UI.showToast(res.message, 'error');
            UI.renderAll();
            UI.showToast(isTransfer ? `אישרת קבלת ₪${this.formatCurrency(r.amount)} מ${r.senderName}!` : `שילמת ₪${this.formatCurrency(r.amount)} ל${r.senderName}!`, 'success');
        };
        card.querySelector('.btn-decline-req').onclick = async () => {
            const res = await store.postAndReload(`/wallet/requests/${r.id}/decline`, {});
            if (!res.success) return UI.showToast(res.message, 'error');
            UI.renderAll();
            UI.showToast(isTransfer ? 'ההעברה נדחתה והכסף לא עבר' : 'הבקשה נדחתה', 'info');
        };
        return card;
    },

    renderRequests() {
        const requests = store.data.requests || [];
        const incomingPending = requests.filter(r => r.direction === 'incoming' && r.status === 'pending');

        const badge = document.getElementById('sidebarRequestsBadge');
        if (badge) {
            badge.textContent = incomingPending.length;
            badge.style.display = incomingPending.length > 0 ? 'inline-block' : 'none';
        }
        const banner = document.getElementById('homePendingRequestsBanner');
        const homeList = document.getElementById('homePendingRequestsList');
        if (banner && homeList) {
            banner.style.display = incomingPending.length > 0 ? 'flex' : 'none';
            this.setText('homePendingRequestsTitle', `יש לך ${incomingPending.length} בקשות/העברות שממתינות לאישורך`);
            homeList.innerHTML = '';
            incomingPending.forEach(r => homeList.appendChild(this.createIncomingRequestCard(r)));
        }

        const inList = document.getElementById('incomingRequestsList');
        if (inList) {
            inList.innerHTML = '';
            if (incomingPending.length === 0) {
                inList.innerHTML = `<div class="empty-state" style="padding:18px;text-align:center;color:var(--text-muted);">אין כרגע בקשות או העברות שממתינות לאישורך</div>`;
            } else {
                incomingPending.forEach(r => inList.appendChild(this.createIncomingRequestCard(r)));
            }
        }

        const outList = document.getElementById('outgoingRequestsList');
        if (outList) {
            outList.innerHTML = '';
            const history = requests.filter(r => r.direction === 'outgoing' || r.status !== 'pending');
            if (history.length === 0) {
                outList.innerHTML = `<div class="empty-state" style="padding:18px;text-align:center;color:var(--text-muted);">עדיין לא נשלחו בקשות או העברות</div>`;
            } else {
                history.forEach(r => {
                    const isTransfer = r.kind === 'transfer';
                    const kindLabel = isTransfer ? 'העברה' : 'בקשת תשלום';
                    const who = r.direction === 'outgoing' ? `${kindLabel} אל ${r.recipientName}` : `${kindLabel} מאת ${r.senderName}`;
                    const statusLabels = {
                        pending: 'ממתין לאישור',
                        paid: isTransfer ? 'אושר והועבר' : 'שולם',
                        declined: 'נדחה',
                        cancelled: 'בוטל'
                    };
                    const card = document.createElement('div');
                    card.className = 'request-item-card';
                    card.innerHTML = `
                        <div class="req-info">
                            <div class="req-title">${this.escapeHtml(who)} — <strong>₪${this.formatCurrency(r.amount)}</strong></div>
                            <div class="req-meta">${this.escapeHtml(r.note)} • ${this.escapeHtml(r.date)} ${this.escapeHtml(r.time)} • ${this.escapeHtml(r.ref)}</div>
                        </div>
                        <div class="req-actions">
                            <span class="act-status-badge ${this.escapeHtml(r.status)}">${statusLabels[r.status] || r.status}</span>
                            ${r.direction === 'outgoing' && r.status === 'pending' ? '<button type="button" class="btn-secondary btn-cancel-req">בטל</button>' : ''}
                        </div>`;
                    card.querySelector('.btn-cancel-req')?.addEventListener('click', async () => {
                        const res = await store.postAndReload(`/wallet/requests/${r.id}/cancel`, {});
                        if (!res.success) return UI.showToast(res.message, 'error');
                        UI.renderAll();
                        UI.showToast(isTransfer ? 'ההעברה בוטלה והכסף לא עבר' : 'הבקשה בוטלה', 'info');
                    });
                    outList.appendChild(card);
                });
            }
        }
    },

    renderPayments() {
        const cardsGrid = document.getElementById('cardsDisplayGrid');
        if (cardsGrid) {
            cardsGrid.innerHTML = '';
            if (store.data.cards.length === 0) {
                cardsGrid.innerHTML = `<div class="empty-state" style="padding:30px;text-align:center;background:white;border-radius:16px;"><button type="button" class="btn btn-primary" id="btnEmptyAddCard">➕ הוסף כרטיס אשראי</button></div>`;
                document.getElementById('btnEmptyAddCard')?.addEventListener('click', () => UI.openModal('addCardModal'));
            } else {
                const allowedGradients = [
                    'linear-gradient(135deg, #0d9488 0%, #1e3a8a 100%)',
                    'linear-gradient(135deg, #0d9488 0%, #0284c7 100%)',
                    'linear-gradient(135deg, #1e3a8a 0%, #0d9488 100%)',
                    'linear-gradient(135deg, #0f172a 0%, #334155 100%)'
                ];
                store.data.cards.forEach(card => {
                    const item = document.createElement('div');
                    item.className = 'credit-card-canvas';
                    item.style.background = allowedGradients.includes(card.bgGradient) ? card.bgGradient : allowedGradients[0];
                    item.innerHTML = `
                        <div class="card-top"><div class="card-brand-logo"><span>${this.escapeHtml(card.brand)}</span></div></div>
                        <div class="card-number">•••• •••• •••• ${this.escapeHtml(card.digits)}</div>
                        <div class="card-bottom">
                            <div class="card-holder"><span class="label">בעל הכרטיס</span><span class="val">${this.escapeHtml(card.holder)}</span></div>
                            <div class="card-expires"><span class="label">תוקף</span><span class="val">${this.escapeHtml(card.exp)}</span></div>
                            <div>${card.frozen ? '<span class="banner-pill" style="background:#fee2e2;color:#dc2626;">מוקפא</span>' : '<span class="banner-pill">פעיל</span>'}</div>
                        </div>`;
                    cardsGrid.appendChild(item);
                });
            }
        }

        const banksGrid = document.getElementById('banksDisplayGrid');
        if (banksGrid) {
            banksGrid.innerHTML = '';
            if (store.data.banks.length === 0) {
                banksGrid.innerHTML = `<div class="empty-state" style="padding:30px;text-align:center;background:white;border-radius:16px;"><button type="button" class="btn btn-primary" id="btnEmptyAddBank">➕ קשר חשבון בנק</button></div>`;
                document.getElementById('btnEmptyAddBank')?.addEventListener('click', () => UI.openModal('addBankModal'));
            } else {
                store.data.banks.forEach(bank => {
                    const item = document.createElement('div');
                    item.className = 'bank-account-card';
                    item.innerHTML = `<div class="bank-card-top"><span class="bank-name-badge">${this.escapeHtml(bank.name)}</span><span class="bank-status-pill">מאומת</span></div><div class="bank-card-details"><span class="bank-holder">${this.escapeHtml(bank.holder)}</span><span class="bank-numbers">סניף: ${this.escapeHtml(bank.branch)} | חשבון: ${this.escapeHtml(bank.account)}</span></div>`;
                    banksGrid.appendChild(item);
                });
            }
        }
    },

    renderActivityFeed(filter = 'all', search = '') {
        const feed = document.getElementById('activityFullFeed');
        if (!feed) return;
        feed.innerHTML = '';
        const s = (search || '').trim().toLowerCase();

        const filtered = store.data.transactions.filter(t => {
            if (filter !== 'all' && t.type !== filter) return false;
            if (!s) return true;
            return t.title.toLowerCase().includes(s) || t.category.toLowerCase().includes(s) || t.ref.toLowerCase().includes(s) || String(t.amount).includes(s);
        });

        if (filtered.length === 0) {
            feed.innerHTML = `<div class="empty-state" style="padding:40px 16px;text-align:center;color:var(--text-muted);">לא נמצאו תנועות להצגה</div>`;
            return;
        }
        const wrap = document.createElement('div');
        wrap.className = 'activity-list';
        filtered.forEach(t => wrap.appendChild(this.createTransactionRow(t, true)));
        feed.appendChild(wrap);
    },

    renderAnalytics() {
        const { totalIn, totalOut, net } = this.calcTotals();
        this.setText('anaTotalIn', `₪${this.formatCurrency(totalIn)}`);
        this.setText('anaTotalOut', `₪${this.formatCurrency(totalOut)}`);
        this.setText('anaTotalNet', `${net >= 0 ? '+' : ''}₪${this.formatCurrency(net)}`);

        const catMap = {};
        const colors = ['#0d9488', '#0284c7', '#6366f1', '#f59e0b', '#ec4899'];
        let idx = 0;
        store.data.transactions.filter(t => t.type === 'out').forEach(t => {
            const c = t.category || 'כללי';
            if (!catMap[c]) catMap[c] = { sum: 0, color: colors[idx++ % colors.length] };
            catMap[c].sum += t.amount;
        });

        const container = document.getElementById('anaCategoryList');
        if (!container) return;
        container.innerHTML = '';
        const keys = Object.keys(catMap);
        if (keys.length === 0 || totalOut === 0) {
            container.innerHTML = `<div style="text-align:center;color:var(--text-muted);padding:24px;">אין עדיין הוצאות להצגה.</div>`;
            return;
        }
        keys.forEach(name => {
            const item = catMap[name];
            const pct = Math.round((item.sum / totalOut) * 100);
            const row = document.createElement('div');
            row.className = 'cat-item-row';
            row.innerHTML = `<div class="cat-info-row"><span>${this.escapeHtml(name)}</span><span>₪${this.formatCurrency(item.sum)} (${pct}%)</span></div><div class="cat-bar-track"><div class="cat-bar-fill" style="width:${pct}%;background:${item.color};"></div></div>`;
            container.appendChild(row);
        });

        const trendCanvas = document.getElementById('anaTrendCanvas');
        if (trendCanvas) {
            const pct = totalIn > 0 ? Math.min(100, Math.round((totalOut / totalIn) * 100)) : 0;
            trendCanvas.innerHTML = `<div class="trend-col"><div class="trend-bar" style="height:${pct}%;"></div><span class="trend-month-label">החודש</span></div>`;
        }
    },

    renderGoals() {
        const grid = document.getElementById('goalsCardsGrid');
        if (!grid) return;
        grid.innerHTML = '';
        if (store.data.goals.length === 0) {
            grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;padding:40px 20px;text-align:center;background:white;border-radius:16px;"><h3>אין עדיין יעדי חיסכון</h3><button type="button" class="btn btn-primary" id="btnEmptyAddGoal">➕ פתיחת יעד חיסכון חדש</button></div>`;
            document.getElementById('btnEmptyAddGoal')?.addEventListener('click', () => UI.openModal('addGoalModal'));
            return;
        }
        store.data.goals.forEach(goal => {
            const pct = goal.target > 0 ? Math.min(100, Math.round((goal.current / goal.target) * 100)) : 0;
            const card = document.createElement('div');
            card.className = 'goal-card-full';
            card.innerHTML = `
                <div class="goal-card-header"><span class="goal-title">${this.escapeHtml(goal.title)}</span><span class="goal-percent-badge">${pct}%</span></div>
                <div class="goal-numbers-row"><span class="current">₪${this.formatCurrency(goal.current)}</span><span class="target">מתוך ₪${this.formatCurrency(goal.target)}</span></div>
                <div class="progress-track" style="height:10px;"><div class="progress-fill" style="width:${pct}%;"></div></div>
                <button type="button" class="btn-goal-deposit">+ הפקדה לקופת חיסכון זו</button>`;
            card.querySelector('.btn-goal-deposit').onclick = () => UI.openDepositToGoalModal(goal);
            grid.appendChild(card);
        });
    },

    renderNotifications() {
        const list = document.getElementById('notificationsFullList');
        if (!list) return;
        list.innerHTML = '';
        if (store.data.notifications.length === 0) {
            list.innerHTML = `<div class="empty-state" style="padding:40px;text-align:center;color:#64748b;">אין התראות חדשות</div>`;
            return;
        }
        store.data.notifications.forEach(n => {
            const card = document.createElement('div');
            card.className = `activity-row ${n.unread ? 'unread-bg' : ''}`;
            card.innerHTML = `<div class="act-right"><div><div class="act-title">${this.escapeHtml(n.title)}</div><div class="act-meta">${this.escapeHtml(n.desc)}</div></div></div><div class="act-left"><span class="act-meta">${this.escapeHtml(n.time)}</span></div>`;
            list.appendChild(card);
        });
    },

    bindNavigation() {
        document.querySelectorAll('.sidebar-nav .nav-item, .mobile-bottom-dock .dock-item').forEach(link => {
            link.addEventListener('click', e => {
                if (link.dataset.view) { e.preventDefault(); window.location.hash = link.dataset.view; }
            });
        });

        const navMap = {
            btnDockTransfer: 'transfer', btnActionDeposit: 'deposit', btnActionTransfer: 'transfer',
            btnActionRequest: 'request', subAccountBanner: 'payments', btnSeeAllContacts: 'contacts',
            btnViewFullActivity: 'activity', btnGoToAnalytics: 'analytics', btnGoToGoals: 'goals',
            topbarBellBtn: 'notifications', topbarAvatarBtn: 'settings'
        };
        Object.keys(navMap).forEach(id => {
            document.getElementById(id)?.addEventListener('click', () => window.location.hash = navMap[id]);
        });
        document.querySelectorAll('.btn-back').forEach(btn => {
            btn.onclick = () => window.location.hash = btn.dataset.back || 'home';
        });

        document.getElementById('mobileMenuBtn')?.addEventListener('click', () => {
            document.getElementById('desktopSidebar')?.classList.toggle('open');
        });
        document.getElementById('btnCardSettings')?.addEventListener('click', () => window.location.hash = 'payments');
        document.getElementById('btnOpenEditProfileModal')?.addEventListener('click', () => UI.showToast('עדכון פרטים אישיים זמין דרך מנהל המערכת', 'info'));

        document.getElementById('globalSearchInput')?.addEventListener('input', e => {
            this.activitySearch = e.target.value.trim();
            if (this.activitySearch && UI.currentView !== 'activity') window.location.hash = 'activity';
            const actSearch = document.getElementById('activitySearchInput');
            if (actSearch) { actSearch.value = this.activitySearch; UI.renderActivityFeed(UI.activityFilter, this.activitySearch); }
        });
    },

    bindBalanceEye() {
        document.getElementById('toggleBalanceEye')?.addEventListener('click', () => {
            store.isBalanceHidden = !store.isBalanceHidden;
            localStorage.setItem('rivo_hide_balance', store.isBalanceHidden);
            document.getElementById('eyeIconOpen').style.display = store.isBalanceHidden ? 'none' : 'block';
            document.getElementById('eyeIconClosed').style.display = store.isBalanceHidden ? 'block' : 'none';
            UI.renderBalance();
        });
    },

    bindActivityFilters() {
        document.querySelectorAll('.filter-pills-wrap .pill-btn[data-filter]').forEach(btn => {
            btn.onclick = () => {
                document.querySelectorAll('.filter-pills-wrap .pill-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                UI.homeFilter = btn.dataset.filter || 'all';
                UI.renderHomeActivity();
            };
        });
        document.querySelectorAll('.filter-pills-row .filter-pill[data-act-filter]').forEach(btn => {
            btn.onclick = () => {
                document.querySelectorAll('.filter-pills-row .filter-pill').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                UI.activityFilter = btn.dataset.actFilter || 'all';
                UI.renderActivityFeed(UI.activityFilter, UI.activitySearch);
            };
        });
        document.getElementById('activitySearchInput')?.addEventListener('input', e => {
            UI.activitySearch = e.target.value.trim();
            UI.renderActivityFeed(UI.activityFilter, UI.activitySearch);
        });
    },

    bindTransferFlow() {
        this.renderSuggestedRecipients();
        document.getElementById('transferRecipientSearch')?.addEventListener('input', e => this.renderSuggestedRecipients(e.target.value.trim()));
        document.getElementById('btnShowManualPhone')?.addEventListener('click', () => {
            const g = document.getElementById('manualPhoneGroup');
            if (g) g.style.display = g.style.display === 'none' ? 'flex' : 'none';
        });
        document.getElementById('btnSelectManualRecipient')?.addEventListener('click', () => {
            const phone = document.getElementById('transferManualPhone').value.trim();
            const name = document.getElementById('transferManualName').value.trim() || phone;
            if (!phone && !name) return UI.showToast('נא להזין שם או טלפון', 'error');
            UI.selectRecipientForTransfer({ id: 0, name, phone, email: '', avatar: '' });
        });
        document.getElementById('btnChangeRecipient')?.addEventListener('click', () => UI.showTransferStep(1));
        document.querySelectorAll('.quick-chips-row .chip[data-amount]').forEach(chip => {
            chip.onclick = () => { document.getElementById('transferAmountInput').value = chip.dataset.amount; };
        });
        document.getElementById('btnTransferToConfirm')?.addEventListener('click', () => {
            const amt = parseFloat(document.getElementById('transferAmountInput')?.value);
            if (isNaN(amt) || amt <= 0) return UI.showToast('נא להזין סכום תקין', 'error');
            if (!UI.selectedTransferRecipient) return UI.showTransferStep(1);
            this.setText('confirmRecipientName', UI.selectedTransferRecipient.name);
            this.setText('confirmRecipientPhone', UI.selectedTransferRecipient.phone || 'משתמש Rivo');
            this.setText('confirmNote', document.getElementById('transferNoteInput')?.value.trim() || 'ללא הערה');
            this.setText('confirmTotalAmount', `₪${UI.formatCurrency(amt)}`);
            UI.showTransferStep(3);
        });
        document.getElementById('btnBackToStep2')?.addEventListener('click', () => UI.showTransferStep(2));
        document.getElementById('btnExecuteTransfer')?.addEventListener('click', async e => {
            const btn = e.currentTarget;
            if (btn.disabled) return;
            btn.disabled = true;
            try {
                const amt = parseFloat(document.getElementById('transferAmountInput')?.value);
                const note = document.getElementById('transferNoteInput')?.value.trim();
                const source = document.getElementById('transferFundingSource')?.value;
                const res = await store.postAndReload('/wallet/transfer', {
                    recipientName: UI.selectedTransferRecipient.name,
                    recipientEmail: UI.selectedTransferRecipient.email || null,
                    recipientPhone: UI.selectedTransferRecipient.phone || null,
                    amount: amt, note: note || '', source: source || 'wallet'
                });
                if (!res.success) return UI.showToast(res.message, 'error');
                const tx = store.mapTx(res.data.transaction);
                this.setText('successAmountPill', `₪${UI.formatCurrency(amt)}`);
                this.setText('successRecipientName', UI.selectedTransferRecipient.name);
                this.setText('successReferenceId', tx.ref);
                this.setText('successTimestamp', `${tx.date} ${tx.time}`);
                this.setText('successSource', tx.source);
                UI.showTransferStep(4);
                UI.renderAll();
                UI.showToast('ההעברה נשלחה וממתינה לאישור המקבל!', 'success');
            } finally {
                btn.disabled = false;
            }
        });
        document.getElementById('btnTransferBackHome')?.addEventListener('click', () => { UI.resetTransferFlow(); window.location.hash = 'home'; });
        document.getElementById('btnShareReceipt')?.addEventListener('click', () => {
            navigator.clipboard?.writeText(`אסמכתא: ${document.getElementById('successReferenceId')?.textContent}`);
            UI.showToast('האסמכתא הועתקה ללוח 📋', 'success');
        });
    },

    showTransferStep(step) {
        document.querySelectorAll('#view-transfer .flow-step').forEach(s => s.classList.remove('active'));
        document.getElementById(`transferStep${step}`)?.classList.add('active');
        this.setText('transferStepIndicator', step === 4 ? 'הושלם בהצלחה' : `שלב ${step} מתוך 3`);
    },

    renderSuggestedRecipients(filterText = '') {
        const list = document.getElementById('transferSuggestedList');
        if (!list) return;
        list.innerHTML = '';
        store.data.contacts.filter(c => !filterText || c.name.includes(filterText) || c.phone.includes(filterText)).forEach(c => {
            const row = document.createElement('div');
            row.className = 'recipient-select-row';
            row.innerHTML = `<div class="rec-right"><div class="rec-avatar"><img src="${c.avatar}" alt=""></div><div><div class="rec-name">${this.escapeHtml(c.name)}</div><div class="rec-phone">${this.escapeHtml(c.phone)}</div></div></div><div class="rec-radio"></div>`;
            row.onclick = () => UI.selectRecipientForTransfer(c);
            list.appendChild(row);
        });
    },

    selectRecipientForTransfer(r) {
        this.selectedTransferRecipient = r;
        document.getElementById('transferSelectedAvatar').src = r.avatar || this.getUserAvatar(r.name);
        this.setText('transferSelectedName', r.name);
        this.setText('transferSelectedPhone', r.phone || '');
        this.showTransferStep(2);
    },

    startTransferWithRecipient(r) { window.location.hash = 'transfer'; this.selectRecipientForTransfer(r); },

    resetTransferFlow() {
        this.selectedTransferRecipient = null;
        document.getElementById('transferAmountInput').value = '';
        document.getElementById('transferNoteInput').value = '';
        this.showTransferStep(1);
    },

    selectedRequestUser: null,

    populateRequestRecipients() {
        const select = document.getElementById('requestRecipientSelect');
        if (!select) return;
        select.innerHTML = '<option value="">-- בחר איש קשר שמור (או חפש למטה) --</option>';
        store.data.contacts.forEach(c => {
            const opt = document.createElement('option');
            opt.value = c.id;
            opt.textContent = `${c.name} (${c.phone})`;
            select.appendChild(opt);
        });
    },

    async searchUsersAndRender(query, containerId, actionLabel, onPick) {
        const box = document.getElementById(containerId);
        if (!box) return;
        const res = await apiRequest(`/wallet/users/search?q=${encodeURIComponent(query || '')}`);
        if (!res.ok || !res.data.success) {
            box.innerHTML = '';
            return;
        }
        const users = res.data.users || [];
        box.innerHTML = '';
        if (users.length === 0) {
            box.innerHTML = `<div class="user-search-empty">לא נמצאו משתמשים רשומים ב-Rivo</div>`;
            return;
        }
        users.forEach(u => {
            const row = document.createElement('div');
            row.className = 'user-search-row';
            const sub = u.phone || u.email || 'משתמש Rivo';
            row.innerHTML = `
                <div>
                    <div class="user-search-name">${this.escapeHtml(u.username)}</div>
                    <div class="user-search-sub">${this.escapeHtml(sub)}</div>
                </div>
                <button type="button" class="btn-secondary btn-pick-user">${this.escapeHtml(actionLabel)}</button>`;
            row.querySelector('.btn-pick-user').onclick = () => onPick(u);
            box.appendChild(row);
        });
    },

    bindRequestFlow() {
        document.getElementById('btnGoToPendingRequests')?.addEventListener('click', () => {
            window.location.hash = 'request';
        });

        document.querySelectorAll('[data-req-amount]').forEach(chip => {
            chip.onclick = () => { document.getElementById('requestAmountInput').value = chip.dataset.reqAmount; };
        });

        const searchInput = document.getElementById('requestUserSearchInput');
        searchInput?.addEventListener('input', e => {
            const q = e.target.value.trim();
            UI.selectedRequestUser = null;
            if (!q) {
                const box = document.getElementById('requestUserSearchResults');
                if (box) box.innerHTML = '';
                return;
            }
            UI.searchUsersAndRender(q, 'requestUserSearchResults', 'בחר', u => {
                UI.selectedRequestUser = u;
                searchInput.value = u.username;
                const box = document.getElementById('requestUserSearchResults');
                if (box) box.innerHTML = '';
                const sel = document.getElementById('requestRecipientSelect');
                if (sel) sel.value = '';
            });
        });

        document.getElementById('btnSendRequest')?.addEventListener('click', async () => {
            const id = parseInt(document.getElementById('requestRecipientSelect')?.value, 10);
            const contact = !isNaN(id) ? store.data.contacts.find(c => c.id === id) : null;
            const typedQuery = searchInput?.value.trim() || '';
            const amt = parseFloat(document.getElementById('requestAmountInput')?.value);
            const note = document.getElementById('requestNoteInput')?.value.trim();

            if (isNaN(amt) || amt <= 0) return UI.showToast('נא להזין סכום תקין', 'error');

            let payload = null;
            if (UI.selectedRequestUser) {
                payload = { recipientUserId: UI.selectedRequestUser.userId, recipientName: UI.selectedRequestUser.username, amount: amt, note: note || '' };
            } else if (contact) {
                payload = { recipientName: contact.name, recipientEmail: contact.email || null, recipientPhone: contact.phone || null, amount: amt, note: note || '' };
            } else if (typedQuery) {
                payload = { recipientName: typedQuery, amount: amt, note: note || '' };
            } else {
                return UI.showToast('נא לבחור איש קשר או לחפש משתמש Rivo', 'error');
            }

            const res = await store.postAndReload('/wallet/request', payload);
            if (!res.success) return UI.showToast(res.message, 'error');
            UI.showToast(`בקשת תשלום ע"ס ₪${amt} נשלחה בהצלחה!`, 'success');
            document.getElementById('requestAmountInput').value = '';
            document.getElementById('requestNoteInput').value = '';
            if (searchInput) searchInput.value = '';
            UI.selectedRequestUser = null;
            UI.renderAll();
        });
    },

    startRequestWithRecipient(r) {
        window.location.hash = 'request';
        setTimeout(() => { const s = document.getElementById('requestRecipientSelect'); if (s) s.value = r.id; }, 80);
    },

    bindDepositFlow() {
        document.querySelectorAll('[data-dep-amount]').forEach(chip => {
            chip.onclick = () => { document.getElementById('depositAmountInput').value = chip.dataset.depAmount; };
        });
        document.getElementById('btnConfirmDeposit')?.addEventListener('click', async () => {
            const amt = parseFloat(document.getElementById('depositAmountInput')?.value);
            const sel = document.getElementById('depositSourceSelect');
            const source = sel ? sel.options[sel.selectedIndex].text : 'בנק ישראלי';
            if (isNaN(amt) || amt <= 0) return UI.showToast('נא להזין סכום להפקדה', 'error');

            const res = await store.postAndReload('/wallet/deposit', { amount: amt, source });
            if (!res.success) return UI.showToast(res.message, 'error');
            UI.showToast(`₪${amt} הופקדו בהצלחה לארנק שלך! 💳`, 'success');
            document.getElementById('depositAmountInput').value = '';
            UI.renderAll();
            setTimeout(() => window.location.hash = 'home', 350);
        });
    },

    bindContactsEvents() {
        document.getElementById('contactsSearchInput')?.addEventListener('input', e => UI.renderContactsList(e.target.value.trim()));
        const openAddContact = () => {
            UI.openModal('newContactModal');
            const input = document.getElementById('contactUserSearchInput');
            if (input) input.value = '';
            UI.searchUsersAndRender('', 'contactUserSearchResults', '+ הוסף', async u => {
                const res = await store.postAndReload('/wallet/contacts', { targetUserId: u.userId, name: u.username, phone: u.phone, email: u.email });
                if (!res.success) return UI.showToast(res.message, 'error');
                document.getElementById('newContactModal')?.close();
                UI.renderAll();
                UI.renderContactsList();
                UI.showToast(`איש הקשר ${u.username} נוסף בהצלחה!`, 'success');
            });
        };
        document.getElementById('btnQuickAddContact')?.addEventListener('click', openAddContact);
        document.getElementById('btnOpenNewContactModal')?.addEventListener('click', openAddContact);
        document.getElementById('contactUserSearchInput')?.addEventListener('input', e => {
            UI.searchUsersAndRender(e.target.value.trim(), 'contactUserSearchResults', '+ הוסף', async u => {
                const res = await store.postAndReload('/wallet/contacts', { targetUserId: u.userId, name: u.username, phone: u.phone, email: u.email });
                if (!res.success) return UI.showToast(res.message, 'error');
                document.getElementById('newContactModal')?.close();
                UI.renderAll();
                UI.renderContactsList();
                UI.showToast(`איש הקשר ${u.username} נוסף בהצלחה!`, 'success');
            });
        });
        document.getElementById('newContactForm')?.addEventListener('submit', async e => {
            e.preventDefault();
            const name = document.getElementById('newContactName').value.trim();
            const phone = document.getElementById('newContactPhone').value.trim();
            const res = await store.postAndReload('/wallet/contacts', { name, phone: phone || null });
            if (!res.success) return UI.showToast(res.message, 'error');
            document.getElementById('newContactModal')?.close();
            e.target.reset();
            UI.renderAll();
            UI.renderContactsList();
            UI.showToast(`איש הקשר ${res.data.contact?.name || name} נוסף בהצלחה!`, 'success');
        });
    },

    bindPaymentsEvents() {
        document.querySelectorAll('.segmented-control .segment-btn').forEach(btn => {
            btn.onclick = () => {
                document.querySelectorAll('.segmented-control .segment-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                document.getElementById('pane-cards').classList.toggle('active', btn.dataset.tab === 'cards');
                document.getElementById('pane-banks').classList.toggle('active', btn.dataset.tab === 'banks');
            };
        });
        document.getElementById('btnFreezeCardToggle')?.addEventListener('click', async () => {
            const card = store.data.cards[0];
            if (!card) return;
            const res = await store.postAndReload(`/wallet/cards/${card.id}/toggle-freeze`, {});
            if (res.success) {
                UI.renderDigitalCard();
                UI.renderPayments();
                UI.showToast(res.data.card.isFrozen ? 'הכרטיס הוקפא ❄️' : 'הקפאת הכרטיס בוטלה ✅', 'info');
            }
        });
        document.getElementById('btnCardDetailsModal')?.addEventListener('click', () => {
            const card = store.data.cards[0];
            if (card) {
                this.setText('cardDetailsNumber', `•••• •••• •••• ${card.digits}`);
                this.setText('cardDetailsExp', card.exp);
                this.setText('cardDetailsHolderName', card.holder);
            }
            UI.openModal('cardDetailsModal');
        });
        document.getElementById('btnOpenAddCardModal')?.addEventListener('click', () => UI.openModal('addCardModal'));
        document.getElementById('addCardForm')?.addEventListener('submit', async e => {
            e.preventDefault();
            const res = await store.postAndReload('/wallet/cards', {
                holderName: document.getElementById('addCardHolder').value,
                lastDigits: document.getElementById('addCardDigits').value,
                expiry: document.getElementById('addCardExp').value,
                brand: document.getElementById('addCardBrand').value
            });
            if (!res.success) return UI.showToast(res.message, 'error');
            document.getElementById('addCardModal')?.close();
            e.target.reset();
            UI.renderPayments();
            UI.showToast('הכרטיס נשמר במסד הנתונים!', 'success');
        });
        document.getElementById('btnOpenAddBankModal')?.addEventListener('click', () => UI.openModal('addBankModal'));
        document.getElementById('addBankForm')?.addEventListener('submit', async e => {
            e.preventDefault();
            const res = await store.postAndReload('/wallet/banks', {
                bankName: document.getElementById('addBankName').value,
                branch: document.getElementById('addBankBranch').value,
                accountNumber: document.getElementById('addBankAccount').value,
                holderName: document.getElementById('addBankHolder').value
            });
            if (!res.success) return UI.showToast(res.message, 'error');
            document.getElementById('addBankModal')?.close();
            e.target.reset();
            UI.renderPayments();
            UI.showToast('חשבון הבנק חובר בהצלחה!', 'success');
        });
    },

    bindGoalsEvents() {
        document.getElementById('btnOpenNewGoalModal')?.addEventListener('click', () => UI.openModal('addGoalModal'));
        document.getElementById('addGoalForm')?.addEventListener('submit', async e => {
            e.preventDefault();
            const title = document.getElementById('newGoalTitle').value;
            const res = await store.postAndReload('/wallet/goals', {
                title,
                targetAmount: parseFloat(document.getElementById('newGoalTarget').value),
                initialAmount: parseFloat(document.getElementById('newGoalInitial').value) || 0
            });
            if (!res.success) return UI.showToast(res.message, 'error');
            document.getElementById('addGoalModal')?.close();
            e.target.reset();
            UI.renderAll();
            UI.renderGoals();
            UI.showToast(`יעד החיסכון "${title}" נוצר בהצלחה! 🎯`, 'success');
        });
        document.getElementById('depositToGoalForm')?.addEventListener('submit', async e => {
            e.preventDefault();
            const id = document.getElementById('depGoalId').value;
            const amt = parseFloat(document.getElementById('depGoalAmountInput').value);
            const res = await store.postAndReload(`/wallet/goals/${id}/deposit`, { amount: amt });
            if (!res.success) return UI.showToast(res.message, 'error');
            document.getElementById('depositToGoalModal')?.close();
            e.target.reset();
            UI.renderAll();
            UI.renderGoals();
            UI.showToast(`₪${amt} הופקדו ליעד החיסכון!`, 'success');
        });
    },

    openDepositToGoalModal(goal) {
        document.getElementById('depGoalId').value = goal.id;
        this.setText('depGoalModalTitle', `הפקדה ל-${goal.title}`);
        UI.openModal('depositToGoalModal');
    },

    /** מנטרל תווים מיוחדים בתחילת תא כדי למנוע הזרקת נוסחאות (Formula Injection) בייצוא CSV */
    sanitizeCsvCell(val) {
        const str = String(val || '');
        const safe = /^[=+\-@]/.test(str) ? "'" + str : str;
        return `"${safe.replace(/"/g, '""')}"`;
    },

    bindSettingsEvents() {
        document.getElementById('btnOpenTermsModal')?.addEventListener('click', () => UI.openModal('termsModal'));
        document.getElementById('btnOpenPrivacyModal')?.addEventListener('click', () => UI.openModal('privacyModal'));
        document.getElementById('btnPrintReceipt')?.addEventListener('click', () => window.print());
        document.querySelectorAll('[data-close-dialog]').forEach(btn => {
            btn.addEventListener('click', () => document.getElementById(btn.getAttribute('data-close-dialog'))?.close());
        });
        document.getElementById('btnExportActivityCsv')?.addEventListener('click', () => {
            let csv = 'מזהה,תאריך,שעה,נמען/שולח,סוג,סכום,מקור,סטטוס\n';
            store.data.transactions.forEach(t => {
                csv += `${this.sanitizeCsvCell(t.ref)},${this.sanitizeCsvCell(t.date)},${this.sanitizeCsvCell(t.time)},${this.sanitizeCsvCell(t.title)},${this.sanitizeCsvCell(t.category)},${t.amount},${this.sanitizeCsvCell(t.source)},${this.sanitizeCsvCell(t.status)}\n`;
            });
            const link = document.createElement('a');
            link.href = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' }));
            link.download = `Rivo_Transactions_${Date.now()}.csv`;
            link.click();
            UI.showToast('קובץ CSV הורד בהצלחה 📥', 'success');
        });
        document.getElementById('btnMarkAllNotificationsRead')?.addEventListener('click', async () => {
            await store.postAndReload('/wallet/notifications/read-all', {});
            UI.renderNotifications();
            UI.renderNotificationsBadge();
            UI.showToast('כל ההתראות סומנו כנקראו', 'info');
        });
        const doLogout = async () => {
            try { await apiRequest('/logout', 'POST'); } catch {}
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
        const isIn = tx.type === 'in';
        body.innerHTML = `
            <div style="text-align:center;margin-bottom:20px;">
                <div style="font-size:2.2rem;font-weight:800;color:${isIn ? 'var(--success)' : 'var(--danger)'}">₪${UI.formatCurrency(tx.amount)} ${isIn ? '+' : tx.type === 'out' ? '-' : ''}</div>
                <div style="font-size:1.1rem;font-weight:700;margin-top:4px;">${this.escapeHtml(tx.title)}</div>
                <span class="act-status-badge ${this.escapeHtml(tx.status)}">${tx.status === 'completed' ? 'הושלם בהצלחה' : 'ממתין לאישור'}</span>
            </div>
            <div class="receipt-card">
                <div class="receipt-row"><span>מספר אסמכתא:</span><strong>${this.escapeHtml(tx.ref)}</strong></div>
                <div class="receipt-row"><span>תאריך ושעה:</span><span>${this.escapeHtml(tx.date)} ${this.escapeHtml(tx.time)}</span></div>
                <div class="receipt-row"><span>קטגוריה:</span><span>${this.escapeHtml(tx.category)}</span></div>
                <div class="receipt-row"><span>מקור:</span><span>${this.escapeHtml(tx.source)}</span></div>
                <div class="receipt-row"><span>הערה:</span><span>${this.escapeHtml(tx.note)}</span></div>
            </div>`;
        UI.openModal('receiptModal');
    }
};

document.addEventListener('DOMContentLoaded', async () => {
    if (!localStorage.getItem('rivo_token')) {
        window.location.href = 'login.html';
        return;
    }
    if (await store.init()) UI.init();
});
