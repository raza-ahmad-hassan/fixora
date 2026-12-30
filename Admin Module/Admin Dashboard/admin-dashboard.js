/**
 * Fixora Admin Dashboard Logic (localStorage)
 * Reads live platform data from shared Fixora storage keys.
 */

(function () {
    const KEYS = {
        ADMIN_SESSION: 'fixora_admin_session',
        PROVIDERS: 'fixora_providers',
        CUSTOMERS: 'fixora_customers',
        DELETED_CUSTOMERS: 'fixora_deleted_customers',
        CATEGORIES: 'fixora_categories',
        BOOKINGS: 'fixora_bookings',
        REVIEWS: 'fixora_reviews',
        COMPLAINTS: 'fixora_complaints',
        ADMIN_NOTIFICATIONS: 'fixora_admin_notifications',
    };

    const CATEGORY_DEFAULTS = {
        Plumbing: { icon: '🔧', description: 'Pipe repairs, leak detection, bathroom fittings, and water motor installations.' },
        'Electrical Work': { icon: '⚡', description: 'Wiring, circuit breakers, UPS setup, lighting, and appliance electrical fixes.' },
        'AC Repair': { icon: '❄️', description: 'AC servicing, gas refilling, split/inverter installation, and cooling diagnostics.' },
        Painting: { icon: '🎨', description: 'Interior and exterior wall painting, texture work, and waterproofing.' },
        Cleaning: { icon: '🧹', description: 'Deep home cleaning, sofa/carpet washing, kitchen sanitization, and tank cleaning.' },
        Carpentry: { icon: '🪚', description: 'Furniture repair, door locks, cabinets, shelving, and custom woodwork.' },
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

    function ensureCategoriesSeeded() {
        const existing = readJSON(KEYS.CATEGORIES, null);
        if (Array.isArray(existing)) return existing;

        const baseNames = (window.FixoraStore && Array.isArray(window.FixoraStore.CATEGORIES))
            ? window.FixoraStore.CATEGORIES
            : Object.keys(CATEGORY_DEFAULTS);

        const seeded = baseNames.map((name, idx) => {
            const meta = CATEGORY_DEFAULTS[name] || { icon: '🛠️', description: `${name} home services.` };
            return {
                id: idx + 1,
                name,
                description: meta.description,
                icon: meta.icon,
                status: 'Active',
                created_at: new Date().toISOString().slice(0, 10),
            };
        });
        writeJSON(KEYS.CATEGORIES, seeded);
        return seeded;
    }

    function syncCustomersFromBookings() {
        const bookings = readJSON(KEYS.BOOKINGS, []);
        const deletedIds = new Set(readJSON(KEYS.DELETED_CUSTOMERS, []).map((id) => Number(id)));
        let customers = readJSON(KEYS.CUSTOMERS, null);

        if (!Array.isArray(customers)) {
            customers = [];
        }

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
        const welcome = document.getElementById('welcomeHeading');

        if (avatar) avatar.textContent = FixoraUI.getInitials(admin.name || 'Admin');
        if (nameEl) nameEl.textContent = admin.name || 'Admin';
        if (roleEl) roleEl.textContent = admin.role || 'Administrator';
        if (topbarLink) topbarLink.textContent = `🛡️ ${admin.name || 'Admin'}`;
        if (welcome) welcome.textContent = `Welcome back, ${admin.name || 'Admin'}!`;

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
        if (provider.verification_status) return provider.verification_status;
        return Number(provider.id) === 1 ? 'Verified' : 'Pending Verification';
    }

    function syncAdminNotifications(providers, bookings, reviews, complaints) {
        const notifications = readJSON(KEYS.ADMIN_NOTIFICATIONS, []);
        const existingKeys = new Set(notifications.map((n) => n.event_key).filter(Boolean));
        let nextId = notifications.length ? Math.max(...notifications.map((n) => Number(n.id) || 0)) + 1 : 1;
        let changed = false;

        const addIfMissing = (eventKey, type, title, message, link, relatedId, createdAt) => {
            if (existingKeys.has(eventKey)) return;
            existingKeys.add(eventKey);
            notifications.push({
                id: nextId++,
                event_key: eventKey,
                type,
                title,
                message,
                link,
                related_id: relatedId,
                is_read: false,
                created_at: createdAt || new Date().toISOString(),
            });
            changed = true;
        };

        providers.forEach((p) => {
            addIfMissing(
                `provider_reg_${p.id}`,
                'provider_registered',
                'New Provider Registered',
                `${p.full_name} (${p.service_category || 'General'}) registered on Fixora.`,
                '../Manage%20Customers%20%26%20Providers/manage-users.html?type=Provider',
                p.id,
                p.created_at ? `${p.created_at}T09:00:00` : undefined
            );
            if (p.verification_submitted_at || (Array.isArray(p.verification_documents) && p.verification_documents.length > 0)) {
                addIfMissing(
                    `provider_ver_sub_${p.id}`,
                    'verification_submitted',
                    'Verification Info Submitted',
                    `${p.full_name} submitted verification information for review.`,
                    '../Manage%20Customers%20%26%20Providers/manage-users.html?type=Provider&verification=Pending%20Verification',
                    p.id,
                    p.verification_submitted_at ? `${p.verification_submitted_at}T10:00:00` : undefined
                );
            }
        });

        complaints.forEach((c) => {
            const code = c.complaint_code || `CMP-${c.id}`;
            addIfMissing(
                `complaint_new_${c.id}`,
                'complaint_submitted',
                'New Customer Complaint',
                `${c.customer_name || 'Customer'} submitted complaint ${code}: ${c.subject || 'Dispute'}.`,
                '../Manage%20Bookings%20%26%20Reviews/manage-bookings-reviews.html#complaints',
                c.id,
                c.created_at ? `${c.created_at}T11:00:00` : undefined
            );
        });

        bookings.forEach((b) => {
            addIfMissing(
                `booking_new_${b.id}`,
                'booking_created',
                'New Booking Created',
                `${b.customer_name} booked ${b.service_name} (${b.booking_code || `#${b.id}`}).`,
                '../Manage%20Bookings%20%26%20Reviews/manage-bookings-reviews.html#bookings',
                b.id,
                b.created_at ? `${b.created_at}T12:00:00` : undefined
            );
        });

        reviews.forEach((r) => {
            addIfMissing(
                `review_new_${r.id}`,
                'review_submitted',
                'New Customer Review',
                `${r.customer_name} left a ${r.rating}-star review.`,
                '../Manage%20Bookings%20%26%20Reviews/manage-bookings-reviews.html#reviews',
                r.id,
                r.created_at ? `${r.created_at}T13:00:00` : undefined
            );
            if (r.reported) {
                addIfMissing(
                    `review_rep_${r.id}`,
                    'review_reported',
                    'Review Reported',
                    `A review by ${r.customer_name} was flagged for moderation.`,
                    '../Manage%20Bookings%20%26%20Reviews/manage-bookings-reviews.html#reviews',
                    r.id,
                    r.reported_at || undefined
                );
            }
        });

        if (changed) {
            notifications.sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));
            writeJSON(KEYS.ADMIN_NOTIFICATIONS, notifications);
        }
        return notifications;
    }

    function formatDateTime(isoStr) {
        if (!isoStr) return '';
        const d = new Date(isoStr);
        if (Number.isNaN(d.getTime())) return isoStr;
        return d.toLocaleString('en-PK', {
            month: 'short',
            day: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
        });
    }

    function renderNotificationsDropdown(notifications) {
        const unreadCount = notifications.filter((n) => !n.is_read).length;
        const badge = document.getElementById('notifUnreadCount');
        const subLabel = document.getElementById('notifSubLabel');
        const listEl = document.getElementById('notifDropdownList');

        if (badge) badge.textContent = unreadCount;
        if (subLabel) subLabel.textContent = `${unreadCount} unread`;
        const statUnread = document.getElementById('statUnreadNotifications');
        if (statUnread) statUnread.textContent = unreadCount;

        if (!listEl) return;
        if (notifications.length === 0) {
            listEl.innerHTML = `
                <div class="empty-state" style="border: none; padding: 30px 16px;">
                    <h3>No notifications</h3>
                    <p>Platform events and alerts will appear here.</p>
                </div>
            `;
            return;
        }

        const sorted = [...notifications].sort((a, b) =>
            String(b.created_at || '').localeCompare(String(a.created_at || ''))
        );

        listEl.innerHTML = sorted.slice(0, 20).map((n) => `
            <div class="notif-item ${n.is_read ? '' : 'unread'}" data-notif-id="${n.id}" data-notif-link="${FixoraUI.escapeHtml(n.link || '')}">
                <div class="notif-item-top">
                    <strong>${FixoraUI.escapeHtml(n.title)}</strong>
                    ${n.is_read ? '' : '<span class="notif-dot" aria-label="Unread"></span>'}
                </div>
                <p>${FixoraUI.escapeHtml(n.message)}</p>
                <div class="notif-item-foot">
                    <span>${FixoraUI.escapeHtml(formatDateTime(n.created_at))}</span>
                    ${n.is_read ? '' : `<button type="button" class="notif-read-btn" data-mark-read="${n.id}">Mark as read</button>`}
                </div>
            </div>
        `).join('');
    }

    function markNotificationRead(notifId) {
        const notifications = readJSON(KEYS.ADMIN_NOTIFICATIONS, []);
        const idx = notifications.findIndex((n) => Number(n.id) === Number(notifId));
        if (idx === -1) return;
        notifications[idx] = { ...notifications[idx], is_read: true };
        writeJSON(KEYS.ADMIN_NOTIFICATIONS, notifications);
        renderNotificationsDropdown(notifications);
    }

    function markAllNotificationsRead() {
        const notifications = readJSON(KEYS.ADMIN_NOTIFICATIONS, []).map((n) => ({ ...n, is_read: true }));
        writeJSON(KEYS.ADMIN_NOTIFICATIONS, notifications);
        renderNotificationsDropdown(notifications);
        FixoraUI.showToast('All notifications marked as read.', 'success');
    }

    function loadDashboard() {
        const customers = syncCustomersFromBookings();
        const providers = readJSON(KEYS.PROVIDERS, []);
        const categories = ensureCategoriesSeeded();
        const bookings = readJSON(KEYS.BOOKINGS, []);
        const reviews = readJSON(KEYS.REVIEWS, []);
        const complaints = readJSON(KEYS.COMPLAINTS, []);

        const notifications = syncAdminNotifications(providers, bookings, reviews, complaints);

        const pendingBookingsCount = bookings.filter((b) => b.status === 'Pending').length;
        const pendingVerificationsCount = providers.filter(
            (p) => getProviderVerificationStatus(p) === 'Pending Verification'
        ).length;
        const pendingComplaintsCount = complaints.filter(
            (c) => (c.status || 'Pending') === 'Pending'
        ).length;
        const unreadNotificationsCount = notifications.filter((n) => !n.is_read).length;

        const activeMembersCount = customers.filter((c) => (c.status || 'Active') === 'Active').length;
        const activeProvidersCount = providers.filter((p) => (p.status || 'Active') === 'Active').length;

        document.getElementById('statTotalCustomers').textContent = customers.length;
        document.getElementById('statActiveMembers').textContent = activeMembersCount;
        document.getElementById('statTotalProviders').textContent = providers.length;
        document.getElementById('statActiveProviders').textContent = activeProvidersCount;
        document.getElementById('statTotalBookings').textContent = bookings.length;
        document.getElementById('statTotalCategories').textContent = categories.length;
        document.getElementById('statPendingBookings').textContent = pendingBookingsCount;
        document.getElementById('statTotalReviews').textContent = reviews.length;
        document.getElementById('statPendingVerifications').textContent = pendingVerificationsCount;
        document.getElementById('statPendingComplaints').textContent = pendingComplaintsCount;
        document.getElementById('statUnreadNotifications').textContent = unreadNotificationsCount;

        renderNotificationsDropdown(notifications);
        renderRecentCustomers(customers);
        renderRecentProviders(providers);
        renderRecentBookings(bookings, providers);
        renderRecentReviews(reviews, providers, bookings);
        renderRecentVerifications(providers);
        renderRecentComplaints(complaints, providers);
    }

    function sortNewest(list) {
        return [...list].sort((a, b) => {
            const dateDiff = String(b.created_at || '').localeCompare(String(a.created_at || ''));
            if (dateDiff !== 0) return dateDiff;
            return Number(b.id || 0) - Number(a.id || 0);
        });
    }

    function renderRecentCustomers(customers) {
        const container = document.getElementById('recentCustomersContainer');
        const recent = sortNewest(customers).slice(0, 5);
        if (recent.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <h3>No customers registered yet</h3>
                    <p>Customer records will appear here once customers sign up or book services.</p>
                </div>
            `;
            return;
        }

        container.innerHTML = `
            <div class="activity-list">
                ${recent.map((c) => {
                    const status = c.status || 'Active';
                    return `
                        <div class="activity-item">
                            <div class="activity-meta">
                                <strong>${FixoraUI.escapeHtml(c.full_name)}</strong>
                                <span>${FixoraUI.escapeHtml(c.email || c.phone || 'No contact info')}</span>
                            </div>
                            <div class="activity-right">
                                <span class="status-badge ${FixoraUI.escapeHtml(status)}">${FixoraUI.escapeHtml(status)}</span>
                                <span class="activity-date">${FixoraUI.formatDate(c.created_at)}</span>
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    }

    function renderRecentProviders(providers) {
        const container = document.getElementById('recentProvidersContainer');
        const recent = sortNewest(providers).slice(0, 5);
        if (recent.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <h3>No service providers yet</h3>
                    <p>Newly registered service providers will appear here.</p>
                </div>
            `;
            return;
        }

        container.innerHTML = `
            <div class="activity-list">
                ${recent.map((p) => {
                    const status = p.status || 'Active';
                    return `
                        <div class="activity-item">
                            <div class="activity-meta">
                                <strong>${FixoraUI.escapeHtml(p.full_name)}</strong>
                                <span>${FixoraUI.escapeHtml(p.service_category || 'General')} &bull; ${FixoraUI.escapeHtml(p.city || 'N/A')}</span>
                            </div>
                            <div class="activity-right">
                                <span class="status-badge ${FixoraUI.escapeHtml(status)}">${FixoraUI.escapeHtml(status)}</span>
                                <span class="activity-date">${FixoraUI.formatDate(p.created_at)}</span>
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    }

    function renderRecentBookings(bookings, providers) {
        const container = document.getElementById('recentBookingsContainer');
        const providerMap = new Map(providers.map((p) => [Number(p.id), p.full_name]));
        const recent = sortNewest(bookings).slice(0, 5);

        if (recent.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <h3>No bookings yet</h3>
                    <p>Customer bookings will appear here automatically.</p>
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
                            <th>Service</th>
                            <th>Provider</th>
                            <th>Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${recent.map((b) => `
                            <tr>
                                <td><strong>${FixoraUI.escapeHtml(b.booking_code || `#${b.id}`)}</strong></td>
                                <td>${FixoraUI.escapeHtml(b.customer_name)}</td>
                                <td>${FixoraUI.escapeHtml(b.service_name)}</td>
                                <td>${FixoraUI.escapeHtml(providerMap.get(Number(b.provider_id)) || `Provider #${b.provider_id}`)}</td>
                                <td><span class="status-badge ${FixoraUI.escapeHtml(b.status)}">${FixoraUI.escapeHtml(b.status)}</span></td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;
    }

    function renderRecentReviews(reviews, providers, bookings) {
        const container = document.getElementById('recentReviewsContainer');
        const providerMap = new Map(providers.map((p) => [Number(p.id), p.full_name]));
        const bookingMap = new Map(bookings.map((b) => [Number(b.id), b]));
        const recent = sortNewest(reviews).slice(0, 5);

        if (recent.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <h3>No reviews yet</h3>
                    <p>Customer reviews from completed bookings will appear here.</p>
                </div>
            `;
            return;
        }

        container.innerHTML = `
            <div class="activity-list">
                ${recent.map((r) => {
                    const booking = bookingMap.get(Number(r.booking_id));
                    const providerName = providerMap.get(Number(r.provider_id)) || 'Provider';
                    const serviceName = r.service_name || (booking ? booking.service_name : '');
                    const stars = '★'.repeat(Math.max(0, Math.min(5, Number(r.rating) || 0))) +
                        '☆'.repeat(5 - Math.max(0, Math.min(5, Number(r.rating) || 0)));
                    return `
                        <div class="activity-item">
                            <div class="activity-meta">
                                <strong>${FixoraUI.escapeHtml(r.customer_name)} &rarr; ${FixoraUI.escapeHtml(providerName)}</strong>
                                <span>${serviceName ? `${FixoraUI.escapeHtml(serviceName)} &bull; ` : ''}${FixoraUI.escapeHtml(r.comment)}</span>
                            </div>
                            <div class="activity-right">
                                <span class="rating-stars" style="font-size: 14px; margin: 0;">${stars}</span>
                                <span class="activity-date">${FixoraUI.formatDate(r.created_at)}</span>
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    }

    function renderRecentVerifications(providers) {
        const container = document.getElementById('recentVerificationsContainer');
        if (!container) return;

        const reviewed = providers
            .filter((p) => {
                const st = getProviderVerificationStatus(p);
                return st === 'Verified' || st === 'Rejected';
            })
            .sort((a, b) =>
                String(b.verification_updated_at || b.created_at || '').localeCompare(
                    String(a.verification_updated_at || a.created_at || '')
                )
            )
            .slice(0, 5);

        if (reviewed.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <h3>No verification decisions yet</h3>
                    <p>Provider verification approvals and rejections will appear here.</p>
                </div>
            `;
            return;
        }

        container.innerHTML = `
            <div class="activity-list">
                ${reviewed.map((p) => {
                    const vStatus = getProviderVerificationStatus(p);
                    const badgeCls = vStatus === 'Verified' ? 'Verified' : 'Rejected';
                    return `
                        <div class="activity-item">
                            <div class="activity-meta">
                                <strong>${FixoraUI.escapeHtml(p.full_name)}</strong>
                                <span>${FixoraUI.escapeHtml(p.service_category || 'General')}${p.rejection_reason ? ` &bull; ${FixoraUI.escapeHtml(p.rejection_reason)}` : ''}</span>
                            </div>
                            <div class="activity-right">
                                <span class="status-badge ${badgeCls}">${FixoraUI.escapeHtml(vStatus)}</span>
                                <span class="activity-date">${FixoraUI.formatDate(p.verification_updated_at || p.created_at)}</span>
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    }

    function renderRecentComplaints(complaints, providers) {
        const container = document.getElementById('recentComplaintsContainer');
        if (!container) return;

        const providerMap = new Map(providers.map((p) => [Number(p.id), p.full_name]));
        const recent = sortNewest(complaints).slice(0, 5);

        if (recent.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <h3>No complaints submitted yet</h3>
                    <p>Customer complaints and resolution updates will appear here.</p>
                </div>
            `;
            return;
        }

        container.innerHTML = `
            <div class="activity-list">
                ${recent.map((c) => {
                    const st = c.status || 'Pending';
                    const cls = st === 'Under Review' ? 'UnderReview' : st;
                    const code = c.complaint_code || `CMP-${c.id}`;
                    const pName = c.provider_name || providerMap.get(Number(c.provider_id)) || 'Provider';
                    return `
                        <div class="activity-item">
                            <div class="activity-meta">
                                <strong>${FixoraUI.escapeHtml(code)} &bull; ${FixoraUI.escapeHtml(c.subject || 'Complaint')}</strong>
                                <span>${FixoraUI.escapeHtml(c.customer_name || 'Customer')} &rarr; ${FixoraUI.escapeHtml(pName)}</span>
                            </div>
                            <div class="activity-right">
                                <span class="status-badge ${FixoraUI.escapeHtml(cls)}">${FixoraUI.escapeHtml(st)}</span>
                                <span class="activity-date">${FixoraUI.formatDate(c.resolved_at || c.created_at)}</span>
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    }

    document.addEventListener('DOMContentLoaded', () => {
        const admin = requireAdminAuth();
        if (!admin) return;
        initChrome(admin);
        loadDashboard();

        const notifBtn = document.getElementById('notifBtn');
        const notifDropdown = document.getElementById('notifDropdown');
        if (notifBtn && notifDropdown) {
            notifBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                const isOpen = !notifDropdown.hidden;
                notifDropdown.hidden = isOpen;
                notifBtn.setAttribute('aria-expanded', String(!isOpen));
            });

            document.addEventListener('click', (e) => {
                if (!e.target.closest('#notifWrapper') && !e.target.closest('#statUnreadNotifCard')) {
                    notifDropdown.hidden = true;
                    notifBtn.setAttribute('aria-expanded', 'false');
                }
            });

            const statNotifCard = document.getElementById('statUnreadNotifCard');
            if (statNotifCard) {
                statNotifCard.addEventListener('click', (e) => {
                    e.preventDefault();
                    notifDropdown.hidden = false;
                    notifBtn.setAttribute('aria-expanded', 'true');
                });
            }
        }

        const markAllBtn = document.getElementById('markAllReadBtn');
        if (markAllBtn) {
            markAllBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                markAllNotificationsRead();
            });
        }

        const notifList = document.getElementById('notifDropdownList');
        if (notifList) {
            notifList.addEventListener('click', (e) => {
                const readBtn = e.target.closest('[data-mark-read]');
                if (readBtn) {
                    e.stopPropagation();
                    markNotificationRead(readBtn.dataset.markRead);
                    return;
                }
                const item = e.target.closest('.notif-item');
                if (item) {
                    markNotificationRead(item.dataset.notifId);
                    const link = item.dataset.notifLink;
                    if (link) {
                        window.location.href = link;
                    }
                }
            });
        }

        window.addEventListener('storage', () => {
            loadDashboard();
        });
    });
})();
