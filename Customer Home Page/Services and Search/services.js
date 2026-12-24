
// SERVICES SEARCH AND FILTER

const searchInput = document.getElementById("serviceSearch");
const searchForm = document.getElementById("serviceSearchForm");
const serviceCards = document.querySelectorAll(".service-card");
const filterButtons = document.querySelectorAll(".filter-btn");
const noServices = document.getElementById("noServices");

let activeFilter = "all";

function filterServices() {
    const searchValue = searchInput.value.trim().toLowerCase();
    let visibleCount = 0;

    serviceCards.forEach(card => {
        const name = card.dataset.name.toLowerCase();
        const title = card.querySelector("h3").textContent.toLowerCase();
        const category = card.dataset.category;

        const matchesSearch =
            name.includes(searchValue) ||
            title.includes(searchValue);

        const matchesFilter =
            activeFilter === "all" || category === activeFilter;

        if (matchesSearch && matchesFilter) {
            card.style.display = "block";
            visibleCount++;
        } else {
            card.style.display = "none";
        }
    });

    noServices.hidden = visibleCount !== 0;
}

// SEARCH
if (searchInput) {
    searchInput.addEventListener("input", filterServices);
}

if (searchForm) {
    searchForm.addEventListener("submit", function(event) {
        event.preventDefault();
        filterServices();
    });
}

// CATEGORY FILTERS
filterButtons.forEach(button => {
    button.addEventListener("click", function() {
        filterButtons.forEach(btn => btn.classList.remove("active"));

        this.classList.add("active");
        activeFilter = this.dataset.filter;

        filterServices();
    });
});

// SELECT SERVICE
document.querySelectorAll(".service-select").forEach(button => {
    button.addEventListener("click", function() {
        const selectedService = this.dataset.service;

        localStorage.setItem("fixoraSelectedService", selectedService);

        window.location.href =
            `../provider-details/provider-details.html?service=${encodeURIComponent(selectedService)}`;
    });
});

// HOME PAGE SEARCH SUPPORT
const urlParams = new URLSearchParams(window.location.search);
const homeSearch = urlParams.get("q");

if (homeSearch && searchInput) {
    searchInput.value = homeSearch;
    filterServices();
}
