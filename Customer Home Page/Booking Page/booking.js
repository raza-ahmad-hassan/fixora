// BOOKING PAGE
document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("bookingForm");
    const serviceSelect = document.getElementById("serviceSelect");
    const assignedProvider = document.getElementById("assignedProvider");
    const bookingDate = document.getElementById("bookingDate");
    const timeSlot = document.getElementById("timeSlot");
    const customerName = document.getElementById("customerName");
    const customerPhone = document.getElementById("customerPhone");
    const customerEmail = document.getElementById("customerEmail");
    const customerCity = document.getElementById("customerCity");
    const customerAddress = document.getElementById("customerAddress");
    const serviceNotes = document.getElementById("serviceNotes");
    const bookingMessage = document.getElementById("bookingMessage");

    const bookingLayout = document.getElementById("bookingLayout");
    const bookingConfirmation = document.getElementById("bookingConfirmation");
    const confirmBookingId = document.getElementById("confirmBookingId");
    const confirmDetails = document.getElementById("confirmDetails");
    const bookAnotherBtn = document.getElementById("bookAnotherBtn");

    const escapeHtml = window.fixoraEscapeHtml || (s => String(s));

    // Populate services dropdown
    serviceSelect.innerHTML = window.FIXORA_SERVICES
        .map(s => `<option value="${escapeHtml(s.name)}">${escapeHtml(s.name)} (Rs. ${s.basePrice.toLocaleString()})</option>`)
        .join("");

    // Set minimum date to today
    const today = new Date();
    const minDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    bookingDate.min = minDate;
    bookingDate.value = minDate;

    // Pre-select service from URL or localStorage
    const params = new URLSearchParams(window.location.search);
    const requestedService = params.get("service") || localStorage.getItem("fixoraSelectedService") || "Plumbing";
    const matchedService = window.fixoraFindService(requestedService);
    serviceSelect.value = matchedService.name;

    // Pre-fill customer details from saved profile or logged-in user
    const savedProfile = JSON.parse(localStorage.getItem("fixoraProfile") || "null");
    const currentUser = typeof window.fixoraGetCurrentUser === "function" ? window.fixoraGetCurrentUser() : null;
    const prefill = savedProfile || currentUser;

    if (prefill) {
        if (prefill.name) customerName.value = prefill.name;
        if (prefill.email) customerEmail.value = prefill.email;
        if (prefill.phone) customerPhone.value = prefill.phone;
        if (prefill.city) customerCity.value = prefill.city;
        if (prefill.address) customerAddress.value = prefill.address;
    }

    function getSelectedPayment() {
        const selected = document.querySelector('input[name="paymentMethod"]:checked');
        return selected ? selected.value : "Cash on Service";
    }

    function updateSummary() {
        const svc = window.fixoraFindService(serviceSelect.value);
        const total = svc.basePrice + svc.visitFee;

        assignedProvider.value = svc.provider.name;
        document.getElementById("summaryIcon").textContent = svc.icon;
        document.getElementById("summaryServiceName").textContent = svc.name;
        document.getElementById("summaryProviderName").textContent = `Provider: ${svc.provider.name}`;
        document.getElementById("summaryRating").textContent = `★ ${svc.provider.rating.toFixed(1)} Verified`;

        document.getElementById("summaryDate").textContent = bookingDate.value
            ? window.fixoraFormatDate(bookingDate.value)
            : "Not selected";
        document.getElementById("summaryTime").textContent = timeSlot.value || "Not selected";
        document.getElementById("summaryCity").textContent = customerCity.value.trim() || "Not provided";
        document.getElementById("summaryPayment").textContent = getSelectedPayment();

        document.getElementById("summaryBaseFee").textContent = `Rs. ${svc.basePrice.toLocaleString()}`;
        document.getElementById("summaryVisitFee").textContent = `Rs. ${svc.visitFee.toLocaleString()}`;
        document.getElementById("summaryTotal").textContent = `Rs. ${total.toLocaleString()}`;
    }

    serviceSelect.addEventListener("change", updateSummary);
    bookingDate.addEventListener("change", updateSummary);
    timeSlot.addEventListener("change", updateSummary);
    customerCity.addEventListener("input", updateSummary);
    document.querySelectorAll('input[name="paymentMethod"]').forEach(radio => {
        radio.addEventListener("change", updateSummary);
    });

    function showMessage(text, type) {
        bookingMessage.textContent = text;
        bookingMessage.className = `booking-message ${type}`;
    }

    function generateBookingId(bookings) {
        let maxNum = 1000;
        bookings.forEach(b => {
            const match = String(b.id || "").match(/FX-(\d+)/);
            if (match) {
                const num = Number(match[1]);
                if (num > maxNum) maxNum = num;
            }
        });
        return `FX-${maxNum + 1}`;
    }

    form.addEventListener("submit", event => {
        event.preventDefault();

        const svc = window.fixoraFindService(serviceSelect.value);
        const dateVal = bookingDate.value;
        const slotVal = timeSlot.value;
        const nameVal = customerName.value.trim();
        const phoneVal = customerPhone.value.trim();
        const emailVal = customerEmail.value.trim();
        const cityVal = customerCity.value.trim();
        const addressVal = customerAddress.value.trim();
        const notesVal = serviceNotes.value.trim();
        const paymentVal = getSelectedPayment();

        if (!dateVal || !slotVal || !nameVal || !phoneVal || !emailVal || !cityVal || !addressVal) {
            showMessage("Please fill in all required fields marked with *.", "error");
            return;
        }

        if (dateVal < minDate) {
            showMessage("Please select today or a future date.", "error");
            bookingDate.focus();
            return;
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
            showMessage("Please enter a valid email address.", "error");
            customerEmail.focus();
            return;
        }

        const phoneDigits = phoneVal.replace(/\D/g, "");
        if (phoneDigits.length < 10) {
            showMessage("Please enter a valid phone number (at least 10 digits).", "error");
            customerPhone.focus();
            return;
        }

        const bookings = window.fixoraGetBookings();
        const newBooking = {
            id: generateBookingId(bookings),
            service: svc.name,
            provider: svc.provider.name,
            date: dateVal,
            timeSlot: slotVal,
            status: "Pending",
            customerName: nameVal,
            phone: phoneVal,
            email: emailVal,
            city: cityVal,
            address: addressVal,
            notes: notesVal || "Standard service request.",
            paymentMethod: paymentVal,
            totalCost: svc.basePrice + svc.visitFee
        };

        bookings.unshift(newBooking);
        window.fixoraSaveBookings(bookings);
        localStorage.setItem("fixoraSelectedService", svc.name);

        // Save customer details for convenience on next booking
        if (!savedProfile) {
            localStorage.setItem("fixoraProfile", JSON.stringify({
                name: nameVal,
                email: emailVal,
                phone: phoneVal,
                city: cityVal,
                address: addressVal
            }));
        }

        // Display confirmation panel
        confirmBookingId.textContent = newBooking.id;
        confirmDetails.innerHTML = `
            <div class="summary-row"><span>Service</span><strong>${escapeHtml(newBooking.service)}</strong></div>
            <div class="summary-row"><span>Provider</span><strong>${escapeHtml(newBooking.provider)}</strong></div>
            <div class="summary-row"><span>Date</span><strong>${escapeHtml(window.fixoraFormatDate(newBooking.date))}</strong></div>
            <div class="summary-row"><span>Time Slot</span><strong>${escapeHtml(newBooking.timeSlot)}</strong></div>
            <div class="summary-row"><span>Address</span><strong>${escapeHtml(newBooking.address)}, ${escapeHtml(newBooking.city)}</strong></div>
            <div class="summary-row"><span>Payment</span><strong>${escapeHtml(newBooking.paymentMethod)}</strong></div>
            <div class="summary-row"><span>Status</span><strong>${escapeHtml(newBooking.status)}</strong></div>
            <div class="summary-row total"><span>Estimated Total</span><strong>Rs. ${newBooking.totalCost.toLocaleString()}</strong></div>
        `;

        bookingLayout.hidden = true;
        bookingConfirmation.hidden = false;
        window.scrollTo({ top: 0, behavior: "smooth" });
    });

    if (bookAnotherBtn) {
        bookAnotherBtn.addEventListener("click", () => {
            serviceNotes.value = "";
            showMessage("", "");
            bookingConfirmation.hidden = true;
            bookingLayout.hidden = false;
            updateSummary();
        });
    }

    updateSummary();
});
