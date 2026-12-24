// Shared Fixora catalog, provider directory, and localStorage helpers

window.FIXORA_SERVICES = [
    {
        id: "plumbing",
        name: "Plumbing",
        category: "repair",
        icon: "🔧",
        basePrice: 1200,
        visitFee: 300,
        description: "Fix leaking pipes, taps and water problems.",
        provider: {
            name: "Muhammad Ali",
            title: "Professional Plumber",
            avatar: "👨‍🔧",
            rating: 4.9,
            reviewCount: 120,
            location: "Lahore, Pakistan",
            phone: "0300-4521890",
            availability: "Mon - Sun, 9:00 AM - 8:00 PM",
            experience: "5+",
            completedJobs: "120+",
            about: "Experienced plumbing specialist dedicated to fast, clean and durable pipe, tap and bathroom repair services.",
            servicesOffered: [
                "Pipe Leak Repair",
                "Water Tap Installation",
                "Bathroom Plumbing",
                "Drain Unclogging"
            ],
            reviews: [
                { author: "Ahmed Khan", rating: 5, text: "Very professional service. Work was completed on time.", date: "December 20, 2026" },
                { author: "Usman Ali", rating: 5, text: "Good experience. Highly recommended!", date: "December 14, 2026" },
                { author: "Hassan Raza", rating: 4, text: "Friendly and helpful service provider.", date: "December 09, 2026" }
            ]
        }
    },
    {
        id: "electrical",
        name: "Electrical",
        category: "repair",
        icon: "⚡",
        basePrice: 1500,
        visitFee: 300,
        description: "Get help with wiring, switches and electrical repairs.",
        provider: {
            name: "Bilal Ahmed",
            title: "Certified Electrician",
            avatar: "👨‍💻",
            rating: 4.8,
            reviewCount: 95,
            location: "Lahore, Pakistan",
            phone: "0301-7782341",
            availability: "Mon - Sun, 9:00 AM - 9:00 PM",
            experience: "6+",
            completedJobs: "210+",
            about: "Licensed home electrician specializing in safe wiring, breaker panels, ceiling fans and lighting setups.",
            servicesOffered: [
                "Wiring & Rewiring",
                "Switchboard Repair",
                "UPS & Inverter Setup",
                "Fan & Light Installation"
            ],
            reviews: [
                { author: "Sana Tariq", rating: 5, text: "Solved a tricky short circuit quickly and safely.", date: "December 18, 2026" },
                { author: "Kamran Malik", rating: 5, text: "Punctual and very knowledgeable technician.", date: "December 11, 2026" }
            ]
        }
    },
    {
        id: "ac-repair",
        name: "AC Repair",
        category: "repair",
        icon: "❄️",
        basePrice: 2000,
        visitFee: 400,
        description: "Repair and maintain your air conditioning system.",
        provider: {
            name: "Imran Qureshi",
            title: "AC & Cooling Technician",
            avatar: "🧑‍🔧",
            rating: 4.9,
            reviewCount: 142,
            location: "Lahore, Pakistan",
            phone: "0321-6549087",
            availability: "Mon - Sat, 9:00 AM - 8:00 PM",
            experience: "7+",
            completedJobs: "310+",
            about: "Cooling specialist offering split and inverter AC servicing, gas refilling, installation and fault diagnostics.",
            servicesOffered: [
                "AC General Service",
                "Gas Refilling",
                "Cooling Fault Repair",
                "Split AC Installation"
            ],
            reviews: [
                { author: "Ayesha Noor", rating: 5, text: "AC is cooling like brand new after the service!", date: "December 19, 2026" },
                { author: "Zain Abbas", rating: 5, text: "Fair pricing and very neat work.", date: "December 10, 2026" }
            ]
        }
    },
    {
        id: "home-cleaning",
        name: "Home Cleaning",
        category: "cleaning",
        icon: "🧹",
        basePrice: 2500,
        visitFee: 200,
        description: "Keep your home fresh, clean and organized.",
        provider: {
            name: "Ahmed Hassan",
            title: "Home Cleaning Specialist",
            avatar: "🧼",
            rating: 4.8,
            reviewCount: 88,
            location: "Lahore, Pakistan",
            phone: "0333-4120987",
            availability: "Mon - Sun, 8:00 AM - 6:00 PM",
            experience: "4+",
            completedJobs: "165+",
            about: "Trained cleaning professional using safe eco-friendly supplies for spotless kitchens, rooms and living spaces.",
            servicesOffered: [
                "Full Room Dusting",
                "Kitchen Cleaning",
                "Bathroom Sanitization",
                "Floor Mopping & Polishing"
            ],
            reviews: [
                { author: "Raza Ahmad", rating: 4, text: "Good experience. The service was helpful and the provider was friendly.", date: "December 15, 2026" },
                { author: "Hira Salman", rating: 5, text: "Left our house sparkling clean in just a few hours.", date: "December 07, 2026" }
            ]
        }
    },
    {
        id: "carpentry",
        name: "Carpentry",
        category: "repair",
        icon: "🪚",
        basePrice: 1800,
        visitFee: 300,
        description: "Furniture repair, doors and woodwork services.",
        provider: {
            name: "Faisal Mahmood",
            title: "Master Carpenter",
            avatar: "👷",
            rating: 4.7,
            reviewCount: 64,
            location: "Lahore, Pakistan",
            phone: "0345-8891203",
            availability: "Mon - Sat, 9:00 AM - 7:00 PM",
            experience: "8+",
            completedJobs: "140+",
            about: "Skilled woodworker experienced in door alignment, lock fitting, cabinet repairs and custom furniture assembly.",
            servicesOffered: [
                "Door & Lock Repair",
                "Furniture Assembly",
                "Cabinet Hinges & Drawers",
                "Wood Polishing"
            ],
            reviews: [
                { author: "Noman Sheikh", rating: 5, text: "Fixed all our jammed doors cleanly in one visit.", date: "December 13, 2026" }
            ]
        }
    },
    {
        id: "painting",
        name: "Painting",
        category: "installation",
        icon: "🎨",
        basePrice: 3500,
        visitFee: 300,
        description: "Give your home a fresh and beautiful look.",
        provider: {
            name: "Salman Raza",
            title: "Interior Painting Expert",
            avatar: "👨‍🎨",
            rating: 4.9,
            reviewCount: 73,
            location: "Lahore, Pakistan",
            phone: "0312-9034567",
            availability: "Mon - Sat, 9:00 AM - 6:00 PM",
            experience: "6+",
            completedJobs: "98+",
            about: "Detail-oriented painter offering smooth wall finishes, touch-ups, dampness treatment and modern accent walls.",
            servicesOffered: [
                "Interior Wall Painting",
                "Ceiling & Trim Finish",
                "Dampness Patch Repair",
                "Feature Wall Design"
            ],
            reviews: [
                { author: "Maria Javed", rating: 5, text: "Clean lines, zero mess and great color advice.", date: "December 16, 2026" }
            ]
        }
    },
    {
        id: "appliance-installation",
        name: "Appliance Installation",
        category: "installation",
        icon: "🛠️",
        basePrice: 1600,
        visitFee: 300,
        description: "Professional installation for home appliances.",
        provider: {
            name: "Kashif Nadeem",
            title: "Appliance Installation Pro",
            avatar: "🔧",
            rating: 4.8,
            reviewCount: 59,
            location: "Lahore, Pakistan",
            phone: "0302-5567123",
            availability: "Mon - Sun, 9:00 AM - 8:00 PM",
            experience: "5+",
            completedJobs: "130+",
            about: "Experienced installer for washing machines, water dispensers, LED TVs, microwaves, geysers and kitchen hoods.",
            servicesOffered: [
                "Washing Machine Setup",
                "TV Wall Mounting",
                "Geyser Installation",
                "Kitchen Hood Fitting"
            ],
            reviews: [
                { author: "Saad Farooq", rating: 5, text: "Mounted our 65-inch TV securely and leveled perfectly.", date: "December 12, 2026" }
            ]
        }
    },
    {
        id: "deep-cleaning",
        name: "Deep Cleaning",
        category: "cleaning",
        icon: "✨",
        basePrice: 4000,
        visitFee: 300,
        description: "Detailed cleaning for every corner of your home.",
        provider: {
            name: "Zubair Siddiqui",
            title: "Deep Cleaning Team Lead",
            avatar: "✨",
            rating: 4.9,
            reviewCount: 112,
            location: "Lahore, Pakistan",
            phone: "0331-2098765",
            availability: "Mon - Sun, 8:00 AM - 6:00 PM",
            experience: "5+",
            completedJobs: "185+",
            about: "Comprehensive deep cleaning crew specializing in post-renovation homes, sofas, carpets, bathrooms and kitchens.",
            servicesOffered: [
                "Full House Deep Clean",
                "Sofa & Carpet Shampoo",
                "Grease & Tile Scrubbing",
                "Window & Glass Cleaning"
            ],
            reviews: [
                { author: "Fatima Zahid", rating: 5, text: "Every corner looked spotless after the deep clean.", date: "December 17, 2026" }
            ]
        }
    }
];

