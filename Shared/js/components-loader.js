document.addEventListener("DOMContentLoaded", async () => {
    async function loadComponent(file, containerId) {
        const container = document.getElementById(containerId);
        if (!container) return;

        try {
            const response = await fetch(file);

            if (!response.ok) {
                throw new Error(`Could not load ${file} (${response.status})`);
            }

            container.innerHTML = await response.text();
        } catch (error) {
            console.error(error);
        }
    }

    await Promise.all([
        loadComponent("../../Shared/components/navbar.html", "navbar-container"),
        loadComponent("../../Shared/components/footer.html", "footer-container")
    ]);

    if (typeof window.initFixoraNavigation === "function") {
        window.initFixoraNavigation();
    }
});
