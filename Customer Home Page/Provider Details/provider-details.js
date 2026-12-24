
// PROVIDER DETAILS PAGE

const params = new URLSearchParams(window.location.search);
const selectedService = params.get("service");

const providerService = document.getElementById("providerService");

if (selectedService && providerService) {
    providerService.textContent = `Professional ${selectedService}`;
}

// BOOK PROVIDER
const bookButton = document.getElementById("bookProvider");

if (bookButton) {
    bookButton.addEventListener("click", function () {
        const service = selectedService || "Plumbing";

        localStorage.setItem("fixoraSelectedService", service);

        window.location.href =
            `../booking/booking.html?service=${encodeURIComponent(service)}`;
    });
}

// CONTACT PROVIDER
const contactButton = document.getElementById("contactProvider");

if (contactButton) {
    contactButton.addEventListener("click", function () {
        alert("Provider contact details will be available after backend integration.");
    });
}
