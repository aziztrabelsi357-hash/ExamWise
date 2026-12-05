
/* =========================================
   EXAMWISE - MAIN SYSTEM
   Shared functions used by every app page:
   - authentication check
   - user information in the layout
   - reusable helpers (window.ExamWiseUtils)
   - toasts and confirmation dialogs
   - mobile sidebar and notifications
========================================= */

// =========================================
// CHECK LOGIN STATUS
// (global constant kept for compatibility:
//  page scripts must NOT redeclare it at
//  the top level - they use IIFEs)
// =========================================

const currentUser = ExamWiseStorage.getCurrentUser();

// If nobody is logged in, return to login page
if (!currentUser) {
    window.location.replace("login.html");
}


// =========================================
// SHARED HELPERS
// =========================================

window.ExamWiseUtils = (() => {

    const DAY_IN_MS = 86400000;

    const SUBJECT_PALETTE = ["#FF965E", "#8FAFF5", "#8BD0B0", "#F2CE70", "#B9A8F5"];


    // ---------- Text ----------

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[character]);
    }


    // ---------- Dates ----------
    // All calendar dates are stored as local
    // "YYYY-MM-DD" strings.

    function toISODate(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    }

    function parseISODate(value) {
        if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
            return null;
        }

        const date = new Date(value + "T00:00:00");

        return Number.isNaN(date.getTime()) ? null : date;
    }

    function getToday() {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return today;
    }

    function todayISO() {
        return toISODate(new Date());
    }

    function addDays(date, amount) {
        const result = new Date(date);
        result.setDate(result.getDate() + amount);
        return result;
    }

    function getMonday(date) {
        const result = new Date(date);
        result.setHours(0, 0, 0, 0);

        const day = result.getDay();
        result.setDate(result.getDate() - (day === 0 ? 6 : day - 1));

        return result;
    }

    // Number of days from today until the given date (negative = past)
    function daysUntil(isoDate) {
        const date = parseISODate(isoDate);

        if (!date) return null;

        return Math.round((date - getToday()) / DAY_IN_MS);
    }

    function formatLongDate(isoDate) {
        const date = parseISODate(isoDate);

        if (!date) return "Unknown date";

        return date.toLocaleDateString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric"
        });
    }

    function formatShortDate(isoDate) {
        const date = parseISODate(isoDate);

        if (!date) return "—";

        return date.toLocaleDateString("en-US", {
            weekday: "short",
            month: "short",
            day: "numeric"
        });
    }

    function formatDateTime(isoString) {
        const date = new Date(isoString);

        if (Number.isNaN(date.getTime())) return "Unknown date";

        return date.toLocaleDateString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric"
        }) + " · " + date.toLocaleTimeString("en-US", {
            hour: "2-digit",
            minute: "2-digit"
        });
    }

    function countdownText(isoDate) {
        const days = daysUntil(isoDate);

        if (days === null) return "Invalid date";
        if (days < 0) return "Completed";
        if (days === 0) return "Today!";
        if (days === 1) return "Tomorrow";

        return `${days} days left`;
    }


    // ---------- Times and durations ----------

    function timeToMinutes(time) {
        if (typeof time !== "string" || !/^\d{2}:\d{2}$/.test(time)) return null;

        const [hours, minutes] = time.split(":").map(Number);

        return hours * 60 + minutes;
    }

    function minutesToTime(totalMinutes) {
        const hours = Math.floor(totalMinutes / 60) % 24;
        const minutes = totalMinutes % 60;

        return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
    }

    function formatTime12(time) {
        const total = timeToMinutes(time);

        if (total === null) return "";

        const hours = Math.floor(total / 60);
        const minutes = total % 60;
        const suffix = hours >= 12 ? "PM" : "AM";
        const displayHour = hours % 12 || 12;

        return `${String(displayHour).padStart(2, "0")}:${String(minutes).padStart(2, "0")} ${suffix}`;
    }

    function formatDuration(totalMinutes) {
        const minutes = Math.max(0, Math.round(Number(totalMinutes) || 0));
        const hours = Math.floor(minutes / 60);
        const rest = minutes % 60;

        if (hours && rest) return `${hours}h ${rest}m`;
        if (hours) return `${hours}h`;

        return `${rest}m`;
    }

    // "12.5h" style, used for large totals
    function formatHours(totalMinutes) {
        const hours = (Number(totalMinutes) || 0) / 60;

        return `${Math.round(hours * 10) / 10}h`;
    }


    // ---------- Settings and data ----------

    function getData() {
        return ExamWiseStorage.getCurrentUserData() || ExamWiseStorage.getDefaultData();
    }

    function getSettings(data) {
        return (data || getData()).settings;
    }

    function isValidExam(exam) {
        return Boolean(exam && exam.id && exam.subject && parseISODate(exam.date));
    }

    // Upcoming exams (today included), sorted by date
    function getUpcomingExams(data) {
        return (data.exams || [])
            .filter(exam => isValidExam(exam) && daysUntil(exam.date) >= 0)
            .sort((a, b) => a.date.localeCompare(b.date));
    }

    function getSubjectColor(subject, exams) {
        const name = String(subject || "");
        const exam = (exams || []).find(item =>
            item && item.subject && item.subject.toLowerCase() === name.toLowerCase()
        );

        if (exam && /^#[0-9a-f]{6}$/i.test(exam.color || "")) return exam.color;

        let total = 0;
        for (let i = 0; i < name.length; i++) total += name.charCodeAt(i);

        return SUBJECT_PALETTE[total % SUBJECT_PALETTE.length];
    }

    function hexToRgba(hex, alpha) {
        const value = /^#[0-9a-f]{6}$/i.test(hex || "") ? hex : "#FF965E";
        const r = parseInt(value.slice(1, 3), 16);
        const g = parseInt(value.slice(3, 5), 16);
        const b = parseInt(value.slice(5, 7), 16);

        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }


    // ---------- Study statistics ----------
    // "Study time" = completed revision sessions
    //              + completed focus (timer) sessions.
    // Every page uses these functions so the
    // numbers always agree.

    function getStudyLog(data) {
        const fromRevisions = (data.revisionSessions || [])
            .filter(session => session && session.completed && parseISODate(session.date))
            .map(session => ({
                date: session.date,
                minutes: Number(session.duration) || 0,
                subject: session.subject,
                source: "revision"
            }));

        const fromTimer = (data.studySessions || [])
            .filter(session => session && parseISODate(session.date))
            .map(session => ({
                date: session.date,
                minutes: Number(session.duration) || 0,
                subject: session.subject,
                source: "timer"
            }));

        return fromRevisions.concat(fromTimer);
    }

    function getStudyMinutes(data, fromISO, toISO) {
        return getStudyLog(data)
            .filter(entry =>
                (!fromISO || entry.date >= fromISO) &&
                (!toISO || entry.date <= toISO)
            )
            .reduce((total, entry) => total + entry.minutes, 0);
    }

    function getQuizAverage(data) {
        const history = (data.quizHistory || []).filter(item =>
            item && Number.isFinite(Number(item.percentage))
        );

        if (history.length === 0) return null;

        const total = history.reduce((sum, item) => sum + Number(item.percentage), 0);

        return Math.round(total / history.length);
    }


    // ---------- Toast notifications ----------

    function toast(message, type = "success") {
        let container = document.querySelector(".ew-toast-container");

        if (!container) {
            container = document.createElement("div");
            container.className = "ew-toast-container";
            container.setAttribute("aria-live", "polite");
            document.body.appendChild(container);
        }

        const icons = {
            success: "bi-check-circle-fill",
            error: "bi-x-circle-fill",
            warning: "bi-exclamation-triangle-fill",
            info: "bi-info-circle-fill"
        };

        const element = document.createElement("div");
        element.className = `ew-toast ew-toast-${type}`;
        element.setAttribute("role", type === "error" ? "alert" : "status");
        element.innerHTML = `
            <i class="bi ${icons[type] || icons.info}"></i>
            <span>${escapeHTML(message)}</span>
            <button type="button" class="ew-toast-close" aria-label="Close notification">
                <i class="bi bi-x"></i>
            </button>
        `;

        container.appendChild(element);

        const remove = () => {
            element.classList.add("ew-toast-hide");
            setTimeout(() => element.remove(), 300);
        };

        element.querySelector(".ew-toast-close").addEventListener("click", remove);
        setTimeout(remove, type === "error" ? 6000 : 4000);
    }


    // ---------- Confirmation dialog ----------
    // Returns a Promise<boolean>. Uses a Bootstrap
    // modal; falls back to window.confirm.

    let confirmModalElement = null;

    function confirmDialog(options = {}) {
        const settings = {
            title: "Are you sure?",
            message: "",
            confirmText: "Confirm",
            cancelText: "Cancel",
            danger: false,
            icon: "bi-question-circle",
            ...options
        };

        if (!window.bootstrap) {
            return Promise.resolve(window.confirm(settings.message || settings.title));
        }

        if (!confirmModalElement) {
            confirmModalElement = document.createElement("div");
            confirmModalElement.className = "modal fade";
            confirmModalElement.tabIndex = -1;
            confirmModalElement.setAttribute("aria-hidden", "true");
            confirmModalElement.innerHTML = `
                <div class="modal-dialog modal-dialog-centered">
                    <div class="modal-content ew-confirm">
                        <div class="modal-body">
                            <div class="ew-confirm-icon"><i class="bi"></i></div>
                            <h5 class="ew-confirm-title"></h5>
                            <p class="ew-confirm-message"></p>
                            <div class="ew-confirm-actions">
                                <button type="button" class="btn ew-btn-light" data-answer="no"></button>
                                <button type="button" class="btn ew-btn-primary" data-answer="yes"></button>
                            </div>
                        </div>
                    </div>
                </div>
            `;
            document.body.appendChild(confirmModalElement);
        }

        const modalElement = confirmModalElement;
        const iconBox = modalElement.querySelector(".ew-confirm-icon");
        const confirmButton = modalElement.querySelector('[data-answer="yes"]');

        iconBox.className = "ew-confirm-icon" + (settings.danger ? " danger" : "");
        iconBox.querySelector("i").className = "bi " + settings.icon;
        modalElement.querySelector(".ew-confirm-title").textContent = settings.title;
        modalElement.querySelector(".ew-confirm-message").textContent = settings.message;
        modalElement.querySelector('[data-answer="no"]').textContent = settings.cancelText;
        confirmButton.textContent = settings.confirmText;
        confirmButton.className = "btn " + (settings.danger ? "ew-btn-danger" : "ew-btn-primary");

        return new Promise(resolve => {
            const modal = bootstrap.Modal.getOrCreateInstance(modalElement);
            let answer = false;

            const onClick = event => {
                const button = event.target.closest("[data-answer]");
                if (!button) return;

                answer = button.dataset.answer === "yes";
                modal.hide();
            };

            modalElement.addEventListener("click", onClick);

            modalElement.addEventListener("hidden.bs.modal", () => {
                modalElement.removeEventListener("click", onClick);
                resolve(answer);
            }, { once: true });

            modal.show();
        });
    }


    // ---------- Empty state ----------

    function emptyState(icon, title, text, actionHTML = "") {
        return `
            <div class="ew-empty">
                <div class="ew-empty-icon">${icon}</div>
                <h6>${escapeHTML(title)}</h6>
                <p>${escapeHTML(text)}</p>
                ${actionHTML}
            </div>
        `;
    }


    // ---------- Notifications (bell) ----------

    function buildNotifications() {
        const data = getData();
        const preferences = data.settings.notifications;
        const items = [];

        if (preferences.exams) {
            getUpcomingExams(data)
                .filter(exam => daysUntil(exam.date) <= 7)
                .forEach(exam => {
                    const days = daysUntil(exam.date);
                    items.push({
                        icon: "bi-journal-bookmark",
                        tone: "orange",
                        text: days === 0
                            ? `${exam.subject} exam is today. Good luck!`
                            : `${exam.subject} exam in ${days} day${days === 1 ? "" : "s"}.`,
                        link: "exams.html"
                    });
                });
        }

        if (preferences.revisions) {
            const pending = (data.revisionSessions || [])
                .filter(session => session.date === todayISO() && !session.completed)
                .sort((a, b) => String(a.time).localeCompare(String(b.time)));

            if (pending.length) {
                items.push({
                    icon: "bi-calendar-check",
                    tone: "blue",
                    text: `${pending.length} revision session${pending.length === 1 ? "" : "s"} left today. Next: ${pending[0].subject} at ${formatTime12(pending[0].time)}.`,
                    link: "planner.html"
                });
            }
        }

        if (preferences.goals) {
            const goal = (Number(data.settings.dailyStudyHours) || 0) * 60;
            const studied = getStudyMinutes(data, todayISO(), todayISO());

            if (goal > 0) {
                items.push({
                    icon: studied >= goal ? "bi-trophy" : "bi-bullseye",
                    tone: "mint",
                    text: studied >= goal
                        ? "Daily study goal reached. Fantastic work!"
                        : `${formatDuration(studied)} studied of your ${formatDuration(goal)} daily goal.`,
                    link: "timer.html",
                    passive: true
                });
            }
        }

        return { items, allDisabled: !preferences.exams && !preferences.revisions && !preferences.goals };
    }

    function refreshNotifications() {
        const menu = document.getElementById("notificationMenu");
        const dot = document.getElementById("notificationDot");

        if (!menu && !dot) return;

        const { items, allDisabled } = buildNotifications();
        const important = items.filter(item => !item.passive);

        if (dot) dot.classList.toggle("d-none", important.length === 0);

        if (!menu) return;

        let content;

        if (allDisabled) {
            content = `<p class="notification-empty">Notifications are turned off. You can enable them in <a href="settings.html#notificationSettings">Settings</a>.</p>`;
        } else if (items.length === 0) {
            content = `<p class="notification-empty">You're all caught up! 🎉</p>`;
        } else {
            content = items.map(item => `
                <a class="notification-item" href="${item.link}">
                    <span class="notification-item-icon tone-${item.tone}"><i class="bi ${item.icon}"></i></span>
                    <span>${escapeHTML(item.text)}</span>
                </a>
            `).join("");
        }

        menu.innerHTML = `<h6 class="notification-title">Notifications</h6>${content}`;
    }

    return {
        escapeHTML,
        toISODate,
        parseISODate,
        getToday,
        todayISO,
        addDays,
        getMonday,
        daysUntil,
        formatLongDate,
        formatShortDate,
        formatDateTime,
        countdownText,
        timeToMinutes,
        minutesToTime,
        formatTime12,
        formatDuration,
        formatHours,
        getData,
        getSettings,
        isValidExam,
        getUpcomingExams,
        getSubjectColor,
        hexToRgba,
        getStudyLog,
        getStudyMinutes,
        getQuizAverage,
        toast,
        confirmDialog,
        emptyState,
        refreshNotifications
    };
})();


