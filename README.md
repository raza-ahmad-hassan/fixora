# Fixora — Home Services Platform

Fixora is a responsive, multi-portal web application for browsing, booking, providing, and managing everyday home services such as Plumbing, Electrical Work, AC Repair, Cleaning, Carpentry, Painting, and Appliance Installation.

It is organized into **three frontend portals** running on HTML5, CSS3, and Vanilla JavaScript with browser `localStorage` / `sessionStorage` persistence (no backend server or database required yet):

| Module | Folder | Purpose | Entry URL (XAMPP) |
| --- | --- | --- | --- |
| **Customer Module** | `Customer Home Page/` | Browse services, view providers, book services, track bookings, manage profile & reviews | `http://localhost/CIT331/fixora/fixora/Customer%20Home%20Page/home/index.html` |
| **Service Provider Module** | `Fixora service provider/` | Manage provider profile, services, weekly availability, booking requests & customer reviews | `http://localhost/CIT331/fixora/fixora/Fixora%20service%20provider/index.html` |
| **Admin Module** | `Admin Module/` | Oversee customers, providers & verifications, categories, bookings, reviews, complaints & notifications | `http://localhost/CIT331/fixora/fixora/Admin%20Module/Admin%20Login/admin-login.html` |

> **Main Portal Hub:** Opening `http://localhost/CIT331/fixora/fixora/` (`index.html`) opens the **unified Fixora Portal Hub**, where you can choose between **Customer**, **Service Provider**, and **Admin** portals. Every portal also includes cross-links back to the hub and the other portals.

---

## Demo Login Credentials

### Admin Portal
- **Email:** `admin@fixora.pk`
- **Password:** `admin123`
- **Display Name:** `Admin`

### Service Provider Portal
- **Email:** `ali.plumber@fixora.pk`
- **Password:** `password123`
- *(Or register a new provider account from the Provider Signup page.)*

### Customer Portal
- Create a new account via the **Customer Signup** page (client-side demo authentication with duplicate-email checks and `Remember me` support).

---

## How to Run Locally

### Option 1: XAMPP Apache (Recommended)
1. Place this repository inside your XAMPP `htdocs` directory:
   ```text
   D:\Xamp\htdocs\CIT331\fixora\fixora
   ```
2. Start **Apache** from the **XAMPP Control Panel** (MySQL is **not** required).
3. Open any portal in your browser:
   - **Main Portal Hub (All 3 Portals):** `http://localhost/CIT331/fixora/fixora/`
   - **Customer Home Page:** `http://localhost/CIT331/fixora/fixora/Customer%20Home%20Page/home/index.html`
   - **Service Provider Portal:** `http://localhost/CIT331/fixora/fixora/Fixora%20service%20provider/index.html`
   - **Admin Login:** `http://localhost/CIT331/fixora/fixora/Admin%20Module/Admin%20Login/admin-login.html`

> **Important:** The Customer module loads its shared navbar and footer using `fetch()`, so always serve the project over HTTP (XAMPP Apache or VS Code Live Server) rather than opening `.html` files directly via `file://`.

### Option 2: VS Code Live Server
1. Open the repository folder in **VS Code**.
2. Install the **Live Server** extension.
3. Right-click any portal's `index.html` (or `login.html`) and click **"Open with Live Server"**.

---

## Features (A to Z)

### 1. Customer Module (`Customer Home Page/`)
See also: [`Customer Home Page/README.md`](Customer%20Home%20Page/README.md)

