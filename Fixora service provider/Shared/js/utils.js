/**
 * Shared Fixora Provider Portal UI Utilities (Frontend-Only)
 */

window.FixoraUI = {
    showToast(message, type = 'success') {
        let container = document.getElementById('toastContainer');
        if (!container) {
            container = document.createElement('div');
            container.id = 'toastContainer';
            container.className = 'toast-container';
            document.body.appendChild(container);
        }

        const toast = document.createElement('div');
        toast.className = `toast ${type}`;

        const textSpan = document.createElement('span');
        textSpan.textContent = message;

        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'toast-close';
        closeBtn.innerHTML = '&times;';
        closeBtn.addEventListener('click', () => toast.remove());

        toast.appendChild(textSpan);
        toast.appendChild(closeBtn);
        container.appendChild(toast);

        setTimeout(() => {
            if (toast.parentNode) {
                toast.remove();
            }
        }, 4200);
    },

    escapeHtml(value) {
        const str = String(value ?? '');
        return str
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    },

    formatPKR(amount) {
        const num = Number(amount) || 0;
        return `Rs. ${num.toLocaleString('en-PK')}`;
    },

    formatTime(timeStr) {
        if (!timeStr) return '';
        const [hStr, mStr] = timeStr.split(':');
        let h = parseInt(hStr, 10);
        const ampm = h >= 12 ? 'PM' : 'AM';
        h = h % 12 || 12;
        return `${h}:${mStr} ${ampm}`;
    },

    formatDate(dateStr) {
        if (!dateStr) return '';
        const d = new Date(dateStr);
        if (Number.isNaN(d.getTime())) return dateStr;
        return d.toLocaleDateString('en-PK', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
        });
    },

    getInitials(fullName) {
        const parts = String(fullName || 'FP')
            .trim()
            .split(/\s+/)
            .filter(Boolean);
        return parts
            .map((p) => p[0].toUpperCase())
            .join('')
            .slice(0, 2) || 'FP';
    },

    hydratePortalChrome(provider) {
        if (!provider) return;

        const sidebarName = document.getElementById('sidebarProviderName');
        const sidebarCat = document.getElementById('sidebarProviderCategory');
        const sidebarAvatar = document.getElementById('sidebarAvatar');
        const topbarUserLink = document.getElementById('topbarUserLink');
        const topbarSubtitle = document.getElementById('topbarSubtitle');

        if (sidebarName) sidebarName.textContent = provider.full_name;
        if (sidebarCat) sidebarCat.textContent = provider.service_category;
        if (topbarUserLink) topbarUserLink.textContent = `👤 ${provider.full_name}`;
        if (topbarSubtitle) {
            topbarSubtitle.textContent = `${provider.service_category} • ${provider.city}`;
        }
        if (sidebarAvatar) {
            if (provider.profile_image) {
                sidebarAvatar.innerHTML = `<img src="${this.escapeHtml(provider.profile_image)}" alt="${this.escapeHtml(provider.full_name)}">`;
            } else {
                sidebarAvatar.textContent = this.getInitials(provider.full_name);
            }
        }
    },
};

document.addEventListener('DOMContentLoaded', () => {
    const menuBtn = document.getElementById('mobileMenuBtn');
    const sidebar = document.getElementById('providerSidebar');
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

    document.querySelectorAll('[data-logout-btn]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            if (window.FixoraStore) {
                window.FixoraStore.logout();
            }
        });
    });
});
