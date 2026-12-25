/**
 * Customer Reviews & Ratings Script (Frontend-Only / localStorage)
 */

let selectedRating = 0;

document.addEventListener('DOMContentLoaded', () => {
    const provider = window.FixoraStore.requireAuth();
    if (!provider) return;

    FixoraUI.hydratePortalChrome(provider);

    document.querySelectorAll('#ratingFilterTabs .filter-tab').forEach((tab) => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('#ratingFilterTabs .filter-tab').forEach((t) => t.classList.remove('active'));
            tab.classList.add('active');
            selectedRating = Number(tab.dataset.rating || 0);
            loadReviews();
        });
    });

    loadReviews();
});

function loadReviews() {
    const { reviews, total_reviews, average_rating, distribution } =
        window.FixoraStore.getReviews(selectedRating);

    document.getElementById('avgRatingValue').textContent = Number(average_rating || 0).toFixed(1);
    document.getElementById('avgRatingStars').textContent = renderStars(Math.round(average_rating || 0));
    document.getElementById('totalReviewsText').textContent =
        `${total_reviews} verified ${total_reviews === 1 ? 'review' : 'reviews'}`;

    renderRatingBars(distribution, total_reviews);
    renderReviewsList(reviews);
}

function renderStars(count) {
    const filled = Math.max(0, Math.min(5, count));
    return '★'.repeat(filled) + '☆'.repeat(5 - filled);
}

function renderRatingBars(distribution, total) {
    const container = document.getElementById('ratingBars');
    const stars = [5, 4, 3, 2, 1];

    container.innerHTML = stars.map((star) => {
        const count = distribution?.[star] ?? 0;
        const pct = total > 0 ? Math.round((count / total) * 100) : 0;
        return `
            <div class="rating-bar-row">
                <span>${star} ★</span>
                <div class="bar-track">
                    <div class="bar-fill" style="width: ${pct}%;"></div>
                </div>
                <span>${count}</span>
            </div>
        `;
    }).join('');
}

function renderReviewsList(reviews) {
    const container = document.getElementById('reviewsList');

    if (!reviews || reviews.length === 0) {
        container.innerHTML = `
            <div class="panel empty-state">
                <h3>No reviews to display</h3>
                <p>Only reviews from your completed bookings appear here.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = reviews.map((r) => `
        <article class="review-item">
            <div class="review-item-head">
                <div>
                    <strong>${FixoraUI.escapeHtml(r.customer_name)}</strong>
                    <span class="booking-code" style="margin-left: 8px;">${FixoraUI.escapeHtml(r.booking_code)}</span>
                    <span style="color: var(--text); font-size: 13px; margin-left: 6px;">${FixoraUI.escapeHtml(r.service_name)}</span>
                </div>
                <span class="rating-stars" style="font-size: 16px; margin: 0;">${renderStars(Number(r.rating))}</span>
            </div>
            <p style="font-size: 14.5px; color: var(--heading); margin: 10px 0;">${FixoraUI.escapeHtml(r.comment)}</p>
            <span class="review-date">Reviewed on ${FixoraUI.formatDate(r.created_at)}</span>
        </article>
    `).join('');
}
