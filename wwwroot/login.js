if (window.location.protocol === 'file:') {
    window.location.href = 'https://localhost:5001/login.html';
}

const login = document.getElementById('loginView');
        const signup = document.getElementById('signupView');
        const reset = document.getElementById('resetView');
        const loginForm = document.getElementById('loginForm');
        const signupForm = document.getElementById('signupForm');
        const resetEmailForm = document.getElementById('resetEmailForm');
        const resetCodeForm = document.getElementById('resetCodeForm');
        const resetPasswordForm = document.getElementById('resetPasswordForm');
        const resetEmailStep = document.getElementById('resetEmailStep');
        const resetCodeStep = document.getElementById('resetCodeStep');
        const resetPasswordStep = document.getElementById('resetPasswordStep');
        const success = document.getElementById('success');
        const resetSuccess = document.getElementById('resetSuccess');
        const privacyDialog = document.getElementById('privacyDialog');
        const accessibilityMenu = document.getElementById('accessibilityMenu');

        function togglePassword() {
            const input = document.getElementById('loginPassword');
            input.type = input.type === 'password' ? 'text' : 'password';
        }

        function check(form) {
            let valid = true;
            form.querySelectorAll('input:not([type="checkbox"])').forEach(input => {
                const same = !['confirm', 'newPasswordConfirm'].includes(input.id) || input.value === document.getElementById(input.id === 'confirm' ? 'password' : 'newPassword').value;
                const ok = input.checkValidity() && same;
                input.classList.toggle('invalid', !ok);
                const group = input.closest('.group');
                if (group) {
                    const errEl = group.querySelector('.error');
                    if (errEl) errEl.classList.toggle('show', !ok);
                }
                valid = valid && ok;
            });
            return valid;
        }

        function clear(...forms) {
            forms.forEach(form => form.querySelectorAll('input').forEach(input => {
                input.classList.remove('invalid');
                input.closest('.group')?.querySelector('.error')?.classList.remove('show');
            }));
            ['loginError', 'loginSuccess', 'signupError', 'success', 'resetEmailError', 'resetCodeError', 'resetPasswordError', 'resetSuccess'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.classList.remove('show');
            });
        }

        function show(view) {
            [login, signup, reset].forEach(item => {
                if (item) item.hidden = item !== view;
            });
        }

        document.getElementById('showSignup').onclick = event => {
            event.preventDefault();
            show(signup);
            clear(loginForm);
        };

        document.getElementById('showReset').onclick = event => {
            event.preventDefault();
            show(reset);
            clear(loginForm);
            resetEmailStep.hidden = false;
            resetCodeStep.hidden = true;
            resetPasswordStep.hidden = true;
            resetSuccess.classList.remove('show');
        };

        document.getElementById('back').onclick = () => {
            show(login);
            clear(signupForm);
            success.classList.remove('show');
        };

        document.getElementById('backFromReset').onclick = () => {
            show(login);
            clear(resetEmailForm, resetCodeForm, resetPasswordForm);
            resetSuccess.classList.remove('show');
        };

        document.getElementById('privacyLink').onclick = event => {
            event.preventDefault();
            privacyDialog.showModal();
        };

        document.querySelector('.close-dialog').onclick = () => privacyDialog.close();

        document.getElementById('accessibilityButton').onclick = () => {
            accessibilityMenu.classList.toggle('open');
        };

        accessibilityMenu.onclick = event => {
            const action = event.target.dataset.action;
            if (!action) return;
            if (action === 'text-large') document.documentElement.style.fontSize = '18px';
            if (action === 'text-small') document.documentElement.style.fontSize = '14px';
            if (action === 'bright') document.querySelector('.page').style.filter = 'brightness(1.15)';
            if (action === 'dim') document.querySelector('.page').style.filter = 'brightness(.85)';
            if (action === 'reset') {
                document.documentElement.style.fontSize = '';
                document.querySelector('.page').style.filter = '';
            }
        };

        const API_BASE = (window.location.origin && window.location.origin !== 'null' && !window.location.origin.startsWith('file')) 
            ? `${window.location.origin}/api` 
            : 'https://localhost:5001/api';

        // התחברות (Login)
        loginForm.onsubmit = async event => {
            event.preventDefault();
            if (!check(loginForm)) return;

            const username = document.getElementById('loginUsername').value.trim();
            const password = document.getElementById('loginPassword').value;
            const loginError = document.getElementById('loginError');
            const loginSuccess = document.getElementById('loginSuccess');
            const submitBtn = loginForm.querySelector('button.primary');

            loginError.classList.remove('show');
            loginSuccess.classList.remove('show');
            submitBtn.disabled = true;
            submitBtn.textContent = 'מתחבר...';

            try {
                const response = await fetch(`${API_BASE}/login`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username, password })
                });

                const data = await response.json();
                if (response.ok && data.success) {
                    if (data.token) localStorage.setItem('rivo_token', data.token);
                    if (data.user) localStorage.setItem('rivo_user', JSON.stringify(data.user));

                    // אם המשתמש הוא מנהל מערכת (Admin) - כניסה ישירה ללוח הבקרה של האדמין!
                    if (data.user && data.user.isAdmin) {
                        loginSuccess.textContent = 'שלום ' + (data.user.username || 'מנהל') + '! התחברת כמנהל מערכת, מועבר ללוח הבקרה (Admin)...';
                        loginSuccess.classList.add('show');
                        setTimeout(() => {
                            window.location.href = 'admin.html';
                        }, 500);
                        return;
                    }

                    // אם זה לקוח רגיל - כניסה ישירה לאפליקציית Rivo של הלקוח!
                    loginSuccess.textContent = 'שלום ' + (data.user?.username || 'לקוח יקר') + '! התחברת בהצלחה, מועבר לאפליקציית Rivo...';
                    loginSuccess.classList.add('show');
                    setTimeout(() => {
                        window.location.href = 'index.html';
                    }, 500);
                    return;
                } else {
                    loginError.textContent = data.message || 'שם משתמש/אימייל או סיסמה שגויים';
                    loginError.classList.add('show');
                }
            } catch (err) {
                // בדיקת הרשאות נכשלה או שהשרת אינו זמין - Fail Closed: חסימת גישה מוחלטת
                loginError.textContent = 'שגיאת תקשורת: השרת אינו זמין כעת. אנא ודא שהשרת פועל ונסה שנית.';
                loginError.classList.add('show');
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = 'התחברות ל-Rivo';
            }
        };

        // הרשמה (Signup)
        signupForm.onsubmit = async event => {
            event.preventDefault();
            if (!check(signupForm)) return;

            const firstName = document.getElementById('signupFirstName')?.value.trim() || '';
            const lastName = document.getElementById('signupLastName')?.value.trim() || '';
            const phone = document.getElementById('signupPhone')?.value.trim() || '';
            const email = document.getElementById('signupEmail')?.value.trim() || '';
            const password = document.getElementById('password')?.value || '';
            const termsAgree = document.getElementById('termsAgree');

            const signupError = document.getElementById('signupError');
            const signupSuccess = document.getElementById('success');
            const submitBtn = signupForm.querySelector('button.primary');

            if (termsAgree && !termsAgree.checked) {
                signupError.textContent = 'יש לאשר את תנאי השימוש כדי להמשיך';
                signupError.classList.add('show');
                return;
            }

            signupError.classList.remove('show');
            signupSuccess.classList.remove('show');
            submitBtn.disabled = true;
            submitBtn.textContent = 'יוצר חשבון...';

            const fullName = `${firstName} ${lastName}`.trim() || email.split('@')[0];

            try {
                const response = await fetch(`${API_BASE}/signup`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username: fullName, email, password, phone })
                });

                const data = await response.json();
                if (response.ok && data.success) {
                    if (data.token) localStorage.setItem('rivo_token', data.token);
                    const userObj = data.user || {
                        username: fullName,
                        email: email,
                        phone: phone,
                        isAdmin: false
                    };
                    localStorage.setItem('rivo_user', JSON.stringify(userObj));

                    signupSuccess.textContent = 'החשבון נוצר בהצלחה! מועבר לאפליקציית Rivo...';
                    signupSuccess.classList.add('show');
                    setTimeout(() => {
                        window.location.href = 'index.html';
                    }, 600);
                } else {
                    signupError.textContent = data.message || 'שגיאה ביצירת החשבון';
                    signupError.classList.add('show');
                }
            } catch (err) {
                signupError.textContent = 'שגיאת תקשורת: השרת אינו זמין כעת. אנא ודא שהשרת פועל ונסה שנית.';
                signupError.classList.add('show');
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = 'יצירת חשבון';
            }
        };

        let currentResetEmailOrUsername = '';

        // שליחת קוד אימות לאימייל
        resetEmailForm.onsubmit = async event => {
            event.preventDefault();
            if (!check(resetEmailForm)) return;

            const input = document.getElementById('resetEmailInput');
            const resetEmailError = document.getElementById('resetEmailError');
            const submitBtn = resetEmailForm.querySelector('button.primary');

            resetEmailError.classList.remove('show');
            currentResetEmailOrUsername = input.value.trim();
            submitBtn.disabled = true;
            submitBtn.textContent = 'שולח קוד אימות למייל...';

            try {
                const response = await fetch(`${API_BASE}/forgot-password`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ emailOrUsername: currentResetEmailOrUsername })
                });

                const data = await response.json();
                if (response.ok && data.success) {
                    const notice = document.getElementById('codeSentNotice');
                    if (notice) notice.textContent = data.message || 'קוד האימות נשלח לכתובת האימייל שלכם.';
                    resetEmailStep.hidden = true;
                    resetCodeStep.hidden = false;
                } else {
                    resetEmailError.textContent = data.message || 'שגיאה בשליחת קוד אימות';
                    resetEmailError.classList.add('show');
                }
            } catch (err) {
                resetEmailError.textContent = 'שגיאה בתקשורת עם השרת. ודא שהשרת רץ בפורט 5001.';
                resetEmailError.classList.add('show');
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = 'שליחת קוד אימות';
            }
        };

        document.getElementById('backToResetEmail').onclick = () => {
            resetCodeStep.hidden = true;
            resetEmailStep.hidden = false;
            clear(resetCodeForm);
        };

        // אימות קוד בן 6 ספרות
        resetCodeForm.onsubmit = async event => {
            event.preventDefault();
            if (!check(resetCodeForm)) return;

            const codeInput = document.getElementById('codeInput');
            const resetCodeError = document.getElementById('resetCodeError');
            const submitBtn = resetCodeForm.querySelector('button.primary');

            resetCodeError.classList.remove('show');
            submitBtn.disabled = true;
            submitBtn.textContent = 'מאמת קוד...';

            try {
                const response = await fetch(`${API_BASE}/verify-reset-code`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        emailOrUsername: currentResetEmailOrUsername,
                        code: codeInput.value.trim()
                    })
                });

                const data = await response.json();
                if (response.ok && data.success) {
                    resetCodeStep.hidden = true;
                    resetPasswordStep.hidden = false;
                } else {
                    resetCodeError.textContent = data.message || 'הקוד שהוזן שגוי או שפג תוקפו';
                    resetCodeError.classList.add('show');
                }
            } catch (err) {
                resetCodeError.textContent = 'שגיאה בתקשורת עם השרת.';
                resetCodeError.classList.add('show');
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = 'אימות קוד';
            }
        };

        document.getElementById('backToResetCode').onclick = () => {
            resetPasswordStep.hidden = true;
            resetCodeStep.hidden = false;
            clear(resetPasswordForm);
            resetSuccess.classList.remove('show');
        };

        // שמירת סיסמה חדשה
        resetPasswordForm.onsubmit = async event => {
            event.preventDefault();
            if (!check(resetPasswordForm)) return;

            const newPassword = document.getElementById('newPassword').value;
            const codeInput = document.getElementById('codeInput');
            const resetPasswordError = document.getElementById('resetPasswordError');
            const submitBtn = resetPasswordForm.querySelector('button.primary');

            resetPasswordError.classList.remove('show');
            resetSuccess.classList.remove('show');
            submitBtn.disabled = true;
            submitBtn.textContent = 'שומר סיסמה חדשה...';

            try {
                const response = await fetch(`${API_BASE}/reset-password`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        emailOrUsername: currentResetEmailOrUsername,
                        code: codeInput.value.trim(),
                        newPassword: newPassword
                    })
                });

                const data = await response.json();
                if (response.ok && data.success) {
                    resetSuccess.textContent = data.message || 'הסיסמה אופסה בהצלחה. ניתן להתחבר עם הסיסמה החדשה';
                    resetSuccess.classList.add('show');
                    setTimeout(() => {
                        show(login);
                        document.getElementById('loginUsername').value = currentResetEmailOrUsername;
                        clear(resetEmailForm, resetCodeForm, resetPasswordForm);
                    }, 2200);
                } else {
                    resetPasswordError.textContent = data.message || 'שגיאה בעדכון הסיסמה';
                    resetPasswordError.classList.add('show');
                }
            } catch (err) {
                resetPasswordError.textContent = 'שגיאה בתקשורת עם השרת.';
                resetPasswordError.classList.add('show');
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = 'שמירת סיסמה חדשה';
            }
        };

        document.querySelectorAll('form input').forEach(input => input.oninput = () => {
            if (input.classList.contains('invalid')) check(input.form);
        });

        const termsLink = document.getElementById('termsLink');
        if (termsLink) {
            termsLink.onclick = (e) => {
                e.preventDefault();
                alert('תנאי השימוש באפליקציית RIVO:\n1. כל פעולות התשלום, העברות הכספים והבנקים הן פעולות סימולציה והדגמה בלבד.\n2. אין לבצע עסקאות אמיתיות או להזין מספרי כרטיס אשראי אמיתיים.\n3. המערכת נועדה להדגמת אב-טיפוס של אפליקציית פינטק מודרנית.');
            };
        }

        window.addEventListener('load', () => {
            // בדיקה אם המשתמש כבר מחובר (אלא אם הגיע מפעולת התנתקות מפורשת)
            const urlParams = new URLSearchParams(window.location.search);
            if (urlParams.get('logout') === 'true') {
                localStorage.removeItem('rivo_token');
                localStorage.removeItem('rivo_user');
            } else if (localStorage.getItem('rivo_token')) {
                // המשתמש כבר מחובר: אם הוא מנהל מערכת נפנה ל-admin.html, אם לקוח נפנה לאפליקציה index.html
                try {
                    const u = JSON.parse(localStorage.getItem('rivo_user') || '{}');
                    if (u.isAdmin) {
                        window.location.href = 'admin.html';
                    } else {
                        window.location.href = 'index.html';
                    }
                } catch (e) {
                    window.location.href = 'index.html';
                }
            }
        });
document.getElementById("togglePwdBtn")?.addEventListener("click", togglePassword);
