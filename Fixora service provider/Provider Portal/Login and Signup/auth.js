/**
 * Provider Login & Signup Client Logic (Frontend-Only / localStorage)
 */

document.addEventListener('DOMContentLoaded', () => {
    if (window.FixoraStore && window.FixoraStore.getCurrentProvider()) {
        window.location.replace('../Dashboard/dashboard.html');
        return;
    }

    const params = new URLSearchParams(window.location.search);
    const banner = document.getElementById('authBanner');
    if (banner) {
        if (params.get('registered') === '1') {
            banner.textContent = 'Account created successfully! Please log in to open your dashboard.';
            banner.hidden = false;
        } else if (params.get('logged_out') === '1') {
            banner.textContent = 'You have been logged out safely.';
            banner.hidden = false;
        }
    }

    document.querySelectorAll('.toggle-password').forEach((btn) => {
        btn.addEventListener('click', () => {
            const target = document.getElementById(btn.dataset.target);
            if (!target) return;
            const isHidden = target.type === 'password';
            target.type = isHidden ? 'text' : 'password';
            btn.setAttribute('aria-label', isHidden ? 'Hide password' : 'Show password');
        });
    });

    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLoginSubmit);
    }

    const signupForm = document.getElementById('signupForm');
    if (signupForm) {
        signupForm.addEventListener('submit', handleSignupSubmit);
    }
});

function setAuthMessage(el, text, type) {
    if (!el) return;
    el.textContent = text;
    el.className = `auth-message ${type}`;
}

function handleLoginSubmit(e) {
    e.preventDefault();
    const msgEl = document.getElementById('loginMessage');
    const submitBtn = document.getElementById('loginSubmitBtn');

    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    submitBtn.disabled = true;
    setAuthMessage(msgEl, '', '');

    try {
        window.FixoraStore.login(email, password);
        setAuthMessage(msgEl, 'Login successful! Redirecting to dashboard...', 'success');
        setTimeout(() => {
            window.location.href = '../Dashboard/dashboard.html';
        }, 350);
    } catch (err) {
        setAuthMessage(msgEl, err.message, 'error');
        submitBtn.disabled = false;
    }
}

function handleSignupSubmit(e) {
    e.preventDefault();
    const msgEl = document.getElementById('signupMessage');
    const submitBtn = document.getElementById('signupSubmitBtn');

    const payload = {
        full_name: document.getElementById('full_name').value.trim(),
        email: document.getElementById('email').value.trim(),
        phone: document.getElementById('phone').value.trim(),
        service_category: document.getElementById('service_category').value,
        city: document.getElementById('city').value.trim(),
        address: document.getElementById('address').value.trim(),
        password: document.getElementById('password').value,
        confirm_password: document.getElementById('confirm_password').value,
    };

    submitBtn.disabled = true;
    setAuthMessage(msgEl, '', '');

    try {
        window.FixoraStore.signup(payload);
        setAuthMessage(msgEl, 'Provider account created! Redirecting to login...', 'success');
        setTimeout(() => {
            window.location.href = 'login.html?registered=1';
        }, 550);
    } catch (err) {
        setAuthMessage(msgEl, err.message, 'error');
        submitBtn.disabled = false;
    }
}
