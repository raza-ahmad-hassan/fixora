/**
 * Fixora Admin - Manage Bookings & Reviews Logic (localStorage)
 * Directly uses existing Fixora booking & review storage keys.
 */

(function () {
    const KEYS = {
        ADMIN_SESSION: 'fixora_admin_session',
        PROVIDERS: 'fixora_providers',
        CUSTOMERS: 'fixora_customers',
        BOOKINGS: 'fixora_bookings',
        REVIEWS: 'fixora_reviews',
        COMPLAINTS: 'fixora_complaints',
        ADMIN_NOTIFICATIONS: 'fixora_admin_notifications',
    };

    const BOOKING_STATUSES = ['Pending', 'Accepted', 'Rejected', 'Completed', 'Cancelled'];
    const COMPLAINT_STATUSES = ['Pending', 'Under Review', 'Resolved', 'Rejected'];

    let state = {
        activeSection: 'bookings',
        bookingStatusFilter: 'All',
        bookingSearch: '',
        reviewRatingFilter: 0,
        reviewSearch: '',
        complaintStatusFilter: 'All',
        complaintSearch: '',
        pendingAction: null,
    };

    function readJSON(key, fallback) {
        try {
            const raw = localStorage.getItem(key);
            if (!raw) return fallback;
            const parsed = JSON.parse(raw);
            return parsed ?? fallback;
        } catch {
            return fallback;
        }
    }

    function writeJSON(key, value) {
        localStorage.setItem(key, JSON.stringify(value));
    }

    function getAdminSession() {
        try {
            const raw = localStorage.getItem(KEYS.ADMIN_SESSION) || sessionStorage.getItem(KEYS.ADMIN_SESSION);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            return parsed && parsed.email ? parsed : null;
        } catch {
            return null;
        }
    }

    function requireAdminAuth() {
        const admin = getAdminSession();
        if (!admin) {
            window.location.replace('../Admin%20Login/admin-login.html?auth_required=1');
            return null;
        }
        return admin;
    }

    function logoutAdmin() {
        localStorage.removeItem(KEYS.ADMIN_SESSION);
        sessionStorage.removeItem(KEYS.ADMIN_SESSION);
        window.location.href = '../Admin%20Login/admin-login.html?logged_out=1';
    }

    function initChrome(admin) {
        const avatar = document.getElementById('sidebarAvatar');
        const nameEl = document.getElementById('sidebarAdminName');
        const roleEl = document.getElementById('sidebarAdminRole');
        const topbarLink = document.getElementById('topbarAdminLink');

        if (avatar) avatar.textContent = FixoraUI.getInitials(admin.name || 'Admin');
        if (nameEl) nameEl.textContent = admin.name || 'Admin';
        if (roleEl) roleEl.textContent = admin.role || 'Administrator';
        if (topbarLink) topbarLink.textContent = `🛡️ ${admin.name || 'Admin'}`;

        const menuBtn = document.getElementById('mobileMenuBtn');
        const sidebar = document.getElementById('adminSidebar');
        const overlay = document.getElementById('sidebarOverlay');
        if (menuBtn && sidebar && overlay) {
            const closeSidebar = () => {
                sidebar.classList.remove('open');
                overlay.classList.remove('open');
            };
            menuBtn.addEventListener('click', () => {
                sidebar.classList.toggle('open');
                overlay.classList.toggle('open');
            });
            overlay.addEventListener('click', closeSidebar);
        }

        document.querySelectorAll('[data-admin-logout-btn]').forEach((btn) => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                logoutAdmin();
            });
        });
    }

    function switchSection(sectionName) {
        state.activeSection = sectionName;
        const bookingsSec = document.getElementById('bookingsSection');
        const reviewsSec = document.getElementById('reviewsSection');
        const complaintsSec = document.getElementById('complaintsSection');

        bookingsSec.hidden = sectionName !== 'bookings';
        reviewsSec.hidden = sectionName !== 'reviews';
        if (complaintsSec) complaintsSec.hidden = sectionName !== 'complaints';

        document.querySelectorAll('.section-tab').forEach((tab) => {
            const isActive = tab.dataset.section === sectionName;
            tab.classList.toggle('active', isActive);
            tab.setAttribute('aria-selected', String(isActive));
        });
    }

    function renderBookings() {
        const bookings = readJSON(KEYS.BOOKINGS, []);
        const providers = readJSON(KEYS.PROVIDERS, []);
        const providerMap = new Map(providers.map((p) => [Number(p.id), p.full_name]));

        document.getElementById('tabBookingsCount').textContent = bookings.length;

        const counts = { All: bookings.length, Pending: 0, Accepted: 0, Completed: 0, Rejected: 0, Cancelled: 0 };
        bookings.forEach((b) => {
            if (counts[b.status] !== undefined) counts[b.status] += 1;
        });

        document.getElementById('bCountAll').textContent = `(${counts.All})`;
        document.getElementById('bCountPending').textContent = `(${counts.Pending})`;
        document.getElementById('bCountAccepted').textContent = `(${counts.Accepted})`;
        document.getElementById('bCountCompleted').textContent = `(${counts.Completed})`;
        document.getElementById('bCountRejected').textContent = `(${counts.Rejected})`;
        document.getElementById('bCountCancelled').textContent = `(${counts.Cancelled})`;

        const q = state.bookingSearch.trim().toLowerCase();
        const filtered = bookings
            .filter((b) => {
                const providerName = providerMap.get(Number(b.provider_id)) || `Provider #${b.provider_id}`;
                const matchesStatus = state.bookingStatusFilter === 'All' || b.status === state.bookingStatusFilter;
                const matchesSearch =
                    !q ||
                    String(b.booking_code || b.id).toLowerCase().includes(q) ||
                    String(b.customer_name || '').toLowerCase().includes(q) ||
                    providerName.toLowerCase().includes(q) ||
                    String(b.service_name || '').toLowerCase().includes(q);
                return matchesStatus && matchesSearch;
            })
            .sort((a, b) => `${b.booking_date} ${b.booking_time}`.localeCompare(`${a.booking_date} ${a.booking_time}`));

        const container = document.getElementById('bookingsListContainer');
        if (filtered.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <h3>${bookings.length === 0 ? 'No bookings available' : 'No matching bookings found'}</h3>
                    <p>${bookings.length === 0
                        ? 'Bookings placed by customers will appear here.'
                        : 'Try changing your search query or booking status filter.'}</p>
                </div>
            `;
            return;
        }

        container.innerHTML = `
            <div class="table-wrap">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Booking ID</th>
                            <th>Customer</th>
                            <th>Provider</th>
                            <th>Service</th>
                            <th>Date &amp; Time</th>
                            <th>Location</th>
                            <th>Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${filtered.map((b) => {
                            const providerName = providerMap.get(Number(b.provider_id)) || `Provider #${b.provider_id}`;
                            return `
                                <tr>
                                    <td><strong>${FixoraUI.escapeHtml(b.booking_code || `#${b.id}`)}</strong></td>
                                    <td>
                                        <div><strong>${FixoraUI.escapeHtml(b.customer_name)}</strong></div>
                                        <small style="color: var(--text);">${FixoraUI.escapeHtml(b.customer_phone || '')}</small>
                                    </td>
                                    <td>${FixoraUI.escapeHtml(providerName)}</td>
                                    <td>${FixoraUI.escapeHtml(b.service_name)}</td>
                                    <td>
                                        <div>${FixoraUI.formatDate(b.booking_date)}</div>
                                        <small style="color: var(--text);">${FixoraUI.formatTime(b.booking_time)}</small>
                                    </td>
                                    <td style="max-width: 190px;">${FixoraUI.escapeHtml(b.customer_address || 'Not provided')}</td>
                                    <td><span class="status-badge ${FixoraUI.escapeHtml(b.status)}">${FixoraUI.escapeHtml(b.status)}</span></td>
                                    <td>
                                        <div class="table-actions">
                                            <button type="button" class="btn btn-sm btn-primary-soft" data-view-booking="${b.id}">Details</button>
                                            <select class="status-update-select" data-booking-status-select="${b.id}" aria-label="Change status for ${FixoraUI.escapeHtml(b.booking_code || b.id)}">
                                                ${BOOKING_STATUSES.map((st) => `
                                                    <option value="${st}" ${b.status === st ? 'selected' : ''}>${st}</option>
                                                `).join('')}
                                            </select>
                                        </div>
                                    </td>
                                </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>
            </div>
        `;
    }

    function renderReviews() {
        const reviews = readJSON(KEYS.REVIEWS, []);
        const providers = readJSON(KEYS.PROVIDERS, []);
        const bookings = readJSON(KEYS.BOOKINGS, []);

        const providerMap = new Map(providers.map((p) => [Number(p.id), p.full_name]));
        const bookingMap = new Map(bookings.map((b) => [Number(b.id), b]));

        document.getElementById('tabReviewsCount').textContent = reviews.length;

        const q = state.reviewSearch.trim().toLowerCase();
        const filtered = reviews
            .map((r) => {
                const booking = bookingMap.get(Number(r.booking_id));
                const providerName = providerMap.get(Number(r.provider_id)) || `Provider #${r.provider_id}`;
                const serviceName = r.service_name || (booking ? booking.service_name : '');
                return { ...r, providerName, serviceName, status: r.status || 'Published' };
            })
            .filter((r) => {
                const matchesRating = state.reviewRatingFilter === 0 || Number(r.rating) === state.reviewRatingFilter;
                const matchesSearch =
                    !q ||
                    String(r.customer_name || '').toLowerCase().includes(q) ||
                    r.providerName.toLowerCase().includes(q) ||
                    String(r.serviceName || '').toLowerCase().includes(q) ||
                    String(r.comment || '').toLowerCase().includes(q);
                return matchesRating && matchesSearch;
            })
            .sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));

        const container = document.getElementById('reviewsListContainer');
        if (filtered.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <h3>${reviews.length === 0 ? 'No customer reviews yet' : 'No matching reviews found'}</h3>
                    <p>${reviews.length === 0
                        ? 'Customer reviews submitted for completed bookings will appear here.'
                        : 'Try adjusting your rating filter or search text.'}</p>
                </div>
            `;
            return;
        }

        container.innerHTML = filtered.map((r) => {
            const starsCount = Math.max(0, Math.min(5, Number(r.rating) || 0));
            const stars = '★'.repeat(starsCount) + '☆'.repeat(5 - starsCount);
            const isHidden = r.status === 'Hidden';
            const toggleLabel = isHidden ? 'Show Review' : 'Hide Review';
            const nextStatus = isHidden ? 'Published' : 'Hidden';

            return `
                <article class="review-card-admin">
                    <div class="review-card-main">
                        <div class="review-card-top">
                            <strong>${FixoraUI.escapeHtml(r.customer_name)}</strong>
                            <span style="color: var(--text); font-size: 13px;">&rarr; ${FixoraUI.escapeHtml(r.providerName)}</span>
                            ${r.serviceName ? `<span class="service-category-pill" style="margin:0;">${FixoraUI.escapeHtml(r.serviceName)}</span>` : ''}
                            <span class="rating-stars" style="font-size: 15px; margin: 0;">${stars}</span>
                            <span class="status-badge ${FixoraUI.escapeHtml(r.status)}">${FixoraUI.escapeHtml(r.status)}</span>
                        </div>
                        <p class="review-comment-text">${FixoraUI.escapeHtml(r.comment)}</p>
                        <div class="review-meta-line">
                            Posted on ${FixoraUI.formatDate(r.created_at)}
                            ${r.booking_id ? ` &bull; Booking #${FixoraUI.escapeHtml(r.booking_id)}` : ''}
                        </div>
                    </div>

                    <div class="review-card-actions">
                        <button type="button" class="btn btn-sm btn-primary-soft" data-view-review="${r.id}">View Details</button>
                        <button type="button" class="btn btn-sm ${isHidden ? 'btn-success-soft' : 'btn-outline'}" data-moderate-review="${r.id}" data-next-status="${nextStatus}">${toggleLabel}</button>
                        <button type="button" class="btn btn-sm btn-danger-soft" data-remove-review="${r.id}">Remove</button>
                    </div>
                </article>
            `;
        }).join('');
    }

    function openBookingDetailsModal(bookingId) {
        const bookings = readJSON(KEYS.BOOKINGS, []);
        const providers = readJSON(KEYS.PROVIDERS, []);
        const b = bookings.find((item) => Number(item.id) === Number(bookingId));
        if (!b) return;

        const provider = providers.find((p) => Number(p.id) === Number(b.provider_id));
        const providerName = provider ? provider.full_name : `Provider #${b.provider_id}`;

        document.getElementById('detailsModalTitle').textContent = `Booking ${b.booking_code || `#${b.id}`}`;
        document.getElementById('detailsModalBody').innerHTML = `
            <div class="details-grid">
                <div class="detail-item">
                    <span>Booking ID</span>
                    <strong>${FixoraUI.escapeHtml(b.booking_code || `#${b.id}`)}</strong>
                </div>
                <div class="detail-item">
                    <span>Status</span>
                    <span class="status-badge ${FixoraUI.escapeHtml(b.status)}">${FixoraUI.escapeHtml(b.status)}</span>
                </div>
                <div class="detail-item">
                    <span>Customer Name</span>
                    <strong>${FixoraUI.escapeHtml(b.customer_name)}</strong>
                </div>
                <div class="detail-item">
                    <span>Customer Phone</span>
                    <strong>${FixoraUI.escapeHtml(b.customer_phone || 'N/A')}</strong>
                </div>
                <div class="detail-item">
                    <span>Service Provider</span>
                    <strong>${FixoraUI.escapeHtml(providerName)}</strong>
                </div>
                <div class="detail-item">
                    <span>Service Name</span>
                    <strong>${FixoraUI.escapeHtml(b.service_name)}</strong>
                </div>
                <div class="detail-item">
                    <span>Scheduled Date &amp; Time</span>
                    <strong>${FixoraUI.formatDate(b.booking_date)} at ${FixoraUI.formatTime(b.booking_time)}</strong>
                </div>
                <div class="detail-item">
                    <span>Total Amount</span>
                    <strong>${FixoraUI.formatPKR(b.total_price || 0)}</strong>
                </div>
                <div class="detail-item full">
                    <span>Customer Location</span>
                    <strong>${FixoraUI.escapeHtml(b.customer_address || 'Not provided')}</strong>
                </div>
                ${b.customer_notes ? `
                    <div class="detail-item full">
                        <span>Customer Notes</span>
                        <strong>${FixoraUI.escapeHtml(b.customer_notes)}</strong>
                    </div>
                ` : ''}
            </div>
            <div class="modal-footer-actions">
                <button type="button" class="btn btn-outline btn-sm" id="closeDetailsFooterBtn">Close</button>
            </div>
        `;

        document.getElementById('closeDetailsFooterBtn').addEventListener('click', closeDetailsModal);
        const modal = document.getElementById('detailsModal');
        modal.classList.add('open');
        modal.setAttribute('aria-hidden', 'false');
    }

    function openReviewDetailsModal(reviewId) {
        const reviews = readJSON(KEYS.REVIEWS, []);
        const providers = readJSON(KEYS.PROVIDERS, []);
        const bookings = readJSON(KEYS.BOOKINGS, []);

        const r = reviews.find((item) => Number(item.id) === Number(reviewId));
        if (!r) return;

        const provider = providers.find((p) => Number(p.id) === Number(r.provider_id));
        const booking = bookings.find((b) => Number(b.id) === Number(r.booking_id));
        const serviceName = r.service_name || (booking ? booking.service_name : 'N/A');
        const stars = '★'.repeat(Math.max(0, Math.min(5, Number(r.rating) || 0))) +
            '☆'.repeat(5 - Math.max(0, Math.min(5, Number(r.rating) || 0)));
        const status = r.status || 'Published';

        document.getElementById('detailsModalTitle').textContent = 'Review Details';
        document.getElementById('detailsModalBody').innerHTML = `
            <div class="details-grid">
                <div class="detail-item">
                    <span>Customer</span>
                    <strong>${FixoraUI.escapeHtml(r.customer_name)}</strong>
                </div>
                <div class="detail-item">
                    <span>Review Status</span>
                    <span class="status-badge ${FixoraUI.escapeHtml(status)}">${FixoraUI.escapeHtml(status)}</span>
                </div>
                <div class="detail-item">
                    <span>Service Provider</span>
                    <strong>${FixoraUI.escapeHtml(provider ? provider.full_name : `Provider #${r.provider_id}`)}</strong>
                </div>
                <div class="detail-item">
                    <span>Service</span>
                    <strong>${FixoraUI.escapeHtml(serviceName)}</strong>
                </div>
                <div class="detail-item">
                    <span>Rating</span>
                    <strong class="rating-stars" style="margin:0;">${stars} (${r.rating}/5)</strong>
                </div>
                <div class="detail-item">
                    <span>Review Date</span>
                    <strong>${FixoraUI.formatDate(r.created_at)}</strong>
                </div>
                <div class="detail-item full">
                    <span>Review Text</span>
                    <strong>${FixoraUI.escapeHtml(r.comment)}</strong>
                </div>
            </div>
            <div class="modal-footer-actions">
                <button type="button" class="btn btn-outline btn-sm" id="closeDetailsFooterBtn">Close</button>
            </div>
        `;

        document.getElementById('closeDetailsFooterBtn').addEventListener('click', closeDetailsModal);
        const modal = document.getElementById('detailsModal');
        modal.classList.add('open');
        modal.setAttribute('aria-hidden', 'false');
    }

    function complaintBadgeClass(status) {
        if (status === 'Under Review') return 'UnderReview';
        return status || 'Pending';
    }

    function pushComplaintNotification(eventKey, type, title, message, link, relatedId) {
        const notifications = readJSON(KEYS.ADMIN_NOTIFICATIONS, []);
        if (notifications.some((n) => n.event_key === eventKey)) return;
        const nextId = notifications.length ? Math.max(...notifications.map((n) => Number(n.id) || 0)) + 1 : 1;
        notifications.unshift({
            id: nextId,
            event_key: eventKey,
            type,
            title,
            message,
            link,
            related_id: relatedId,
            is_read: false,
            created_at: new Date().toISOString(),
        });
        writeJSON(KEYS.ADMIN_NOTIFICATIONS, notifications);
    }

    function renderComplaints() {
        const complaints = readJSON(KEYS.COMPLAINTS, []);
        const providers = readJSON(KEYS.PROVIDERS, []);
        const bookings = readJSON(KEYS.BOOKINGS, []);
        const customers = readJSON(KEYS.CUSTOMERS, []);

        const providerMap = new Map(providers.map((p) => [Number(p.id), p]));
        const bookingMap = new Map(bookings.map((b) => [Number(b.id), b]));
        const customerMap = new Map(customers.map((c) => [Number(c.id), c]));

        document.getElementById('tabComplaintsCount').textContent = complaints.length;

        const counts = { All: complaints.length, Pending: 0, 'Under Review': 0, Resolved: 0, Rejected: 0 };
        complaints.forEach((c) => {
            const st = c.status || 'Pending';
            if (counts[st] !== undefined) counts[st] += 1;
        });

        document.getElementById('cCountAll').textContent = `(${counts.All})`;
        document.getElementById('cCountPending').textContent = `(${counts.Pending})`;
        document.getElementById('cCountUnderReview').textContent = `(${counts['Under Review']})`;
        document.getElementById('cCountResolved').textContent = `(${counts.Resolved})`;
        document.getElementById('cCountRejected').textContent = `(${counts.Rejected})`;

        const q = state.complaintSearch.trim().toLowerCase();
        const filtered = complaints
            .map((c) => {
                const booking = bookingMap.get(Number(c.booking_id));
                const provider = providerMap.get(Number(c.provider_id));
                const customer = customerMap.get(Number(c.customer_id));
                const customerName = c.customer_name || (customer ? customer.full_name : '') || (booking ? booking.customer_name : 'Customer');
                const providerName = c.provider_name || (provider ? provider.full_name : 'Provider');
                const bookingCode = c.booking_code || (booking ? booking.booking_code : (c.booking_id ? `#${c.booking_id}` : 'N/A'));
                const code = c.complaint_code || `CMP-${c.id}`;
                return {
                    ...c,
                    status: c.status || 'Pending',
                    customerName,
                    providerName,
                    bookingCode,
                    code,
                };
            })
            .filter((c) => {
                const matchesStatus = state.complaintStatusFilter === 'All' || c.status === state.complaintStatusFilter;
                const matchesSearch =
                    !q ||
                    c.code.toLowerCase().includes(q) ||
                    c.customerName.toLowerCase().includes(q) ||
                    c.providerName.toLowerCase().includes(q) ||
                    String(c.subject || '').toLowerCase().includes(q) ||
                    c.bookingCode.toLowerCase().includes(q);
                return matchesStatus && matchesSearch;
            })
            .sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));

        const container = document.getElementById('complaintsListContainer');
        if (filtered.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <h3>${complaints.length === 0 ? 'No customer complaints submitted' : 'No matching complaints found'}</h3>
                    <p>${complaints.length === 0
                        ? 'Customer complaints and booking disputes will appear here when submitted.'
                        : 'Try adjusting your search query or complaint status filter.'}</p>
                </div>
            `;
            return;
        }

        container.innerHTML = `
            <div class="table-wrap">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Complaint ID</th>
                            <th>Customer</th>
                            <th>Provider</th>
                            <th>Booking ID</th>
                            <th>Subject</th>
                            <th>Submitted</th>
                            <th>Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${filtered.map((c) => `
                            <tr>
                                <td><strong>${FixoraUI.escapeHtml(c.code)}</strong></td>
                                <td>${FixoraUI.escapeHtml(c.customerName)}</td>
                                <td>${FixoraUI.escapeHtml(c.providerName)}</td>
                                <td><span class="booking-code">${FixoraUI.escapeHtml(c.bookingCode)}</span></td>
                                <td style="max-width: 220px;">
                                    <strong>${FixoraUI.escapeHtml(c.subject || 'General Complaint')}</strong>
                                    <div style="font-size: 12px; color: var(--text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                                        ${FixoraUI.escapeHtml(c.description || '')}
                                    </div>
                                </td>
                                <td>${c.created_at ? FixoraUI.formatDate(c.created_at) : 'N/A'}</td>
                                <td><span class="status-badge ${complaintBadgeClass(c.status)}">${FixoraUI.escapeHtml(c.status)}</span></td>
                                <td>
                                    <div class="table-actions">
                                        <button type="button" class="btn btn-sm btn-primary-soft" data-view-complaint="${c.id}">View Details</button>
                                        ${c.status === 'Pending' ? `<button type="button" class="btn btn-sm btn-outline" data-review-complaint="${c.id}">Under Review</button>` : ''}
                                        ${c.status !== 'Resolved' ? `<button type="button" class="btn btn-sm btn-success-soft" data-resolve-complaint="${c.id}">Resolve</button>` : ''}
                                        ${c.status !== 'Rejected' ? `<button type="button" class="btn btn-sm btn-danger-soft" data-reject-complaint="${c.id}">Reject</button>` : ''}
                                    </div>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;
    }

    function openComplaintDetailsModal(complaintId) {
        const complaints = readJSON(KEYS.COMPLAINTS, []);
        const providers = readJSON(KEYS.PROVIDERS, []);
        const bookings = readJSON(KEYS.BOOKINGS, []);
        const customers = readJSON(KEYS.CUSTOMERS, []);

        const c = complaints.find((item) => Number(item.id) === Number(complaintId));
        if (!c) return;

        const booking = bookings.find((b) => Number(b.id) === Number(c.booking_id));
        const provider = providers.find((p) => Number(p.id) === Number(c.provider_id));
        const customer = customers.find((u) => Number(u.id) === Number(c.customer_id));

        const code = c.complaint_code || `CMP-${c.id}`;
        const status = c.status || 'Pending';
        const customerName = c.customer_name || (customer ? customer.full_name : '') || (booking ? booking.customer_name : 'N/A');
        const customerContact = (customer && (customer.email || customer.phone)) || (booking && (booking.customer_email || booking.customer_phone)) || 'N/A';
        const providerName = c.provider_name || (provider ? provider.full_name : 'N/A');
        const providerContact = provider ? `${provider.service_category || ''} • ${provider.phone || provider.email || ''}` : 'N/A';

        document.getElementById('detailsModalTitle').textContent = `Complaint ${code}`;
        document.getElementById('detailsModalBody').innerHTML = `
            <div class="details-grid">
                <div class="detail-item">
                    <span>Complaint ID</span>
                    <strong>${FixoraUI.escapeHtml(code)}</strong>
                </div>
                <div class="detail-item">
                    <span>Complaint Status</span>
                    <span class="status-badge ${complaintBadgeClass(status)}">${FixoraUI.escapeHtml(status)}</span>
                </div>
                <div class="detail-item">
                    <span>Customer</span>
                    <strong>${FixoraUI.escapeHtml(customerName)}</strong>
                    <div style="font-size: 12px; color: var(--text); margin-top: 2px;">${FixoraUI.escapeHtml(customerContact)}</div>
                </div>
                <div class="detail-item">
                    <span>Service Provider</span>
                    <strong>${FixoraUI.escapeHtml(providerName)}</strong>
                    <div style="font-size: 12px; color: var(--text); margin-top: 2px;">${FixoraUI.escapeHtml(providerContact)}</div>
                </div>
                <div class="detail-item full">
                    <span>Related Booking</span>
                    ${booking ? `
                        <strong>${FixoraUI.escapeHtml(booking.booking_code)} &bull; ${FixoraUI.escapeHtml(booking.service_name)}</strong>
                        <div style="font-size: 12.5px; color: var(--text); margin-top: 3px;">
                            ${FixoraUI.formatDate(booking.booking_date)} at ${FixoraUI.formatTime(booking.booking_time)} &bull;
                            Status: ${FixoraUI.escapeHtml(booking.status)} &bull;
                            ${FixoraUI.formatPKR(booking.total_price || 0)}
                        </div>
                    ` : `<strong>${FixoraUI.escapeHtml(c.booking_code || (c.booking_id ? `Booking #${c.booking_id}` : 'No linked booking'))}</strong>`}
                </div>
                <div class="detail-item full">
                    <span>Subject</span>
                    <strong>${FixoraUI.escapeHtml(c.subject || 'General Complaint')}</strong>
                </div>
                <div class="detail-item full">
                    <span>Complaint Description</span>
                    <strong>${FixoraUI.escapeHtml(c.description || 'No description provided.')}</strong>
                </div>
                <div class="detail-item">
                    <span>Submitted On</span>
                    <strong>${c.created_at ? FixoraUI.formatDate(c.created_at) : 'N/A'}</strong>
                </div>
                <div class="detail-item">
                    <span>Last Updated</span>
                    <strong>${c.resolved_at ? FixoraUI.formatDate(c.resolved_at) : (c.updated_at ? FixoraUI.formatDate(c.updated_at) : 'Not updated yet')}</strong>
                </div>
                <div class="detail-item full">
                    <span>Admin Notes &amp; Resolution</span>
                    <strong>${FixoraUI.escapeHtml(c.admin_note || c.resolution_note || c.rejection_reason || 'No admin notes recorded yet.')}</strong>
                </div>
            </div>
            <div class="modal-footer-actions">
                ${status !== 'Resolved' ? `<button type="button" class="btn btn-sm btn-success-soft" id="modalResolveComplaintBtn">Resolve</button>` : ''}
                ${status !== 'Rejected' ? `<button type="button" class="btn btn-sm btn-danger-soft" id="modalRejectComplaintBtn">Reject</button>` : ''}
                <button type="button" class="btn btn-outline btn-sm" id="closeDetailsFooterBtn">Close</button>
            </div>
        `;

        const resBtn = document.getElementById('modalResolveComplaintBtn');
        if (resBtn) {
            resBtn.addEventListener('click', () => {
                closeDetailsModal();
                openComplaintActionModal(c.id, 'Resolved');
            });
        }
        const rejBtn = document.getElementById('modalRejectComplaintBtn');
        if (rejBtn) {
            rejBtn.addEventListener('click', () => {
                closeDetailsModal();
                openComplaintActionModal(c.id, 'Rejected');
            });
        }
        document.getElementById('closeDetailsFooterBtn').addEventListener('click', closeDetailsModal);
        const modal = document.getElementById('detailsModal');
        modal.classList.add('open');
        modal.setAttribute('aria-hidden', 'false');
    }

    function openComplaintActionModal(complaintId, targetStatus) {
        const complaints = readJSON(KEYS.COMPLAINTS, []);
        const c = complaints.find((item) => Number(item.id) === Number(complaintId));
        if (!c) return;

        const code = c.complaint_code || `CMP-${c.id}`;
        const isReject = targetStatus === 'Rejected';

        document.getElementById('complaintActionId').value = c.id;
        document.getElementById('complaintActionTargetStatus').value = targetStatus;
        document.getElementById('complaintActionTitle').textContent =
            isReject ? `Reject Complaint ${code}` : `Resolve Complaint ${code}`;
        document.getElementById('complaintActionSubtitle').textContent = isReject
            ? 'Provide a clear reason for rejecting this complaint. Booking records will remain unchanged.'
            : 'Add a resolution note summarizing the outcome for this complaint.';
        document.getElementById('complaintNoteLabel').textContent =
            isReject ? 'Rejection Reason' : 'Admin Resolution Note';
        document.getElementById('complaintAdminNoteInput').value = c.admin_note || c.resolution_note || '';
        document.getElementById('complaintActionError').textContent = '';

        const submitBtn = document.getElementById('submitComplaintActionBtn');
        submitBtn.className = `btn btn-sm ${isReject ? 'btn-danger-soft' : 'btn-success-soft'}`;
        submitBtn.textContent = isReject ? 'Confirm Rejection' : 'Mark as Resolved';

        const modal = document.getElementById('complaintActionModal');
        modal.classList.add('open');
        modal.setAttribute('aria-hidden', 'false');
        document.getElementById('complaintAdminNoteInput').focus();
    }

    function closeComplaintActionModal() {
        const modal = document.getElementById('complaintActionModal');
        modal.classList.remove('open');
        modal.setAttribute('aria-hidden', 'true');
    }

    function handleComplaintActionSubmit(e) {
        e.preventDefault();
        const complaintId = Number(document.getElementById('complaintActionId').value);
        const targetStatus = document.getElementById('complaintActionTargetStatus').value;
        const note = document.getElementById('complaintAdminNoteInput').value.trim();
        const errorEl = document.getElementById('complaintActionError');

        if (!note || note.length < 5) {
            errorEl.textContent = 'Please enter a note or reason (at least 5 characters).';
            return;
        }

        const complaints = readJSON(KEYS.COMPLAINTS, []);
        const idx = complaints.findIndex((c) => Number(c.id) === complaintId);
        if (idx === -1) {
            FixoraUI.showToast('Complaint not found.', 'error');
            closeComplaintActionModal();
            return;
        }

        const nowIso = new Date().toISOString();
        const code = complaints[idx].complaint_code || `CMP-${complaints[idx].id}`;
        complaints[idx] = {
            ...complaints[idx],
            status: targetStatus,
            admin_note: note,
            resolution_note: targetStatus === 'Resolved' ? note : (complaints[idx].resolution_note || ''),
            rejection_reason: targetStatus === 'Rejected' ? note : (complaints[idx].rejection_reason || ''),
            updated_at: nowIso.slice(0, 10),
            resolved_at: nowIso.slice(0, 10),
        };
        writeJSON(KEYS.COMPLAINTS, complaints);

        pushComplaintNotification(
            `complaint_${targetStatus}_${complaints[idx].id}_${nowIso}`,
            'complaint_decision',
            `Complaint ${targetStatus}`,
            `Complaint ${code} was marked as ${targetStatus}.`,
            '../Manage%20Bookings%20%26%20Reviews/manage-bookings-reviews.html#complaints',
            complaints[idx].id
        );

        FixoraUI.showToast(`Complaint ${code} marked as ${targetStatus}.`, 'success');
        closeComplaintActionModal();
        renderComplaints();
    }

    function closeDetailsModal() {
        const modal = document.getElementById('detailsModal');
        modal.classList.remove('open');
        modal.setAttribute('aria-hidden', 'true');
    }

    function openConfirmModal({ title, message, confirmLabel, btnClass, onConfirm }) {
        document.getElementById('confirmModalTitle').textContent = title;
        document.getElementById('confirmModalMessage').textContent = message;
        const proceedBtn = document.getElementById('proceedConfirmBtn');
        proceedBtn.textContent = confirmLabel;
        proceedBtn.className = `btn btn-sm ${btnClass || ''}`;
        state.pendingAction = onConfirm;

        const modal = document.getElementById('confirmModal');
        modal.classList.add('open');
        modal.setAttribute('aria-hidden', 'false');
    }

    function closeConfirmModal() {
        state.pendingAction = null;
        const modal = document.getElementById('confirmModal');
        modal.classList.remove('open');
        modal.setAttribute('aria-hidden', 'true');
        renderBookings();
    }

    document.addEventListener('DOMContentLoaded', () => {
        const admin = requireAdminAuth();
        if (!admin) return;
        initChrome(admin);

        // Handle URL hash (#reviews / #bookings) & ?status=Pending
        const params = new URLSearchParams(window.location.search);
        const searchParam = params.get('search');
        if (searchParam) {
            state.bookingSearch = searchParam;
            state.reviewSearch = searchParam;
            document.getElementById('bookingSearchInput').value = searchParam;
            document.getElementById('reviewSearchInput').value = searchParam;
        }
        const statusParam = params.get('status');
        if (statusParam && BOOKING_STATUSES.includes(statusParam)) {
            state.bookingStatusFilter = statusParam;
            document.querySelectorAll('#bookingStatusTabs .filter-tab').forEach((tab) => {
                tab.classList.toggle('active', tab.dataset.status === statusParam);
            });
        }
        if (window.location.hash === '#reviews') {
            switchSection('reviews');
        } else if (window.location.hash === '#complaints') {
            switchSection('complaints');
        }
        const cStatusParam = params.get('complaintStatus');
        if (cStatusParam && COMPLAINT_STATUSES.includes(cStatusParam)) {
            state.complaintStatusFilter = cStatusParam;
            document.querySelectorAll('#complaintStatusTabs .filter-tab').forEach((tab) => {
                tab.classList.toggle('active', tab.dataset.cstatus === cStatusParam);
            });
            switchSection('complaints');
        }

        document.querySelectorAll('.section-tab').forEach((tab) => {
            tab.addEventListener('click', () => {
                switchSection(tab.dataset.section);
            });
        });

        document.querySelectorAll('#bookingStatusTabs .filter-tab').forEach((tab) => {
            tab.addEventListener('click', () => {
                document.querySelectorAll('#bookingStatusTabs .filter-tab').forEach((t) => t.classList.remove('active'));
                tab.classList.add('active');
                state.bookingStatusFilter = tab.dataset.status;
                renderBookings();
            });
        });

        document.getElementById('bookingSearchInput').addEventListener('input', (e) => {
            state.bookingSearch = e.target.value;
            renderBookings();
        });

        document.querySelectorAll('#reviewRatingTabs .filter-tab').forEach((tab) => {
            tab.addEventListener('click', () => {
                document.querySelectorAll('#reviewRatingTabs .filter-tab').forEach((t) => t.classList.remove('active'));
                tab.classList.add('active');
                state.reviewRatingFilter = Number(tab.dataset.rating || 0);
                renderReviews();
            });
        });

        document.getElementById('reviewSearchInput').addEventListener('input', (e) => {
            state.reviewSearch = e.target.value;
            renderReviews();
        });

        document.querySelectorAll('#complaintStatusTabs .filter-tab').forEach((tab) => {
            tab.addEventListener('click', () => {
                document.querySelectorAll('#complaintStatusTabs .filter-tab').forEach((t) => t.classList.remove('active'));
                tab.classList.add('active');
                state.complaintStatusFilter = tab.dataset.cstatus;
                renderComplaints();
            });
        });

        document.getElementById('complaintSearchInput').addEventListener('input', (e) => {
            state.complaintSearch = e.target.value;
            renderComplaints();
        });

        document.addEventListener('change', (e) => {
            const select = e.target.closest('[data-booking-status-select]');
            if (!select) return;

            const bookingId = Number(select.dataset.bookingStatusSelect);
            const newStatus = select.value;
            const bookings = readJSON(KEYS.BOOKINGS, []);
            const target = bookings.find((b) => Number(b.id) === bookingId);
            if (!target || target.status === newStatus) return;

            openConfirmModal({
                title: 'Update Booking Status',
                message: `Change status of booking ${target.booking_code || `#${target.id}`} from "${target.status}" to "${newStatus}"?`,
                confirmLabel: `Set to ${newStatus}`,
                btnClass: newStatus === 'Rejected' ? 'btn-danger-soft' : '',
                onConfirm: () => {
                    const latest = readJSON(KEYS.BOOKINGS, []);
                    const idx = latest.findIndex((b) => Number(b.id) === bookingId);
                    if (idx !== -1) {
                        latest[idx] = { ...latest[idx], status: newStatus };
                        writeJSON(KEYS.BOOKINGS, latest);
                        FixoraUI.showToast(`Booking ${latest[idx].booking_code || `#${bookingId}`} updated to ${newStatus}.`, 'success');
                    }
                    renderBookings();
                },
            });
        });

        document.addEventListener('click', (e) => {
            const viewBookingBtn = e.target.closest('[data-view-booking]');
            if (viewBookingBtn) {
                openBookingDetailsModal(viewBookingBtn.dataset.viewBooking);
                return;
            }

            const viewReviewBtn = e.target.closest('[data-view-review]');
            if (viewReviewBtn) {
                openReviewDetailsModal(viewReviewBtn.dataset.viewReview);
                return;
            }

            const modBtn = e.target.closest('[data-moderate-review]');
            if (modBtn) {
                const reviewId = Number(modBtn.dataset.moderateReview);
                const nextStatus = modBtn.dataset.nextStatus;
                const actionLabel = nextStatus === 'Hidden' ? 'Hide' : 'Show';

                openConfirmModal({
                    title: `${actionLabel} Review`,
                    message: `Are you sure you want to ${actionLabel.toLowerCase()} this customer review?`,
                    confirmLabel: `Yes, ${actionLabel}`,
                    btnClass: nextStatus === 'Hidden' ? 'btn-danger-soft' : 'btn-success-soft',
                    onConfirm: () => {
                        const reviews = readJSON(KEYS.REVIEWS, []);
                        const idx = reviews.findIndex((r) => Number(r.id) === reviewId);
                        if (idx !== -1) {
                            reviews[idx] = { ...reviews[idx], status: nextStatus };
                            writeJSON(KEYS.REVIEWS, reviews);
                            FixoraUI.showToast(`Review has been ${nextStatus === 'Hidden' ? 'hidden' : 'restored to Published'}.`, 'success');
                        }
                        renderReviews();
                    },
                });
                return;
            }

            const removeBtn = e.target.closest('[data-remove-review]');
            if (removeBtn) {
                const reviewId = Number(removeBtn.dataset.removeReview);
                openConfirmModal({
                    title: 'Remove Review',
                    message: 'Are you sure you want to permanently remove this review? This action cannot be undone.',
                    confirmLabel: 'Yes, Remove',
                    btnClass: 'btn-danger-soft',
                    onConfirm: () => {
                        const reviews = readJSON(KEYS.REVIEWS, []);
                        const updated = reviews.filter((r) => Number(r.id) !== reviewId);
                        writeJSON(KEYS.REVIEWS, updated);
                        FixoraUI.showToast('Review permanently removed.', 'success');
                        renderReviews();
                    },
                });
                return;
            }

            const viewComplaintBtn = e.target.closest('[data-view-complaint]');
            if (viewComplaintBtn) {
                openComplaintDetailsModal(viewComplaintBtn.dataset.viewComplaint);
                return;
            }

            const reviewComplaintBtn = e.target.closest('[data-review-complaint]');
            if (reviewComplaintBtn) {
                const complaintId = Number(reviewComplaintBtn.dataset.reviewComplaint);
                openConfirmModal({
                    title: 'Mark Complaint Under Review',
                    message: 'Move this complaint to "Under Review" while you investigate?',
                    confirmLabel: 'Mark Under Review',
                    btnClass: '',
                    onConfirm: () => {
                        const complaints = readJSON(KEYS.COMPLAINTS, []);
                        const idx = complaints.findIndex((c) => Number(c.id) === complaintId);
                        if (idx !== -1) {
                            complaints[idx] = {
                                ...complaints[idx],
                                status: 'Under Review',
                                updated_at: new Date().toISOString().slice(0, 10),
                            };
                            writeJSON(KEYS.COMPLAINTS, complaints);
                            FixoraUI.showToast('Complaint marked as Under Review.', 'success');
                        }
                        renderComplaints();
                    },
                });
                return;
            }

            const resolveComplaintBtn = e.target.closest('[data-resolve-complaint]');
            if (resolveComplaintBtn) {
                openComplaintActionModal(resolveComplaintBtn.dataset.resolveComplaint, 'Resolved');
                return;
            }

            const rejectComplaintBtn = e.target.closest('[data-reject-complaint]');
            if (rejectComplaintBtn) {
                openComplaintActionModal(rejectComplaintBtn.dataset.rejectComplaint, 'Rejected');
            }
        });

        document.getElementById('closeDetailsModal').addEventListener('click', closeDetailsModal);
        document.getElementById('detailsModal').addEventListener('click', (e) => {
            if (e.target.id === 'detailsModal') closeDetailsModal();
        });

        document.getElementById('closeConfirmModal').addEventListener('click', closeConfirmModal);
        document.getElementById('cancelConfirmBtn').addEventListener('click', closeConfirmModal);
        document.getElementById('proceedConfirmBtn').addEventListener('click', () => {
            const fn = state.pendingAction;
            state.pendingAction = null;
            const modal = document.getElementById('confirmModal');
            modal.classList.remove('open');
            modal.setAttribute('aria-hidden', 'true');
            if (typeof fn === 'function') fn();
        });
        document.getElementById('confirmModal').addEventListener('click', (e) => {
            if (e.target.id === 'confirmModal') closeConfirmModal();
        });

        document.getElementById('closeComplaintActionModal').addEventListener('click', closeComplaintActionModal);
        document.getElementById('cancelComplaintActionBtn').addEventListener('click', closeComplaintActionModal);
        document.getElementById('complaintActionForm').addEventListener('submit', handleComplaintActionSubmit);
        document.getElementById('complaintActionModal').addEventListener('click', (e) => {
            if (e.target.id === 'complaintActionModal') closeComplaintActionModal();
        });

        renderBookings();
        renderReviews();
        renderComplaints();

        window.addEventListener('storage', () => {
            renderBookings();
            renderReviews();
            renderComplaints();
        });
    });
})();
