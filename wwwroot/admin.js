if (window.location.protocol === 'file:') {
    window.location.href = 'https://localhost:5001/admin.html';
}

const API_BASE = (window.location.origin && window.location.origin !== 'null' && !window.location.origin.startsWith('file')) 
            ? `${window.location.origin}/api` 
            : 'https://localhost:5001/api';
        const API_ADMIN = `${API_BASE}/admin`;

        // State
        let allUsers = [];
        let userToDeleteId = null;
        let currentDbName = 'FinalProjectDB';

        // DOM elements
        const usersTableBody = document.getElementById('usersTableBody');
        const usersCountBadge = document.getElementById('usersCountBadge');
        const statTotalUsers = document.getElementById('statTotalUsers');
        const statVerifiedUsers = document.getElementById('statVerifiedUsers');
        const statPendingUsers = document.getElementById('statPendingUsers');
        const searchInput = document.getElementById('searchInput');
        const refreshBtn = document.getElementById('refreshBtn');
        const toast = document.getElementById('toast');
        const toastMessage = document.getElementById('toastMessage');
        const statusRadarDot = document.getElementById('statusRadarDot');
        const dbStatusText = document.getElementById('dbStatusText');
        const socketToggleBtn = document.getElementById('socketToggleBtn');

        // Setup Admin Greeting & Timestamp
        function initAdminGreeting() {
            try {
                const loggedUser = JSON.parse(localStorage.getItem('rivo_user') || '{}');
                const adminName = loggedUser.username || 'מנהל מערכת';
                const greetingElem = document.getElementById('adminGreetingName');
                if (greetingElem) greetingElem.textContent = adminName;
            } catch (e) {}

            // Set current time matching format: "08:33 18.11.2026"
            const now = new Date();
            const hours = String(now.getHours()).padStart(2, '0');
            const minutes = String(now.getMinutes()).padStart(2, '0');
            const day = String(now.getDate()).padStart(2, '0');
            const month = String(now.getMonth() + 1).padStart(2, '0');
            const year = now.getFullYear();
            const timeStr = `${hours}:${minutes} ${day}.${month}.${year}`;
            const timeElem = document.getElementById('adminLoginTime');
            if (timeElem) timeElem.textContent = timeStr;
        }

        // Tab Navigation
        document.querySelectorAll('.sidebar-nav .nav-item').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                document.querySelectorAll('.sidebar-nav .nav-item').forEach(i => i.classList.remove('active'));
                item.classList.add('active');

                const targetTabId = item.dataset.tab;
                document.querySelectorAll('.dashboard-section').forEach(sec => sec.classList.remove('active'));
                const targetSection = document.getElementById(targetTabId);
                if (targetSection) targetSection.classList.add('active');
            });
        });

        // Toast feedback
        function showToast(msg, type = 'success') {
            toastMessage.textContent = msg;
            toast.className = `toast show ${type === 'error' ? 'error' : ''}`;
            setTimeout(() => {
                toast.classList.remove('show');
            }, 3200);
        }

        // Modal helpers
        function openModal(id) {
            const modal = document.getElementById(id);
            if (modal) modal.classList.add('open');
        }
        function closeModal(id) {
            const modal = document.getElementById(id);
            if (modal) modal.classList.remove('open');
        }

        function getAuthHeaders() {
            const token = localStorage.getItem('rivo_token');
            return {
                'Authorization': `Bearer ${token || ''}`,
                'Accept': 'application/json'
            };
        }

        // Check authentication
        async function checkAdminAuth() {
            const token = localStorage.getItem('rivo_token');
            if (!token) {
                alert('גישה חסומה: עליך להתחבר כמנהל מערכת כדי לגשת ללוח הבקרה.');
                window.location.href = 'login.html';
                return false;
            }

            try {
                const res = await fetch(`${API_BASE}/me`, {
                    headers: getAuthHeaders()
                });
                if (!res.ok) {
                    localStorage.removeItem('rivo_token');
                    alert('פג תוקף החיבור. נא להתחבר מחדש כמנהל מערכת.');
                    window.location.href = 'login.html';
                    return false;
                }
                const data = await res.json();
                if (!data.user || !data.user.isAdmin) {
                    alert('אין לך הרשאות מנהל מערכת לגשת ללוח הבקרה.');
                    window.location.href = 'login.html';
                    return false;
                }
                return true;
            } catch (err) {
                alert('לא ניתן לאמת הרשאות מול השרת.');
                window.location.href = 'login.html';
                return false;
            }
        }

        // Fetch users & stats
        async function fetchUsers() {
            const icon = refreshBtn.querySelector('.spin-icon');
            if (icon) icon.classList.add('spinning');

            try {
                const res = await fetch(`${API_ADMIN}/users`, {
                    headers: getAuthHeaders()
                });

                if (res.status === 401 || res.status === 403) {
                    showToast('אין לך הרשאות מנהל לצפות בנתונים אלו', 'error');
                    setTimeout(() => window.location.href = 'login.html', 1200);
                    return;
                }

                if (res.ok) {
                    allUsers = await res.json();
                    renderUsersTable(allUsers);
                    fetchStats();
                } else {
                    const errData = await res.json().catch(() => ({}));
                    showToast(errData.message || 'שגיאה בשליפת נתוני משתמשים', 'error');
                }
            } catch (err) {
                showToast('שגיאה בתקשורת עם השרת בעת טעינת משתמשים', 'error');
            } finally {
                if (icon) setTimeout(() => icon.classList.remove('spinning'), 500);
            }
        }

        async function fetchStats() {
            try {
                const res = await fetch(`${API_ADMIN}/stats`, {
                    headers: getAuthHeaders()
                });
                if (res.ok) {
                    const stats = await res.json();
                    const total = stats.totalUsers || allUsers.length;
                    const verified = stats.usersWithEmail !== undefined ? stats.usersWithEmail : allUsers.filter(u => u.email).length;
                    const pending = stats.usersWithoutEmail !== undefined ? stats.usersWithoutEmail : (total - verified);

                    statTotalUsers.textContent = total;
                    statVerifiedUsers.textContent = `${verified} / ${total}`;
                    statPendingUsers.textContent = `${pending} / ${total}`;

                    if (stats.databaseName) {
                        currentDbName = stats.databaseName;
                        const dbSourceTag = document.getElementById('dbSourceTag');
                        if (dbSourceTag) dbSourceTag.textContent = `${stats.databaseServer || 'SQL Server'}: users`;
                        if (dbStatusText) dbStatusText.textContent = `מחובר: ${currentDbName} (${stats.databaseServer || 'SQLEXPRESS'})`;
                    }
                }
            } catch (e) {
                const total = allUsers.length;
                const verified = allUsers.filter(u => u.email).length;
                statTotalUsers.textContent = total;
                statVerifiedUsers.textContent = `${verified} / ${total}`;
                statPendingUsers.textContent = `0 / ${total}`;
            }
        }

        // Render Users Table (ללא onclick מחרוזתי למניעת XSS)
        function renderUsersTable(users) {
            usersCountBadge.textContent = `מציג ${users.length} משתמשים`;

            if (users.length === 0) {
                usersTableBody.innerHTML = `
                    <tr>
                        <td colspan="7" style="text-align: center; padding: 28px; color: var(--text-muted);">
                            לא נמצאו משתמשים התואמים את החיפוש.
                        </td>
                    </tr>`;
                return;
            }

            usersTableBody.innerHTML = users.map(u => {
                const safeName = escapeHtml(u.username);
                const safeEmail = u.email ? escapeHtml(u.email) : '';
                const isVerified = Boolean(u.email && u.email.trim().length > 0);
                const roleBadge = u.isAdmin
                    ? '<span class="status-verified">מנהל</span>'
                    : '<span class="cell-badge">משתמש</span>';

                return `
                <tr>
                    <td class="user-id">#${u.userID}</td>
                    <td class="user-name-bold">${safeName}</td>
                    <td>${safeName}</td>
                    <td>${safeEmail ? `<a href="mailto:${safeEmail}" style="color: #2563eb; text-decoration: none;">${safeEmail}</a>` : `<span class="cell-muted">—</span>`}</td>
                    <td>${roleBadge}</td>
                    <td>
                        ${isVerified 
                            ? `<span class="status-verified">✓ מאומת</span>` 
                            : `<span class="status-pending">ממתין לאימות</span>`}
                    </td>
                    <td>
                        <div class="actions-cell">
                            <button type="button" class="btn-table-icon" data-action="edit" data-id="${u.userID}" title="עריכת משתמש">
                                <svg viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                            </button>
                            <button type="button" class="btn-table-icon btn-table-delete" data-action="delete" data-id="${u.userID}" title="מחיקת משתמש">
                                <svg viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                            </button>
                        </div>
                    </td>
                </tr>
                `;
            }).join('');
        }

        // האזנה בטוחה לכפתורי הטבלה באמצעות addEventListener
        usersTableBody.addEventListener('click', (e) => {
            const btn = e.target.closest('button[data-action]');
            if (!btn) return;
            const userId = parseInt(btn.getAttribute('data-id'), 10);
            const action = btn.getAttribute('data-action');
            if (action === 'edit') openEditModal(userId);
            if (action === 'delete') openDeleteModal(userId);
        });

        // Copy text helper
        function copyText(text) {
            navigator.clipboard.writeText(text).then(() => {
                showToast('הועתק ללוח בהצלחה!');
            }).catch(() => {
                showToast('לא ניתן להעתיק', 'error');
            });
        }

        function escapeHtml(text) {
            if (!text) return '';
            return String(text)
                .replace(/&/g, "&amp;")
                .replace(/</g, "&lt;")
                .replace(/>/g, "&gt;")
                .replace(/"/g, "&quot;")
                .replace(/'/g, "&#039;");
        }

        // Search Filter
        searchInput.addEventListener('input', () => {
            const query = (searchInput.value || '').trim().toLowerCase();
            if (!query) {
                renderUsersTable(allUsers);
                return;
            }
            const filtered = allUsers.filter(u => 
                u.userID.toString().includes(query) ||
                (u.username && u.username.toLowerCase().includes(query)) ||
                (u.email && u.email.toLowerCase().includes(query))
            );
            renderUsersTable(filtered);
        });

        // Add User
        document.getElementById('addUserBtn').onclick = () => {
            document.getElementById('addUserForm').reset();
            openModal('addUserModal');
        };

        document.getElementById('addUserForm').onsubmit = async (e) => {
            e.preventDefault();
            const username = document.getElementById('newUsername').value.trim();
            const email = document.getElementById('newEmail').value.trim();
            const password = document.getElementById('newPassword').value;

            try {
                const res = await fetch(`${API_ADMIN}/users`, {
                    method: 'POST',
                    headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username, email: email || null, password })
                });

                const data = await res.json();
                if (res.ok && data.success) {
                    showToast(data.message || 'המשתמש נוסף בהצלחה!');
                    addActivityLog(`הוספת משתמש חדש: ${username}`);
                    closeModal('addUserModal');
                    fetchUsers();
                } else {
                    showToast(data.message || 'שגיאה בהוספת משתמש', 'error');
                }
            } catch (err) {
                showToast('שגיאה בתקשורת עם השרת', 'error');
            }
        };

        // Edit User
        window.openEditModal = (id) => {
            const user = allUsers.find(u => u.userID === id);
            if (!user) return;

            document.getElementById('editUserId').value = user.userID;
            document.getElementById('editUserIdDisplay').value = `מזהה רשומה: #${user.userID}`;
            document.getElementById('editUsername').value = user.username;
            document.getElementById('editEmail').value = user.email || '';
            document.getElementById('editNewPassword').value = '';
            openModal('editUserModal');
        };

        document.getElementById('editUserForm').onsubmit = async (e) => {
            e.preventDefault();
            const id = document.getElementById('editUserId').value;
            const username = document.getElementById('editUsername').value.trim();
            const email = document.getElementById('editEmail').value.trim();
            const newPassword = document.getElementById('editNewPassword').value;

            try {
                const res = await fetch(`${API_ADMIN}/users/${id}`, {
                    method: 'PUT',
                    headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        username,
                        email: email || null,
                        newPassword: newPassword || null
                    })
                });

                const data = await res.json();
                if (res.ok && data.success) {
                    showToast(data.message || 'המשתמש עודכן בהצלחה!');
                    addActivityLog(`עריכת פרטי משתמש #${id}: ${username}`);
                    closeModal('editUserModal');
                    fetchUsers();
                } else {
                    showToast(data.message || 'שגיאה בעדכון המשתמש', 'error');
                }
            } catch (err) {
                showToast('שגיאה בתקשורת עם השרת', 'error');
            }
        };

        // Delete User (שימוש ב-textContent למניעת XSS)
        window.openDeleteModal = (id) => {
            const user = allUsers.find(u => u.userID === id);
            if (!user) return;
            userToDeleteId = id;
            const msgEl = document.getElementById('deleteConfirmMessage');
            msgEl.textContent = `האם אתה בטוח שברצונך למחוק את המשתמש ${user.username} (מזהה #${id}) ממסד הנתונים?`;
            openModal('deleteUserModal');
        };

        document.getElementById('confirmDeleteBtn').onclick = async () => {
            if (!userToDeleteId) return;

            try {
                const res = await fetch(`${API_ADMIN}/users/${userToDeleteId}`, {
                    method: 'DELETE',
                    headers: getAuthHeaders()
                });

                const data = await res.json();
                if (res.ok && data.success) {
                    showToast(data.message || 'המשתמש נמחק בהצלחה!');
                    addActivityLog(`מחיקת משתמש #${userToDeleteId}`);
                    closeModal('deleteUserModal');
                    fetchUsers();
                } else {
                    showToast(data.message || 'שגיאה במחיקת המשתמש', 'error');
                }
            } catch (err) {
                showToast('שגיאה בתקשורת עם השרת', 'error');
            }
        };

        function sanitizeCsvCell(val) {
            const str = String(val || '');
            const safe = /^[=+\-@]/.test(str) ? "'" + str : str;
            return `"${safe.replace(/"/g, '""')}"`;
        }

        // Export to CSV
        document.getElementById('exportCsvBtn').onclick = () => {
            if (allUsers.length === 0) {
                showToast('אין נתונים לייצוא', 'error');
                return;
            }

            let csvContent = "\uFEFFUserID,Username,Email,Role\n";
            allUsers.forEach(u => {
                const role = u.isAdmin ? 'Admin' : 'User';
                csvContent += `${u.userID},${sanitizeCsvCell(u.username)},${sanitizeCsvCell(u.email)},${role}\n`;
            });

            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.setAttribute("href", url);
            link.setAttribute("download", `rivo_users_${new Date().toISOString().slice(0,10)}.csv`);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            showToast('קובץ CSV הורד בהצלחה!');
        };

        // Refresh Button
        refreshBtn.onclick = () => {
            fetchUsers();
            showToast('נתונים רועננו בהצלחה ממסד הנתונים');
        };

        // Logout
        document.getElementById('adminLogoutBtn').onclick = async () => {
            const token = localStorage.getItem('rivo_token');
            try {
                if (token) {
                    await fetch(`${API_BASE}/logout`, {
                        method: 'POST',
                        headers: getAuthHeaders()
                    });
                }
            } catch (e) {}
            localStorage.removeItem('rivo_token');
            window.location.href = 'login.html';
        };

        // Activity Logs List
        function addActivityLog(text) {
            const now = new Date();
            const time = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}:${String(now.getSeconds()).padStart(2,'0')}`;
            const list = document.getElementById('activityLogsList');
            if (!list) return;

            const li = document.createElement('li');
            li.className = 'log-item';
            li.innerHTML = `
                <span>${escapeHtml(text)}</span>
                <span class="mono" style="color: var(--text-muted); font-size: 0.8rem;">${time}</span>
            `;
            list.insertBefore(li, list.firstChild);
        }

        function clearActivityLogs() {
            const list = document.getElementById('activityLogsList');
            if (list) list.innerHTML = '<li class="log-item" style="color: var(--text-muted); justify-content: center;">יומן הפעולות נוקה.</li>';
            showToast('היומן נוקה');
        }

        // Initialize Activity Logs
        (() => {
            const loggedUser = JSON.parse(localStorage.getItem('rivo_user') || '{}');
            addActivityLog('התחברות מנהל מערכת (' + (loggedUser.username || 'מנהל') + ')');
            addActivityLog('טעינת נתונים חיים ממסד הנתונים SQL Server');
        })();

        // Native WebSocket: בדיקת דופק וסטטוס שרת בזמן אמת (Heartbeat PING/PONG)
        let statusSocket = null;
        let heartbeatTimer = null;
        let reconnectTimer = null;
        let isManualDisconnect = false;

        function updateSocketToggleButton(isConnected) {
            if (!socketToggleBtn) return;
            const span = socketToggleBtn.querySelector('span');
            if (span) {
                span.textContent = isConnected ? 'נתק חיבור סוקט' : 'התחבר מחדש לסוקט';
            }
        }

        function toggleSocketConnection() {
            if (isManualDisconnect || !statusSocket || statusSocket.readyState !== WebSocket.OPEN) {
                isManualDisconnect = false;
                if (reconnectTimer) clearTimeout(reconnectTimer);
                statusRadarDot.className = 'radar-dot online';
                dbStatusText.textContent = 'מתחבר לשרת...';
                initServerStatusSocket();
                fetchStats();
                showToast('מנסה להתחבר מחדש לשרת...', 'success');
            } else {
                isManualDisconnect = true;
                if (heartbeatTimer) clearInterval(heartbeatTimer);
                if (reconnectTimer) clearTimeout(reconnectTimer);
                if (statusSocket) {
                    try { statusSocket.close(1000, 'User manual disconnect'); } catch (e) {}
                }
                statusRadarDot.className = 'radar-dot offline';
                dbStatusText.textContent = 'סוקט מנותק (ידני)';
                updateSocketToggleButton(false);
                showToast('הסוקט נותק בהצלחה', 'error');
            }
        }

        if (socketToggleBtn) {
            socketToggleBtn.addEventListener('click', toggleSocketConnection);
        }

        function initServerStatusSocket() {
            if (isManualDisconnect) return;

            const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
            const host = window.location.host || 'localhost:5001';
            const wsUrl = `${protocol}//${host}/ws/status`;

            try {
                if (statusSocket) {
                    try { statusSocket.close(); } catch (e) {}
                }

                statusSocket = new WebSocket(wsUrl);

                statusSocket.onopen = () => {
                    statusRadarDot.className = 'radar-dot online';
                    dbStatusText.textContent = `מחובר: ${currentDbName} (SQLEXPRESS)`;
                    updateSocketToggleButton(true);

                    if (heartbeatTimer) clearInterval(heartbeatTimer);
                    heartbeatTimer = setInterval(() => {
                        if (!isManualDisconnect && statusSocket && statusSocket.readyState === WebSocket.OPEN) {
                            statusSocket.send('PING');
                        }
                    }, 5000);
                };

                statusSocket.onmessage = (event) => {
                    if (event.data === 'PONG') return;
                    try {
                        const msg = JSON.parse(event.data);
                        if (msg.status === 'online' && !isManualDisconnect) {
                            statusRadarDot.className = 'radar-dot online';
                            dbStatusText.textContent = `מחובר: ${currentDbName} (SQLEXPRESS)`;
                            updateSocketToggleButton(true);
                        }
                    } catch (e) {}
                };

                statusSocket.onclose = () => {
                    if (heartbeatTimer) clearInterval(heartbeatTimer);
                    if (isManualDisconnect) {
                        statusRadarDot.className = 'radar-dot offline';
                        dbStatusText.textContent = 'סוקט מנותק (ידני)';
                        updateSocketToggleButton(false);
                        return;
                    }

                    statusRadarDot.className = 'radar-dot offline';
                    dbStatusText.textContent = 'שרת מנותק (סוקט)';
                    updateSocketToggleButton(false);
                    if (reconnectTimer) clearTimeout(reconnectTimer);
                    reconnectTimer = setTimeout(initServerStatusSocket, 3000);
                };

                statusSocket.onerror = () => {
                    try { statusSocket.close(); } catch (e) {}
                };
            } catch (err) {
                statusRadarDot.className = 'radar-dot offline';
                dbStatusText.textContent = 'שרת אינו זמין';
                updateSocketToggleButton(false);
                if (!isManualDisconnect) {
                    if (reconnectTimer) clearTimeout(reconnectTimer);
                    reconnectTimer = setTimeout(initServerStatusSocket, 5000);
                }
            }
        }

        // Initialize Page
        (async () => {
            initAdminGreeting();
            const isAuthorized = await checkAdminAuth();
            if (isAuthorized) {
                fetchUsers();
                initServerStatusSocket();
            }
        })();
document.getElementById("btnClearLogs")?.addEventListener("click", clearActivityLogs);
document.querySelectorAll("[data-close-modal]").forEach(b => b.addEventListener("click", () => closeModal(b.getAttribute("data-close-modal"))));