- **Home Page**: Hero search bar, 6 service category cards, platform benefits, featured verified professionals (`Muhammad Ali`, `Bilal Ahmed`, `Imran Qureshi`), and call-to-action sections.
- **Services & Search**: 8 home services with live search by keyword/description, category filter tabs (`All Services`, `Repair`, `Cleaning`, `Installation`), URL query support (`?q=` & `?category=`), dynamic result count, and `Show All Services` reset button.
- **Provider Details**: Dynamic provider profiles (experience, completed jobs, rating, services offered, pricing, merged customer reviews), an interactive **Contact Provider** modal, and direct **Book Now** pre-selection.
- **Booking Page**: Service & provider pre-selection, future-date validation, preferred time slots, payment method options (`Cash on Service`, `Bank Transfer`, `Card on Arrival`), live PKR cost summary, and confirmation screen with generated reference ID (`FX-XXXX`).
- **My Bookings**: Filterable booking history (`All Bookings`, `Pending`, `Confirmed`, `Completed`, `Cancelled`) with live status counts, booking details modal, persistent cancellation, and quick `Write Review` / `Book Again` actions.
- **Profile & Reviews**: Editable customer profile synced with the active session, live booking/review counters, an interactive **Write a Review** form with a 1–5 star rating picker, and deep-link pre-filling from completed bookings (`#writeReview`).
- **Login & Signup**: Client-side authentication with form validation, duplicate-email checks, password show/hide toggles, `Remember me` support, `Forgot Password?` helper message, and navbar user state + Logout.
- **Shared Layout**: Dynamically loaded responsive navbar and footer across all customer pages with mobile hamburger menu and active link highlighting.

### 2. Service Provider Module (`Fixora service provider/`)
See also: [`Fixora service provider/README.md`](Fixora%20service%20provider/README.md)

- **Provider Signup & Login**: Registration with Full Name, Email, Phone, Service Category, City, Complete Address, Password, and Confirm Password; duplicate-email prevention, form validation, password visibility toggle, and persistent session.
- **Provider Dashboard**: Real-time statistics calculated from stored data (Total Services, Total Bookings, Pending, Accepted, and Completed Bookings), Quick Actions, Recent Booking Requests, Upcoming Bookings, Average Rating, and Customer Reviews.
- **Provider Profile Management**: Update personal/contact details, city, address, service category, years of experience, professional bio, and profile picture (persisted in `localStorage`).
- **Manage Services**: Add, Edit, Delete, Search, and Filter services in Pakistani Rupees (`Rs.`) across all 6 Fixora categories (`Plumbing`, `Electrical Work`, `AC Repair`, `Painting`, `Cleaning`, `Carpentry`) with `Active` / `Inactive` status tabs.
- **Availability Management**: Interactive Monday–Sunday weekly schedule with multiple time slots per day, unavailable day toggles, and validation against invalid time ranges and overlapping slots.
- **Booking Requests**: Search and filter bookings by status (`All`, `Pending`, `Accepted`, `Completed`, `Rejected`, `Cancelled`) with color-coded badges; accept/reject `Pending` bookings, mark `Accepted` bookings as `Completed`, and prevent double bookings at the same date and time.
- **Customer Reviews & Ratings**: Average rating, total review count, 5★–1★ distribution bars, rating filter tabs, and verified reviews linked to `Completed` bookings.

### 3. Admin Module (`Admin Module/`)

- **Admin Login**: Dedicated admin authentication kept separate from Customer and Provider sessions, with password show/hide toggle, `Remember me`, form validation, status banners (`logged_out`, `auth_required`), and session redirect to the dashboard.
- **Admin Dashboard**:
  - Centralized live platform stats (Total Customers, Active Members, Total Providers, Active Providers, Pending Verifications, Total Bookings, Total Categories, Pending Bookings, Total Reviews, Pending Complaints, Unread Notifications).
  - **Notifications Bell Dropdown** with unread counter, `Mark as read`, and `Mark all as read` actions.
  - **Quick Actions** and overview panels for Recent Customer Registrations, Recent Provider Registrations, Recent Bookings, Recent Reviews, Provider Verification Decisions, and Recent Complaints & Resolutions.
- **Manage Customers & Providers**:
  - Tabbed directory (`All Users`, `Members`, `Service Providers`) with search, account status filter (`Active` / `Inactive`), and provider verification filter (`Pending`, etc.).
  - Action modals to **View Details**, **Approve / Reject Provider Verification**, and **Activate / Deactivate Accounts**.
- **Manage Categories**:
  - Filterable category grid (`All`, `Active`, `Inactive`) with search.
  - Full CRUD modals to **Add New Category**, **Edit Category**, toggle status, and **Delete Category**.