// =========================================
// DISPLAY USER INFORMATION
// =========================================

if (currentUser) {

    // Display user's name
    document.querySelectorAll("#userName, .user-name").forEach(element => {
        element.textContent = currentUser.name;
    });

    // Display user's email
    document.querySelectorAll("#userEmail, .user-email").forEach(element => {
        element.textContent = currentUser.email;
    });

    // Display first letter of user's name
    document.querySelectorAll("#userAvatar, .user-avatar").forEach(element => {
        element.textContent = (currentUser.name || "?").charAt(0).toUpperCase();
    });

    // Display personalized welcome message
    document.querySelectorAll("#welcomeMessage").forEach(element => {
        element.textContent = `Welcome back, ${currentUser.name}!`;
    });

    ExamWiseUtils.refreshNotifications();
}


// =========================================
// LOGOUT SYSTEM
// =========================================

document.addEventListener("click", function(event) {

    const logoutButton = event.target.closest(
        "#logoutBtn, [data-logout]"
    );

    if (logoutButton) {

        event.preventDefault();

        ExamWiseStorage.logout();

        window.location.href = "login.html";
    }

});


// =========================================
// MOBILE SIDEBAR
// =========================================

(() => {
    const sidebar = document.querySelector(".sidebar");

    if (!sidebar) return;

    const backdrop = document.createElement("div");
    backdrop.className = "sidebar-backdrop";
    document.body.appendChild(backdrop);

    const toggles = document.querySelectorAll("[data-sidebar-toggle]");

    function setOpen(open) {
        document.body.classList.toggle("sidebar-open", open);
        toggles.forEach(button => button.setAttribute("aria-expanded", String(open)));
    }

    toggles.forEach(button => {
        button.addEventListener("click", () => {
            setOpen(!document.body.classList.contains("sidebar-open"));
        });
    });

    backdrop.addEventListener("click", () => setOpen(false));

    sidebar.addEventListener("click", event => {
        if (event.target.closest(".sidebar-link")) setOpen(false);
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") setOpen(false);
    });

    // Rotating motivational tip in the sidebar card
    const tips = [
        ["Stay focused!", "Small steps every day lead to big results."],
        ["Plan ahead", "A good plan today saves stress tomorrow."],
        ["Take breaks", "Short breaks help your brain remember more."],
        ["Test yourself", "Quizzes are one of the best ways to learn."],
        ["Be consistent", "Thirty minutes every day beats one long night."]
    ];

    const tip = tips[new Date().getDate() % tips.length];
    const tipTitle = sidebar.querySelector(".sidebar-bottom h6");
    const tipText = sidebar.querySelector(".sidebar-bottom p");

    if (tipTitle && tipText) {
        tipTitle.textContent = tip[0];
        tipText.textContent = tip[1];
    }
})();


// =========================================
// NOTIFICATION MENU REFRESH ON OPEN
// =========================================

document.addEventListener("show.bs.dropdown", event => {
    if (event.target.closest(".notification-dropdown")) {
        ExamWiseUtils.refreshNotifications();
    }
});
