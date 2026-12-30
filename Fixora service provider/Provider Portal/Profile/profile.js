/**
 * Provider Profile Management Script (Frontend-Only / localStorage)
 */

let pendingImageDataUrl;

document.addEventListener('DOMContentLoaded', () => {
    const provider = window.FixoraStore.requireAuth();
    if (!provider) return;

    FixoraUI.hydratePortalChrome(provider);
    populateProfileForm(provider);

    const fileInput = document.getElementById('profile_image');
    if (fileInput) {
        fileInput.addEventListener('change', handleImagePreview);
    }

    const form = document.getElementById('profileForm');
    if (form) {
        form.addEventListener('submit', handleProfileSave);
    }
});

function populateProfileForm(provider) {
    document.getElementById('full_name').value = provider.full_name || '';
    document.getElementById('email').value = provider.email || '';
    document.getElementById('phone').value = provider.phone || '';
    document.getElementById('service_category').value = provider.service_category || 'Plumbing';
    document.getElementById('city').value = provider.city || '';
    document.getElementById('experience_years').value = provider.experience_years ?? 0;
    document.getElementById('address').value = provider.address || '';
    document.getElementById('bio').value = provider.bio || '';

    updateProfileSummaryCard(provider);

    const summaryStats = window.FixoraStore.getDashboardSummary().stats;
    document.getElementById('profileServiceCount').textContent = summaryStats.total_services;
    document.getElementById('profileCompletedCount').textContent = summaryStats.completed_bookings;
}

function updateProfileSummaryCard(provider) {
    document.getElementById('summaryName').textContent = provider.full_name;
    document.getElementById('summaryEmail').textContent = provider.email;
    document.getElementById('summaryCategory').textContent = `${provider.service_category} Provider`;
    document.getElementById('summaryCity').textContent = provider.city;
    document.getElementById('summaryExperience').textContent = provider.experience_years ?? 0;

    const preview = document.getElementById('profileAvatarPreview');
    if (provider.profile_image) {
        preview.innerHTML = `<img src="${FixoraUI.escapeHtml(provider.profile_image)}" alt="${FixoraUI.escapeHtml(provider.full_name)}">`;
    } else {
        preview.textContent = FixoraUI.getInitials(provider.full_name);
    }
}

function handleImagePreview(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
        FixoraUI.showToast('Profile image must be 2 MB or smaller.', 'error');
        e.target.value = '';
        return;
    }

    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
        FixoraUI.showToast('Only JPG, PNG, and WEBP images are allowed.', 'error');
        e.target.value = '';
        return;
    }

    const preview = document.getElementById('profileAvatarPreview');
    const reader = new FileReader();
    reader.onload = (ev) => {
        pendingImageDataUrl = ev.target.result;
        preview.innerHTML = `<img src="${pendingImageDataUrl}" alt="Preview">`;
    };
    reader.readAsDataURL(file);
}

function handleProfileSave(e) {
    e.preventDefault();
    const btn = document.getElementById('saveProfileBtn');
    btn.disabled = true;

    try {
        const updated = window.FixoraStore.updateProfile({
            full_name: document.getElementById('full_name').value,
            phone: document.getElementById('phone').value,
            service_category: document.getElementById('service_category').value,
            city: document.getElementById('city').value,
            experience_years: document.getElementById('experience_years').value,
            address: document.getElementById('address').value,
            bio: document.getElementById('bio').value,
            profile_image: pendingImageDataUrl,
        });

        pendingImageDataUrl = undefined;
        updateProfileSummaryCard(updated);
        FixoraUI.hydratePortalChrome(updated);
        FixoraUI.showToast('Profile updated successfully.', 'success');
    } catch (err) {
        FixoraUI.showToast(err.message, 'error');
    } finally {
        btn.disabled = false;
    }
}
