/**
 * Fixora Service Provider - Frontend Data & Auth Store (localStorage)
 * Zero backend/database required. Compatible with VS Code Live Server & static file:// access.
 */

(function () {
    const KEYS = {
        PROVIDERS: 'fixora_providers',
        SESSION: 'fixora_provider_session',
        SERVICES: 'fixora_provider_services',
        AVAILABILITY: 'fixora_provider_availability',
        BOOKINGS: 'fixora_bookings',
        REVIEWS: 'fixora_reviews',
        COMPLAINTS: 'fixora_complaints',
        ADMIN_NOTIFICATIONS: 'fixora_admin_notifications',
    };

    const CATEGORIES = [
        'Plumbing',
        'Electrical Work',
        'AC Repair',
        'Painting',
        'Cleaning',
        'Carpentry',
    ];

    const DAYS = [
        'Monday',
        'Tuesday',
        'Wednesday',
        'Thursday',
        'Friday',
        'Saturday',
        'Sunday',
    ];

    const BOOKING_STATUSES = [
        'Pending',
        'Accepted',
        'Rejected',
        'Completed',
        'Cancelled',
    ];

    function offsetDate(daysOffset) {
        const d = new Date();
        d.setDate(d.getDate() + daysOffset);
        return d.toISOString().slice(0, 10);
    }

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

    function createDefaultSchedule() {
        const schedule = {};
        DAYS.forEach((day) => {
            if (day === 'Sunday') {
                schedule[day] = { day_of_week: day, is_available: false, slots: [] };
            } else if (day === 'Friday') {
                schedule[day] = {
                    day_of_week: day,
                    is_available: true,
                    slots: [
                        { start_time: '09:00', end_time: '13:00' },
                        { start_time: '14:30', end_time: '19:00' },
                    ],
                };
            } else if (day === 'Saturday') {
                schedule[day] = {
                    day_of_week: day,
                    is_available: true,
                    slots: [{ start_time: '10:00', end_time: '17:00' }],
                };
            } else {
                schedule[day] = {
                    day_of_week: day,
                    is_available: true,
                    slots: [{ start_time: '09:00', end_time: '18:00' }],
                };
            }
        });
        return schedule;
    }

    function ensureSeedData() {
        const extraProviders = [
            {
                id: 2,
                full_name: 'Tariq Mahmood',
                email: 'tariq.electric@fixora.pk',
                phone: '0321-3349812',
                password: 'password123',
                service_category: 'Electrical Work',
                city: 'Karachi',
                address: 'Shop 8, Clifton Block 5, Karachi',
                bio: 'Licensed electrician specializing in home wiring, UPS/inverter setup, circuit breaker panels, and appliance fault diagnostics.',
                experience_years: 8,
                profile_image: null,
                status: 'Active',
                verification_status: 'Verified',
                rejection_reason: '',
                verification_documents: [],
                verification_updated_at: offsetDate(-40),
                created_at: offsetDate(-45),
            },
            {
                id: 3,
                full_name: 'Kamran Siddiqui',
                email: 'kamran.ac@fixora.pk',
                phone: '0333-4189023',
                password: 'password123',
                service_category: 'AC Repair',
                city: 'Lahore',
                address: 'Main Boulevard, Johar Town, Lahore',
                bio: 'HVAC technician experienced in split & inverter AC servicing, gas refilling, and compressor repairs.',
                experience_years: 5,
                profile_image: null,
                status: 'Active',
                verification_status: 'Pending Verification',
                rejection_reason: '',
                verification_documents: [],
                verification_submitted_at: offsetDate(-3),
                created_at: offsetDate(-3),
            },
            {
                id: 4,
                full_name: 'Salman Haider',
                email: 'salman.paint@fixora.pk',
                phone: '0345-8821904',
                password: 'password123',
                service_category: 'Painting',
                city: 'Islamabad',
                address: 'Sector F-10 Markaz, Islamabad',
                bio: 'Interior and exterior residential painter offering weather-shield coating, wall putty, and modern texture finishes.',
                experience_years: 4,
                profile_image: null,
                status: 'Active',
                verification_status: 'Pending Verification',
                rejection_reason: '',
                verification_documents: [],
                verification_submitted_at: offsetDate(-2),
                created_at: offsetDate(-2),
            },
            {
                id: 5,
                full_name: 'Nadia Iqbal',
                email: 'nadia.clean@fixora.pk',
                phone: '0312-9045671',
                password: 'password123',
                service_category: 'Cleaning',
                city: 'Lahore',
                address: '22-B, DHA Phase 5, Lahore',
                bio: 'Deep home cleaning, sofa & carpet shampooing, kitchen sanitization, and move-in/move-out cleaning team lead.',
                experience_years: 3,
                profile_image: null,
                status: 'Active',
                verification_status: 'Verified',
                rejection_reason: '',
                verification_documents: [],
                verification_updated_at: offsetDate(-20),
                created_at: offsetDate(-25),
            },
            {
                id: 6,
                full_name: 'Imran Qureshi',
                email: 'imran.carpentry@fixora.pk',
                phone: '0301-7762345',
                password: 'password123',
                service_category: 'Carpentry',
                city: 'Rawalpindi',
                address: 'Satellite Town Block D, Rawalpindi',
                bio: 'Custom woodwork, wardrobe repairs, door lock installation, and modular kitchen cabinet fittings.',
                experience_years: 7,
                profile_image: null,
                status: 'Active',
                verification_status: 'Pending Verification',
                rejection_reason: '',
                verification_documents: [],
                verification_submitted_at: offsetDate(-1),
                created_at: offsetDate(-1),
            },
        ];

        const extraServices = [
            {
                id: 5,
                provider_id: 2,
                service_name: 'UPS & Inverter Installation',
                category: 'Electrical Work',
                description: 'Complete home UPS wiring, changeover switch installation, and battery terminal check.',
                price: 2200,
                status: 'Active',
                created_at: offsetDate(-30),
            },
            {
                id: 6,
                provider_id: 5,
                service_name: 'Full Home Deep Cleaning',
                category: 'Cleaning',
                description: 'Thorough room-by-room cleaning including kitchen degreasing, bathroom descaling, and floor scrubbing.',
                price: 4500,
                status: 'Active',
                created_at: offsetDate(-18),
            },
        ];

        if (localStorage.getItem(KEYS.PROVIDERS) !== null) {
            if (!localStorage.getItem('fixora_providers_v2_seeded')) {
                const existingProviders = readJSON(KEYS.PROVIDERS, []);
                const existingEmails = new Set(existingProviders.map((p) => String(p.email || '').toLowerCase()));
                let added = false;
                extraProviders.forEach((p) => {
                    if (!existingEmails.has(p.email.toLowerCase())) {
                        existingProviders.push({ ...p, id: nextId(existingProviders) });
                        added = true;
                    }
                });
                if (added) writeJSON(KEYS.PROVIDERS, existingProviders);

                const existingServices = readJSON(KEYS.SERVICES, []);
                const existingSvcIds = new Set(existingServices.map((s) => Number(s.id)));
                let svcAdded = false;
                extraServices.forEach((s) => {
                    if (!existingSvcIds.has(s.id)) {
                        existingServices.push(s);
                        svcAdded = true;
                    }
                });
                if (svcAdded) writeJSON(KEYS.SERVICES, existingServices);

                localStorage.setItem('fixora_providers_v2_seeded', '1');
            }
            return;
        }

        // Demo Provider Accounts
        const demoProviders = [
            {
                id: 1,
                full_name: 'Muhammad Ali',
                email: 'ali.plumber@fixora.pk',
                phone: '0300-4521890',
                password: 'password123',
                service_category: 'Plumbing',
                city: 'Lahore',
                address: 'Office 14, Block H, Gulberg II, Lahore',
                bio: 'Certified residential and commercial plumbing specialist with over 6 years of hands-on experience in leak detection, pipe fitting, bathroom renovations, and water pump installations.',
                experience_years: 6,
                profile_image: null,
                status: 'Active',
                verification_status: 'Verified',
                rejection_reason: '',
                verification_documents: [],
                verification_updated_at: offsetDate(-55),
                created_at: offsetDate(-60),
            },
            {
                id: 2,
                full_name: 'Tariq Mahmood',
                email: 'tariq.electric@fixora.pk',
                phone: '0321-3349812',
                password: 'password123',
                service_category: 'Electrical Work',
                city: 'Karachi',
                address: 'Shop 8, Clifton Block 5, Karachi',
                bio: 'Licensed electrician specializing in home wiring, UPS/inverter setup, circuit breaker panels, and appliance fault diagnostics.',
                experience_years: 8,
                profile_image: null,
                status: 'Active',
                verification_status: 'Verified',
                rejection_reason: '',
                verification_documents: [],
                verification_updated_at: offsetDate(-40),
                created_at: offsetDate(-45),
            },
            {
                id: 3,
                full_name: 'Kamran Siddiqui',
                email: 'kamran.ac@fixora.pk',
                phone: '0333-4189023',
                password: 'password123',
                service_category: 'AC Repair',
                city: 'Lahore',
                address: 'Main Boulevard, Johar Town, Lahore',
                bio: 'HVAC technician experienced in split & inverter AC servicing, gas refilling, and compressor repairs.',
                experience_years: 5,
                profile_image: null,
                status: 'Active',
                verification_status: 'Pending Verification',
                rejection_reason: '',
                verification_documents: [],
                verification_submitted_at: offsetDate(-3),
                created_at: offsetDate(-3),
            },
            {
                id: 4,
                full_name: 'Salman Haider',
                email: 'salman.paint@fixora.pk',
                phone: '0345-8821904',
                password: 'password123',
                service_category: 'Painting',
                city: 'Islamabad',
                address: 'Sector F-10 Markaz, Islamabad',
                bio: 'Interior and exterior residential painter offering weather-shield coating, wall putty, and modern texture finishes.',
                experience_years: 4,
                profile_image: null,
                status: 'Active',
                verification_status: 'Pending Verification',
                rejection_reason: '',
                verification_documents: [],
                verification_submitted_at: offsetDate(-2),
                created_at: offsetDate(-2),
            },
            {
                id: 5,
                full_name: 'Nadia Iqbal',
                email: 'nadia.clean@fixora.pk',
                phone: '0312-9045671',
                password: 'password123',
                service_category: 'Cleaning',
                city: 'Lahore',
                address: '22-B, DHA Phase 5, Lahore',
                bio: 'Deep home cleaning, sofa & carpet shampooing, kitchen sanitization, and move-in/move-out cleaning team lead.',
                experience_years: 3,
                profile_image: null,
                status: 'Active',
                verification_status: 'Verified',
                rejection_reason: '',
                verification_documents: [],
                verification_updated_at: offsetDate(-20),
                created_at: offsetDate(-25),
            },
            {
                id: 6,
                full_name: 'Imran Qureshi',
                email: 'imran.carpentry@fixora.pk',
                phone: '0301-7762345',
                password: 'password123',
                service_category: 'Carpentry',
                city: 'Rawalpindi',
                address: 'Satellite Town Block D, Rawalpindi',
                bio: 'Custom woodwork, wardrobe repairs, door lock installation, and modular kitchen cabinet fittings.',
                experience_years: 7,
                profile_image: null,
                status: 'Active',
                verification_status: 'Pending Verification',
                rejection_reason: '',
                verification_documents: [],
                verification_submitted_at: offsetDate(-1),
                created_at: offsetDate(-1),
            },
        ];

        // Demo Services
        const demoServices = [
            {
                id: 1,
                provider_id: 1,
                service_name: 'Pipe Leak Repair',
                category: 'Plumbing',
                description: 'Fast inspection and durable repair for leaking kitchen, bathroom, or main water supply pipes.',
                price: 1200,
                status: 'Active',
                created_at: offsetDate(-40),
            },
            {
                id: 2,
                provider_id: 1,
                service_name: 'Water Tap & Mixer Installation',
                category: 'Plumbing',
                description: 'Installation and replacement of basin mixers, kitchen faucets, and shower valves.',
                price: 1500,
                status: 'Active',
                created_at: offsetDate(-35),
            },
            {
                id: 3,
                provider_id: 1,
                service_name: 'Drain & Sink Unclogging',
                category: 'Plumbing',
                description: 'Complete drain cleaning and blockage removal for kitchen sinks, floor traps, and washrooms.',
                price: 1800,
                status: 'Active',
                created_at: offsetDate(-25),
            },
            {
                id: 4,
                provider_id: 1,
                service_name: 'Water Motor & Tank Plumbing',
                category: 'Plumbing',
                description: 'Installation, pressure adjustment, and piping for rooftop water tanks and booster pumps.',
                price: 2500,
                status: 'Inactive',
                created_at: offsetDate(-15),
            },
        ];

        // Demo Weekly Availability
        const demoAvailability = {
            1: createDefaultSchedule(),
        };

        // Demo Customer Bookings
        const demoBookings = [
            {
                id: 1,
                booking_code: 'FX-2026-1001',
                customer_id: 101,
                provider_id: 1,
                service_id: 1,
                service_name: 'Pipe Leak Repair',
                customer_name: 'Ahmed Khan',
                customer_phone: '0321-8841209',
                customer_email: 'ahmed.khan@example.com',
                customer_address: 'House 45, Street 7, DHA Phase 4, Lahore',
                booking_date: offsetDate(1),
                booking_time: '11:00',
                total_price: 1200,
                customer_notes: 'Kitchen sink pipe is dripping continuously under the cabinet. (Demo booking)',
                status: 'Pending',
                created_at: offsetDate(-1),
            },
            {
                id: 2,
                booking_code: 'FX-2026-1002',
                customer_id: 102,
                provider_id: 1,
                service_id: 2,
                service_name: 'Water Tap & Mixer Installation',
                customer_name: 'Sana Tariq',
                customer_phone: '0333-9120451',
                customer_email: 'sana.tariq@example.com',
                customer_address: 'Flat 3B, Askari 11, Lahore',
                booking_date: offsetDate(2),
                booking_time: '15:00',
                total_price: 1500,
                customer_notes: 'Need to replace two bathroom basin mixer taps. (Demo booking)',
                status: 'Pending',
                created_at: offsetDate(0),
            },
            {
                id: 3,
                booking_code: 'FX-2026-1003',
                customer_id: 103,
                provider_id: 1,
                service_id: 3,
                service_name: 'Drain & Sink Unclogging',
                customer_name: 'Usman Raza',
                customer_phone: '0301-5567821',
                customer_email: 'usman.raza@example.com',
                customer_address: 'House 19, Block C, Model Town, Lahore',
                booking_date: offsetDate(1),
                booking_time: '14:00',
                total_price: 1800,
                customer_notes: 'Main washroom drain is draining very slowly. (Demo booking)',
                status: 'Accepted',
                created_at: offsetDate(-2),
            },
            {
                id: 4,
                booking_code: 'FX-2026-1004',
                customer_id: 104,
                provider_id: 1,
                service_id: 1,
                service_name: 'Pipe Leak Repair',
                customer_name: 'Ayesha Noor',
                customer_phone: '0345-2219834',
                customer_email: 'ayesha.noor@example.com',
                customer_address: 'House 88, Johar Town Block G, Lahore',
                booking_date: offsetDate(-3),
                booking_time: '10:30',
                total_price: 1200,
                customer_notes: 'Leakage near the geyser inlet valve. (Demo booking)',
                status: 'Completed',
                created_at: offsetDate(-5),
            },
            {
                id: 5,
                booking_code: 'FX-2026-1005',
                customer_id: 105,
                provider_id: 1,
                service_id: 2,
                service_name: 'Water Tap & Mixer Installation',
                customer_name: 'Bilal Mahmood',
                customer_phone: '0312-7745120',
                customer_email: 'bilal.m@example.com',
                customer_address: 'House 12, Wapda Town Phase 1, Lahore',
                booking_date: offsetDate(-7),
                booking_time: '16:00',
                total_price: 1500,
                customer_notes: 'Install new kitchen pull-out faucet. (Demo booking)',
                status: 'Completed',
                created_at: offsetDate(-9),
            },
            {
                id: 6,
                booking_code: 'FX-2026-1006',
                customer_id: 106,
                provider_id: 1,
                service_id: 3,
                service_name: 'Drain & Sink Unclogging',
                customer_name: 'Hamza Sheikh',
                customer_phone: '0322-6612398',
                customer_email: 'hamza.s@example.com',
                customer_address: 'House 5, Bahria Town Sector C, Lahore',
                booking_date: offsetDate(-2),
                booking_time: '12:00',
                total_price: 1800,
                customer_notes: 'Urgent sink blockage. (Demo booking)',
                status: 'Rejected',
                created_at: offsetDate(-3),
            },
            {
                id: 7,
                booking_code: 'FX-2026-1007',
                customer_id: 107,
                provider_id: 1,
                service_id: 1,
                service_name: 'Pipe Leak Repair',
                customer_name: 'Zainab Fatima',
                customer_phone: '0334-9901122',
                customer_email: 'zainab.f@example.com',
                customer_address: 'Apartment 9, Cavalry Ground, Lahore',
                booking_date: offsetDate(-5),
                booking_time: '13:00',
                total_price: 1200,
                customer_notes: 'Customer rescheduled and cancelled. (Demo booking)',
                status: 'Cancelled',
                created_at: offsetDate(-6),
            },
        ];

        // Demo Reviews (strictly tied to Completed bookings)
        const demoReviews = [
            {
                id: 1,
                booking_id: 4,
                provider_id: 1,
                customer_id: 104,
                customer_name: 'Ayesha Noor',
                rating: 5,
                comment: 'Very professional and punctual! Fixed the geyser valve leak cleanly without any mess.',
                created_at: offsetDate(-2),
            },
            {
                id: 2,
                booking_id: 5,
                provider_id: 1,
                customer_id: 105,
                customer_name: 'Bilal Mahmood',
                rating: 5,
                comment: 'Great workmanship and fair pricing. The new kitchen faucet works smoothly.',
                created_at: offsetDate(-6),
            },
        ];

        writeJSON(KEYS.PROVIDERS, demoProviders);
        writeJSON(KEYS.SERVICES, [...demoServices, ...extraServices]);
        writeJSON(KEYS.AVAILABILITY, demoAvailability);
        writeJSON(KEYS.BOOKINGS, demoBookings);
        writeJSON(KEYS.REVIEWS, demoReviews);
        localStorage.setItem('fixora_providers_v2_seeded', '1');
    }

    ensureSeedData();

    function nextId(items) {
        if (!Array.isArray(items) || items.length === 0) return 1;
        return Math.max(...items.map((item) => Number(item.id) || 0)) + 1;
    }

    window.FixoraStore = {
        CATEGORIES,
        DAYS,
        BOOKING_STATUSES,

        getSession() {
            return readJSON(KEYS.SESSION, null);
        },

        getCurrentProvider() {
            const session = this.getSession();
            if (!session || !session.provider_id) return null;
            const providers = readJSON(KEYS.PROVIDERS, []);
            return providers.find((p) => Number(p.id) === Number(session.provider_id)) || null;
        },

        requireAuth() {
            return this.getCurrentProvider();
        },

        logout() {
            localStorage.removeItem(KEYS.SESSION);
        },

        signup(payload) {
            const fullName = String(payload.full_name || '').trim();
            const email = String(payload.email || '').trim().toLowerCase();
            const phone = String(payload.phone || '').trim();
            const category = String(payload.service_category || '').trim();
            const city = String(payload.city || '').trim();
            const address = String(payload.address || '').trim();
            const password = String(payload.password || '');
            const confirmPassword = String(payload.confirm_password || '');

            if (!fullName || !email || !phone || !category || !city || !address || !password || !confirmPassword) {
                throw new Error('Please fill in all required fields.');
            }
            if (fullName.length < 3) {
                throw new Error('Full name must be at least 3 characters.');
            }
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                throw new Error('Please enter a valid email address.');
            }
            if (!/^[0-9+\-\s()]{7,20}$/.test(phone)) {
                throw new Error('Please enter a valid phone number.');
            }
            if (!CATEGORIES.includes(category)) {
                throw new Error('Please select a valid service category.');
            }
            if (password.length < 6) {
                throw new Error('Password must be at least 6 characters long.');
            }
            if (password !== confirmPassword) {
                throw new Error('Password and Confirm Password do not match.');
            }

            const providers = readJSON(KEYS.PROVIDERS, []);
            if (providers.some((p) => p.email.toLowerCase() === email)) {
                throw new Error('An account with this email already exists.');
            }

            const newProvider = {
                id: nextId(providers),
                full_name: fullName,
                email,
                phone,
                password,
                service_category: category,
                city,
                address,
                bio: '',
                experience_years: 0,
                profile_image: null,
                status: 'Active',
                verification_status: 'Pending Verification',
                rejection_reason: '',
                verification_documents: [],
                created_at: offsetDate(0),
            };

            providers.push(newProvider);
            writeJSON(KEYS.PROVIDERS, providers);

            // Notify admin about new provider registration
            const notifications = readJSON(KEYS.ADMIN_NOTIFICATIONS, []);
            const eventKey = `provider_reg_${newProvider.id}`;
            if (!notifications.some((n) => n.event_key === eventKey)) {
                notifications.unshift({
                    id: nextId(notifications),
                    event_key: eventKey,
                    type: 'provider_registered',
                    title: 'New Provider Registered',
                    message: `${newProvider.full_name} (${newProvider.service_category}) registered and is pending verification.`,
                    link: '../Manage%20Customers%20%26%20Providers/manage-users.html?type=Provider&verification=Pending%20Verification',
                    related_id: newProvider.id,
                    is_read: false,
                    created_at: new Date().toISOString(),
                });
                writeJSON(KEYS.ADMIN_NOTIFICATIONS, notifications);
            }

            // Initialize default schedule for the new provider
            const availabilityMap = readJSON(KEYS.AVAILABILITY, {});
            availabilityMap[newProvider.id] = createDefaultSchedule();
            writeJSON(KEYS.AVAILABILITY, availabilityMap);

            return newProvider;
        },

        login(emailInput, passwordInput) {
            const email = String(emailInput || '').trim().toLowerCase();
            const password = String(passwordInput || '');

            if (!email || !password) {
                throw new Error('Please enter both email and password.');
            }

            const providers = readJSON(KEYS.PROVIDERS, []);
            const provider = providers.find(
                (p) => p.email.toLowerCase() === email && p.password === password
            );

            if (!provider) {
                throw new Error('Invalid email or password.');
            }

            writeJSON(KEYS.SESSION, {
                provider_id: provider.id,
                email: provider.email,
            });

            return provider;
        },

        updateProfile(updates) {
            const current = this.getCurrentProvider();
            if (!current) throw new Error('Unauthorized. Please log in.');

            const fullName = String(updates.full_name || '').trim();
            const phone = String(updates.phone || '').trim();
            const category = String(updates.service_category || '').trim();
            const city = String(updates.city || '').trim();
            const address = String(updates.address || '').trim();
            const bio = String(updates.bio || '').trim();
            const experienceYears = Number(updates.experience_years ?? 0);

            if (!fullName || !phone || !category || !city || !address) {
                throw new Error('Full name, phone, service category, city, and address are required.');
            }
            if (fullName.length < 3) {
                throw new Error('Full name must be at least 3 characters.');
            }
            if (!/^[0-9+\-\s()]{7,20}$/.test(phone)) {
                throw new Error('Please enter a valid phone number.');
            }
            if (!CATEGORIES.includes(category)) {
                throw new Error('Invalid service category selected.');
            }
            if (Number.isNaN(experienceYears) || experienceYears < 0 || experienceYears > 70) {
                throw new Error('Years of experience must be between 0 and 70.');
            }

            const providers = readJSON(KEYS.PROVIDERS, []);
            const idx = providers.findIndex((p) => Number(p.id) === Number(current.id));
            if (idx === -1) throw new Error('Provider account not found.');

            providers[idx] = {
                ...providers[idx],
                full_name: fullName,
                phone,
                service_category: category,
                city,
                address,
                bio,
                experience_years: Math.round(experienceYears),
                profile_image:
                    updates.profile_image !== undefined
                        ? updates.profile_image
                        : providers[idx].profile_image,
            };

            writeJSON(KEYS.PROVIDERS, providers);
            return providers[idx];
        },

        getServices() {
            const current = this.getCurrentProvider();
            if (!current) return [];
            const services = readJSON(KEYS.SERVICES, []);
            return services
                .filter((s) => Number(s.provider_id) === Number(current.id))
                .sort((a, b) => Number(b.id) - Number(a.id));
        },

        createService(payload) {
            const current = this.getCurrentProvider();
            if (!current) throw new Error('Unauthorized.');
            const verStatus = current.verification_status || (Number(current.id) === 1 ? 'Verified' : 'Pending Verification');
            if (verStatus !== 'Verified') {
                throw new Error(
                    verStatus === 'Rejected'
                        ? 'Your provider verification was rejected. You cannot offer services until verified by an admin.'
                        : 'Your account is Pending Verification. Only verified providers can offer services.'
                );
            }

            const validated = this._validateService(payload);
            const services = readJSON(KEYS.SERVICES, []);
            const newService = {
                id: nextId(services),
                provider_id: current.id,
                ...validated,
                created_at: offsetDate(0),
            };
            services.push(newService);
            writeJSON(KEYS.SERVICES, services);
            return newService;
        },

        updateService(id, payload) {
            const current = this.getCurrentProvider();
            if (!current) throw new Error('Unauthorized.');
            const verStatus = current.verification_status || (Number(current.id) === 1 ? 'Verified' : 'Pending Verification');
            if (verStatus !== 'Verified') {
                throw new Error('Only verified providers can update or offer services.');
            }

            const validated = this._validateService(payload);
            const services = readJSON(KEYS.SERVICES, []);
            const idx = services.findIndex(
                (s) => Number(s.id) === Number(id) && Number(s.provider_id) === Number(current.id)
            );
            if (idx === -1) throw new Error('Service not found.');

            services[idx] = {
                ...services[idx],
                ...validated,
            };
            writeJSON(KEYS.SERVICES, services);
            return services[idx];
        },

        deleteService(id) {
            const current = this.getCurrentProvider();
            if (!current) throw new Error('Unauthorized.');

            const bookings = readJSON(KEYS.BOOKINGS, []);
            const hasBookings = bookings.some(
                (b) => Number(b.service_id) === Number(id) && Number(b.provider_id) === Number(current.id)
            );
            if (hasBookings) {
                throw new Error(
                    'This service has existing bookings and cannot be deleted. You can mark it as Inactive instead.'
                );
            }

            const services = readJSON(KEYS.SERVICES, []);
            const filtered = services.filter(
                (s) => !(Number(s.id) === Number(id) && Number(s.provider_id) === Number(current.id))
            );
            if (filtered.length === services.length) {
                throw new Error('Service not found.');
            }
            writeJSON(KEYS.SERVICES, filtered);
        },

        _validateService(payload) {
            const serviceName = String(payload.service_name || '').trim();
            const category = String(payload.category || '').trim();
            const description = String(payload.description || '').trim();
            const price = Number(payload.price);
            const status = String(payload.status || 'Active').trim();

            if (!serviceName || !category || !description || Number.isNaN(price)) {
                throw new Error('All service fields are required.');
            }
            if (serviceName.length < 3) {
                throw new Error('Service name must be at least 3 characters.');
            }
            if (!CATEGORIES.includes(category)) {
                throw new Error('Invalid service category.');
            }
            if (price <= 0) {
                throw new Error('Price must be greater than 0 PKR.');
            }
            if (!['Active', 'Inactive'].includes(status)) {
                throw new Error('Status must be Active or Inactive.');
            }

            return {
                service_name: serviceName,
                category,
                description,
                price: Math.round(price),
                status,
            };
        },

        getAvailability() {
            const current = this.getCurrentProvider();
            if (!current) return createDefaultSchedule();
            const map = readJSON(KEYS.AVAILABILITY, {});
            return map[current.id] || createDefaultSchedule();
        },

        saveAvailability(scheduleInput) {
            const current = this.getCurrentProvider();
            if (!current) throw new Error('Unauthorized.');

            const cleanSchedule = {};
            for (const day of DAYS) {
                const dayObj = scheduleInput[day];
                if (!dayObj || !dayObj.is_available) {
                    cleanSchedule[day] = { day_of_week: day, is_available: false, slots: [] };
                    continue;
                }

                const slots = Array.isArray(dayObj.slots) ? dayObj.slots : [];
                if (slots.length === 0) {
                    throw new Error(`${day} is enabled. Please add at least one working time slot.`);
                }

                const normalized = slots.map((slot, idx) => {
                    const start = String(slot.start_time || '').slice(0, 5);
                    const end = String(slot.end_time || '').slice(0, 5);
                    if (!/^\d{2}:\d{2}$/.test(start) || !/^\d{2}:\d{2}$/.test(end)) {
                        throw new Error(`Invalid time format on ${day} (slot ${idx + 1}).`);
                    }
                    if (start >= end) {
                        throw new Error(`${day}: End time must be later than start time.`);
                    }
                    return { start_time: start, end_time: end };
                });

                normalized.sort((a, b) => a.start_time.localeCompare(b.start_time));
                for (let i = 1; i < normalized.length; i++) {
                    if (normalized[i].start_time < normalized[i - 1].end_time) {
                        throw new Error(
                            `${day}: Overlapping time slots detected (${normalized[i - 1].start_time}-${normalized[i - 1].end_time} and ${normalized[i].start_time}-${normalized[i].end_time}).`
                        );
                    }
                }

                cleanSchedule[day] = {
                    day_of_week: day,
                    is_available: true,
                    slots: normalized,
                };
            }

            const map = readJSON(KEYS.AVAILABILITY, {});
            map[current.id] = cleanSchedule;
            writeJSON(KEYS.AVAILABILITY, map);
            return cleanSchedule;
        },

        getBookings(statusFilter = 'All', searchQuery = '') {
            const current = this.getCurrentProvider();
            if (!current) return { bookings: [], counts: {} };

            const allForProvider = readJSON(KEYS.BOOKINGS, []).filter(
                (b) => Number(b.provider_id) === Number(current.id)
            );

            const counts = {
                All: allForProvider.length,
                Pending: 0,
                Accepted: 0,
                Rejected: 0,
                Completed: 0,
                Cancelled: 0,
            };

            allForProvider.forEach((b) => {
                if (counts[b.status] !== undefined) {
                    counts[b.status] += 1;
                }
            });

            const q = String(searchQuery || '').trim().toLowerCase();
            const priority = { Pending: 1, Accepted: 2, Completed: 3, Rejected: 4, Cancelled: 5 };

            const filtered = allForProvider
                .filter((b) => {
                    const matchesStatus = statusFilter === 'All' || b.status === statusFilter;
                    const matchesSearch =
                        !q ||
                        b.booking_code.toLowerCase().includes(q) ||
                        b.customer_name.toLowerCase().includes(q) ||
                        b.service_name.toLowerCase().includes(q) ||
                        b.customer_address.toLowerCase().includes(q);
                    return matchesStatus && matchesSearch;
                })
                .sort((a, b) => {
                    const pDiff = (priority[a.status] || 9) - (priority[b.status] || 9);
                    if (pDiff !== 0) return pDiff;
                    return `${b.booking_date} ${b.booking_time}`.localeCompare(
                        `${a.booking_date} ${a.booking_time}`
                    );
                });

            return { bookings: filtered, counts };
        },

        updateBookingStatus(bookingId, newStatus) {
            const current = this.getCurrentProvider();
            if (!current) throw new Error('Unauthorized.');

            if (!['Accepted', 'Rejected', 'Completed'].includes(newStatus)) {
                throw new Error('Invalid target booking status.');
            }

            const bookings = readJSON(KEYS.BOOKINGS, []);
            const idx = bookings.findIndex(
                (b) => Number(b.id) === Number(bookingId) && Number(b.provider_id) === Number(current.id)
            );
            if (idx === -1) throw new Error('Booking not found or access denied.');

            const target = bookings[idx];
            const allowedTransitions = {
                Pending: ['Accepted', 'Rejected'],
                Accepted: ['Completed'],
                Rejected: [],
                Completed: [],
                Cancelled: [],
            };

            if (!(allowedTransitions[target.status] || []).includes(newStatus)) {
                throw new Error(
                    `Invalid status transition: cannot change a ${target.status} booking to ${newStatus}.`
                );
            }

            // Prevent unverified providers from accepting bookings & prevent double bookings
            if (newStatus === 'Accepted') {
                const verStatus = current.verification_status || (Number(current.id) === 1 ? 'Verified' : 'Pending Verification');
                if (verStatus !== 'Verified') {
                    throw new Error('Only verified providers can accept new bookings. Your account is currently ' + verStatus + '.');
                }
                const conflict = bookings.find(
                    (b) =>
                        Number(b.provider_id) === Number(current.id) &&
                        Number(b.id) !== Number(bookingId) &&
                        b.status === 'Accepted' &&
                        b.booking_date === target.booking_date &&
                        b.booking_time === target.booking_time
                );
                if (conflict) {
                    throw new Error(
                        `Double booking prevented: you already have an accepted booking (${conflict.booking_code}) on ${target.booking_date} at ${target.booking_time}.`
                    );
                }
            }

            bookings[idx] = { ...target, status: newStatus };
            writeJSON(KEYS.BOOKINGS, bookings);
            return bookings[idx];
        },

        getReviews(ratingFilter = 0) {
            const current = this.getCurrentProvider();
            if (!current) {
                return { reviews: [], total_reviews: 0, average_rating: 0, distribution: {} };
            }

            const bookings = readJSON(KEYS.BOOKINGS, []);
            const completedMap = new Map();
            bookings.forEach((b) => {
                if (Number(b.provider_id) === Number(current.id) && b.status === 'Completed') {
                    completedMap.set(Number(b.id), b);
                }
            });

            // Only show reviews tied to this provider's Completed bookings
            const allCompletedReviews = readJSON(KEYS.REVIEWS, [])
                .filter((r) => completedMap.has(Number(r.booking_id)))
                .map((r) => {
                    const booking = completedMap.get(Number(r.booking_id));
                    return {
                        ...r,
                        booking_code: booking.booking_code,
                        service_name: booking.service_name,
                    };
                })
                .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));

            const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
            let sum = 0;
            allCompletedReviews.forEach((r) => {
                const stars = Number(r.rating) || 0;
                sum += stars;
                if (distribution[stars] !== undefined) {
                    distribution[stars] += 1;
                }
            });

            const total = allCompletedReviews.length;
            const avg = total > 0 ? Number((sum / total).toFixed(1)) : 0;

            const filtered =
                ratingFilter >= 1 && ratingFilter <= 5
                    ? allCompletedReviews.filter((r) => Number(r.rating) === Number(ratingFilter))
                    : allCompletedReviews;

            return {
                reviews: filtered,
                total_reviews: total,
                average_rating: avg,
                distribution,
            };
        },

        getDashboardSummary() {
            const services = this.getServices();
            const { bookings, counts } = this.getBookings('All', '');
            const { reviews, total_reviews, average_rating } = this.getReviews(0);
            const today = offsetDate(0);

            const recentBookings = [...bookings]
                .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
                .slice(0, 5);

            const upcomingBookings = bookings
                .filter((b) => b.status === 'Accepted' && b.booking_date >= today)
                .sort((a, b) =>
                    `${a.booking_date} ${a.booking_time}`.localeCompare(`${b.booking_date} ${b.booking_time}`)
                )
                .slice(0, 5);

            return {
                stats: {
                    total_services: services.length,
                    total_bookings: counts.All || 0,
                    pending_bookings: counts.Pending || 0,
                    accepted_bookings: counts.Accepted || 0,
                    completed_bookings: counts.Completed || 0,
                    average_rating,
                    total_reviews,
                },
                recent_bookings: recentBookings,
                upcoming_bookings: upcomingBookings,
                latest_reviews: reviews.slice(0, 4),
            };
        },
    };
})();
