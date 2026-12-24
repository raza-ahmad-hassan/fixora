
document.addEventListener("DOMContentLoaded", () => {
    const filterButtons = document.querySelectorAll(".filter-btn");
    const bookingCards = document.querySelectorAll(".booking-card");
    const emptyState = document.querySelector(".empty-state");
    const bookingList = document.querySelector(".booking-list");

    // Filter bookings by status
    filterButtons.forEach(button => {
        button.addEventListener("click", () => {
            filterButtons.forEach(btn => btn.classList.remove("active"));
            button.classList.add("active");

            const selectedFilter = button.dataset.filter;
            let visibleCount = 0;

            bookingCards.forEach(card => {
                const status = card.dataset.status;

                if (selectedFilter === "all" || status === selectedFilter) {
                    card.style.display = "flex";
                    visibleCount++;
                } else {
                    card.style.display = "none";
                }
            });

            if (emptyState) {
                emptyState.style.display = visibleCount === 0 ? "block" : "none";
            }
        });
    });

    // Cancel booking
    document.querySelectorAll(".cancel-btn").forEach(button => {
        button.addEventListener("click", () => {
            const card = button.closest(".booking-card");

            if (!card) return;

            const confirmed = confirm("Are you sure you want to cancel this booking?");

            if (!confirmed) return;

            card.dataset.status = "cancelled";

            const statusBadge = card.querySelector(".booking-status");

            if (statusBadge) {
                statusBadge.textContent = "Cancelled";
                statusBadge.className = "booking-status status-cancelled";
            }

            button.remove();

            alert("Booking cancelled successfully.");

            const activeFilter = document.querySelector(".filter-btn.active");
            if (activeFilter) activeFilter.click();
        });
    });

    // View booking details
    document.querySelectorAll(".view-btn").forEach(button => {
        button.addEventListener("click", () => {
            const card = button.closest(".booking-card");
            if (!card) return;

            const title = card.querySelector("h3")?.textContent || "Booking";
            const details = card.innerText;

            alert(title + "\n\n" + details);
        });
    });

    // Review button
    document.querySelectorAll(".review-btn").forEach(button => {
        button.addEventListener("click", () => {
            alert("Review feature will be connected with the customer profile page.");
        });
    });

    // Initial empty state check
    if (bookingList && bookingCards.length === 0 && emptyState) {
        emptyState.style.display = "block";
    }
});
