/**
 * Manage Services Client Script (Frontend-Only / localStorage)
 */

let allServices = [];
let activeFilter = 'All';

document.addEventListener('DOMContentLoaded', () => {
    const provider = window.FixoraStore.requireAuth();
    if (!provider) return;

    FixoraUI.hydratePortalChrome(provider);
    loadServices();

    document.getElementById('openAddServiceBtn').addEventListener('click', () => openServiceModal());
    document.getElementById('closeServiceModal').addEventListener('click', closeServiceModal);
    document.getElementById('cancelServiceModal').addEventListener('click', closeServiceModal);

    document.getElementById('serviceModal').addEventListener('click', (e) => {
        if (e.target.id === 'serviceModal') {
            closeServiceModal();
        }
    });

    document.getElementById('serviceForm').addEventListener('submit', handleServiceSubmit);

    document.querySelectorAll('#serviceStatusTabs .filter-tab').forEach((tab) => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('#serviceStatusTabs .filter-tab').forEach((t) => t.classList.remove('active'));
            tab.classList.add('active');
            activeFilter = tab.dataset.filter;
            renderServices();
        });
    });

    document.getElementById('serviceSearchInput').addEventListener('input', renderServices);
});

function loadServices() {
    allServices = window.FixoraStore.getServices();
    renderServices();
}

function renderServices() {
    const grid = document.getElementById('servicesGrid');
    const query = document.getElementById('serviceSearchInput').value.trim().toLowerCase();

    const filtered = allServices.filter((s) => {
        const matchesStatus = activeFilter === 'All' || s.status === activeFilter;
        const matchesQuery =
            !query ||
            s.service_name.toLowerCase().includes(query) ||
            s.category.toLowerCase().includes(query) ||
            s.description.toLowerCase().includes(query);
        return matchesStatus && matchesQuery;
    });

    if (filtered.length === 0) {
        grid.innerHTML = `
            <div class="panel empty-state" style="grid-column: 1 / -1;">
                <h3>No services found</h3>
                <p>Click "+ Add New Service" to create a service offering for customers.</p>
            </div>
        `;
        return;
    }

    grid.innerHTML = filtered.map((s) => `
        <article class="service-card">
            <div>
                <div class="service-card-top">
                    <span class="service-category-pill">${FixoraUI.escapeHtml(s.category)}</span>
                    <span class="status-badge ${FixoraUI.escapeHtml(s.status)}">${FixoraUI.escapeHtml(s.status)}</span>
                </div>
                <h3>${FixoraUI.escapeHtml(s.service_name)}</h3>
                <p style="margin-top: 8px;">${FixoraUI.escapeHtml(s.description)}</p>
            </div>

            <div class="service-card-footer">
                <div class="service-price">
                    ${FixoraUI.formatPKR(s.price)} <span>/ service</span>
                </div>
                <div class="service-actions">
                    <button type="button" class="btn btn-sm btn-primary-soft" onclick="editService(${Number(s.id)})">Edit</button>
                    <button type="button" class="btn btn-sm btn-danger-soft" onclick="deleteService(${Number(s.id)})">Delete</button>
                </div>
            </div>
        </article>
    `).join('');
}

function openServiceModal(service = null) {
    const modal = document.getElementById('serviceModal');
    const title = document.getElementById('serviceModalTitle');
    const provider = window.FixoraStore.getCurrentProvider();

    if (service) {
        title.textContent = 'Edit Service';
        document.getElementById('serviceId').value = service.id;
        document.getElementById('serviceName').value = service.service_name;
        document.getElementById('serviceCategory').value = service.category;
        document.getElementById('servicePrice').value = Number(service.price);
        document.getElementById('serviceStatus').value = service.status;
        document.getElementById('serviceDescription').value = service.description;
    } else {
        title.textContent = 'Add New Service';
        document.getElementById('serviceForm').reset();
        document.getElementById('serviceId').value = '';
        if (provider?.service_category) {
            document.getElementById('serviceCategory').value = provider.service_category;
        }
    }

    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
}

function closeServiceModal() {
    const modal = document.getElementById('serviceModal');
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
}

window.editService = function (id) {
    const service = allServices.find((s) => Number(s.id) === Number(id));
    if (service) {
        openServiceModal(service);
    }
};

window.deleteService = function (id) {
    const service = allServices.find((s) => Number(s.id) === Number(id));
    const name = service ? service.service_name : 'this service';
    if (!confirm(`Are you sure you want to delete "${name}"?`)) {
        return;
    }

    try {
        window.FixoraStore.deleteService(id);
        FixoraUI.showToast('Service deleted successfully.', 'success');
        loadServices();
    } catch (err) {
        FixoraUI.showToast(err.message, 'error');
    }
};

function handleServiceSubmit(e) {
    e.preventDefault();
    const id = document.getElementById('serviceId').value;

    const payload = {
        service_name: document.getElementById('serviceName').value.trim(),
        category: document.getElementById('serviceCategory').value,
        price: document.getElementById('servicePrice').value,
        status: document.getElementById('serviceStatus').value,
        description: document.getElementById('serviceDescription').value.trim(),
    };

    try {
        if (id) {
            window.FixoraStore.updateService(Number(id), payload);
            FixoraUI.showToast('Service updated successfully.', 'success');
        } else {
            window.FixoraStore.createService(payload);
            FixoraUI.showToast('Service added successfully.', 'success');
        }
        closeServiceModal();
        loadServices();
    } catch (err) {
        FixoraUI.showToast(err.message, 'error');
    }
}