- **Manage Bookings, Reviews & Complaints**:
  - **Manage Bookings**: Search, status filtering, View Details modal, and status management for platform bookings.
  - **Review Moderation**: View Details, Hide Review, and Remove review modals.
  - **Complaints & Disputes**: Sub-tabs (`All`, `Pending`, `Under Review`, `Resolved`, `Rejected`) and modal to update/resolve customer complaints.

---

## All Page URLs (XAMPP)

### Customer Module
| Page | URL |
| --- | --- |
| Home | `http://localhost/CIT331/fixora/fixora/Customer%20Home%20Page/home/index.html` |
| Services & Search | `http://localhost/CIT331/fixora/fixora/Customer%20Home%20Page/Services%20and%20Search/services.html` |
| Provider Details | `http://localhost/CIT331/fixora/fixora/Customer%20Home%20Page/Provider%20Details/provider-details.html?service=Plumbing` |
| Booking Page | `http://localhost/CIT331/fixora/fixora/Customer%20Home%20Page/Booking%20Page/booking.html` |
| My Bookings | `http://localhost/CIT331/fixora/fixora/Customer%20Home%20Page/My%20Bookings/my-bookings.html` |
| Profile & Reviews | `http://localhost/CIT331/fixora/fixora/Customer%20Home%20Page/Profile%20and%20Reviews/profile.html` |
| Login | `http://localhost/CIT331/fixora/fixora/Customer%20Home%20Page/Login%20and%20Signup/login.html` |
| Signup | `http://localhost/CIT331/fixora/fixora/Customer%20Home%20Page/Login%20and%20Signup/signup.html` |

### Service Provider Module
| Page | URL |
| --- | --- |
| Entry (redirects to Login) | `http://localhost/CIT331/fixora/fixora/Fixora%20service%20provider/index.html` |
| Provider Login | `http://localhost/CIT331/fixora/fixora/Fixora%20service%20provider/Provider%20Portal/Login%20and%20Signup/login.html` |
| Provider Signup | `http://localhost/CIT331/fixora/fixora/Fixora%20service%20provider/Provider%20Portal/Login%20and%20Signup/signup.html` |
| Dashboard | `http://localhost/CIT331/fixora/fixora/Fixora%20service%20provider/Provider%20Portal/Dashboard/dashboard.html` |
| Profile | `http://localhost/CIT331/fixora/fixora/Fixora%20service%20provider/Provider%20Portal/Profile/profile.html` |
| Manage Services | `http://localhost/CIT331/fixora/fixora/Fixora%20service%20provider/Provider%20Portal/Manage%20Services/services.html` |
| Availability | `http://localhost/CIT331/fixora/fixora/Fixora%20service%20provider/Provider%20Portal/Availability/availability.html` |
| Booking Requests | `http://localhost/CIT331/fixora/fixora/Fixora%20service%20provider/Provider%20Portal/Booking%20Requests/bookings.html` |
| Reviews | `http://localhost/CIT331/fixora/fixora/Fixora%20service%20provider/Provider%20Portal/Reviews/reviews.html` |

### Admin Module
| Page | URL |
| --- | --- |
| Root Entry (Admin Portal) | `http://localhost/CIT331/fixora/fixora/` |
| Admin Login | `http://localhost/CIT331/fixora/fixora/Admin%20Module/Admin%20Login/admin-login.html` |
| Admin Dashboard | `http://localhost/CIT331/fixora/fixora/Admin%20Module/Admin%20Dashboard/admin-dashboard.html` |
| Manage Customers & Providers | `http://localhost/CIT331/fixora/fixora/Admin%20Module/Manage%20Customers%20%26%20Providers/manage-users.html` |
| Manage Categories | `http://localhost/CIT331/fixora/fixora/Admin%20Module/Manage%20Categories/manage-categories.html` |
| Manage Bookings & Reviews | `http://localhost/CIT331/fixora/fixora/Admin%20Module/Manage%20Bookings%20%26%20Reviews/manage-bookings-reviews.html` |

---

## Project Structure

