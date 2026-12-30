/**
 * Booking Requests Management Script (Frontend-Only / localStorage)
 */

let currentStatusFilter = 'All';

document.addEventListener('DOMContentLoaded', () => {
    const provider = window.FixoraStore.requireAuth();
    if (!provider) return;

    FixoraUI.hydratePortalChrome(provider);

    const urlStatus = new URLSearchParams(window.location.search).get('status');
    if (urlStatus && ['All', ...window.FixoraStore.BOOKING_STATUSES].includes(urlStatus)) {
        currentStatusFilter = urlStatus;
        document.querySelectorAll('#bookingStatusTabs .filter-tab').forEach((t) => {
            t.classList.toggle('active', t.dataset.status === currentStatusFilter);
        });
    }

    document.querySelectorAll('#bookingStatusTabs .filter-tab').forEach((tab) => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('#bookingStatusTabs .filter-tab').forEach((t) => t.classList.remove('active'));
            tab.classList.add('active');
            currentStatusFilter = tab.dataset.status;
            loadBookings();
        });
    });

    document.getElementById('bookingSearchInput').addEventListener('input', loadBookings);

    loadBookings();
});

function loadBookings() {
    const search = document.getElementById('bookingSearchInput').value.trim();
    const { bookings, counts } = window.FixoraStore.getBookings(currentStatusFilter, search);

    updateCounts(counts);
    renderBookings(bookings);
}

function updateCounts(counts) {
    if (!counts) return;
    document.getElementById('countAll').textContent = `(${counts.All ?? 0})`;
    document.getElementById('countPending').textContent = `(${counts.Pending ?? 0})`;
    document.getElementById('countAccepted').textContent = `(${counts.Accepted ?? 0})`;
    document.getElementById('countCompleted').textContent = `(${counts.Completed ?? 0})`;
    document.getElementById('countRejected').textContent = `(${counts.Rejected ?? 0})`;
    document.getElementById('countCancelled').textContent = `(${counts.Cancelled ?? 0})`;
}

function renderBookings(bookings) {
    const list = document.getElementById('bookingsList');

    if (!bookings || bookings.length === 0) {
        list.innerHTML = `
            <div class="panel empty-state">
                <h3>No bookings found</h3>
                <p>No customer booking requests match the current filter.</p>
            </div>
        `;
        return;
    }

    list.innerHTML = bookings.map((b) => `
        <article class="booking-card">
            <div class="booking-main">
                <div class="booking-header">
                    <span class="booking-code">${FixoraUI.escapeHtml(b.booking_code)}</span>
                    <h3>${FixoraUI.escapeHtml(b.service_name)}</h3>
                    <span class="status-badge ${FixoraUI.escapeHtml(b.status)}">${FixoraUI.escapeHtml(b.status)}</span>
                </div>

                <div class="booking-meta-grid">
                    <div><strong>Customer:</strong> ${FixoraUI.escapeHtml(b.customer_name)}</div>
                    <div><strong>Contact:</strong> ${FixoraUI.escapeHtml(b.customer_phone)}${b.customer_email ? ` (${FixoraUI.escapeHtml(b.customer_email)})` : ''}</div>
                    <div><strong>Date &amp; Time:</strong> ${FixoraUI.formatDate(b.booking_date)} at ${FixoraUI.formatTime(b.booking_time)}</div>
                    <div><strong>Service Price:</strong> ${FixoraUI.formatPKR(b.total_price)}</div>
                    <div style="grid-column: 1 / -1;"><strong>Address:</strong> ${FixoraUI.escapeHtml(b.customer_address)}</div>
                </div>

                ${b.customer_notes ? `
                    <div class="booking-notes">
                        <strong>Customer Notes:</strong> ${FixoraUI.escapeHtml(b.customer_notes)}
                    </div>
                ` : ''}
            </div>

            <div class="booking-actions">
                ${renderActionButtons(b)}
            </div>
        </article>
    `).join('');
}

function renderActionButtons(b) {
    const id = Number(b.id);
    if (b.status === 'Pending') {
        return `
            <button type="button" class="btn btn-sm" onclick="updateBookingStatus(${id}, 'Accepted')">Accept Request</button>
            <button type="button" class="btn btn-sm btn-danger-soft" onclick="updateBookingStatus(${id}, 'Rejected')">Reject Request</button>
        `;
    }

    if (b.status === 'Accepted') {
        return `
            <button type="button" class="btn btn-sm btn-success-soft" onclick="updateBookingStatus(${id}, 'Completed')">Mark Completed</button>
        `;
    }

    return `<span style="font-size: 12.5px; color: var(--text); font-weight: 600;">No actions available</span>`;
}

window.updateBookingStatus = function (bookingId, status) {
    const confirmMap = {
        Accepted: 'Accept this booking request?',
        Rejected: 'Reject this booking request?',
        Completed: 'Mark this booking as Completed?',
    };

    if (!confirm(confirmMap[status] || `Update status to ${status}?`)) {
        return;
    }

    try {
        const updated = window.FixoraStore.updateBookingStatus(bookingId, status);
        FixoraUI.showToast(`Booking ${updated.booking_code} marked as ${status}.`, 'success');
        loadBookings();
    } catch (err) {
        FixoraUI.showToast(err.message, 'error');
    }
};
