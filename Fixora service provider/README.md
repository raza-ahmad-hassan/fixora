# Fixora – Service Provider Module (Frontend-Only)

A standalone **HTML, CSS, and Vanilla JavaScript** Service Provider Module for the **Fixora** home services marketplace, visually matched to the Fixora Customer Module (`fixora-main`) and powered by browser `localStorage` — **no XAMPP, PHP, or MySQL setup required**.

---

## How to Run (VS Code Live Server)

1. Open the **`Fixora service provider`** folder in **VS Code**.
2. Install the **Live Server** extension (if not already installed).
3. Right-click `index.html` (or `login.html`) and click **"Open with Live Server"**.
4. You can also open `index.html` directly in any modern browser.

### Demo Provider Login
- **Email:** `ali.plumber@fixora.pk`
- **Password:** `password123`

*(Or click **Create Provider Account** on `signup.html` to register a new provider account.)*

---

## Features Included

1. **Provider Signup & Login (`signup.html`, `login.html`)**
   - Registration with Full Name, Email, Phone Number, Service Category, City, Complete Address, Password, and Confirm Password.
   - Duplicate email prevention, form validation, and persistent session in `localStorage`.
2. **Provider Dashboard (`dashboard.html`)**
   - Real-time statistics calculated from stored data: Total Services, Total Bookings, Pending Bookings, Accepted Bookings, and Completed Bookings.
   - Quick Actions, Recent Booking Requests, Upcoming Bookings, Average Rating, and Customer Reviews.
3. **Provider Profile Management (`profile.html`)**
   - Update personal/contact details, city, address, service category, years of experience, professional description, and profile picture (saved in `localStorage`).
4. **Manage Services (`services.html`)**
   - Add, Edit, Delete, Search, and Filter services in Pakistani Rupees (`Rs.`) across all 6 Fixora categories (`Plumbing`, `Electrical Work`, `AC Repair`, `Painting`, `Cleaning`, `Carpentry`) with `Active` / `Inactive` status.
5. **Availability Management (`availability.html`)**
   - Interactive Monday–Sunday weekly schedule with multiple time slots per day, unavailable toggles, and validation against invalid time ranges and overlapping slots.
6. **Booking Requests (`bookings.html`)**
   - Search and filter bookings by status (`Pending`, `Accepted`, `Completed`, `Rejected`, `Cancelled`) with color-coded badges.
   - Accept/Reject `Pending` bookings, Mark `Accepted` bookings as `Completed`, and prevent double bookings at the same date and time.
7. **Customer Reviews & Ratings (`reviews.html`)**
   - Average rating, total review count, 5★–1★ distribution bars, rating filter tabs, and verified reviews linked to `Completed` bookings.

---

## `localStorage` Data Structure (Integration-Ready)

All data is persisted locally in `localStorage` under consistent keys (`assets/js/store.js`):

- `fixora_providers` — Provider accounts & profile details (`id`, `full_name`, `email`, `phone`, `service_category`, `city`, `address`, `bio`, `experience_years`, `profile_image`)
- `fixora_provider_session` — Active logged-in provider (`provider_id`, `email`)
- `fixora_provider_services` — Services linked by `provider_id`
- `fixora_provider_availability` — Weekly schedule keyed by `provider_id`
- `fixora_bookings` — Customer bookings (`id`, `booking_code`, `customer_id`, `provider_id`, `service_id`, `status`, etc.)
- `fixora_reviews` — Customer reviews linked to `booking_id` and `provider_id`
