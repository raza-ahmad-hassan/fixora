/**
 * Fixora Admin Login Logic (Frontend Demo Authentication)
 * Note: Demo-only client-side authentication. Replace with backend API auth in production.
 */

(function () {
    const ADMIN_SESSION_KEY = 'fixora_admin_session';
    const ADMIN_REMEMBER_KEY = 'fixora_admin_remember_email';

    // Demo Admin Account (kept strictly separate from Provider & Customer accounts)
    const DEMO_ADMIN = {
        id: 'admin-1',
        name: 'Mudassir Amin',
        role: 'Super Admin',
        email: 'admin@fixora.pk',
        password: 'admin123',
    };

    function getAdminSession() {
        try {
            const raw = localStorage.getItem(ADMIN_SESSION_KEY) || sessionStorage.getItem(ADMIN_SESSION_KEY);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            return parsed && parsed.email ? parsed : null;
        } catch {
            return null;
        }
    }

    document.addEventListener('DOMContentLoaded', () => {
        if (getAdminSession()) {
            window.location.replace('../Admin%20Dashboard/admin-dashboard.html');
            return;
        }

        const params = new URLSearchParams(window.location.search);
        const banner = document.getElementById('authBanner');
        if (banner) {
            if (params.get('logged_out') === '1') {
                banner.textContent = 'You have been logged out of the Admin Portal safely.';
                banner.className = 'auth-banner success';
                banner.hidden = false;
            } else if (params.get('auth_required') === '1') {
                banner.textContent = 'Please log in as an administrator to access the Admin Portal.';
                banner.className = 'auth-banner warning';
                banner.hidden = false;
            }
        }

        const emailInput = document.getElementById('email');
        const passwordInput = document.getElementById('password');
        const rememberCheckbox = document.getElementById('rememberMe');

        const rememberedEmail = localStorage.getItem(ADMIN_REMEMBER_KEY);
        if (rememberedEmail && emailInput && rememberCheckbox) {
            emailInput.value = rememberedEmail;
            rememberCheckbox.checked = true;
        }

        document.querySelectorAll('.toggle-password').forEach((btn) => {
            btn.addEventListener('click', () => {
                const target = document.getElementById(btn.dataset.target);
                if (!target) return;
                const isHidden = target.type === 'password';
                target.type = isHidden ? 'text' : 'password';
                btn.textContent = isHidden ? '🙈' : '👁';
                btn.setAttribute('aria-label', isHidden ? 'Hide password' : 'Show password');
            });
        });

        emailInput.addEventListener('input', () => clearFieldError('email', 'emailError'));
        passwordInput.addEventListener('input', () => clearFieldError('password', 'passwordError'));

        const form = document.getElementById('adminLoginForm');
        form.addEventListener('submit', handleAdminLogin);
    });

    function clearFieldError(inputId, errorId) {
        const input = document.getElementById(inputId);
        const error = document.getElementById(errorId);
        if (input) input.classList.remove('input-error');
        if (error) error.textContent = '';
    }

    function setFieldError(inputId, errorId, message) {
        const input = document.getElementById(inputId);
        const error = document.getElementById(errorId);
        if (input) input.classList.add('input-error');
        if (error) error.textContent = message;
    }

    function setFormMessage(text, type) {
        const el = document.getElementById('loginMessage');
        if (!el) return;
        el.textContent = text;
        el.className = `auth-message ${type}`;
    }

    function handleAdminLogin(e) {
        e.preventDefault();

        const emailInput = document.getElementById('email');
        const passwordInput = document.getElementById('password');
        const rememberCheckbox = document.getElementById('rememberMe');
        const submitBtn = document.getElementById('loginSubmitBtn');

        clearFieldError('email', 'emailError');
        clearFieldError('password', 'passwordError');
        setFormMessage('', '');

        const email = emailInput.value.trim().toLowerCase();
        const password = passwordInput.value;
        let hasError = false;

        if (!email) {
            setFieldError('email', 'emailError', 'Email address is required.');
            hasError = true;
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            setFieldError('email', 'emailError', 'Please enter a valid email address.');
            hasError = true;
        }

        if (!password) {
            setFieldError('password', 'passwordError', 'Password is required.');
            hasError = true;
        }

        if (hasError) {
            setFormMessage('Please fix the highlighted fields above.', 'error');
            return;
        }

        if (email !== DEMO_ADMIN.email || password !== DEMO_ADMIN.password) {
            setFormMessage('Invalid admin email or password.', 'error');
            return;
        }

        submitBtn.disabled = true;

        const sessionPayload = JSON.stringify({
            admin_id: DEMO_ADMIN.id,
            name: DEMO_ADMIN.name,
            role: DEMO_ADMIN.role,
            email: DEMO_ADMIN.email,
            logged_in_at: new Date().toISOString(),
        });

        if (rememberCheckbox.checked) {
            localStorage.setItem(ADMIN_SESSION_KEY, sessionPayload);
            sessionStorage.removeItem(ADMIN_SESSION_KEY);
            localStorage.setItem(ADMIN_REMEMBER_KEY, email);
        } else {
            sessionStorage.setItem(ADMIN_SESSION_KEY, sessionPayload);
            localStorage.removeItem(ADMIN_SESSION_KEY);
            localStorage.removeItem(ADMIN_REMEMBER_KEY);
        }

        setFormMessage('Login successful! Redirecting to Admin Dashboard...', 'success');
        setTimeout(() => {
            window.location.href = '../Admin%20Dashboard/admin-dashboard.html';
        }, 350);
    }
})();
