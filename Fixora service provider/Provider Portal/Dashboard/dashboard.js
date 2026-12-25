/**
 * Provider Dashboard Data Loader (Frontend-Only / localStorage)
 */

document.addEventListener('DOMContentLoaded', () => {
    const provider = window.FixoraStore.requireAuth();
    if (!provider) return;

    FixoraUI.hydratePortalChrome(provider);

    const welcomeHeading = document.getElementById('welcomeHeading');
    if (welcomeHeading) {
        welcomeHeading.textContent = `Welcome back, ${provider.full_name}!`;
    }

    loadDashboardData();
});

function loadDashboardData() {
    const { stats, recent_bookings, upcoming_bookings, latest_reviews } =
        window.FixoraStore.getDashboardSummary();

    document.getElementById('statTotalServices').textContent = stats.total_services;
    document.getElementById('statTotalBookings').textContent = stats.total_bookings;
    document.getElementById('statPendingBookings').textContent = stats.pending_bookings;
    document.getElementById('statAcceptedBookings').textContent = stats.accepted_bookings;
    document.getElementById('statCompletedBookings').textContent = stats.completed_bookings;

    const avg = Number(stats.average_rating || 0).toFixed(1);
    document.getElementById('dashAvgRating').textContent = avg;
    document.getElementById('dashTotalReviews').textContent =
        `${stats.total_reviews} verified ${stats.total_reviews === 1 ? 'review' : 'reviews'}`;
    document.getElementById('dashRatingStars').textContent = renderStars(Math.round(stats.average_rating || 0));

    renderRecentBookings(recent_bookings);
    renderUpcomingBookings(upcoming_bookings);
    renderLatestReviews(latest_reviews);
}

function renderStars(count) {
    const filled = Math.max(0, Math.min(5, count));
    return '★'.repeat(filled) + '☆'.repeat(5 - filled);
}

function renderRecentBookings(bookings) {
    const container = document.getElementById('recentBookingsContainer');
    if (!bookings || bookings.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <h3>No booking requests yet</h3>
                <p>New customer requests will appear here automatically.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = `
        <div class="table-wrap">
            <table class="data-table">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Customer</th>
                        <th>Service</th>
                        <th>Date &amp; Time</th>
                        <th>Status</th>
                    </tr>
                </thead>
                <tbody>
                    ${bookings.map((b) => `
                        <tr>
                            <td><strong>${FixoraUI.escapeHtml(b.booking_code)}</strong></td>
                            <td>
                                <div>${FixoraUI.escapeHtml(b.customer_name)}</div>
                                <small style="color: var(--text);">${FixoraUI.escapeHtml(b.customer_phone)}</small>
                            </td>
                            <td>${FixoraUI.escapeHtml(b.service_name)}</td>
                            <td>
                                <div>${FixoraUI.formatDate(b.booking_date)}</div>
                                <small style="color: var(--text);">${FixoraUI.formatTime(b.booking_time)}</small>
                            </td>
                            <td><span class="status-badge ${FixoraUI.escapeHtml(b.status)}">${FixoraUI.escapeHtml(b.status)}</span></td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
}

function renderUpcomingBookings(bookings) {
    const container = document.getElementById('upcomingBookingsContainer');
    if (!bookings || bookings.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <h3>No upcoming accepted jobs</h3>
                <p>Accepted bookings for today or later will show here.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = `
        <div style="display: grid; gap: 12px;">
            ${bookings.map((b) => `
                <div class="review-item">
                    <div class="review-item-head">
                        <strong>${FixoraUI.escapeHtml(b.service_name)}</strong>
                        <span class="booking-code">${FixoraUI.escapeHtml(b.booking_code)}</span>
                    </div>
                    <p style="font-size: 13px; color: var(--text);">
                        <strong>${FixoraUI.escapeHtml(b.customer_name)}</strong> &bull;
                        ${FixoraUI.formatDate(b.booking_date)} at ${FixoraUI.formatTime(b.booking_time)}
                    </p>
                    <p style="font-size: 12.5px; color: var(--text); margin-top: 4px;">
                        📍 ${FixoraUI.escapeHtml(b.customer_address)}
                    </p>
                </div>
            `).join('')}
        </div>
    `;
}

function renderLatestReviews(reviews) {
    const container = document.getElementById('latestReviewsContainer');
    if (!reviews || reviews.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <h3>No customer reviews yet</h3>
                <p>Reviews from completed bookings will be displayed here.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = reviews.map((r) => `
        <div class="review-item">
            <div class="review-item-head">
                <div>
                    <strong>${FixoraUI.escapeHtml(r.customer_name)}</strong>
                    <span style="color: var(--text); font-size: 13px;"> &bull; ${FixoraUI.escapeHtml(r.service_name)}</span>
                </div>
                <span class="rating-stars" style="font-size: 15px; margin: 0;">${renderStars(Number(r.rating))}</span>
            </div>
            <p style="font-size: 14px; color: var(--heading); margin-bottom: 6px;">${FixoraUI.escapeHtml(r.comment)}</p>
            <span class="review-date">${FixoraUI.formatDate(r.created_at)}</span>
        </div>
    `).join('');
}
