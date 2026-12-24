// SERVICES SEARCH AND FILTER
document.addEventListener("DOMContentLoaded", () => {
    const searchInput = document.getElementById("serviceSearch");
    const searchForm = document.getElementById("serviceSearchForm");
    const serviceCards = document.querySelectorAll(".service-card");
    const filterButtons = document.querySelectorAll(".filter-btn");
    const noServices = document.getElementById("noServices");
    const resultsCount = document.getElementById("resultsCount");
    const clearFiltersBtn = document.getElementById("clearFiltersBtn");

    let activeFilter = "all";

    function filterServices() {
        const searchValue = (searchInput ? searchInput.value : "").trim().toLowerCase();
        let visibleCount = 0;

        serviceCards.forEach(card => {
            const name = (card.dataset.name || "").toLowerCase();
            const title = (card.querySelector("h3")?.textContent || "").toLowerCase();
            const description = (card.querySelector("p")?.textContent || "").toLowerCase();
            const category = (card.dataset.category || "").toLowerCase();

            const matchesSearch =
                !searchValue ||
                name.includes(searchValue) ||
                title.includes(searchValue) ||
                description.includes(searchValue) ||
                category.includes(searchValue);

            const matchesFilter =
                activeFilter === "all" || category === activeFilter;

            if (matchesSearch && matchesFilter) {
                card.style.display = "";
                visibleCount++;
            } else {
                card.style.display = "none";
            }
        });

        if (noServices) {
            noServices.hidden = visibleCount !== 0;
        }

        if (resultsCount) {
            resultsCount.textContent = `${visibleCount} ${visibleCount === 1 ? "service" : "services"} available`;
        }
    }

    // Search events
    if (searchInput) {
        searchInput.addEventListener("input", filterServices);
    }

    if (searchForm) {
        searchForm.addEventListener("submit", event => {
            event.preventDefault();
            filterServices();
        });
    }

    // Category filter buttons
    filterButtons.forEach(button => {
        button.addEventListener("click", function () {
            filterButtons.forEach(btn => btn.classList.remove("active"));
            this.classList.add("active");
            activeFilter = (this.dataset.filter || "all").toLowerCase();
            filterServices();
        });
    });

    // Clear filters
    if (clearFiltersBtn) {
        clearFiltersBtn.addEventListener("click", () => {
            if (searchInput) searchInput.value = "";
            activeFilter = "all";
            filterButtons.forEach(btn => {
                btn.classList.toggle("active", btn.dataset.filter === "all");
            });
            filterServices();
        });
    }

    // Select service -> Provider Details page
    document.querySelectorAll(".service-select").forEach(button => {
        button.addEventListener("click", function () {
            const selectedService = this.dataset.service;
            localStorage.setItem("fixoraSelectedService", selectedService);
            window.location.href =
                `../Provider%20Details/provider-details.html?service=${encodeURIComponent(selectedService)}`;
        });
    });

    // URL query support (?q= and ?category=)
    const urlParams = new URLSearchParams(window.location.search);
    const homeSearch = urlParams.get("q");
    const urlCategory = urlParams.get("category");

    if (urlCategory) {
        const lowerCat = urlCategory.trim().toLowerCase();
        const matchingTab = Array.from(filterButtons).find(
            btn => (btn.dataset.filter || "").toLowerCase() === lowerCat
        );

        if (matchingTab) {
            filterButtons.forEach(btn => btn.classList.remove("active"));
            matchingTab.classList.add("active");
            activeFilter = lowerCat;
        } else if (searchInput) {
            searchInput.value = urlCategory;
        }
    }

    if (homeSearch && searchInput) {
        searchInput.value = homeSearch;
    }

    filterServices();
});
