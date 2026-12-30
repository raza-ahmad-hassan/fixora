/**
 * Fixora Admin - Manage Categories Logic (localStorage)
 */

(function () {
    const KEYS = {
        ADMIN_SESSION: 'fixora_admin_session',
        CATEGORIES: 'fixora_categories',
        PROVIDERS: 'fixora_providers',
        SERVICES: 'fixora_provider_services',
    };

    const CATEGORY_DEFAULTS = {
        Plumbing: { icon: '🔧', description: 'Pipe repairs, leak detection, bathroom fittings, and water motor installations.' },
        'Electrical Work': { icon: '⚡', description: 'Wiring, circuit breakers, UPS setup, lighting, and appliance electrical fixes.' },
        'AC Repair': { icon: '❄️', description: 'AC servicing, gas refilling, split/inverter installation, and cooling diagnostics.' },
        Painting: { icon: '🎨', description: 'Interior and exterior wall painting, texture work, and waterproofing.' },
        Cleaning: { icon: '🧹', description: 'Deep home cleaning, sofa/carpet washing, kitchen sanitization, and tank cleaning.' },
        Carpentry: { icon: '🪚', description: 'Furniture repair, door locks, cabinets, shelving, and custom woodwork.' },
    };

    let state = {
        statusFilter: 'All',
        searchQuery: '',
        deleteTargetId: null,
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

    function nextId(items) {
        if (!Array.isArray(items) || items.length === 0) return 1;
        return Math.max(...items.map((item) => Number(item.id) || 0)) + 1;
    }

    function initChrome(admin) {
        const avatar = document.getElementById('sidebarAvatar');
        const nameEl = document.getElementById('sidebarAdminName');
        const roleEl = document.getElementById('sidebarAdminRole');

        if (avatar) avatar.textContent = FixoraUI.getInitials(admin.name || 'Admin');
        if (nameEl) nameEl.textContent = admin.name || 'Admin';
        if (roleEl) roleEl.textContent = admin.role || 'Administrator';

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

    function renderCategories() {
        const categories = ensureCategoriesSeeded();
        const providers = readJSON(KEYS.PROVIDERS, []);
        const services = readJSON(KEYS.SERVICES, []);

        const q = state.searchQuery.trim().toLowerCase();
        const filtered = categories.filter((cat) => {
            const status = cat.status || 'Active';
            const matchesStatus = state.statusFilter === 'All' || status === state.statusFilter;
            const matchesSearch =
                !q ||
                String(cat.name || '').toLowerCase().includes(q) ||
                String(cat.description || '').toLowerCase().includes(q);
            return matchesStatus && matchesSearch;
        });

        const grid = document.getElementById('categoriesGrid');
        if (filtered.length === 0) {
            grid.innerHTML = `
                <div class="empty-state" style="grid-column: 1 / -1;">
                    <h3>${categories.length === 0 ? 'No categories created yet' : 'No matching categories found'}</h3>
                    <p>${categories.length === 0
                        ? 'Click "+ Add New Category" to create your first Fixora service category.'
                        : 'Try clearing your search or switching the status filter.'}</p>
                </div>
            `;
            return;
        }

        grid.innerHTML = filtered.map((cat) => {
            const status = cat.status || 'Active';
            const icon = cat.icon || '🛠️';
            const providerCount = providers.filter(
                (p) => String(p.service_category || '').toLowerCase() === String(cat.name || '').toLowerCase()
            ).length;
            const serviceCount = services.filter(
                (s) => String(s.category || '').toLowerCase() === String(cat.name || '').toLowerCase()
            ).length;

            return `
                <article class="service-card">
                    <div>
                        <div class="service-card-top">
                            <div class="category-card-head">
                                <div class="category-icon-box" aria-hidden="true">${FixoraUI.escapeHtml(icon)}</div>
                                <div class="category-title-wrap">
                                    <h3>${FixoraUI.escapeHtml(cat.name)}</h3>
                                </div>
                            </div>
                            <span class="status-badge ${FixoraUI.escapeHtml(status)}">${FixoraUI.escapeHtml(status)}</span>
                        </div>
                        <p style="margin-top: 12px;">${FixoraUI.escapeHtml(cat.description || 'No description provided.')}</p>
                    </div>

                    <div class="service-card-footer">
                        <span class="category-meta-count">${providerCount} providers &bull; ${serviceCount} services</span>
                        <div class="service-actions">
                            <button type="button" class="btn btn-sm btn-primary-soft" data-edit-cat="${cat.id}">Edit</button>
                            <button type="button" class="btn btn-sm btn-danger-soft" data-delete-cat="${cat.id}">Delete</button>
                        </div>
                    </div>
                </article>
            `;
        }).join('');
    }

    function openCategoryModal(category = null) {
        const modal = document.getElementById('categoryModal');
        const title = document.getElementById('categoryModalTitle');
        const idInput = document.getElementById('categoryId');
        const nameInput = document.getElementById('categoryName');
        const descInput = document.getElementById('categoryDescription');
        const iconInput = document.getElementById('categoryIcon');
        const statusInput = document.getElementById('categoryStatus');
        const errorEl = document.getElementById('categoryFormError');

        errorEl.textContent = '';

        if (category) {
            title.textContent = 'Edit Category';
            idInput.value = category.id;
            nameInput.value = category.name || '';
            descInput.value = category.description || '';
            iconInput.value = category.icon || '';
            statusInput.value = category.status || 'Active';
        } else {
            title.textContent = 'Add New Category';
            idInput.value = '';
            nameInput.value = '';
            descInput.value = '';
            iconInput.value = '🛠️';
            statusInput.value = 'Active';
        }

        modal.classList.add('open');
        modal.setAttribute('aria-hidden', 'false');
        nameInput.focus();
    }

    function closeCategoryModal() {
        const modal = document.getElementById('categoryModal');
        modal.classList.remove('open');
        modal.setAttribute('aria-hidden', 'true');
    }

    function handleSaveCategory(e) {
        e.preventDefault();
        const id = document.getElementById('categoryId').value;
        const name = document.getElementById('categoryName').value.trim();
        const description = document.getElementById('categoryDescription').value.trim();
        const icon = document.getElementById('categoryIcon').value.trim() || '🛠️';
        const status = document.getElementById('categoryStatus').value;
        const errorEl = document.getElementById('categoryFormError');

        if (!name || name.length < 2) {
            errorEl.textContent = 'Category name must be at least 2 characters.';
            return;
        }
        if (!description || description.length < 5) {
            errorEl.textContent = 'Please enter a short category description (at least 5 characters).';
            return;
        }

        const categories = ensureCategoriesSeeded();
        const duplicate = categories.find(
            (c) =>
                String(c.name).trim().toLowerCase() === name.toLowerCase() &&
                String(c.id) !== String(id)
        );
        if (duplicate) {
            errorEl.textContent = 'A category with this name already exists.';
            return;
        }

        if (id) {
            const idx = categories.findIndex((c) => Number(c.id) === Number(id));
            if (idx === -1) {
                errorEl.textContent = 'Category not found.';
                return;
            }
            categories[idx] = {
                ...categories[idx],
                name,
                description,
                icon,
                status,
            };
            writeJSON(KEYS.CATEGORIES, categories);
            FixoraUI.showToast(`Category "${name}" updated successfully.`, 'success');
        } else {
            const newCategory = {
                id: nextId(categories),
                name,
                description,
                icon,
                status,
                created_at: new Date().toISOString().slice(0, 10),
            };
            categories.push(newCategory);
            writeJSON(KEYS.CATEGORIES, categories);
            FixoraUI.showToast(`Category "${name}" added successfully.`, 'success');
        }

        closeCategoryModal();
        renderCategories();
    }

    function openDeleteModal(catId) {
        const categories = ensureCategoriesSeeded();
        const cat = categories.find((c) => Number(c.id) === Number(catId));
        if (!cat) return;

        state.deleteTargetId = cat.id;
        document.getElementById('deleteCategoryMessage').textContent =
            `Are you sure you want to delete the "${cat.name}" category? This action cannot be undone.`;

        const modal = document.getElementById('deleteCategoryModal');
        modal.classList.add('open');
        modal.setAttribute('aria-hidden', 'false');
    }

    function closeDeleteModal() {
        state.deleteTargetId = null;
        const modal = document.getElementById('deleteCategoryModal');
        modal.classList.remove('open');
        modal.setAttribute('aria-hidden', 'true');
    }

    function confirmDeleteCategory() {
        if (!state.deleteTargetId) return;
        const categories = ensureCategoriesSeeded();
        const target = categories.find((c) => Number(c.id) === Number(state.deleteTargetId));
        const updated = categories.filter((c) => Number(c.id) !== Number(state.deleteTargetId));
        writeJSON(KEYS.CATEGORIES, updated);

        FixoraUI.showToast(
            `Category "${target ? target.name : ''}" has been deleted.`,
            'success'
        );
        closeDeleteModal();
        renderCategories();
    }

    document.addEventListener('DOMContentLoaded', () => {
        const admin = requireAdminAuth();
        if (!admin) return;
        initChrome(admin);

        document.getElementById('openAddCategoryBtn').addEventListener('click', () => openCategoryModal(null));
        document.getElementById('closeCategoryModal').addEventListener('click', closeCategoryModal);
        document.getElementById('cancelCategoryModalBtn').addEventListener('click', closeCategoryModal);
        document.getElementById('categoryModal').addEventListener('click', (e) => {
            if (e.target.id === 'categoryModal') closeCategoryModal();
        });

        document.querySelectorAll('.icon-chip').forEach((chip) => {
            chip.addEventListener('click', () => {
                document.getElementById('categoryIcon').value = chip.dataset.icon;
            });
        });

        document.getElementById('categoryForm').addEventListener('submit', handleSaveCategory);

        document.querySelectorAll('#categoryStatusTabs .filter-tab').forEach((tab) => {
            tab.addEventListener('click', () => {
                document.querySelectorAll('#categoryStatusTabs .filter-tab').forEach((t) => t.classList.remove('active'));
                tab.classList.add('active');
                state.statusFilter = tab.dataset.status;
                renderCategories();
            });
        });

        document.getElementById('categorySearchInput').addEventListener('input', (e) => {
            state.searchQuery = e.target.value;
            renderCategories();
        });

        document.addEventListener('click', (e) => {
            const editBtn = e.target.closest('[data-edit-cat]');
            if (editBtn) {
                const categories = ensureCategoriesSeeded();
                const cat = categories.find((c) => Number(c.id) === Number(editBtn.dataset.editCat));
                if (cat) openCategoryModal(cat);
                return;
            }
            const delBtn = e.target.closest('[data-delete-cat]');
            if (delBtn) {
                openDeleteModal(delBtn.dataset.deleteCat);
            }
        });

        document.getElementById('closeDeleteModal').addEventListener('click', closeDeleteModal);
        document.getElementById('cancelDeleteBtn').addEventListener('click', closeDeleteModal);
        document.getElementById('confirmDeleteBtn').addEventListener('click', confirmDeleteCategory);
        document.getElementById('deleteCategoryModal').addEventListener('click', (e) => {
            if (e.target.id === 'deleteCategoryModal') closeDeleteModal();
        });

        renderCategories();

        window.addEventListener('storage', () => {
            renderCategories();
        });
    });
})();
