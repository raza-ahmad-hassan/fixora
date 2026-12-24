window.fixoraEscapeHtml = function (value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
};

window.fixoraGetCurrentUser = function () {
    try {
        const fromLocal = localStorage.getItem("fixoraUser");
        if (fromLocal) return JSON.parse(fromLocal);
        const fromSession = sessionStorage.getItem("fixoraUser");
        if (fromSession) return JSON.parse(fromSession);
    } catch (error) {
        console.error("Failed to read current user:", error);
    }
    return null;
};

window.fixoraLogout = function () {
    localStorage.removeItem("fixoraUser");
    localStorage.removeItem("fixoraToken");
    sessionStorage.removeItem("fixoraUser");
    sessionStorage.removeItem("fixoraToken");
    window.location.href = "../home/index.html";
};

window.initFixoraNavigation = function () {
    const menuToggle = document.getElementById("menuToggle");
    const navLinks = document.querySelector(".nav-links");
    const navActions = document.getElementById("navActions");

    if (menuToggle && navLinks && !menuToggle.dataset.bound) {
        menuToggle.dataset.bound = "true";
        menuToggle.addEventListener("click", () => {
            navLinks.classList.toggle("show");
            if (navActions) navActions.classList.toggle("show");

            const isOpen = navLinks.classList.contains("show");
            menuToggle.textContent = isOpen ? "✕" : "☰";
            menuToggle.setAttribute("aria-expanded", String(isOpen));
        });
    }

    // Highlight the current navigation page (handles spaces/%20)
    const currentPath = decodeURIComponent(window.location.pathname).toLowerCase();

    document.querySelectorAll(".nav-links a").forEach(link => {
        const linkPath = decodeURIComponent(new URL(link.href, window.location.href).pathname).toLowerCase();
        link.classList.toggle("active", linkPath === currentPath);
    });

    // Update navbar auth actions when user is logged in
    if (navActions && !navActions.dataset.authSynced) {
        navActions.dataset.authSynced = "true";
        const currentUser = window.fixoraGetCurrentUser();

        if (currentUser && currentUser.name) {
            const firstName = window.fixoraEscapeHtml(currentUser.name.trim().split(/\s+/)[0]);
            navActions.innerHTML = `
                <a href="../Profile%20and%20Reviews/profile.html" class="nav-user-link">
                    👤 ${firstName}
                </a>
                <button type="button" class="nav-logout-btn" id="navLogoutBtn">Logout</button>
            `;

            const logoutBtn = document.getElementById("navLogoutBtn");
            if (logoutBtn) {
                logoutBtn.addEventListener("click", () => {
                    window.fixoraLogout();
                });
            }
        }
    }
};

document.addEventListener("DOMContentLoaded", () => {
    window.initFixoraNavigation();
});
