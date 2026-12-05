
/* =========================================
   EXAMWISE - AUTHENTICATION SYSTEM
   Registration, Login and Logout

   ACADEMIC NOTE: this is a front-end only
   demonstration. Accounts and passwords are
   stored in the browser's LocalStorage, which
   is NOT secure for a real application (a real
   product would use a server and hashed
   passwords).
========================================= */

(() => {

    // Make sure the storage system is loaded
    const storage = window.ExamWiseStorage;

    if (!storage) return;

    const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;


    // =========================================
    // DISPLAY MESSAGES
    // =========================================

    function showMessage(form, message, type) {

        // Remove previous message
        const oldMessage = form.querySelector(".auth-message");

        if (oldMessage) {
            oldMessage.remove();
        }

        // Create a Bootstrap alert
        const alert = document.createElement("div");

        alert.className = `alert alert-${type} auth-message`;
        alert.setAttribute("role", type === "danger" ? "alert" : "status");
        alert.textContent = message;

        // Insert message at the beginning of the form
        form.prepend(alert);
    }


    function setLoading(form, loading) {
        const button = form.querySelector('button[type="submit"]');

        if (button) button.disabled = loading;
    }


    // =========================================
    // ALREADY LOGGED IN?
    // Login and register pages send a logged-in
    // user straight to the dashboard.
    // =========================================

    const loggedInUser = storage.getCurrentUser();

    if (loggedInUser && (document.getElementById("loginForm") || document.getElementById("registerForm"))) {
        window.location.replace("dashboard.html");
        return;
    }

    // Landing page: adapt the buttons for a logged-in user
    if (loggedInUser) {
        document.querySelectorAll("[data-auth-guest]").forEach(element => {
            element.classList.add("d-none");
        });

        document.querySelectorAll("[data-auth-user]").forEach(element => {
            element.classList.remove("d-none");
        });
    }


    // =========================================
    // SHOW / HIDE PASSWORD
    // =========================================

    document.querySelectorAll("[data-show-password]").forEach(checkbox => {
        checkbox.addEventListener("change", () => {
            checkbox.dataset.showPassword.split(",").forEach(id => {
                const input = document.getElementById(id.trim());
                if (input) input.type = checkbox.checked ? "text" : "password";
            });
        });
    });


    // =========================================
    // REGISTRATION SYSTEM
    // =========================================

    const registerForm = document.getElementById("registerForm");

    if (registerForm) {

        registerForm.addEventListener("submit", function(event) {

            event.preventDefault();

            // Get form values
            const fullname = document.getElementById("fullname").value.trim().replace(/\s+/g, " ");

            const email = document.getElementById("registerEmail").value.trim().toLowerCase();

            const password = document.getElementById("registerPassword").value;

            const confirmPassword = document.getElementById("confirmPassword").value;

            const terms = document.getElementById("terms").checked;


            // Check empty fields
            if (!fullname || !email || !password || !confirmPassword) {

                showMessage(registerForm, "Please fill in all fields.", "danger");
                return;
            }


            // Check name
            if (fullname.length < 2) {

                showMessage(registerForm, "Please enter your full name (at least 2 characters).", "danger");
                return;
            }


            // Check email format
            if (!EMAIL_PATTERN.test(email)) {

                showMessage(registerForm, "Please enter a valid email address.", "danger");
                return;
            }


            // Check password length
            if (password.length < 6) {

                showMessage(registerForm, "Password must contain at least 6 characters.", "danger");
                return;
            }


            // Check password confirmation
            if (password !== confirmPassword) {

                showMessage(registerForm, "Passwords do not match!", "danger");
                return;
            }


            // Check terms
            if (!terms) {

                showMessage(registerForm, "Please tick the box to confirm you understand how your data is stored.", "warning");
                return;
            }


            // Get registered users
            const users = storage.getUsers();


            // Check if email already exists
            const existingUser = users.find(
                user => user.email.toLowerCase() === email
            );

            if (existingUser) {

                showMessage(registerForm, "This email is already registered. Please log in instead.", "danger");
                return;
            }


            // Create new user
            const newUser = {
                name: fullname,
                email: email,
                password: password
            };


            // Save user
            users.push(newUser);

            if (!storage.saveUsers(users)) {

                showMessage(registerForm, "Your account could not be saved. Your browser storage may be full or disabled.", "danger");
                return;
            }


            // Create default data for this user
            storage.saveUserData(
                email,
                storage.getDefaultData()
            );


            // Set current user
            storage.setCurrentUser(email);


            // Success message
            setLoading(registerForm, true);
            showMessage(registerForm, "Account created successfully! Redirecting...", "success");


            // Go to dashboard
            setTimeout(function() {
                window.location.href = "dashboard.html";
            }, 1200);

        });

    }


    // =========================================
    // LOGIN SYSTEM
    // =========================================

    const loginForm = document.getElementById("loginForm");

    if (loginForm) {

        loginForm.addEventListener("submit", function(event) {

            event.preventDefault();

            // Get form values
            const email = document.getElementById("email").value.trim().toLowerCase();

            const password = document.getElementById("password").value;


            if (!email || !password) {

                showMessage(loginForm, "Please enter your email and password.", "danger");
                return;
            }


            // Get registered users
            const users = storage.getUsers();


            // Find user
            const user = users.find(
                user => user.email.toLowerCase() === email &&
                        user.password === password
            );


            // Check login
            if (!user) {

                showMessage(loginForm, "Incorrect email or password. Please try again.", "danger");
                return;
            }


            // Save current user
            storage.setCurrentUser(user.email);


            // Success message
            setLoading(loginForm, true);
            showMessage(loginForm, "Login successful! Welcome back.", "success");


            // Go to dashboard
            setTimeout(function() {
                window.location.href = "dashboard.html";
            }, 1000);

        });


        // "Forgot password?" - explain the limitation honestly
        document.getElementById("forgotPasswordBtn")?.addEventListener("click", () => {
            showMessage(
                loginForm,
                "ExamWise is a local demo: accounts are stored only in this browser, so passwords cannot be recovered by email. You can create a new account with another email.",
                "info"
            );
        });

    }


    // =========================================
    // LOGOUT SYSTEM
    // =========================================

    document.addEventListener("click", function(event) {

        const logoutButton = event.target.closest("#logoutBtn, [data-logout]");

        if (logoutButton) {

            event.preventDefault();

            storage.logout();

            window.location.href = "login.html";
        }

    });

})();
