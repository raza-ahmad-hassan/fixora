// AUTH PAGES (Login & Signup)
// NOTE: Uses client-side localStorage for demo mode until a backend API (/api/auth/*) is running.

document.addEventListener("DOMContentLoaded", () => {
    const USERS_KEY = "fixoraAccounts";

    function getAccounts() {
        try {
            const raw = localStorage.getItem(USERS_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) return parsed;
            }
        } catch (error) {
            console.error("Failed to read accounts:", error);
        }
        return [];
    }

    function saveAccounts(accounts) {
        localStorage.setItem(USERS_KEY, JSON.stringify(accounts));
    }

    function setMessage(el, text, type) {
        if (!el) return;
        el.textContent = text;
        el.className = `auth-message ${type}`;
    }

    function storeSession(user, remember) {
        const publicUser = {
            id: user.id,
            name: user.name,
            email: user.email,
            phone: user.phone || ""
        };
        const token = `fixora-demo-${Date.now()}`;

        localStorage.removeItem("fixoraUser");
        localStorage.removeItem("fixoraToken");
        sessionStorage.removeItem("fixoraUser");
        sessionStorage.removeItem("fixoraToken");

        const storage = remember ? localStorage : sessionStorage;
        storage.setItem("fixoraUser", JSON.stringify(publicUser));
        storage.setItem("fixoraToken", token);

        // Keep profile synced with latest user info if no profile exists yet
        if (!localStorage.getItem("fixoraProfile")) {
            localStorage.setItem("fixoraProfile", JSON.stringify({
                name: publicUser.name,
                email: publicUser.email,
                phone: publicUser.phone,
                city: "",
                address: ""
            }));
        }
    }

    // Password show/hide toggles
    document.querySelectorAll(".toggle-password").forEach(btn => {
        btn.addEventListener("click", () => {
            const target = document.getElementById(btn.dataset.target);
            if (!target) return;
            const isHidden = target.type === "password";
            target.type = isHidden ? "text" : "password";
            btn.textContent = isHidden ? "🙈" : "👁";
            btn.setAttribute("aria-label", isHidden ? "Hide password" : "Show password");
        });
    });

    // LOGIN FORM
    const loginForm = document.getElementById("loginForm");
    if (loginForm) {
        loginForm.addEventListener("submit", event => {
            event.preventDefault();

            const email = document.getElementById("email").value.trim().toLowerCase();
            const password = document.getElementById("password").value;
            const remember = document.getElementById("remember").checked;
            const message = document.getElementById("loginMessage");

            if (!email || !password) {
                setMessage(message, "Please enter your email and password.", "error");
                return;
            }

            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                setMessage(message, "Please enter a valid email address.", "error");
                return;
            }

            setMessage(message, "Checking credentials...", "info");

            const accounts = getAccounts();
            const user = accounts.find(acc => acc.email.toLowerCase() === email);

            if (!user) {
                setMessage(message, "No account found with this email. Please sign up first.", "error");
                return;
            }

            if (user.password !== password) {
                setMessage(message, "Incorrect password. Please try again.", "error");
                return;
            }

            storeSession(user, remember);
            setMessage(message, `Welcome back, ${user.name}! Redirecting...`, "success");

            setTimeout(() => {
                window.location.href = "../home/index.html";
            }, 900);
        });
    }

    // SIGNUP FORM
    const signupForm = document.getElementById("signupForm");
    if (signupForm) {
        signupForm.addEventListener("submit", event => {
            event.preventDefault();

            const name = document.getElementById("fullName").value.trim();
            const email = document.getElementById("signupEmail").value.trim().toLowerCase();
            const phone = document.getElementById("phone").value.trim();
            const password = document.getElementById("signupPassword").value;
            const confirmPassword = document.getElementById("confirmPassword").value;
            const terms = document.getElementById("terms").checked;
            const message = document.getElementById("signupMessage");

            if (!name || !email || !phone || !password || !confirmPassword) {
                setMessage(message, "Please fill in all fields.", "error");
                return;
            }

            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                setMessage(message, "Please enter a valid email address.", "error");
                return;
            }

            if (phone.replace(/\D/g, "").length < 10) {
                setMessage(message, "Please enter a valid phone number (at least 10 digits).", "error");
                return;
            }

            if (password.length < 8) {
                setMessage(message, "Password must be at least 8 characters long.", "error");
                return;
            }

            if (password !== confirmPassword) {
                setMessage(message, "Passwords do not match.", "error");
                return;
            }

            if (!terms) {
                setMessage(message, "Please accept the Terms and Conditions.", "error");
                return;
            }

            const accounts = getAccounts();
            if (accounts.some(acc => acc.email.toLowerCase() === email)) {
                setMessage(message, "An account with this email already exists. Please login.", "error");
                return;
            }

            const newUser = {
                id: `USR-${Date.now()}`,
                name,
                email,
                phone,
                password
            };

            accounts.push(newUser);
            saveAccounts(accounts);
            storeSession(newUser, true);

            setMessage(message, "Account created successfully! Redirecting...", "success");

            setTimeout(() => {
                window.location.href = "../home/index.html";
            }, 1000);
        });
    }

    // FORGOT PASSWORD
    const forgotPassword = document.getElementById("forgotPassword");
    if (forgotPassword) {
        forgotPassword.addEventListener("click", event => {
            event.preventDefault();
            const message = document.getElementById("loginMessage");
            setMessage(
                message,
                "Please contact Fixora support (support@fixora.pk) to reset your password.",
                "info"
            );
        });
    }
});