window.FIXORA_DEFAULT_BOOKINGS = [
    {
        id: "FX-1001",
        service: "Plumbing",
        provider: "Muhammad Ali",
        date: "2026-12-25",
        timeSlot: "Morning (9 AM - 12 PM)",
        status: "Confirmed",
        customerName: "Raza Ahmad",
        phone: "0300-1234567",
        email: "raza@example.com",
        city: "Lahore",
        address: "Gulberg III, Lahore",
        notes: "Kitchen sink pipe leakage repair.",
        paymentMethod: "Cash on Service",
        totalCost: 1500
    },
    {
        id: "FX-1002",
        service: "Electrical",
        provider: "Awaiting Assignment",
        date: "2026-12-27",
        timeSlot: "Afternoon (12 PM - 4 PM)",
        status: "Pending",
        customerName: "Raza Ahmad",
        phone: "0300-1234567",
        email: "raza@example.com",
        city: "Lahore",
        address: "Model Town, Lahore",
        notes: "Bedroom switchboard replacement.",
        paymentMethod: "Cash on Service",
        totalCost: 1800
    },
    {
        id: "FX-1003",
        service: "Home Cleaning",
        provider: "Ahmed Hassan",
        date: "2026-12-20",
        timeSlot: "Morning (9 AM - 12 PM)",
        status: "Completed",
        customerName: "Raza Ahmad",
        phone: "0300-1234567",
        email: "raza@example.com",
        city: "Lahore",
        address: "DHA Phase 5, Lahore",
        notes: "Complete living room and kitchen cleaning.",
        paymentMethod: "Cash on Service",
        totalCost: 2700
    }
];

