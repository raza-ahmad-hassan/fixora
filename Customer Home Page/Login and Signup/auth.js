
// LOGIN FORM
const loginForm = document.getElementById("loginForm");

if (loginForm) {
    loginForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;
        const message = document.getElementById("loginMessage");

        message.textContent = "Please wait...";
        message.style.color = "#64748B";

        try {
            const response = await fetch("/api/auth/login", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Login failed.");
            }

            if (data.token) {
                localStorage.setItem("fixoraToken", data.token);
            }

            if (data.user) {
                localStorage.setItem("fixoraUser", JSON.stringify(data.user));
            }

            message.textContent = "Login successful!";
            message.style.color = "#22C55E";

            setTimeout(() => {
                window.location.href = "../home/index.html";
            }, 1000);

        } catch (error) {
            message.textContent = error.message || "Unable to login.";
            message.style.color = "#EF4444";
        }
    });
}


// SIGNUP FORM
const signupForm = document.getElementById("signupForm");

if (signupForm) {
    signupForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const name = document.getElementById("fullName").value.trim();
        const email = document.getElementById("signupEmail").value.trim();
        const phone = document.getElementById("phone").value.trim();
        const password = document.getElementById("signupPassword").value;
        const confirmPassword = document.getElementById("confirmPassword").value;
        const terms = document.getElementById("terms").checked;
        const message = document.getElementById("signupMessage");

        if (password !== confirmPassword) {
            message.textContent = "Passwords do not match.";
            message.style.color = "#EF4444";
            return;
        }

        if (!terms) {
            message.textContent = "Please accept the Terms and Conditions.";
            message.style.color = "#EF4444";
            return;
        }

        message.textContent = "Creating your account...";
        message.style.color = "#64748B";

        try {
            const response = await fetch("/api/auth/signup", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    name,
                    email,
                    phone,
                    password
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Signup failed.");
            }

            message.textContent = "Account created successfully!";
            message.style.color = "#22C55E";

            setTimeout(() => {
                window.location.href = "login.html";
            }, 1200);

        } catch (error) {
            message.textContent = error.message || "Unable to create account.";
            message.style.color = "#EF4444";
        }
    });
}


// FORGOT PASSWORD
const forgotPassword = document.getElementById("forgotPassword");

if (forgotPassword) {
    forgotPassword.addEventListener("click", function (event) {
        event.preventDefault();
        alert("Please contact Fixora support to reset your password.");
    });
}