```text
fixora/
├── index.html                                    # Unified Portal Hub (Customer, Provider & Admin)
├── README.md                                     # Full project documentation (this file)
├── .gitattributes
├── .gitignore
├── Assets/
│   ├── fonts/
│   ├── icons/
│   └── images/
├── Shared/
│   ├── components/
│   │   ├── navbar.html
│   │   └── footer.html
│   ├── css/
│   │   ├── global.css
│   │   ├── navbar.css
│   │   ├── footer.css
│   │   └── portal.css
│   └── js/
│       ├── components-loader.js
│       ├── navigation.js
│       ├── services-data.js
│       ├── store.js                              # Shared data store & seed helpers
│       └── utils.js                              # Shared UI utilities (toasts, formatting, initials)
├── Customer Home Page/
│   ├── README.md
│   ├── home/                                     # index.html, home.css, home.js
│   ├── Services and Search/                      # services.html, services.css, services.js
│   ├── Provider Details/                         # provider-details.html, .css, .js
│   ├── Booking Page/                             # booking.html, booking.css, booking.js
│   ├── My Bookings/                              # my-bookings.html, my-bookings.css, my-bookings.js
│   ├── Profile and Reviews/                      # profile.html, profile.css, profile.js
│   └── Login and Signup/                         # login.html, signup.html, auth.css, auth.js
├── Fixora service provider/
│   ├── README.md
│   ├── index.html                                # Redirects to Provider Login
│   ├── Shared/                                   # Provider module css/ (global, footer, portal) & js/ (store, utils)
│   └── Provider Portal/
│       ├── Login and Signup/                     # login.html, signup.html, auth.css, auth.js
│       ├── Dashboard/                            # dashboard.html, dashboard.js
│       ├── Profile/                              # profile.html, profile.js
│       ├── Manage Services/                      # services.html, services.js
│       ├── Availability/                         # availability.html, availability.js
│       ├── Booking Requests/                     # bookings.html, bookings.js
│       └── Reviews/                              # reviews.html, reviews.js
└── Admin Module/
    ├── Admin Login/                              # admin-login.html, admin-login.css, admin-login.js
    ├── Admin Dashboard/                          # admin-dashboard.html, .css, .js
    ├── Manage Customers & Providers/             # manage-users.html, manage-users.css, manage-users.js
    ├── Manage Categories/                        # manage-categories.html, .css, .js
    └── Manage Bookings & Reviews/                # manage-bookings-reviews.html, .css, .js
```

---

## Tech Stack & Data Storage

- **Frontend:** HTML5, CSS3, Vanilla JavaScript
- **Typography:** Inter (Google Fonts)
- **Persistence:** Client-side `localStorage` and `sessionStorage` (no backend API or database connected yet)

### Browser Storage Keys

| Module | Keys |
| --- | --- |
| **Customer** | `fixoraUser`, `fixoraToken`, `fixoraProfile`, `fixoraBookings`, `fixoraReviews`, `fixoraSelectedService`, `fixoraSelectedProvider` |
| **Service Provider** | `fixora_providers`, `fixora_provider_session`, `fixora_provider_services`, `fixora_provider_availability`, `fixora_bookings`, `fixora_reviews` |
| **Admin** | `fixora_admin_session`, `fixora_admin_remember_email`, `fixora_admin_notifications`, `fixora_customers`, `fixora_deleted_customers`, `fixora_categories`, `fixora_complaints`, `fixora_providers`, `fixora_bookings`, `fixora_reviews` |

---

## Known Notes & Future Improvements

- **Backend Integration:** Connect all three portals to a unified backend API (e.g., PHP/MySQL or Node.js/Express) with hashed passwords, real authentication, and shared database tables so Customer, Provider, and Admin views stay synced across devices.
- **Media Assets:** Add real provider/service images under `Assets/images/`.
- **Minor UI Polish:**
  - Link `Shared/css/navbar.css` inside `Admin Module/Admin Login/admin-login.html` so its header aligns horizontally.
  - Toggle the Admin Dashboard notifications dropdown closed on a second click of the bell button.
  - Add inline validation feedback when clearing `Full Name` on the Customer Profile page.
