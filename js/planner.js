/* =========================================
   EXAMWISE - REVISION PLANNER
   Weekly calendar, automatic plan generation,
   manual sessions, completion tracking and
   daily goal. Depends on: storage.js, main.js,
   algorithm.js (loaded in this order).
========================================= */

(() => {
    if (!currentUser) return;

    const U = window.ExamWiseUtils;

    // ---------- State ----------

    let userData = ExamWiseStorage.getCurrentUserData();
    let currentWeek = U.getMonday(new Date());

    // ---------- Elements ----------

    const weekDaysElement = document.getElementById("weekDays");
    const weekTitleElement = document.getElementById("weekTitle");
    const weekNumberElement = document.getElementById("weekNumber");
    const legendElement = document.getElementById("plannerLegend");
    const todayListElement = document.getElementById("todaySessionsList");

    const generateForm = document.getElementById("generatePlanForm");
    const sessionForm = document.getElementById("sessionForm");

    const generateModalElement = document.getElementById("generateModal");
    const sessionModalElement = document.getElementById("sessionModal");

    if (!weekDaysElement) return;


    // =========================================
    // DATA HELPERS
    // =========================================

    function getSessions() {
        return userData.revisionSessions;
    }

    function saveSessions(sessions) {
        ExamWiseStorage.updateCurrentUserData(data => {
            data.revisionSessions = sessions;
            return data;
        });

        userData = ExamWiseStorage.getCurrentUserData();
        U.refreshNotifications();
    }

    function sortSessions(list) {
        return list.slice().sort((a, b) =>
            String(a.date).localeCompare(String(b.date)) ||
            String(a.time).localeCompare(String(b.time))
        );
    }

    function getWeekRange() {
        return {
            start: U.toISODate(currentWeek),
            end: U.toISODate(U.addDays(currentWeek, 6))
        };
    }

    function getWeekSessions() {
        const { start, end } = getWeekRange();

        return getSessions().filter(session =>
            session && session.date >= start && session.date <= end
        );
    }

    function colorFor(session) {
        const exam = userData.exams.find(item => item.id === session.examId);

        if (exam && /^#[0-9a-f]{6}$/i.test(exam.color || "")) return exam.color;

        return U.getSubjectColor(session.subject, userData.exams);
    }

    // ISO-8601 week number
    function getWeekNumber(date) {
        const target = new Date(date);
        target.setHours(0, 0, 0, 0);
        target.setDate(target.getDate() + 3 - ((target.getDay() + 6) % 7));

        const firstThursday = new Date(target.getFullYear(), 0, 4);

        return 1 + Math.round(
            ((target - firstThursday) / 86400000 - 3 + ((firstThursday.getDay() + 6) % 7)) / 7
        );
    }


    // =========================================
    // STATISTICS
    // =========================================

    function updateStatistics() {
        const weekSessions = getWeekSessions();
        const planned = weekSessions.length;
        const completed = weekSessions.filter(session => session.completed).length;
        const totalMinutes = weekSessions.reduce(
            (total, session) => total + (Number(session.duration) || 0), 0
        );

        const goalHours = Number(userData.settings.dailyStudyHours) || 0;

        setText("plannedSessions", planned);
        setText("completedSessions", completed);
        setText("studyHours", U.formatDuration(totalMinutes));
        setText("dailyGoal", `${goalHours}h`);

        const completedCaption = document.querySelector("#completedSessions + small");
        if (completedCaption) {
            completedCaption.textContent = planned === 0
                ? "Nothing planned yet"
                : `${Math.round((completed / planned) * 100)}% of this week`;
        }

        updateDailyGoal(goalHours * 60);
    }

    function updateDailyGoal(goalMinutes) {
        const today = U.todayISO();
        const studied = U.getStudyMinutes(userData, today, today);
        const percent = goalMinutes > 0 ? Math.min(100, Math.round((studied / goalMinutes) * 100)) : 0;

        setText("goalCompletedTime", U.formatDuration(studied));
        setText("goalTargetTime", ` / ${U.formatDuration(goalMinutes)}`);

        const bar = document.getElementById("goalProgressBar");
        if (bar) {
            bar.style.width = percent + "%";
            bar.setAttribute("aria-valuenow", String(percent));
        }

        const remainingToday = getSessions().filter(session =>
            session.date === today && !session.completed
        ).length;

        let message;

        if (goalMinutes === 0) {
            message = "⚙️ Set a daily study goal in Settings to track your progress.";
        } else if (percent >= 100) {
            message = "🎉 Daily goal reached! Amazing focus today, enjoy a well-deserved rest.";
        } else if (studied === 0) {
            message = remainingToday
                ? `🌟 ${remainingToday} session${remainingToday === 1 ? "" : "s"} waiting for you today. Mark them done as you go!`
                : "🌟 Start a focus session or complete a revision session to make progress.";
        } else {
            message = `💪 ${percent}% done. Only ${U.formatDuration(goalMinutes - studied)} left to reach your goal!`;
        }

        setText("goalMessage", message);
    }

    function setText(id, value) {
        const element = document.getElementById(id);
        if (element) element.textContent = value;
    }


    // =========================================
    // WEEKLY CALENDAR
    // =========================================

    function renderSessionCard(session, isPast) {
        const color = colorFor(session);
        const missed = isPast && !session.completed;
        const classes = ["study-session"];

        if (session.completed) classes.push("is-completed");
        if (missed) classes.push("is-missed");

        return `
            <div class="${classes.join(" ")}"
                 style="background:${U.hexToRgba(color, 0.16)}; border-left-color:${color};">
                <small><i class="bi bi-clock"></i> ${U.escapeHTML(U.formatTime12(session.time))}</small>
                <h6>${U.escapeHTML(session.subject)}</h6>
                <span>${U.escapeHTML(U.formatDuration(session.duration))}${session.source === "manual" ? " · manual" : ""}</span>
                ${session.completed ? '<em class="session-done"><i class="bi bi-check2"></i> Done</em>' : ""}
                ${missed ? '<em class="session-missed">Missed</em>' : ""}
                <div class="session-actions">
                    <button type="button"
                        class="session-icon-btn ${session.completed ? "is-done" : ""}"
                        data-toggle-session="${U.escapeHTML(session.id)}"
                        title="${session.completed ? "Mark as not done" : "Mark as done"}"
                        aria-label="${session.completed ? "Mark as not done" : "Mark as done"}: ${U.escapeHTML(session.subject)}">
                        <i class="bi ${session.completed ? "bi-arrow-counterclockwise" : "bi-check-lg"}"></i>
                    </button>
                    <button type="button"
                        class="session-icon-btn danger"
                        data-delete-session="${U.escapeHTML(session.id)}"
                        title="Delete session"
                        aria-label="Delete session: ${U.escapeHTML(session.subject)}">
                        <i class="bi bi-trash3"></i>
                    </button>
                </div>
            </div>
        `;
    }

    function renderWeek() {
        const weekSessions = getWeekSessions();
        const firstDay = currentWeek;
        const lastDay = U.addDays(firstDay, 6);
        const today = U.todayISO();

        if (weekTitleElement) {
            weekTitleElement.textContent =
                firstDay.toLocaleDateString("en-US", { month: "long", day: "numeric" }) +
                " – " +
                lastDay.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
        }

        if (weekNumberElement) {
            const minutes = weekSessions.reduce((sum, item) => sum + (Number(item.duration) || 0), 0);
            const isCurrent = U.toISODate(firstDay) === U.toISODate(U.getMonday(new Date()));

            weekNumberElement.textContent =
                `Week ${getWeekNumber(firstDay)}${isCurrent ? " · This week" : ""} · ` +
                `${weekSessions.length} session${weekSessions.length === 1 ? "" : "s"} · ${U.formatDuration(minutes)}`;
        }

        const columns = [];

        for (let i = 0; i < 7; i++) {
            const day = U.addDays(firstDay, i);
            const dateString = U.toISODate(day);
            const isToday = dateString === today;
            const isPast = dateString < today;

            const daySessions = sortSessions(
                weekSessions.filter(session => session.date === dateString)
            );

            const examsToday = userData.exams.filter(exam => exam.date === dateString);

            const examMarkers = examsToday.map(exam => `
                <div class="exam-day-marker" style="border-color:${U.escapeHTML(exam.color || "#FF965E")}">
                    <i class="bi bi-mortarboard-fill"></i>
                    <span>${U.escapeHTML(exam.subject)} exam</span>
                </div>
            `).join("");

            const content = daySessions.length
                ? daySessions.map(session => renderSessionCard(session, isPast)).join("")
                : (examsToday.length ? "" : `
                    <div class="rest-day">
                        <i class="bi ${isPast ? "bi-moon-stars" : "bi-cup-hot"}"></i>
                        <span>${isToday ? "No sessions today" : "Free time"}</span>
                    </div>`);

            columns.push(`
                <div class="day-column ${isToday ? "today-column" : ""} ${isPast ? "past-column" : ""}">
                    <div class="day-header ${isToday ? "today-highlight" : ""}">
                        <span>${day.toLocaleDateString("en-US", { weekday: "short" }).toUpperCase()}</span>
                        <strong>${day.getDate()}</strong>
                        ${isToday ? '<em class="today-tag">Today</em>' : ""}
                    </div>
                    ${examMarkers}
                    ${content}
                </div>
            `);
        }

        weekDaysElement.innerHTML = columns.join("");

        renderLegend(weekSessions);
        renderTodaySessions();
        updateStatistics();
    }

    function renderLegend(weekSessions) {
        if (!legendElement) return;

        const subjects = [];

        weekSessions.forEach(session => {
            if (!subjects.some(item => item.subject === session.subject)) {
                subjects.push({ subject: session.subject, color: colorFor(session) });
            }
        });

        if (subjects.length === 0) {
            legendElement.innerHTML = `
                <span class="legend-empty">
                    <i class="bi bi-lightbulb"></i>
                    ${userData.exams.length
                        ? "No sessions this week. Click <strong>Generate Study Plan</strong> or <strong>Add Session</strong>."
                        : 'Start by <a href="exams.html?new=1">adding your exams</a>, then generate a study plan.'}
                </span>`;
            return;
        }

        legendElement.innerHTML = subjects.map(item => `
            <span><i class="legend-dot" style="background:${item.color}"></i> ${U.escapeHTML(item.subject)}</span>
        `).join("") + `
            <span><i class="legend-dot legend-done"></i> Completed</span>
        `;
    }


    // =========================================
    // TODAY'S SESSIONS
    // =========================================

    function renderTodaySessions() {
        if (!todayListElement) return;

        const today = U.todayISO();
        const todaySessions = sortSessions(getSessions().filter(session => session.date === today));

        if (todaySessions.length === 0) {
            todayListElement.innerHTML = U.emptyState(
                "☕",
                "No sessions planned for today",
                "Enjoy your free time, or add a quick revision session to stay on track.",
                `<button type="button" class="btn ew-btn-primary" data-bs-toggle="modal" data-bs-target="#sessionModal">
                    <i class="bi bi-plus-lg"></i> Add a session
                </button>`
            );
            return;
        }

        todayListElement.innerHTML = todaySessions.map(session => {
            const color = colorFor(session);
            const start = U.timeToMinutes(session.time);
            const end = start === null ? "" : U.formatTime12(U.minutesToTime(start + Number(session.duration || 0)));

            return `
                <div class="session-list-item ${session.completed ? "is-completed" : ""}">
                    <div class="session-list-icon" style="background:${U.hexToRgba(color, 0.18)}; color:${color}">
                        <i class="bi ${session.completed ? "bi-check2-circle" : "bi-book"}"></i>
                    </div>
                    <div class="session-list-details">
                        <h6>${U.escapeHTML(session.subject)}</h6>
                        <small>
                            ${U.escapeHTML(U.formatTime12(session.time))}${end ? " – " + U.escapeHTML(end) : ""} ·
                            ${U.escapeHTML(U.formatDuration(session.duration))}
                        </small>
                    </div>
                    <button type="button"
                        class="session-list-status ${session.completed ? "done" : "waiting"}"
                        data-toggle-session="${U.escapeHTML(session.id)}"
                        title="${session.completed ? "Click to mark as pending" : "Click to mark as completed"}">
                        ${session.completed ? '<i class="bi bi-check2"></i> Completed' : '<i class="bi bi-circle"></i> Mark done'}
                    </button>
                </div>
            `;
        }).join("");
    }


    // =========================================
    // GENERATE STUDY PLAN
    // =========================================

    function prepareGenerateModal() {
        const settings = userData.settings;
        const summary = document.getElementById("planExamsSummary");
        const submitButton = document.getElementById("generateSubmitBtn");
        const errorBox = document.getElementById("generateError");
        const upcoming = U.getUpcomingExams(userData).filter(exam => U.daysUntil(exam.date) > 0);

        if (errorBox) errorBox.textContent = "";

        setSelectValue("dailyHours", settings.dailyStudyHours);
        setSelectValue("planStudyTime", settings.preferredStudyTime);

        const startInput = document.getElementById("planStartDate");
        if (startInput) {
            startInput.min = U.todayISO();
            if (!startInput.value || startInput.value < U.todayISO()) startInput.value = U.todayISO();
        }

        if (!summary) return;

        if (upcoming.length === 0) {
            summary.innerHTML = `
                <div class="plan-summary-empty">
                    <i class="bi bi-journal-plus"></i>
                    <div>
                        <strong>No upcoming exams yet</strong>
                        <p>The planner builds your schedule from your exams. Add at least one exam with a future date first.</p>
                        <a href="exams.html?new=1" class="btn ew-btn-primary btn-sm">Add an exam</a>
                    </div>
                </div>`;
            if (submitButton) submitButton.disabled = true;
            return;
        }

        if (submitButton) submitButton.disabled = false;

        summary.innerHTML = `
            <p class="plan-summary-title">Your plan will cover ${upcoming.length} exam${upcoming.length === 1 ? "" : "s"}:</p>
            <div class="plan-summary-list">
                ${upcoming.map(exam => `
                    <span class="plan-summary-chip">
                        <i class="legend-dot" style="background:${U.escapeHTML(exam.color || "#FF965E")}"></i>
                        ${U.escapeHTML(exam.subject)}
                        <small>${U.escapeHTML(U.countdownText(exam.date))} · ${U.escapeHTML(exam.difficulty || "Medium")}</small>
                    </span>
                `).join("")}
            </div>`;
    }

    function setSelectValue(id, value) {
        const select = document.getElementById(id);

        if (select && [...select.options].some(option => option.value === String(value))) {
            select.value = String(value);
        }
    }

    async function handleGenerate(event) {
        event.preventDefault();

        userData = ExamWiseStorage.getCurrentUserData();

        const errorBox = document.getElementById("generateError");
        const options = {
            dailyHours: document.getElementById("dailyHours").value,
            sessionDuration: document.getElementById("sessionDuration").value,
            startDate: document.getElementById("planStartDate").value,
            preferredStudyTime: document.getElementById("planStudyTime").value,
            today: U.todayISO()
        };

        const showError = message => {
            if (errorBox) errorBox.textContent = message;
        };

        if (!U.parseISODate(options.startDate)) {
            showError("Please choose a valid start date.");
            return;
        }

        if (options.startDate < U.todayISO()) {
            showError("The start date cannot be in the past.");
            return;
        }

        if (Number(options.sessionDuration) > Number(options.dailyHours) * 60) {
            showError("A session cannot be longer than your daily study time.");
            return;
        }

        // Sessions that are kept: completed, manual, or before the start date
        const sessions = getSessions();
        const replaceable = session =>
            !session.completed &&
            session.source !== "manual" &&
            !String(session.id).startsWith("manual-") &&
            session.date >= options.startDate;

        const keptSessions = sessions.filter(session => !replaceable(session));
        const replacedCount = sessions.length - keptSessions.length;

        options.existingSessions = keptSessions.filter(session => session.date >= options.startDate);

        const result = ExamWiseAlgorithm.createStudyPlan(userData.exams, options);

        if (result.error === "NO_EXAMS" || result.error === "NO_UPCOMING_EXAMS") {
            showError("You have no exams after the selected start date. Add an exam or choose an earlier start date.");
            return;
        }

        if (result.error) {
            showError("Please check the plan options and try again.");
            return;
        }

        if (result.sessions.length === 0) {
            showError("Your days are already full. Try more study hours per day or shorter sessions.");
            return;
        }

        bootstrap.Modal.getOrCreateInstance(generateModalElement).hide();

        if (replacedCount > 0) {
            await waitForModalHidden(generateModalElement);

            const confirmed = await U.confirmDialog({
                title: "Replace your current plan?",
                message: `${replacedCount} upcoming generated session${replacedCount === 1 ? "" : "s"} will be replaced by ${result.sessions.length} new ones. Completed and manual sessions are kept.`,
                confirmText: "Replace plan",
                icon: "bi-magic"
            });

            if (!confirmed) return;
        }

        saveSessions(sortSessions(keptSessions.concat(result.sessions)));

        // Jump to the week of the first new session
        currentWeek = U.getMonday(U.parseISODate(result.sessions[0].date));
        renderWeek();

        const examCount = result.plannedExams.filter(item => item.sessions > 0).length;
        U.toast(`Study plan ready: ${result.sessions.length} sessions for ${examCount} exam${examCount === 1 ? "" : "s"}.`, "success");

        if (result.unscheduledSessions > 0) {
            U.toast(`${result.unscheduledSessions} session(s) did not fit in your schedule. Increase your daily hours for a complete plan.`, "warning");
        }

        if (result.skippedExams.length > 0) {
            U.toast(`Not planned (date on or before the start date): ${result.skippedExams.join(", ")}.`, "info");
        }
    }

    function waitForModalHidden(modalElement) {
        return new Promise(resolve => {
            if (!modalElement.classList.contains("show")) {
                resolve();
                return;
            }
            modalElement.addEventListener("hidden.bs.modal", () => resolve(), { once: true });
        });
    }


    // =========================================
    // ADD MANUAL SESSION
    // =========================================

    const CORE_SUBJECTS = ["Mathematics", "Web Development", "Algorithm", "Computer Architecture"];

    function prepareSessionModal() {
        const select = document.getElementById("sessionSubject");
        const hint = document.getElementById("sessionSubjectHint");
        const errorBox = document.getElementById("sessionError");

        if (errorBox) errorBox.textContent = "";

        if (select) {
            const upcoming = U.getUpcomingExams(userData);
            const examSubjects = upcoming.map(exam => exam.subject.toLowerCase());
            const others = CORE_SUBJECTS.filter(subject => !examSubjects.includes(subject.toLowerCase()));

            select.innerHTML = '<option value="">Select a subject</option>' +
                (upcoming.length ? `<optgroup label="Your upcoming exams">${upcoming.map(exam =>
                    `<option value="exam:${U.escapeHTML(exam.id)}">${U.escapeHTML(exam.subject)} (${U.escapeHTML(U.countdownText(exam.date))})</option>`
                ).join("")}</optgroup>` : "") +
                (others.length ? `<optgroup label="Other subjects">${others.map(subject =>
                    `<option value="subject:${U.escapeHTML(subject)}">${U.escapeHTML(subject)}</option>`
                ).join("")}</optgroup>` : "");

            if (hint) {
                hint.innerHTML = upcoming.length
                    ? ""
                    : 'Tip: <a href="exams.html?new=1">add your exams</a> to link sessions to them.';
            }
        }

        const dateInput = document.getElementById("sessionDate");
        if (dateInput) {
            dateInput.min = U.todayISO();
            if (!dateInput.value || dateInput.value < U.todayISO()) dateInput.value = U.todayISO();
        }

        const timeInput = document.getElementById("sessionTime");
        if (timeInput && !timeInput.value) {
            const defaults = { morning: "09:00", afternoon: "14:00", evening: "18:00", flexible: "10:00" };
            timeInput.value = defaults[userData.settings.preferredStudyTime] || "14:00";
        }
    }

    function handleAddSession(event) {
        event.preventDefault();

        userData = ExamWiseStorage.getCurrentUserData();

        const errorBox = document.getElementById("sessionError");
        const subjectValue = document.getElementById("sessionSubject").value;
        const date = document.getElementById("sessionDate").value;
        const time = document.getElementById("sessionTime").value;
        const duration = Number(document.getElementById("sessionDurationInput").value);

        const showError = message => {
            if (errorBox) errorBox.textContent = message;
        };

        if (!subjectValue) return showError("Please select a subject.");
        if (!U.parseISODate(date)) return showError("Please choose a valid date.");
        if (date < U.todayISO()) return showError("You cannot plan a session in the past.");
        if (U.timeToMinutes(time) === null) return showError("Please choose a start time.");
        if (!Number.isFinite(duration) || duration <= 0) return showError("Please choose a duration.");

        const start = U.timeToMinutes(time);
        const end = start + duration;

        if (end > 24 * 60) return showError("This session would end after midnight. Choose an earlier time.");

        if (date === U.todayISO()) {
            const now = new Date();
            if (start < now.getHours() * 60 + now.getMinutes()) {
                return showError("This start time has already passed today.");
            }
        }

        let examId = null;
        let subject = subjectValue.replace(/^subject:/, "");

        if (subjectValue.startsWith("exam:")) {
            const exam = userData.exams.find(item => item.id === subjectValue.slice(5));

            if (!exam) return showError("This exam no longer exists. Please choose another subject.");

            if (date >= exam.date) {
                return showError(`Revision for ${exam.subject} must be scheduled before the exam (${U.formatLongDate(exam.date)}).`);
            }

            examId = exam.id;
            subject = exam.subject;
        }

        const conflict = getSessions().find(session => {
            const otherStart = U.timeToMinutes(session.time);
            return session.date === date && otherStart !== null &&
                start < otherStart + Number(session.duration || 0) &&
                end > otherStart;
        });

        if (conflict) {
            return showError(`This overlaps with ${conflict.subject} at ${U.formatTime12(conflict.time)}. Choose another time.`);
        }

        const newSession = {
            id: "manual-" + Date.now().toString(36),
            examId,
            subject,
            date,
            time,
            duration,
            completed: false,
            source: "manual"
        };

        saveSessions(sortSessions(getSessions().concat(newSession)));

        currentWeek = U.getMonday(U.parseISODate(date));
        renderWeek();

        bootstrap.Modal.getOrCreateInstance(sessionModalElement).hide();
        sessionForm.reset();

        U.toast(`${subject} session added on ${U.formatShortDate(date)} at ${U.formatTime12(time)}.`, "success");
    }


    // =========================================
    // EVENTS
    // =========================================

    if (generateForm) generateForm.addEventListener("submit", handleGenerate);
    if (sessionForm) sessionForm.addEventListener("submit", handleAddSession);

    if (generateModalElement) generateModalElement.addEventListener("show.bs.modal", prepareGenerateModal);
    if (sessionModalElement) sessionModalElement.addEventListener("show.bs.modal", prepareSessionModal);

    document.getElementById("previousWeek")?.addEventListener("click", () => {
        currentWeek = U.addDays(currentWeek, -7);
        renderWeek();
    });

    document.getElementById("nextWeek")?.addEventListener("click", () => {
        currentWeek = U.addDays(currentWeek, 7);
        renderWeek();
    });

    document.getElementById("todayWeek")?.addEventListener("click", () => {
        currentWeek = U.getMonday(new Date());
        renderWeek();
    });

    // Session actions (calendar and today's list)
    document.addEventListener("click", async event => {
        const toggleButton = event.target.closest("[data-toggle-session]");

        if (toggleButton) {
            const id = toggleButton.dataset.toggleSession;
            let nowCompleted = false;

            const updated = getSessions().map(session => {
                if (session.id !== id) return session;

                nowCompleted = !session.completed;

                return {
                    ...session,
                    completed: nowCompleted,
                    completedAt: nowCompleted ? new Date().toISOString() : null
                };
            });

            saveSessions(updated);
            renderWeek();

            if (nowCompleted) U.toast("Session completed. Great work! 🎉", "success");
            return;
        }

        const deleteButton = event.target.closest("[data-delete-session]");

        if (deleteButton) {
            const id = deleteButton.dataset.deleteSession;
            const session = getSessions().find(item => item.id === id);

            if (!session) return;

            const confirmed = await U.confirmDialog({
                title: "Delete this session?",
                message: `${session.subject} on ${U.formatShortDate(session.date)} at ${U.formatTime12(session.time)} will be removed from your planner.`,
                confirmText: "Delete",
                danger: true,
                icon: "bi-trash3"
            });

            if (!confirmed) return;

            saveSessions(getSessions().filter(item => item.id !== id));
            renderWeek();
            U.toast("Session deleted.", "info");
        }
    });

    // Keyboard navigation between weeks
    document.addEventListener("keydown", event => {
        if (document.querySelector(".modal.show")) return;
        if (["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement?.tagName)) return;

        if (event.key === "ArrowLeft") document.getElementById("previousWeek")?.click();
        if (event.key === "ArrowRight") document.getElementById("nextWeek")?.click();
    });


    // =========================================
    // INITIAL RENDERING
    // =========================================

    renderWeek();

    // Deep link from the dashboard: planner.html?generate=1
    if (new URLSearchParams(window.location.search).get("generate") === "1" && window.bootstrap) {
        bootstrap.Modal.getOrCreateInstance(generateModalElement).show();
    }

})();
