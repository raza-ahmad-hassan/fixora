/**
 * Fixora Admin - Manage Customers & Providers Logic (localStorage)
 */

(function () {
    const KEYS = {
        ADMIN_SESSION: 'fixora_admin_session',
        PROVIDERS: 'fixora_providers',
        CUSTOMERS: 'fixora_customers',
        DELETED_CUSTOMERS: 'fixora_deleted_customers',
        SERVICES: 'fixora_provider_services',
        BOOKINGS: 'fixora_bookings',
        REVIEWS: 'fixora_reviews',
        COMPLAINTS: 'fixora_complaints',
        ADMIN_NOTIFICATIONS: 'fixora_admin_notifications',
    };

    const VERIFICATION_STATUSES = ['Pending Verification', 'Verified', 'Rejected'];

    let state = {
        typeFilter: 'All',
        statusFilter: 'All',
        verificationFilter: 'All',
        searchQuery: '',
        pendingAction: null,
        rejectTargetProviderId: null,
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

    function syncCustomersFromBookings() {
        const bookings = readJSON(KEYS.BOOKINGS, []);
        const deletedIds = new Set(readJSON(KEYS.DELETED_CUSTOMERS, []).map((id) => Number(id)));
        let customers = readJSON(KEYS.CUSTOMERS, null);
        if (!Array.isArray(customers)) customers = [];

        const existingById = new Map(customers.map((c) => [Number(c.id), c]));
        let changed = false;

        bookings.forEach((b) => {
            const cid = Number(b.customer_id);
            if (!cid || existingById.has(cid) || deletedIds.has(cid)) return;
            const newCustomer = {
                id: cid,
                full_name: b.customer_name || `Customer #${cid}`,
                email: b.customer_email || '',
                phone: b.customer_phone || '',
                address: b.customer_address || '',
                status: 'Active',
                created_at: b.created_at || b.booking_date || new Date().toISOString().slice(0, 10),
            };
            customers.push(newCustomer);
            existingById.set(cid, newCustomer);
            changed = true;
        });

        if (changed || localStorage.getItem(KEYS.CUSTOMERS) === null) {
            writeJSON(KEYS.CUSTOMERS, customers);
        }
        return customers;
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

    function getProviderVerificationStatus(provider) {
        if (provider.verification_status && VERIFICATION_STATUSES.includes(provider.verification_status)) {
            return provider.verification_status;
        }
        return Number(provider.id) === 1 ? 'Verified' : 'Pending Verification';
    }

    function verificationBadgeClass(vStatus) {
        if (vStatus === 'Verified') return 'Verified';
        if (vStatus === 'Rejected') return 'Rejected';
        return 'PendingVerification';
    }

    function matchesSearchAndStatus(user, isProvider = false) {
        const status = user.status || 'Active';
        if (state.statusFilter !== 'All' && status !== state.statusFilter) {
            return false;
        }

        if (isProvider && state.verificationFilter !== 'All') {
            if (getProviderVerificationStatus(user) !== state.verificationFilter) {
                return false;
            }
        }

        const q = state.searchQuery.trim().toLowerCase();
        if (!q) return true;

        const name = String(user.full_name || '').toLowerCase();
        const email = String(user.email || '').toLowerCase();
        return name.includes(q) || email.includes(q);
    }

    function renderUsers() {
        const customers = syncCustomersFromBookings();
        const providers = readJSON(KEYS.PROVIDERS, []);

        document.getElementById('customerCountBadge').textContent = `(${customers.length})`;
        document.getElementById('providerCountBadge').textContent = `(${providers.length})`;

        const customersSection = document.getElementById('customersSection');
        const providersSection = document.getElementById('providersSection');

        customersSection.style.display =
            state.typeFilter === 'All' || state.typeFilter === 'Customer' ? 'block' : 'none';
        providersSection.style.display =
            state.typeFilter === 'All' || state.typeFilter === 'Provider' ? 'block' : 'none';

        const filteredCustomers = customers.filter((c) => matchesSearchAndStatus(c, false));
        const filteredProviders = providers.filter((p) => matchesSearchAndStatus(p, true));

        document.getElementById('customersShowingLabel').textContent =
            `${filteredCustomers.length} ${filteredCustomers.length === 1 ? 'customer' : 'customers'}`;
        document.getElementById('providersShowingLabel').textContent =
            `${filteredProviders.length} ${filteredProviders.length === 1 ? 'provider' : 'providers'}`;

        renderCustomersTable(filteredCustomers, customers.length);
        renderProvidersTable(filteredProviders, providers.length);
    }

    function renderCustomersTable(customers, totalCount) {
        const container = document.getElementById('customersTableContainer');
        const bookings = readJSON(KEYS.BOOKINGS, []);
        if (customers.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <h3>${totalCount === 0 ? 'No member records found' : 'No matching members'}</h3>
                    <p>${totalCount === 0
                        ? 'Members will appear here once customers register or place a booking on Fixora.'
                        : 'Try adjusting your search query or account status filter.'}</p>
                </div>
            `;
            return;
        }

        container.innerHTML = `
            <div class="table-wrap">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Member ID</th>
                            <th>Full Name</th>
                            <th>Email Address</th>
                            <th>Phone Number</th>
                            <th>Registration Date</th>
                            <th>Account Status</th>
                            <th>Total Bookings</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${customers.map((c) => {
                            const status = c.status || 'Active';
                            const nextStatus = status === 'Active' ? 'Inactive' : 'Active';
                            const toggleLabel = status === 'Active' ? 'Deactivate' : 'Activate';
                            const toggleBtnClass = status === 'Active' ? 'btn-danger-soft' : 'btn-success-soft';
                            const bookingCount = bookings.filter((b) => Number(b.customer_id) === Number(c.id)).length;
                            return `
                                <tr>
                                    <td><strong>#${FixoraUI.escapeHtml(c.id)}</strong></td>
                                    <td class="user-name-cell">
                                        <strong>${FixoraUI.escapeHtml(c.full_name)}</strong>
                                    </td>
                                    <td>${FixoraUI.escapeHtml(c.email || 'Not provided')}</td>
                                    <td>${FixoraUI.escapeHtml(c.phone || 'Not provided')}</td>
                                    <td>${c.created_at ? FixoraUI.formatDate(c.created_at) : 'N/A'}</td>
                                    <td><span class="status-badge ${FixoraUI.escapeHtml(status)}">${FixoraUI.escapeHtml(status)}</span></td>
                                    <td><strong>${bookingCount}</strong></td>
                                    <td>
                                        <div class="table-actions">
                                            <button type="button" class="btn btn-sm btn-primary-soft" data-view-user="customer" data-id="${c.id}">View Details</button>
                                            <button type="button" class="btn btn-sm ${toggleBtnClass}" data-toggle-user="customer" data-id="${c.id}" data-next-status="${nextStatus}">${toggleLabel}</button>
                                            <button type="button" class="btn btn-sm btn-danger-soft" data-delete-member="${c.id}">Delete</button>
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

    function renderProvidersTable(providers, totalCount) {
        const container = document.getElementById('providersTableContainer');
        if (providers.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <h3>${totalCount === 0 ? 'No service providers found' : 'No matching service providers'}</h3>
                    <p>${totalCount === 0
                        ? 'Service providers will appear here once they create a Fixora provider account.'
                        : 'Try adjusting your search query, verification filter, or account status filter.'}</p>
                </div>
            `;
            return;
        }

        container.innerHTML = `
            <div class="table-wrap">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Provider ID</th>
                            <th>Full Name</th>
                            <th>Email</th>
                            <th>Phone Number</th>
                            <th>Service Category</th>
                            <th>Experience</th>
                            <th>Registration Date</th>
                            <th>Verification Status</th>
                            <th>Account Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${providers.map((p) => {
                            const status = p.status || 'Active';
                            const vStatus = getProviderVerificationStatus(p);
                            const vBadge = verificationBadgeClass(vStatus);
                            const nextStatus = status === 'Active' ? 'Inactive' : 'Active';
                            const toggleLabel = status === 'Active' ? 'Deactivate' : 'Activate';
                            const toggleBtnClass = status === 'Active' ? 'btn-danger-soft' : 'btn-success-soft';
                            const expYears = Number(p.experience_years || 0);
                            return `
                                <tr>
                                    <td><strong>#${FixoraUI.escapeHtml(p.id)}</strong></td>
                                    <td class="user-name-cell">
                                        <strong>${FixoraUI.escapeHtml(p.full_name)}</strong>
                                        <small>${FixoraUI.escapeHtml(p.city || 'Location N/A')}</small>
                                    </td>
                                    <td>${FixoraUI.escapeHtml(p.email || 'Not provided')}</td>
                                    <td>${FixoraUI.escapeHtml(p.phone || 'Not provided')}</td>
                                    <td><span class="service-category-pill" style="margin:0;">${FixoraUI.escapeHtml(p.service_category || 'General')}</span></td>
                                    <td>${expYears} ${expYears === 1 ? 'yr' : 'yrs'}</td>
                                    <td>${p.created_at ? FixoraUI.formatDate(p.created_at) : 'N/A'}</td>
                                    <td><span class="status-badge ${vBadge}">${FixoraUI.escapeHtml(vStatus)}</span></td>
                                    <td><span class="status-badge ${FixoraUI.escapeHtml(status)}">${FixoraUI.escapeHtml(status)}</span></td>
                                    <td>
                                        <div class="table-actions">
                                            <button type="button" class="btn btn-sm btn-primary-soft" data-view-user="provider" data-id="${p.id}">View Details</button>
                                            ${vStatus !== 'Verified' ? `<button type="button" class="btn btn-sm btn-success-soft" data-verify-provider="${p.id}">Approve</button>` : ''}
                                            ${vStatus !== 'Rejected' ? `<button type="button" class="btn btn-sm btn-danger-soft" data-reject-provider="${p.id}">Reject</button>` : ''}
                                            <button type="button" class="btn btn-sm ${toggleBtnClass}" data-toggle-user="provider" data-id="${p.id}" data-next-status="${nextStatus}">${toggleLabel}</button>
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

    function openUserDetailsModal(userType, userId) {
        const isProvider = userType === 'provider';
        const list = isProvider ? readJSON(KEYS.PROVIDERS, []) : syncCustomersFromBookings();
        const user = list.find((u) => Number(u.id) === Number(userId));
        if (!user) return;

        const status = user.status || 'Active';
        const allBookings = readJSON(KEYS.BOOKINGS, []);
        const allReviews = readJSON(KEYS.REVIEWS, []);
        const allComplaints = readJSON(KEYS.COMPLAINTS, []);
        const allServices = readJSON(KEYS.SERVICES, []);

        const bookings = allBookings.filter((b) =>
            isProvider ? Number(b.provider_id) === Number(user.id) : Number(b.customer_id) === Number(user.id)
        );
        const reviews = allReviews.filter((r) =>
            isProvider ? Number(r.provider_id) === Number(user.id) : Number(r.customer_id) === Number(user.id)
        );
        const complaints = allComplaints.filter((c) =>
            isProvider ? Number(c.provider_id) === Number(user.id) : Number(c.customer_id) === Number(user.id)
        );
        const services = isProvider
            ? allServices.filter((s) => Number(s.provider_id) === Number(user.id))
            : [];

        const avgRating = reviews.length > 0
            ? (reviews.reduce((sum, r) => sum + (Number(r.rating) || 0), 0) / reviews.length).toFixed(1)
            : '0.0';

        document.getElementById('detailsModalTitle').textContent =
            isProvider ? `Service Provider Profile (#${user.id})` : `Member Profile (#${user.id})`;

        const avatarHtml = (isProvider && user.profile_image)
            ? `<img src="${FixoraUI.escapeHtml(user.profile_image)}" alt="${FixoraUI.escapeHtml(user.full_name)}">`
            : FixoraUI.escapeHtml(FixoraUI.getInitials(user.full_name));

        const body = document.getElementById('userDetailsBody');
        body.innerHTML = `
            <div class="profile-modal-hero">
                <div class="profile-modal-avatar">${avatarHtml}</div>
                <div class="profile-modal-meta">
                    <h3>${FixoraUI.escapeHtml(user.full_name)}</h3>
                    <p>${FixoraUI.escapeHtml(user.email || 'No email')} &bull; ${FixoraUI.escapeHtml(user.phone || 'No phone')}</p>
                </div>
                <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                    ${isProvider ? `<span class="status-badge ${verificationBadgeClass(getProviderVerificationStatus(user))}">${FixoraUI.escapeHtml(getProviderVerificationStatus(user))}</span>` : ''}
                    <span class="status-badge ${FixoraUI.escapeHtml(status)}">${FixoraUI.escapeHtml(status)}</span>
                </div>
            </div>

            <div class="details-grid">
                <div class="detail-item">
                    <span>Full Name</span>
                    <strong>${FixoraUI.escapeHtml(user.full_name)}</strong>
                </div>
                <div class="detail-item">
                    <span>Registration Date</span>
                    <strong>${user.created_at ? FixoraUI.formatDate(user.created_at) : 'N/A'}</strong>
                </div>
                <div class="detail-item">
                    <span>Email Address</span>
                    <strong>${FixoraUI.escapeHtml(user.email || 'Not provided')}</strong>
                </div>
                <div class="detail-item">
                    <span>Phone Number</span>
                    <strong>${FixoraUI.escapeHtml(user.phone || 'Not provided')}</strong>
                </div>
                ${isProvider ? `
                    <div class="detail-item">
                        <span>Primary Service Category</span>
                        <strong>${FixoraUI.escapeHtml(user.service_category || 'N/A')}</strong>
                    </div>
                    <div class="detail-item">
                        <span>Experience</span>
                        <strong>${Number(user.experience_years || 0)} years</strong>
                    </div>
                    <div class="detail-item full">
                        <span>Address &amp; City</span>
                        <strong>${FixoraUI.escapeHtml([user.address, user.city].filter(Boolean).join(', ') || 'Not provided')}</strong>
                    </div>
                    <div class="detail-item full">
                        <span>Professional Description</span>
                        <strong>${FixoraUI.escapeHtml(user.bio || 'No description provided.')}</strong>
                    </div>
                    <div class="detail-item">
                        <span>Verification Status</span>
                        <span class="status-badge ${verificationBadgeClass(getProviderVerificationStatus(user))}">${FixoraUI.escapeHtml(getProviderVerificationStatus(user))}</span>
                    </div>
                    <div class="detail-item">
                        <span>Average Rating</span>
                        <strong>⭐ ${avgRating} (${reviews.length} ${reviews.length === 1 ? 'review' : 'reviews'})</strong>
                    </div>
                    ${user.rejection_reason ? `
                        <div class="detail-item full">
                            <span>Rejection Reason</span>
                            <strong style="color: #B91C1C;">${FixoraUI.escapeHtml(user.rejection_reason)}</strong>
                        </div>
                    ` : ''}
                    <div class="detail-item full">
                        <span>Uploaded Verification Documents</span>
                        ${Array.isArray(user.verification_documents) && user.verification_documents.length > 0
                            ? `<div class="doc-list">${user.verification_documents.map((doc) => `<span class="doc-chip">📄 ${FixoraUI.escapeHtml(typeof doc === 'string' ? doc : (doc.name || 'Document'))}</span>`).join('')}</div>`
                            : '<strong>No verification documents uploaded yet.</strong>'}
                    </div>
                ` : `
                    <div class="detail-item full">
                        <span>Address</span>
                        <strong>${FixoraUI.escapeHtml(user.address || 'Not provided')}</strong>
                    </div>
                `}
            </div>

            ${isProvider ? `
                <div class="detail-section-block">
                    <h4>Services Offered (${services.length})</h4>
                    ${services.length === 0
                        ? '<div class="empty-inline">No services added by this provider yet.</div>'
                        : `<div class="mini-list">${services.map((s) => `
                            <div class="mini-list-item">
                                <div>
                                    <strong>${FixoraUI.escapeHtml(s.service_name)} (${FixoraUI.escapeHtml(s.category)})</strong>
                                    <span>${FixoraUI.escapeHtml(s.description || '')}</span>
                                </div>
                                <div style="text-align: right; flex-shrink: 0;">
                                    <strong>${FixoraUI.formatPKR(s.price)}</strong>
                                    <span class="status-badge ${FixoraUI.escapeHtml(s.status || 'Active')}">${FixoraUI.escapeHtml(s.status || 'Active')}</span>
                                </div>
                            </div>
                        `).join('')}</div>`}
                </div>
            ` : ''}

            <div class="detail-section-block">
                <h4>Booking History (${bookings.length})</h4>
                ${bookings.length === 0
                    ? '<div class="empty-inline">No bookings found for this user.</div>'
                    : `<div class="mini-list">${bookings.slice(0, 8).map((b) => `
                        <div class="mini-list-item">
                            <div>
                                <strong>${FixoraUI.escapeHtml(b.booking_code || `#${b.id}`)} &bull; ${FixoraUI.escapeHtml(b.service_name)}</strong>
                                <span>${FixoraUI.formatDate(b.booking_date)} at ${FixoraUI.formatTime(b.booking_time)} &bull; ${FixoraUI.formatPKR(b.total_price || 0)}</span>
                            </div>
                            <span class="status-badge ${FixoraUI.escapeHtml(b.status)}">${FixoraUI.escapeHtml(b.status)}</span>
                        </div>
                    `).join('')}</div>`}
            </div>

            <div class="detail-section-block">
                <h4>${isProvider ? 'Ratings & Reviews' : 'Reviews Submitted'} (${reviews.length})</h4>
                ${reviews.length === 0
                    ? '<div class="empty-inline">No reviews recorded yet.</div>'
                    : `<div class="mini-list">${reviews.slice(0, 6).map((r) => `
                        <div class="mini-list-item">
                            <div>
                                <strong>${FixoraUI.escapeHtml(r.customer_name || 'Customer')} &bull; ${'★'.repeat(Number(r.rating) || 0)}</strong>
                                <span>${FixoraUI.escapeHtml(r.comment || '')}</span>
                            </div>
                            <span>${FixoraUI.formatDate(r.created_at)}</span>
                        </div>
                    `).join('')}</div>`}
            </div>

            ${!isProvider ? `
                <div class="detail-section-block">
                    <h4>Complaints Submitted (${complaints.length})</h4>
                    ${complaints.length === 0
                        ? '<div class="empty-inline">No complaints submitted by this member.</div>'
                        : `<div class="mini-list">${complaints.map((cmp) => `
                            <div class="mini-list-item">
                                <div>
                                    <strong>${FixoraUI.escapeHtml(cmp.complaint_code || `CMP-${cmp.id}`)} &bull; ${FixoraUI.escapeHtml(cmp.subject || 'Complaint')}</strong>
                                    <span>${FixoraUI.escapeHtml(cmp.description || '')}</span>
                                </div>
                                <span class="status-badge ${FixoraUI.escapeHtml(cmp.status || 'Pending')}">${FixoraUI.escapeHtml(cmp.status || 'Pending')}</span>
                            </div>
                        `).join('')}</div>`}
                </div>
            ` : ''}

            <div class="details-modal-footer">
                ${isProvider ? `<a href="../Manage%20Bookings%20%26%20Reviews/manage-bookings-reviews.html?search=${encodeURIComponent(user.full_name)}#bookings" class="btn btn-sm btn-primary-soft">View Provider Bookings</a>` : ''}
                ${isProvider ? `<a href="../Manage%20Bookings%20%26%20Reviews/manage-bookings-reviews.html?search=${encodeURIComponent(user.full_name)}#reviews" class="btn btn-sm btn-primary-soft">View Provider Reviews</a>` : ''}
                ${isProvider && getProviderVerificationStatus(user) !== 'Verified' ? `<button type="button" class="btn btn-sm btn-success-soft" id="modalApproveProviderBtn">Approve Provider</button>` : ''}
                ${isProvider && getProviderVerificationStatus(user) !== 'Rejected' ? `<button type="button" class="btn btn-sm btn-danger-soft" id="modalRejectProviderBtn">Reject Provider</button>` : ''}
                <button type="button" class="btn btn-outline btn-sm" id="detailsCloseFooterBtn">Close</button>
            </div>
        `;

        if (isProvider) {
            const approveBtn = document.getElementById('modalApproveProviderBtn');
            if (approveBtn) {
                approveBtn.addEventListener('click', () => {
                    closeDetailsModal();
                    openApproveProviderModal(user.id);
                });
            }
            const rejectBtn = document.getElementById('modalRejectProviderBtn');
            if (rejectBtn) {
                rejectBtn.addEventListener('click', () => {
                    closeDetailsModal();
                    openRejectProviderModal(user.id);
                });
            }
        }
        document.getElementById('detailsCloseFooterBtn').addEventListener('click', closeDetailsModal);
        const modal = document.getElementById('userDetailsModal');
        modal.classList.add('open');
        modal.setAttribute('aria-hidden', 'false');
    }

    function closeDetailsModal() {
        const modal = document.getElementById('userDetailsModal');
        modal.classList.remove('open');
        modal.setAttribute('aria-hidden', 'true');
    }

    function openConfirmStatusModal(userType, userId, nextStatus) {
        const isProvider = userType === 'provider';
        const list = isProvider ? readJSON(KEYS.PROVIDERS, []) : syncCustomersFromBookings();
        const user = list.find((u) => Number(u.id) === Number(userId));
        if (!user) return;

        const actionWord = nextStatus === 'Active' ? 'activate' : 'deactivate';
        document.getElementById('confirmModalTitle').textContent =
            nextStatus === 'Active' ? 'Activate Account' : 'Deactivate Account';
        document.getElementById('confirmModalMessage').textContent =
            `Are you sure you want to ${actionWord} the ${isProvider ? 'service provider' : 'customer'} account for "${user.full_name}"?`;

        const proceedBtn = document.getElementById('proceedConfirmBtn');
        proceedBtn.className = `btn btn-sm ${nextStatus === 'Active' ? 'btn-success-soft' : 'btn-danger-soft'}`;
        proceedBtn.textContent = nextStatus === 'Active' ? 'Yes, Activate' : 'Yes, Deactivate';

        state.pendingAction = { userType, userId, nextStatus };
        const modal = document.getElementById('confirmActionModal');
        modal.classList.add('open');
        modal.setAttribute('aria-hidden', 'false');
    }

    function closeConfirmModal() {
        state.pendingAction = null;
        const modal = document.getElementById('confirmActionModal');
        modal.classList.remove('open');
        modal.setAttribute('aria-hidden', 'true');
    }

    function pushAdminActivityNotification(eventKey, type, title, message, link, relatedId) {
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

    function openApproveProviderModal(providerId) {
        const providers = readJSON(KEYS.PROVIDERS, []);
        const provider = providers.find((p) => Number(p.id) === Number(providerId));
        if (!provider) return;

        document.getElementById('confirmModalTitle').textContent = 'Approve Provider Verification';
        document.getElementById('confirmModalMessage').textContent =
            `Approve and mark "${provider.full_name}" as Verified? They will be eligible to offer services and accept new bookings.`;

        const proceedBtn = document.getElementById('proceedConfirmBtn');
        proceedBtn.className = 'btn btn-sm btn-success-soft';
        proceedBtn.textContent = 'Yes, Approve Provider';

        state.pendingAction = { action: 'verify', providerId: provider.id };
        const modal = document.getElementById('confirmActionModal');
        modal.classList.add('open');
        modal.setAttribute('aria-hidden', 'false');
    }

    function openRejectProviderModal(providerId) {
        const providers = readJSON(KEYS.PROVIDERS, []);
        const provider = providers.find((p) => Number(p.id) === Number(providerId));
        if (!provider) return;

        state.rejectTargetProviderId = provider.id;
        document.getElementById('rejectProviderSubtitle').textContent =
            `Provide a reason for rejecting "${provider.full_name}" (${provider.service_category || 'Service Provider'}). Their profile data will be preserved.`;
        document.getElementById('rejectionReasonInput').value = provider.rejection_reason || '';
        document.getElementById('rejectReasonError').textContent = '';

        const modal = document.getElementById('rejectProviderModal');
        modal.classList.add('open');
        modal.setAttribute('aria-hidden', 'false');
        document.getElementById('rejectionReasonInput').focus();
    }

    function closeRejectModal() {
        state.rejectTargetProviderId = null;
        const modal = document.getElementById('rejectProviderModal');
        modal.classList.remove('open');
        modal.setAttribute('aria-hidden', 'true');
    }

    function handleRejectProviderSubmit(e) {
        e.preventDefault();
        const reason = document.getElementById('rejectionReasonInput').value.trim();
        const errorEl = document.getElementById('rejectReasonError');
        if (!reason || reason.length < 5) {
            errorEl.textContent = 'Please enter a rejection reason (at least 5 characters).';
            return;
        }

        const providers = readJSON(KEYS.PROVIDERS, []);
        const idx = providers.findIndex((p) => Number(p.id) === Number(state.rejectTargetProviderId));
        if (idx === -1) {
            FixoraUI.showToast('Provider record not found.', 'error');
            closeRejectModal();
            return;
        }

        const nowIso = new Date().toISOString();
        providers[idx] = {
            ...providers[idx],
            verification_status: 'Rejected',
            rejection_reason: reason,
            verification_updated_at: nowIso.slice(0, 10),
        };
        writeJSON(KEYS.PROVIDERS, providers);

        pushAdminActivityNotification(
            `provider_ver_Rejected_${providers[idx].id}_${nowIso}`,
            'verification_decision',
            'Provider Verification Rejected',
            `${providers[idx].full_name} was rejected (${reason}).`,
            '../Manage%20Customers%20%26%20Providers/manage-users.html?type=Provider&verification=Rejected',
            providers[idx].id
        );

        FixoraUI.showToast(`${providers[idx].full_name} has been marked as Rejected.`, 'success');
        closeRejectModal();
        renderUsers();
    }

    function openDeleteMemberModal(memberId) {
        const customers = syncCustomersFromBookings();
        const member = customers.find((c) => Number(c.id) === Number(memberId));
        if (!member) return;

        document.getElementById('confirmModalTitle').textContent = 'Delete Member Account';
        document.getElementById('confirmModalMessage').textContent =
            `Are you sure you want to delete member "${member.full_name}" (#${member.id})? This action cannot be undone.`;

        const proceedBtn = document.getElementById('proceedConfirmBtn');
        proceedBtn.className = 'btn btn-sm btn-danger-soft';
        proceedBtn.textContent = 'Yes, Delete Member';

        state.pendingAction = { action: 'delete_member', memberId: member.id };
        const modal = document.getElementById('confirmActionModal');
        modal.classList.add('open');
        modal.setAttribute('aria-hidden', 'false');
    }

    function executeStatusChange() {
        if (!state.pendingAction) return;

        if (state.pendingAction.action === 'delete_member') {
            const memberId = Number(state.pendingAction.memberId);
            const customers = syncCustomersFromBookings();
            const target = customers.find((c) => Number(c.id) === memberId);
            const updated = customers.filter((c) => Number(c.id) !== memberId);
            writeJSON(KEYS.CUSTOMERS, updated);

            const deletedIds = readJSON(KEYS.DELETED_CUSTOMERS, []);
            if (!deletedIds.includes(memberId)) {
                deletedIds.push(memberId);
                writeJSON(KEYS.DELETED_CUSTOMERS, deletedIds);
            }

            FixoraUI.showToast(`Member "${target ? target.full_name : `#${memberId}`}" has been deleted.`, 'success');
            closeConfirmModal();
            renderUsers();
            return;
        }

        if (state.pendingAction.action === 'verify') {
            const providers = readJSON(KEYS.PROVIDERS, []);
            const idx = providers.findIndex((p) => Number(p.id) === Number(state.pendingAction.providerId));
            if (idx === -1) {
                FixoraUI.showToast('Provider record not found.', 'error');
                closeConfirmModal();
                return;
            }
            const nowIso = new Date().toISOString();
            providers[idx] = {
                ...providers[idx],
                verification_status: 'Verified',
                rejection_reason: '',
                verification_updated_at: nowIso.slice(0, 10),
            };
            writeJSON(KEYS.PROVIDERS, providers);

            pushAdminActivityNotification(
                `provider_ver_Verified_${providers[idx].id}_${nowIso}`,
                'verification_decision',
                'Provider Verified',
                `${providers[idx].full_name} has been verified and can now offer services.`,
                '../Manage%20Customers%20%26%20Providers/manage-users.html?type=Provider&verification=Verified',
                providers[idx].id
            );

            FixoraUI.showToast(`${providers[idx].full_name} is now Verified!`, 'success');
            closeConfirmModal();
            renderUsers();
            return;
        }

        const { userType, userId, nextStatus } = state.pendingAction;
        const key = userType === 'provider' ? KEYS.PROVIDERS : KEYS.CUSTOMERS;
        const list = readJSON(key, []);
        const idx = list.findIndex((u) => Number(u.id) === Number(userId));

        if (idx === -1) {
            FixoraUI.showToast('User record not found.', 'error');
            closeConfirmModal();
            return;
        }

        list[idx] = { ...list[idx], status: nextStatus };
        writeJSON(key, list);

        FixoraUI.showToast(
            `${list[idx].full_name}'s account has been ${nextStatus === 'Active' ? 'activated' : 'deactivated'}.`,
            'success'
        );
        closeConfirmModal();
        renderUsers();
    }

    document.addEventListener('DOMContentLoaded', () => {
        const admin = requireAdminAuth();
        if (!admin) return;
        initChrome(admin);

        const params = new URLSearchParams(window.location.search);
        const typeParam = params.get('type');
        if (typeParam && ['All', 'Customer', 'Provider'].includes(typeParam)) {
            state.typeFilter = typeParam;
            document.querySelectorAll('#userTypeTabs .filter-tab').forEach((tab) => {
                tab.classList.toggle('active', tab.dataset.type === typeParam);
            });
        }
        const verParam = params.get('verification');
        if (verParam && ['All', ...VERIFICATION_STATUSES].includes(verParam)) {
            state.verificationFilter = verParam;
            document.getElementById('verificationFilterSelect').value = verParam;
        }
        const statusParam = params.get('status');
        if (statusParam && ['All', 'Active', 'Inactive'].includes(statusParam)) {
            state.statusFilter = statusParam;
            document.getElementById('statusFilterSelect').value = statusParam;
        }

        document.querySelectorAll('#userTypeTabs .filter-tab').forEach((tab) => {
            tab.addEventListener('click', () => {
                document.querySelectorAll('#userTypeTabs .filter-tab').forEach((t) => t.classList.remove('active'));
                tab.classList.add('active');
                state.typeFilter = tab.dataset.type;
                renderUsers();
            });
        });

        document.getElementById('statusFilterSelect').addEventListener('change', (e) => {
            state.statusFilter = e.target.value;
            renderUsers();
        });

        document.getElementById('verificationFilterSelect').addEventListener('change', (e) => {
            state.verificationFilter = e.target.value;
            renderUsers();
        });

        document.getElementById('userSearchInput').addEventListener('input', (e) => {
            state.searchQuery = e.target.value;
            renderUsers();
        });

        document.addEventListener('click', (e) => {
            const viewBtn = e.target.closest('[data-view-user]');
            if (viewBtn) {
                openUserDetailsModal(viewBtn.dataset.viewUser, viewBtn.dataset.id);
                return;
            }
            const approveBtn = e.target.closest('[data-verify-provider]');
            if (approveBtn) {
                openApproveProviderModal(approveBtn.dataset.verifyProvider);
                return;
            }
            const rejectBtn = e.target.closest('[data-reject-provider]');
            if (rejectBtn) {
                openRejectProviderModal(rejectBtn.dataset.rejectProvider);
                return;
            }
            const delMemberBtn = e.target.closest('[data-delete-member]');
            if (delMemberBtn) {
                openDeleteMemberModal(delMemberBtn.dataset.deleteMember);
                return;
            }
            const toggleBtn = e.target.closest('[data-toggle-user]');
            if (toggleBtn) {
                openConfirmStatusModal(
                    toggleBtn.dataset.toggleUser,
                    toggleBtn.dataset.id,
                    toggleBtn.dataset.nextStatus
                );
            }
        });

        document.getElementById('closeDetailsModal').addEventListener('click', closeDetailsModal);
        document.getElementById('userDetailsModal').addEventListener('click', (e) => {
            if (e.target.id === 'userDetailsModal') closeDetailsModal();
        });

        document.getElementById('closeConfirmModal').addEventListener('click', closeConfirmModal);
        document.getElementById('cancelConfirmBtn').addEventListener('click', closeConfirmModal);
        document.getElementById('proceedConfirmBtn').addEventListener('click', executeStatusChange);
        document.getElementById('confirmActionModal').addEventListener('click', (e) => {
            if (e.target.id === 'confirmActionModal') closeConfirmModal();
        });

        document.getElementById('closeRejectModal').addEventListener('click', closeRejectModal);
        document.getElementById('cancelRejectBtn').addEventListener('click', closeRejectModal);
        document.getElementById('rejectProviderForm').addEventListener('submit', handleRejectProviderSubmit);
        document.getElementById('rejectProviderModal').addEventListener('click', (e) => {
            if (e.target.id === 'rejectProviderModal') closeRejectModal();
        });

        renderUsers();

        window.addEventListener('storage', () => {
            renderUsers();
        });
    });
})();
