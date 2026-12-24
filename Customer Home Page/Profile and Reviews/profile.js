document.addEventListener("DOMContentLoaded", () => {
    const profileForm = document.getElementById("profileForm");
    const profileMessage = document.getElementById("profileMessage");
    const profileLogoutBtn = document.getElementById("profileLogoutBtn");

    const reviewForm = document.getElementById("reviewForm");
    const reviewService = document.getElementById("reviewService");
    const reviewProvider = document.getElementById("reviewProvider");
    const reviewText = document.getElementById("reviewText");
    const reviewMessage = document.getElementById("reviewMessage");
    const reviewsList = document.getElementById("reviewsList");
    const starButtons = document.querySelectorAll(".star-btn");
    const starLabel = document.getElementById("starLabel");

    const totalBookingsEl = document.getElementById("totalBookings");
    const totalReviewsEl = document.getElementById("totalReviews");

    const escapeHtml = window.fixoraEscapeHtml || (s => String(s));

    const fields = {
        name: document.getElementById("fullName"),
        email: document.getElementById("email"),
        phone: document.getElementById("phone"),
        city: document.getElementById("city"),
        address: document.getElementById("address")
    };

    let selectedRating = 5;

    // Populate services dropdown inside Write Review form
    if (reviewService && window.FIXORA_SERVICES) {
        reviewService.innerHTML = window.FIXORA_SERVICES
            .map(s => `<option value="${escapeHtml(s.name)}">${escapeHtml(s.name)}</option>`)
            .join("");

        const updateProviderField = () => {
            const svc = window.fixoraFindService(reviewService.value);
            if (svc && reviewProvider) reviewProvider.value = svc.provider.name;
        };

        reviewService.addEventListener("change", updateProviderField);
        updateProviderField();
    }

    // Star rating picker
    function paintStars(rating) {
        selectedRating = rating;
        starButtons.forEach(btn => {
            const val = Number(btn.dataset.value);
            btn.classList.toggle("active", val <= rating);
        });
        if (starLabel) starLabel.textContent = `${rating} / 5`;
    }

    starButtons.forEach(btn => {
        btn.addEventListener("click", () => {
            paintStars(Number(btn.dataset.value));
        });
    });

    // Update live stats
    function updateStats() {
        if (totalBookingsEl && typeof window.fixoraGetBookings === "function") {
            totalBookingsEl.textContent = String(window.fixoraGetBookings().length);
        }
        if (totalReviewsEl && typeof window.fixoraGetReviews === "function") {
            totalReviewsEl.textContent = String(window.fixoraGetReviews().length);
        }
    }

    // Update profile card display
    function updateProfileDisplay() {
        const name = fields.name.value.trim() || "Fixora Customer";
        const email = fields.email.value.trim();

        document.getElementById("profileName").textContent = name;
        document.getElementById("profileEmail").textContent = email;

        const avatar = document.getElementById("profileAvatar");
        if (avatar) {
            avatar.textContent = name
                .split(" ")
                .filter(Boolean)
                .slice(0, 2)
                .map(word => word[0].toUpperCase())
                .join("") || "FX";
        }
    }

    // Load saved profile information
    function loadProfile() {
        const savedProfile = JSON.parse(localStorage.getItem("fixoraProfile") || "null");
        const currentUser = typeof window.fixoraGetCurrentUser === "function" ? window.fixoraGetCurrentUser() : null;

        if (profileLogoutBtn) {
            profileLogoutBtn.hidden = !currentUser;
            profileLogoutBtn.addEventListener("click", () => window.fixoraLogout());
        }

        if (savedProfile) {
            fields.name.value = savedProfile.name || "";
            fields.email.value = savedProfile.email || "";
            fields.phone.value = savedProfile.phone || "";
            fields.city.value = savedProfile.city || "";
            fields.address.value = savedProfile.address || "";
        } else if (currentUser) {
            fields.name.value = currentUser.name || "";
            fields.email.value = currentUser.email || "";
            fields.phone.value = currentUser.phone || "";
        }

        updateProfileDisplay();
        updateStats();
    }

    // Save profile information
    if (profileForm) {
        profileForm.addEventListener("submit", event => {
            event.preventDefault();

            const profileData = {
                name: fields.name.value.trim(),
                email: fields.email.value.trim(),
                phone: fields.phone.value.trim(),
                city: fields.city.value.trim(),
                address: fields.address.value.trim()
            };

            if (!profileData.name || !profileData.email) {
                profileMessage.textContent = "Please fill all required fields.";
                profileMessage.style.color = "#DC2626";
                return;
            }

            localStorage.setItem("fixoraProfile", JSON.stringify(profileData));

            // Keep active logged-in session user synced
            if (localStorage.getItem("fixoraUser")) {
                const user = JSON.parse(localStorage.getItem("fixoraUser"));
                localStorage.setItem("fixoraUser", JSON.stringify({ ...user, ...profileData }));
            } else if (sessionStorage.getItem("fixoraUser")) {
                const user = JSON.parse(sessionStorage.getItem("fixoraUser"));
                sessionStorage.setItem("fixoraUser", JSON.stringify({ ...user, ...profileData }));
            }

            updateProfileDisplay();
            profileMessage.textContent = "Profile updated successfully!";
            profileMessage.style.color = "#15803D";
        });
    }

    // Render reviews list
    function renderReviews() {
        if (!reviewsList || typeof window.fixoraGetReviews !== "function") return;
        const reviews = window.fixoraGetReviews();

        if (reviews.length === 0) {
            reviewsList.innerHTML = `<p style="color:#64748B;font-size:14px;">You haven't written any reviews yet.</p>`;
            updateStats();
            return;
        }

        reviewsList.innerHTML = reviews.map(review => `
            <div class="review-card">
                <div class="review-top">
                    <div>
                        <h3>${escapeHtml(review.provider)}</h3>
                        <p>${escapeHtml(review.service)} Service</p>
                    </div>
                    <span class="review-stars" aria-label="${review.rating} out of 5 stars">${window.fixoraRenderStars(review.rating)}</span>
                </div>

                <p class="review-text">${escapeHtml(review.text)}</p>
                <span class="review-date">${escapeHtml(review.date)}</span>
            </div>
        `).join("");

        updateStats();
    }

    // Handle review submission
    if (reviewForm) {
        reviewForm.addEventListener("submit", event => {
            event.preventDefault();

            const service = reviewService.value;
            const provider = reviewProvider.value.trim();
            const text = reviewText.value.trim();

            if (!provider || !text) {
                reviewMessage.textContent = "Please fill in the provider name and your feedback.";
                reviewMessage.style.color = "#DC2626";
                return;
            }

            const reviews = window.fixoraGetReviews();
            const today = new Date().toLocaleDateString("en-US", {
                month: "long",
                day: "numeric",
                year: "numeric"
            });

            reviews.unshift({
                id: `REV-${Date.now()}`,
                provider,
                service,
                rating: selectedRating,
                text,
                date: today
            });

            window.fixoraSaveReviews(reviews);
            renderReviews();

            reviewText.value = "";
            paintStars(5);
            reviewMessage.textContent = "Thank you! Your review has been published.";
            reviewMessage.style.color = "#15803D";
        });
    }

    // Support deep link from My Bookings (?provider=...&service=...)
    const params = new URLSearchParams(window.location.search);
    const paramService = params.get("service");
    const paramProvider = params.get("provider");

    if (paramService && reviewService) {
        const svc = window.fixoraFindService(paramService);
        reviewService.value = svc.name;
    }

    if (paramProvider && reviewProvider) {
        reviewProvider.value = paramProvider;
    }

    loadProfile();
    renderReviews();
});
