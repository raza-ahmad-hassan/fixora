
document.addEventListener("DOMContentLoaded", async () => {
    async function loadComponent(file, containerId) {
        const container = document.getElementById(containerId);

        if (!container) return;

        try {
            const response = await fetch(file);

            if (!response.ok) {
                throw new Error(`Could not load ${file}`);
            }

            container.innerHTML = await response.text();
        } catch (error) {
            console.error(error);
        }
    }

    await Promise.all([
        loadComponent(
            "../../shared/components/navbar.html",
            "navbar-container"
        ),
        loadComponent(
            "../../shared/components/footer.html",
            "footer-container"
        )
    ]);

    // Initialize the mobile navigation after loading navbar
    const menuToggle = document.getElementById("menuToggle");
    const navLinks = document.querySelector(".nav-links");

    if (menuToggle && navLinks) {
        menuToggle.addEventListener("click", () => {
            navLinks.classList.toggle("show");

            const isOpen = navLinks.classList.contains("show");
            menuToggle.textContent = isOpen ? "✕" : "☰";
            menuToggle.setAttribute("aria-expanded", isOpen);
        });
    }

    const currentPath = window.location.pathname;

    document.querySelectorAll(".nav-links a").forEach(link => {
        if (new URL(link.href).pathname === currentPath) {
            link.classList.add("active");
        }
    });
});