window.FIXORA_DEFAULT_REVIEWS = [
    {
        id: "REV-1",
        provider: "Muhammad Ali",
        service: "Plumbing",
        rating: 5,
        text: "Excellent service. The work was completed professionally and on time.",
        date: "December 20, 2026"
    },
    {
        id: "REV-2",
        provider: "Ahmed Hassan",
        service: "Home Cleaning",
        rating: 4,
        text: "Good experience. The service was helpful and the provider was friendly.",
        date: "December 15, 2026"
    }
];

window.fixoraFindService = function (query) {
    if (!query) return window.FIXORA_SERVICES[0];
    const normalized = String(query).trim().toLowerCase();
    return (
        window.FIXORA_SERVICES.find(s => s.name.toLowerCase() === normalized) ||
        window.FIXORA_SERVICES.find(s => s.id === normalized) ||
        window.FIXORA_SERVICES.find(s => s.name.toLowerCase().includes(normalized)) ||
        window.FIXORA_SERVICES[0]
    );
};

window.fixoraGetBookings = function () {
    try {
        const raw = localStorage.getItem("fixoraBookings");
        if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) return parsed;
        }
    } catch (error) {
        console.error("Failed to read bookings:", error);
    }
    localStorage.setItem("fixoraBookings", JSON.stringify(window.FIXORA_DEFAULT_BOOKINGS));
    return [...window.FIXORA_DEFAULT_BOOKINGS];
};

window.fixoraSaveBookings = function (bookings) {
    localStorage.setItem("fixoraBookings", JSON.stringify(bookings));
};

window.fixoraGetReviews = function () {
    try {
        const raw = localStorage.getItem("fixoraReviews");
        if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) return parsed;
        }
    } catch (error) {
        console.error("Failed to read reviews:", error);
    }
    localStorage.setItem("fixoraReviews", JSON.stringify(window.FIXORA_DEFAULT_REVIEWS));
    return [...window.FIXORA_DEFAULT_REVIEWS];
};

window.fixoraSaveReviews = function (reviews) {
    localStorage.setItem("fixoraReviews", JSON.stringify(reviews));
};

window.fixoraFormatDate = function (isoDate) {
    if (!isoDate) return "";
    const parts = String(isoDate).split("-");
    if (parts.length !== 3) return isoDate;
    const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    if (Number.isNaN(d.getTime())) return isoDate;
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
};

window.fixoraRenderStars = function (rating) {
    const filled = Math.max(0, Math.min(5, Math.round(Number(rating) || 0)));
    return "★".repeat(filled) + "☆".repeat(5 - filled);
};
