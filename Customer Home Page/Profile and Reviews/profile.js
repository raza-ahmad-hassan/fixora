
document.addEventListener("DOMContentLoaded", () => {
    const profileForm = document.getElementById("profileForm");
    const profileMessage = document.getElementById("profileMessage");

    const fields = {
        name: document.getElementById("fullName"),
        email: document.getElementById("email"),
        phone: document.getElementById("phone"),
        city: document.getElementById("city"),
        address: document.getElementById("address")
    };

    // Load saved profile information
    function loadProfile() {
        const savedProfile = JSON.parse(
            localStorage.getItem("fixoraProfile") || "null"
        );

        if (savedProfile) {
            fields.name.value = savedProfile.name || "";
            fields.email.value = savedProfile.email || "";
            fields.phone.value = savedProfile.phone || "";
            fields.city.value = savedProfile.city || "";
            fields.address.value = savedProfile.address || "";
        } else {
            const savedUser = JSON.parse(
                localStorage.getItem("fixoraUser") || "null"
            );

            if (savedUser) {
                fields.name.value = savedUser.name || "";
                fields.email.value = savedUser.email || "";
                fields.phone.value = savedUser.phone || "";
            }
        }

        updateProfileDisplay();
    }

    // Update profile name and email
    function updateProfileDisplay() {
        const name = fields.name.value.trim() || "Fixora Customer";
        const email = fields.email.value.trim();

        document.getElementById("profileName").textContent = name;
        document.getElementById("profileEmail").textContent = email;

        const avatar = document.querySelector(".profile-avatar");

        if (avatar) {
            avatar.textContent = name
                .split(" ")
                .filter(Boolean)
                .slice(0, 2)
                .map(word => word[0].toUpperCase())
                .join("");
        }
    }

    // Save profile information
    profileForm.addEventListener("submit", event => {
        event.preventDefault();

        const profileData = {
            name: fields.name.value.trim(),
            email: fields.email.value.trim(),
            phone: fields.phone.value.trim(),
            city: fields.city.value.trim(),
            address: fields.address.value.trim()
        };

        if (!profileData.name || !profileData.email) {
            profileMessage.textContent = "Please fill all required fields.";
            profileMessage.style.color = "#DC2626";
            return;
        }

        localStorage.setItem(
            "fixoraProfile",
            JSON.stringify(profileData)
        );

        updateProfileDisplay();

        profileMessage.textContent = "Profile updated successfully!";
        profileMessage.style.color = "#15803D";
    });

    loadProfile();
});
