/* =========================================
   EXAMWISE - SETTINGS
   Profile, study preferences, timer
   durations, theme, notifications and
   data reset. Everything is saved in the
   logged-in user's LocalStorage data.
   Depends on: storage.js, main.js
========================================= */

(() => {
    if (!currentUser) return;

    const U = window.ExamWiseUtils;

    let account = currentUser;

    function getSettings() {
        return ExamWiseStorage.getCurrentUserData().settings;
    }

    function saveSettings(changes) {
        return ExamWiseStorage.updateCurrentUserData(data => {
            data.settings = {
                ...data.settings,
                ...changes,
                notifications: {
                    ...data.settings.notifications,
                    ...(changes.notifications || {})
                }
            };
            return data;
        });
    }

    function byId(id) {
        return document.getElementById(id);
    }

    function setFieldError(input, errorElement, message) {
        if (!input) return;

        input.classList.toggle("is-invalid", Boolean(message));
        if (errorElement) errorElement.textContent = message || "";
    }


    // =========================================
    // LOAD CURRENT VALUES INTO THE FORMS
    // =========================================

    function renderProfile() {
        byId("settingsName").value = account.name;
        byId("settingsEmail").value = account.email;
        byId("profileName").textContent = account.name;
        byId("profileEmailText").textContent = account.email;
        byId("profileAvatar").textContent = account.name.charAt(0).toUpperCase();

        // Keep the top bar in sync after a change
        document.querySelectorAll(".user-name").forEach(element => {
            element.textContent = account.name;
        });
        document.querySelectorAll(".user-avatar").forEach(element => {
            element.textContent = account.name.charAt(0).toUpperCase();
        });
    }

    function loadPreferences() {
        const settings = getSettings();

        setSelect("dailyStudyHours", settings.dailyStudyHours);
        setSelect("preferredStudyTime", settings.preferredStudyTime);

        byId("focusDuration").value = settings.focusDuration;
        byId("shortBreakDuration").value = settings.shortBreakDuration;
        byId("longBreakDuration").value = settings.longBreakDuration;

        document.querySelectorAll('input[name="theme"]').forEach(radio => {
            radio.checked = radio.value === settings.theme;
            radio.closest(".theme-option")?.classList.toggle("selected", radio.checked);
        });

        byId("examNotifications").checked = Boolean(settings.notifications.exams);
        byId("revisionNotifications").checked = Boolean(settings.notifications.revisions);
        byId("goalNotifications").checked = Boolean(settings.notifications.goals);
    }

    function setSelect(id, value) {
        const select = byId(id);

        if (select && [...select.options].some(option => option.value === String(value))) {
            select.value = String(value);
        }
    }

    function renderDataSummary() {
        const data = ExamWiseStorage.getCurrentUserData();
        const summary = byId("dataSummary");

        if (!summary) return;

        const items = [
            ["bi-journal-bookmark", data.exams.length, "exams"],
            ["bi-calendar-check", data.revisionSessions.length, "revision sessions"],
            ["bi-patch-question", data.quizHistory.length, "quiz results"],
            ["bi-stopwatch", data.studySessions.length, "focus sessions"]
        ];

        summary.innerHTML = items.map(([icon, count, label]) => `
            <span><i class="bi ${icon}"></i> <strong>${count}</strong> ${label}</span>
        `).join("");
    }


    // =========================================
    // PROFILE
    // =========================================

    byId("profileSettingsForm")?.addEventListener("submit", event => {
        event.preventDefault();

        const nameInput = byId("settingsName");
        const emailInput = byId("settingsEmail");
        const name = nameInput.value.trim().replace(/\s+/g, " ");
        const email = emailInput.value.trim().toLowerCase();

        let valid = true;

        if (name.length < 2) {
            setFieldError(nameInput, byId("settingsNameError"), "Please enter at least 2 characters.");
            valid = false;
        } else {
            setFieldError(nameInput, byId("settingsNameError"), "");
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
            setFieldError(emailInput, byId("settingsEmailError"), "Please enter a valid email address.");
            valid = false;
        } else {
            setFieldError(emailInput, byId("settingsEmailError"), "");
        }

        if (!valid) return;

        if (name === account.name && email === account.email) {
            U.toast("Nothing to update. Your profile is already up to date.", "info");
            return;
        }

        const result = ExamWiseStorage.updateUserAccount(account.email, { name, email });

        if (!result.success) {
            setFieldError(emailInput, byId("settingsEmailError"), result.message);
            return;
        }

        account = result.user;
        renderProfile();
        U.toast("Profile updated successfully.", "success");
    });


    // =========================================
    // STUDY PREFERENCES
    // =========================================

    byId("saveStudySettings")?.addEventListener("click", () => {
        const hours = Number(byId("dailyStudyHours").value);
        const time = byId("preferredStudyTime").value;

        if (!Number.isInteger(hours) || hours < 1 || hours > 8) {
            U.toast("Please choose between 1 and 8 study hours per day.", "error");
            return;
        }

        if (!["morning", "afternoon", "evening", "flexible"].includes(time)) {
            U.toast("Please choose a preferred study time.", "error");
            return;
        }

        saveSettings({ dailyStudyHours: hours, preferredStudyTime: time });
        U.refreshNotifications();
        U.toast(`Study preferences saved. Your daily goal is now ${hours}h.`, "success");
    });


    // =========================================
    // TIMER DURATIONS
    // =========================================

    byId("saveTimerSettings")?.addEventListener("click", () => {
        const fields = [
            ["focusDuration", "Focus duration", 1, 120],
            ["shortBreakDuration", "Short break", 1, 60],
            ["longBreakDuration", "Long break", 1, 60]
        ];

        const values = {};
        let error = "";

        fields.forEach(([id, label, min, max]) => {
            const input = byId(id);
            const value = Number(input.value);
            const valid = Number.isInteger(value) && value >= min && value <= max;

            input.classList.toggle("is-invalid", !valid);

            if (!valid && !error) error = `${label} must be a whole number between ${min} and ${max} minutes.`;

            values[id] = value;
        });

        if (!error && values.shortBreakDuration > values.longBreakDuration) {
            error = "The short break should not be longer than the long break.";
            byId("shortBreakDuration").classList.add("is-invalid");
        }

        byId("timerSettingsError").textContent = error;

        if (error) return;

        saveSettings(values);
        U.toast(`Timer saved: ${values.focusDuration} min focus, ${values.shortBreakDuration} min short break, ${values.longBreakDuration} min long break.`, "success");
    });


    // =========================================
    // THEME (applied instantly)
    // =========================================

    document.querySelectorAll('input[name="theme"]').forEach(radio => {
        radio.addEventListener("change", () => {
            if (!radio.checked) return;

            document.querySelectorAll(".theme-option").forEach(option => {
                option.classList.toggle("selected", option.contains(radio));
            });

            document.documentElement.setAttribute("data-theme", radio.value);
            saveSettings({ theme: radio.value });
            U.toast(radio.value === "dark" ? "Dark mode enabled 🌙" : "Light mode enabled ☀️", "success");
        });
    });


    // =========================================
    // NOTIFICATIONS
    // =========================================

    byId("saveNotificationSettings")?.addEventListener("click", () => {
        saveSettings({
            notifications: {
                exams: byId("examNotifications").checked,
                revisions: byId("revisionNotifications").checked,
                goals: byId("goalNotifications").checked
            }
        });

        U.refreshNotifications();
        U.toast("Notification preferences saved.", "success");
    });


    // =========================================
    // RESET DATA (current user only)
    // =========================================

    byId("resetDataBtn")?.addEventListener("click", async () => {
        const confirmed = await U.confirmDialog({
            title: "Reset all your data?",
            message: "Your exams, revision sessions, quiz history and focus sessions will be permanently deleted. Your account and preferences are kept. This cannot be undone.",
            confirmText: "Yes, delete my data",
            cancelText: "Cancel",
            danger: true,
            icon: "bi-exclamation-triangle"
        });

        if (!confirmed) return;

        if (ExamWiseStorage.resetCurrentUserData(true)) {
            renderDataSummary();
            U.refreshNotifications();
            U.toast("Your data has been reset. Fresh start! 🌱", "success");
        } else {
            U.toast("The data could not be reset. Please try again.", "error");
        }
    });


    // =========================================
    // SECTION NAVIGATION (highlight on scroll)
    // =========================================

    const navLinks = document.querySelectorAll(".settings-nav-link");

    function setActiveLink(id) {
        navLinks.forEach(link => {
            link.classList.toggle("active", link.getAttribute("href") === "#" + id);
        });
    }

    navLinks.forEach(link => {
        link.addEventListener("click", () => setActiveLink(link.getAttribute("href").slice(1)));
    });

    if ("IntersectionObserver" in window) {
        const observer = new IntersectionObserver(entries => {
            entries
                .filter(entry => entry.isIntersecting)
                .forEach(entry => setActiveLink(entry.target.id));
        }, { rootMargin: "-30% 0px -60% 0px" });

        document.querySelectorAll(".settings-card[id]").forEach(card => observer.observe(card));
    }


    // =========================================
    // INITIALISE
    // =========================================

    renderProfile();
    loadPreferences();
    renderDataSummary();

})();
