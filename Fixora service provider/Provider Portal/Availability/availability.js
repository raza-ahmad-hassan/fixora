/**
 * Interactive Weekly Availability Management (Frontend-Only / localStorage)
 */

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
let weeklySchedule = {};

document.addEventListener('DOMContentLoaded', () => {
    const provider = window.FixoraStore.requireAuth();
    if (!provider) return;

    FixoraUI.hydratePortalChrome(provider);
    weeklySchedule = window.FixoraStore.getAvailability();
    renderSchedule();

    document.getElementById('saveAvailabilityBtn').addEventListener('click', saveAvailability);
});

function renderSchedule() {
    const container = document.getElementById('availabilityList');

    container.innerHTML = DAYS.map((day) => {
        const dayObj = weeklySchedule[day] || { is_available: false, slots: [] };
        const isAvailable = Boolean(dayObj.is_available);
        const slots =
            Array.isArray(dayObj.slots) && dayObj.slots.length > 0
                ? dayObj.slots
                : [{ start_time: '09:00', end_time: '18:00' }];

        return `
            <div class="availability-day-row" data-day="${day}">
                <label class="day-toggle-wrap">
                    <input type="checkbox" ${isAvailable ? 'checked' : ''} onchange="toggleDay('${day}', this.checked)">
                    <span class="day-name">${day}</span>
                </label>

                <div class="slots-container">
                    ${isAvailable
                        ? slots.map((slot, idx) => `
                            <div class="slot-row">
                                <input type="time" value="${FixoraUI.escapeHtml(slot.start_time)}"
                                       onchange="updateSlot('${day}', ${idx}, 'start_time', this.value)">
                                <span style="font-size: 13px; color: var(--text);">to</span>
                                <input type="time" value="${FixoraUI.escapeHtml(slot.end_time)}"
                                       onchange="updateSlot('${day}', ${idx}, 'end_time', this.value)">
                                ${slots.length > 1
                                    ? `<button type="button" class="btn btn-sm btn-danger-soft" onclick="removeSlot('${day}', ${idx})">Remove</button>`
                                    : ''}
                            </div>
                        `).join('')
                        : `<span class="unavailable-pill">Unavailable</span>`
                    }
                </div>

                <div>
                    ${isAvailable
                        ? `<button type="button" class="btn btn-sm btn-primary-soft" onclick="addSlot('${day}')">+ Add Slot</button>`
                        : ''
                    }
                </div>
            </div>
        `;
    }).join('');
}

window.toggleDay = function (day, checked) {
    if (!weeklySchedule[day]) {
        weeklySchedule[day] = { day_of_week: day, is_available: checked, slots: [] };
    }
    weeklySchedule[day].is_available = checked;
    if (checked && (!weeklySchedule[day].slots || weeklySchedule[day].slots.length === 0)) {
        weeklySchedule[day].slots = [{ start_time: '09:00', end_time: '18:00' }];
    }
    renderSchedule();
};

window.updateSlot = function (day, index, field, value) {
    if (!weeklySchedule[day] || !weeklySchedule[day].slots[index]) return;
    weeklySchedule[day].slots[index][field] = value;
};

window.addSlot = function (day) {
    if (!weeklySchedule[day]) return;
    weeklySchedule[day].is_available = true;
    weeklySchedule[day].slots.push({ start_time: '14:00', end_time: '18:00' });
    renderSchedule();
};

window.removeSlot = function (day, index) {
    if (!weeklySchedule[day]) return;
    weeklySchedule[day].slots.splice(index, 1);
    renderSchedule();
};

function saveAvailability() {
    try {
        weeklySchedule = window.FixoraStore.saveAvailability(weeklySchedule);
        renderSchedule();
        FixoraUI.showToast('Weekly availability schedule saved successfully.', 'success');
    } catch (err) {
        FixoraUI.showToast(err.message, 'error');
    }
}
