// PROVIDER DETAILS PAGE
document.addEventListener("DOMContentLoaded", () => {
    const params = new URLSearchParams(window.location.search);
    const requestedService = params.get("service") || localStorage.getItem("fixoraSelectedService") || "Plumbing";
    const serviceData = window.fixoraFindService(requestedService);
    const provider = serviceData.provider;

    const escapeHtml = window.fixoraEscapeHtml || (s => String(s));

    // Populate provider profile card
    const avatarEl = document.getElementById("providerAvatar");
    const nameEl = document.getElementById("providerName");
    const serviceEl = document.getElementById("providerService");
    const ratingEl = document.getElementById("providerRating");
    const reviewCountEl = document.getElementById("providerReviewCount");
    const locationEl = document.getElementById("providerLocation");
    const aboutEl = document.getElementById("providerAbout");
    const expEl = document.getElementById("providerExperience");
    const jobsEl = document.getElementById("providerJobs");
    const ratingStatEl = document.getElementById("providerRatingStat");
    const serviceListEl = document.getElementById("providerServiceList");
    const rateNoteEl = document.getElementById("providerRateNote");
    const reviewsListEl = document.getElementById("providerReviewsList");

    if (avatarEl) avatarEl.textContent = provider.avatar;
    if (nameEl) nameEl.textContent = provider.name;
    if (serviceEl) serviceEl.textContent = `${provider.title} • ${serviceData.name}`;
    if (ratingEl) ratingEl.textContent = `⭐ ${provider.rating.toFixed(1)}`;
    if (locationEl) locationEl.textContent = `📍 ${provider.location}`;
    if (aboutEl) aboutEl.textContent = provider.about;
    if (expEl) expEl.textContent = provider.experience;
    if (jobsEl) jobsEl.textContent = provider.completedJobs;
    if (ratingStatEl) ratingStatEl.textContent = provider.rating.toFixed(1);

    if (serviceListEl) {
        serviceListEl.innerHTML = provider.servicesOffered
            .map(item => `<span>✓ ${escapeHtml(item)}</span>`)
            .join("");
    }

    if (rateNoteEl) {
        rateNoteEl.innerHTML = `Starting from <strong>Rs. ${serviceData.basePrice.toLocaleString()}</strong> + Rs. ${serviceData.visitFee.toLocaleString()} visit fee`;
    }

    // Merge built-in provider reviews with any user-submitted reviews from Profile page
    const userReviews = (typeof window.fixoraGetReviews === "function" ? window.fixoraGetReviews() : [])
        .filter(r => r.provider === provider.name || r.service === serviceData.name)
        .map(r => ({
            author: (window.fixoraGetCurrentUser && window.fixoraGetCurrentUser()?.name) || "Fixora Customer",
            rating: r.rating,
            text: r.text,
            date: r.date
        }));

    const existingTexts = new Set(provider.reviews.map(r => r.text));
    const combinedReviews = [
        ...userReviews.filter(r => !existingTexts.has(r.text)),
        ...provider.reviews
    ];

    if (reviewCountEl) {
        reviewCountEl.textContent = ` (${provider.reviewCount + userReviews.filter(r => !existingTexts.has(r.text)).length} Reviews)`;
    }

    if (reviewsListEl) {
        reviewsListEl.innerHTML = combinedReviews
            .map(review => `
                <div class="review-item">
                    <div class="review-top">
                        <strong>${escapeHtml(review.author)}</strong>
                        <span>${window.fixoraRenderStars(review.rating)}</span>
                    </div>
                    <p>${escapeHtml(review.text)}</p>
                    ${review.date ? `<small style="color:#94A3B8;font-size:11px;">${escapeHtml(review.date)}</small>` : ""}
                </div>
            `)
            .join("");
    }

    // Redirect helper to Booking page
    function goToBooking() {
        localStorage.setItem("fixoraSelectedService", serviceData.name);
        localStorage.setItem("fixoraSelectedProvider", provider.name);
        window.location.href =
            `../Booking%20Page/booking.html?service=${encodeURIComponent(serviceData.name)}&provider=${encodeURIComponent(provider.name)}`;
    }

    const bookButton = document.getElementById("bookProvider");
    if (bookButton) {
        bookButton.addEventListener("click", goToBooking);
    }

    // Contact Provider Modal
    const contactButton = document.getElementById("contactProvider");
    const contactModal = document.getElementById("contactModal");
    const closeContactModal = document.getElementById("closeContactModal");
    const modalBookNowBtn = document.getElementById("modalBookNowBtn");

    if (contactModal) {
        document.getElementById("modalProviderName").textContent = provider.name;
        document.getElementById("modalProviderTitle").textContent = `${provider.title} • ${serviceData.name}`;
        document.getElementById("modalProviderPhone").textContent = provider.phone;
        document.getElementById("modalProviderHours").textContent = provider.availability;
        document.getElementById("modalProviderArea").textContent = provider.location;
        document.getElementById("modalCallLink").href = `tel:${provider.phone.replace(/[^0-9+]/g, "")}`;
    }

    if (contactButton && contactModal) {
        contactButton.addEventListener("click", () => {
            contactModal.hidden = false;
        });
    }

    if (closeContactModal && contactModal) {
        closeContactModal.addEventListener("click", () => {
            contactModal.hidden = true;
        });
    }

    if (contactModal) {
        contactModal.addEventListener("click", event => {
            if (event.target === contactModal) {
                contactModal.hidden = true;
            }
        });
    }

    if (modalBookNowBtn) {
        modalBookNowBtn.addEventListener("click", goToBooking);
    }
});
