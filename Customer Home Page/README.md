# Fixora — Home Services Platform

Fixora is a responsive web application for browsing, booking, and managing everyday home services such as Plumbing, Electrical, AC Repair, Cleaning, Carpentry, Painting, and Appliance Installation.

## Features

- **Home Page**: Hero search bar, service categories, platform benefits, featured verified professionals, and call-to-action sections.
- **Services & Search**: Live search by keyword or description, category filter tabs (`All`, `Repair`, `Cleaning`, `Installation`), URL query support (`?q=` & `?category=`), dynamic result count, and clear-filters reset.
- **Provider Details**: Dynamic provider profiles for all 8 services (experience, completed jobs, rating, services offered, pricing, merged customer reviews, and an interactive Contact Provider modal).
- **Booking Page**: Full booking form with service & provider pre-selection, future-date validation, time slots, payment options, live PKR cost summary, and confirmation screen with a generated reference ID (`FX-XXXX`).
- **My Bookings**: Filterable booking history (`All`, `Pending`, `Confirmed`, `Completed`, `Cancelled`) with live status counts, booking details modal, persistent cancellation, and quick `Write Review` / `Book Again` actions.
- **Profile & Reviews**: Editable customer profile synced with the active session, live booking/review counters, an interactive **Write a Review** form with a 1–5 star rating picker, and deep-link support from completed bookings.
- **Login & Signup**: Client-side authentication with form validation, duplicate-email checks, password show/hide toggles, `Remember me` support, and navbar user state + Logout.
- **Shared Layout**: Dynamically loaded navbar and footer across all pages with responsive mobile navigation and active link highlighting.

## Project Structure

```text
fixora/
├── index.html                           # Redirects to Customer Home Page/home/index.html
├── README.md                            # Project documentation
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
│   │   └── footer.css
│   └── js/
│       ├── components-loader.js
│       ├── navigation.js
│       └── services-data.js             # Shared catalog, providers, bookings & reviews helpers
└── Customer Home Page/
    ├── home/
    │   ├── index.html
    │   ├── home.css
    │   └── home.js
    ├── Services and Search/
    │   ├── services.html
    │   ├── services.css
    │   └── services.js
    ├── Provider Details/
    │   ├── provider-details.html
    │   ├── provider-details.css
    │   └── provider-details.js
    ├── Booking Page/
    │   ├── booking.html
    │   ├── booking.css
    │   └── booking.js
    ├── My Bookings/
    │   ├── my-bookings.html
    │   ├── my-bookings.css
    │   └── my-bookings.js
    ├── Profile and Reviews/
    │   ├── profile.html
    │   ├── profile.css
    │   └── profile.js
    └── Login and Signup/
        ├── login.html
        ├── signup.html
        ├── auth.css
        └── auth.js
```

## How to Run Locally (XAMPP)

1. Place this folder inside your XAMPP `htdocs` directory:
   ```text
   D:\Xamp\htdocs\CIT331\fixora\fixora
   ```
2. Open the **XAMPP Control Panel** and start **Apache**.
3. Open your browser and visit:
   - **Main URL (auto-redirects to Home):** `http://localhost/CIT331/fixora/fixora/`
   - **Direct Home Page:** `http://localhost/CIT331/fixora/fixora/Customer%20Home%20Page/home/index.html`

> **Note:** Because the navbar and footer are loaded using `fetch()`, always open the project through a local server (such as XAMPP Apache) rather than double-clicking `.html` files directly (`file://`).

## Page URLs

| Page | Local URL |
| --- | --- |
| Home | `http://localhost/CIT331/fixora/fixora/Customer%20Home%20Page/home/index.html` |
| Services & Search | `http://localhost/CIT331/fixora/fixora/Customer%20Home%20Page/Services%20and%20Search/services.html` |
| Provider Details | `http://localhost/CIT331/fixora/fixora/Customer%20Home%20Page/Provider%20Details/provider-details.html?service=Plumbing` |
| Booking Page | `http://localhost/CIT331/fixora/fixora/Customer%20Home%20Page/Booking%20Page/booking.html` |
| My Bookings | `http://localhost/CIT331/fixora/fixora/Customer%20Home%20Page/My%20Bookings/my-bookings.html` |
| Profile & Reviews | `http://localhost/CIT331/fixora/fixora/Customer%20Home%20Page/Profile%20and%20Reviews/profile.html` |
| Login | `http://localhost/CIT331/fixora/fixora/Customer%20Home%20Page/Login%20and%20Signup/login.html` |
| Signup | `http://localhost/CIT331/fixora/fixora/Customer%20Home%20Page/Login%20and%20Signup/signup.html` |

## Tech Stack & Data Storage

- **Frontend:** HTML5, CSS3, Vanilla JavaScript
- **Font:** Inter (Google Fonts)
- **Storage (Current):** Browser `localStorage` / `sessionStorage` is used in demo mode for accounts, bookings, profile updates, and reviews. No backend server or database is connected yet.

## Future Improvements

- Connect a backend API (PHP/MySQL or Node.js/Express) with hashed passwords and server-side authentication.
- Add real provider/service images inside `Assets/images/`.
- Add a provider dashboard and admin panel to manage bookings, providers, and service pricing.
