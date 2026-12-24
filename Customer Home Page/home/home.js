
document.addEventListener("DOMContentLoaded", () => {
    const searchForm = document.getElementById("heroSearch");
    const searchInput = document.getElementById("serviceSearch");

    if (searchForm && searchInput) {
        searchForm.addEventListener("submit", (event) => {
            event.preventDefault();

            const query = searchInput.value.trim();

            if (!query) {
                searchInput.focus();
                searchInput.placeholder = "Please enter a service name";
                return;
            }

            window.location.href =
                `../services/services.html?q=${encodeURIComponent(query)}`;
        });
    }
});
