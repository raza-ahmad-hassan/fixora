document.addEventListener("DOMContentLoaded", () => {
    const tabButtons = document.querySelectorAll(".booking-tab");
    const bookingList = document.getElementById("bookingList");
    const emptyBookings = document.getElementById("emptyBookings");

    const bookingModal = document.getElementById("bookingModal");
    const modalTitle = document.getElementById("modalBookingTitle");
    const modalStatus = document.getElementById("modalBookingStatus");
    const modalDetailList = document.getElementById("modalDetailList");
    const closeBookingModal = document.getElementById("closeBookingModal");
    const modalCloseBtn = document.getElementById("modalCloseBtn");

    const escapeHtml = window.fixoraEscapeHtml || (s => String(s));

    let activeStatus = "all";

    function getStatusClass(status) {
        return String(status || "pending").trim().toLowerCase();
    }

    function updateTabCounts(bookings) {
        tabButtons.forEach(btn => {
            const status = btn.dataset.status;
            const count = status === "all"
                ? bookings.length
                : bookings.filter(b => b.status === status).length;
            const baseLabel = status === "all" ? "All Bookings" : status;
            btn.textContent = `${baseLabel} (${count})`;
        });
    }

    function renderBookings() {
        const bookings = window.fixoraGetBookings();
        updateTabCounts(bookings);

        const filtered = activeStatus === "all"
            ? bookings
            : bookings.filter(b => b.status === activeStatus);

        if (!bookingList) return;

        if (filtered.length === 0) {
            bookingList.innerHTML = "";
            if (emptyBookings) emptyBookings.hidden = false;
            return;
        }

        if (emptyBookings) emptyBookings.hidden = true;

        bookingList.innerHTML = filtered.map(booking => {
            const svc = window.fixoraFindService(booking.service);
            const icon = svc ? svc.icon : "🛠️";
            const statusClass = getStatusClass(booking.status);
            const displayDate = window.fixoraFormatDate(booking.date);

            let actionButtons = `
                <button type="button" class="view-booking-btn" data-id="${escapeHtml(booking.id)}">
                    View Details
                </button>
            `;

            if (booking.status === "Pending" || booking.status === "Confirmed") {
                actionButtons += `
                    <button type="button" class="cancel-booking-btn" data-id="${escapeHtml(booking.id)}">
                        Cancel
                    </button>
                `;
            } else if (booking.status === "Completed") {
                const reviewUrl = `../Profile%20and%20Reviews/profile.html?provider=${encodeURIComponent(booking.provider)}&service=${encodeURIComponent(booking.service)}#writeReview`;
                actionButtons += `
                    <a href="${reviewUrl}" class="review-booking-btn">
                        Write Review
                    </a>
                `;
            } else if (booking.status === "Cancelled") {
                const rebookUrl = `../Booking%20Page/booking.html?service=${encodeURIComponent(booking.service)}`;
                actionButtons += `
                    <a href="${rebookUrl}" class="rebook-btn">
                        Book Again
                    </a>
                `;
            }

            return `
                <article class="customer-booking-card" data-status="${escapeHtml(booking.status)}">
                    <div class="booking-service-icon">${icon}</div>

                    <div class="customer-booking-info">
                        <div class="booking-card-heading">
                            <h3>${escapeHtml(booking.service)}</h3>
                            <span class="booking-status ${escapeHtml(statusClass)}">${escapeHtml(booking.status)}</span>
                        </div>

                        <p>Provider: ${escapeHtml(booking.provider)}</p>
                        <p>📅 ${escapeHtml(displayDate)}</p>
                        <p>🕒 ${escapeHtml(booking.timeSlot)}</p>
                        <p class="booking-id">Booking ID: ${escapeHtml(booking.id)} • Rs. ${Number(booking.totalCost || svc.basePrice + svc.visitFee).toLocaleString()}</p>
                    </div>

                    <div class="booking-card-actions">
                        ${actionButtons}
                    </div>
                </article>
            `;
        }).join("");
    }

    function openDetailsModal(bookingId) {
        const bookings = window.fixoraGetBookings();
        const booking = bookings.find(b => b.id === bookingId);
        if (!booking || !bookingModal) return;

        modalTitle.textContent = `${booking.service} (${booking.id})`;
        modalStatus.textContent = booking.status;
        modalStatus.className = `booking-status ${getStatusClass(booking.status)}`;

        const rows = [
            ["Provider", booking.provider],
            ["Date", window.fixoraFormatDate(booking.date)],
            ["Time Slot", booking.timeSlot],
            ["Customer", booking.customerName || "Fixora Customer"],
            ["Phone", booking.phone || "Not provided"],
            ["Address", [booking.address, booking.city].filter(Boolean).join(", ") || "Not provided"],
            ["Payment", booking.paymentMethod || "Cash on Service"],
            ["Estimated Cost", `Rs. ${Number(booking.totalCost || 0).toLocaleString()}`],
            ["Notes", booking.notes || "None"]
        ];

        modalDetailList.innerHTML = rows
            .map(([label, val]) => `
                <div class="modal-detail-row">
                    <span>${escapeHtml(label)}</span>
                    <strong>${escapeHtml(val)}</strong>
                </div>
            `)
            .join("");

        bookingModal.hidden = false;
    }

    function cancelBooking(bookingId) {
        const confirmed = confirm(`Are you sure you want to cancel booking ${bookingId}?`);
        if (!confirmed) return;

        const bookings = window.fixoraGetBookings();
        const target = bookings.find(b => b.id === bookingId);
        if (!target) return;

        target.status = "Cancelled";
        window.fixoraSaveBookings(bookings);
        renderBookings();
    }

    // Filter tab click
    tabButtons.forEach(button => {
        button.addEventListener("click", () => {
            tabButtons.forEach(btn => btn.classList.remove("active"));
            button.classList.add("active");
            activeStatus = button.dataset.status || "all";
            renderBookings();
        });
    });

    // Event delegation for card actions
    if (bookingList) {
        bookingList.addEventListener("click", event => {
            const viewBtn = event.target.closest(".view-booking-btn");
            if (viewBtn) {
                openDetailsModal(viewBtn.dataset.id);
                return;
            }

            const cancelBtn = event.target.closest(".cancel-booking-btn");
            if (cancelBtn) {
                cancelBooking(cancelBtn.dataset.id);
            }
        });
    }

    // Close modal handlers
    function closeModal() {
        if (bookingModal) bookingModal.hidden = true;
    }

    if (closeBookingModal) closeBookingModal.addEventListener("click", closeModal);
    if (modalCloseBtn) modalCloseBtn.addEventListener("click", closeModal);
    if (bookingModal) {
        bookingModal.addEventListener("click", event => {
            if (event.target === bookingModal) closeModal();
        });
    }

    renderBookings();
});
