/* =========================================
   EXAMWISE - DASHBOARD
   Central overview calculated from the
   logged-in user's LocalStorage data.
   Depends on: storage.js, main.js
========================================= */

(() => {
    if (!currentUser) return;

    const U = window.ExamWiseUtils;


    // =========================================
    // HELPERS
    // =========================================

    function setText(id, value) {
        const element = document.getElementById(id);
        if (element) element.textContent = value;
    }

    function setHTML(id, html) {
        const element = document.getElementById(id);
        if (element) element.innerHTML = html;
    }

    function percent(part, total) {
        return total > 0 ? Math.min(100, Math.round((part / total) * 100)) : 0;
    }

    function getGreeting() {
        const hour = new Date().getHours();

        if (hour < 12) return "Good morning";
        if (hour < 18) return "Good afternoon";
        return "Good evening";
    }

    function firstName(name) {
        return String(name || "").trim().split(/\s+/)[0] || "Student";
    }


    // =========================================
    // WELCOME SECTION
    // =========================================

    function renderWelcome(data, upcoming) {
        const today = U.todayISO();
        const todaySessions = data.revisionSessions.filter(session => session.date === today);
        const pendingToday = todaySessions.filter(session => !session.completed).length;

        setText("dashDate", "✨ " + new Date().toLocaleDateString("en-US", {
            weekday: "long",
            month: "long",
            day: "numeric"
        }).toUpperCase());

        setText("dashGreeting", `${getGreeting()}, ${firstName(currentUser.name)}! 👋`);

        let message;

        if (data.exams.length === 0) {
            message = "Welcome to ExamWise! Start by adding your exams. We'll then help you build a smart revision plan.";
        } else if (upcoming.length === 0) {
            message = "No upcoming exams right now. A perfect moment to practise with a quiz or plan ahead.";
        } else if (todaySessions.length === 0) {
            message = "No revision sessions planned for today. Generate a study plan to stay one step ahead.";
        } else if (pendingToday === 0) {
            message = "All of today's sessions are done. Fantastic work, you've earned a break! 🎉";
        } else {
            message = `You have ${pendingToday} revision session${pendingToday === 1 ? "" : "s"} left today. Let's make it count!`;
        }

        setText("dashMotivation", message);

        // Next exam bubble
        const bubble = document.getElementById("nextExamBubble");

        if (bubble) {
            if (upcoming.length) {
                const next = upcoming[0];
                const days = U.daysUntil(next.date);

                bubble.classList.add("has-countdown");
                bubble.innerHTML = `
                    <strong>${days === 0 ? "Today" : days}</strong>
                    <small>${days === 0 ? "" : days === 1 ? "day until" : "days until"}</small>
                    <span>${U.escapeHTML(next.subject)}</span>
                `;
                bubble.setAttribute("title", `Next exam: ${next.subject} on ${U.formatLongDate(next.date)}`);
            } else {
                bubble.classList.remove("has-countdown");
                bubble.textContent = "📚";
            }
        }
    }


    // =========================================
    // STATISTICS
    // =========================================

    function renderStatistics(data, upcoming) {
        const sessions = data.revisionSessions;
        const completed = sessions.filter(session => session.completed).length;
        const pending = sessions.filter(session => !session.completed && session.date >= U.todayISO()).length;

        const weekStart = U.toISODate(U.getMonday(new Date()));
        const weekEnd = U.toISODate(U.addDays(U.getMonday(new Date()), 6));

        setText("statUpcomingExams", upcoming.length);
        setText("statNextExam", upcoming.length
            ? `Next: ${upcoming[0].subject} · ${U.countdownText(upcoming[0].date)}`
            : "No exam scheduled");

        setText("statPlannedSessions", sessions.length);
        setText("statPendingSessions", sessions.length
            ? `${pending} still to do`
            : "Generate a plan to begin");

        setText("statCompletedSessions", completed);
        setText("statCompletionRate", sessions.length
            ? `${percent(completed, sessions.length)}% completion rate`
            : "Revision sessions completed");

        setText("statStudyHours", U.formatHours(U.getStudyMinutes(data)));
        setText("statWeekHours", `${U.formatDuration(U.getStudyMinutes(data, weekStart, weekEnd))} this week`);
    }


    // =========================================
    // UPCOMING EXAMS
    // =========================================

    function renderUpcomingExams(upcoming) {
        if (upcoming.length === 0) {
            setHTML("dashUpcomingExams", U.emptyState(
                "📅",
                "No upcoming exams",
                "Add your exams to get countdowns and a personalised revision plan.",
                `<a href="exams.html?new=1" class="btn ew-btn-primary"><i class="bi bi-plus-lg"></i> Add an exam</a>`
            ));
            return;
        }

        setHTML("dashUpcomingExams", upcoming.slice(0, 4).map(exam => {
            const days = U.daysUntil(exam.date);
            const urgent = days <= 3;

            return `
                <div class="exam-item">
                    <div class="exam-color" style="background-color:${U.escapeHTML(exam.color || "#FF965E")}"></div>

                    <div class="exam-details">
                        <h6>${U.escapeHTML(exam.subject)}</h6>
                        <small>
                            <i class="bi bi-calendar3"></i>${U.escapeHTML(U.formatLongDate(exam.date))}
                            <span class="exam-difficulty-tag">${U.escapeHTML(exam.difficulty || "Medium")}</span>
                        </small>
                    </div>

                    <span class="exam-countdown ${urgent ? "is-urgent" : ""}">${U.escapeHTML(U.countdownText(exam.date))}</span>
                </div>
            `;
        }).join("") + (upcoming.length > 4
            ? `<p class="more-items">+ ${upcoming.length - 4} more exam${upcoming.length - 4 === 1 ? "" : "s"}</p>`
            : ""));
    }


    // =========================================
    // WEEKLY PROGRESS
    // =========================================

    function renderWeeklyProgress(data) {
        const monday = U.getMonday(new Date());
        const weekStart = U.toISODate(monday);
        const weekEnd = U.toISODate(U.addDays(monday, 6));

        const weekSessions = data.revisionSessions.filter(session =>
            session.date >= weekStart && session.date <= weekEnd
        );
        const done = weekSessions.filter(session => session.completed).length;
        const sessionPercent = percent(done, weekSessions.length);

        const weeklyGoalMinutes = (Number(data.settings.dailyStudyHours) || 0) * 60 * 7;
        const studiedMinutes = U.getStudyMinutes(data, weekStart, weekEnd);
        const studyPercent = percent(studiedMinutes, weeklyGoalMinutes);

        setText("weekRangeLabel",
            monday.toLocaleDateString("en-US", { month: "short", day: "numeric" }) + " – " +
            U.addDays(monday, 6).toLocaleDateString("en-US", { month: "short", day: "numeric" }));

        const circle = document.getElementById("weekProgressCircle");
        if (circle) {
            circle.style.background =
                `conic-gradient(#FF965E 0% ${sessionPercent}%, #FBEDE3 ${sessionPercent}% 100%)`;
            circle.setAttribute("aria-label", `${sessionPercent}% of this week's revision sessions completed`);
        }

        setText("weekProgressPercent", `${sessionPercent}%`);
        setText("weekSessionsText", `${done} / ${weekSessions.length}`);
        setText("weekStudyText", `${U.formatDuration(studiedMinutes)} / ${U.formatDuration(weeklyGoalMinutes)}`);

        const sessionsBar = document.getElementById("weekSessionsBar");
        if (sessionsBar) sessionsBar.style.width = sessionPercent + "%";

        const studyBar = document.getElementById("weekStudyBar");
        if (studyBar) studyBar.style.width = studyPercent + "%";

        let message;

        if (weekSessions.length === 0 && studiedMinutes === 0) {
            message = "🌱 Nothing planned this week yet. Generate a plan to get started!";
        } else if (sessionPercent === 100 && weekSessions.length > 0) {
            message = "🏆 Every session of the week is done. Outstanding!";
        } else if (weekSessions.length - done === 1) {
            message = "🌟 Only one more session to complete this week!";
        } else if (sessionPercent >= 50) {
            message = "🔥 More than halfway there. Keep the momentum!";
        } else {
            message = "💪 Every session counts. You've got this!";
        }

        setText("weekProgressMessage", message);
    }


    // =========================================
    // TODAY'S SESSIONS
    // =========================================

    function renderTodaySessions(data) {
        const today = U.todayISO();
        const sessions = data.revisionSessions
            .filter(session => session.date === today)
            .sort((a, b) => String(a.time).localeCompare(String(b.time)));

        const done = sessions.filter(session => session.completed).length;

        setText("todayPlanLabel", sessions.length
            ? `${done} of ${sessions.length} completed today.`
            : "Your planned study sessions.");

        if (sessions.length === 0) {
            setHTML("dashTodaySessions", U.emptyState(
                "☕",
                "Nothing planned for today",
                data.exams.length
                    ? "Generate a study plan and your sessions will appear here."
                    : "Add an exam first, then let ExamWise plan your revision.",
                data.exams.length
                    ? `<a href="planner.html?generate=1" class="btn ew-btn-primary"><i class="bi bi-magic"></i> Generate plan</a>`
                    : `<a href="exams.html?new=1" class="btn ew-btn-primary"><i class="bi bi-plus-lg"></i> Add an exam</a>`
            ));
            return;
        }

        setHTML("dashTodaySessions", sessions.map(session => {
            const color = U.getSubjectColor(session.subject, data.exams);
            const start = U.timeToMinutes(session.time);
            const end = start === null ? "" : U.formatTime12(U.minutesToTime(start + (Number(session.duration) || 0)));

            return `
                <div class="task-item ${session.completed ? "is-completed" : ""}">
                    <div class="task-icon" style="background:${U.hexToRgba(color, 0.18)}; color:${color}">
                        <i class="bi ${session.completed ? "bi-check2-circle" : "bi-book"}"></i>
                    </div>

                    <div class="task-details">
                        <h6>${U.escapeHTML(session.subject)}</h6>
                        <small>${U.escapeHTML(U.formatTime12(session.time))}${end ? " – " + U.escapeHTML(end) : ""}</small>
                    </div>

                    <button type="button" class="task-status ${session.completed ? "completed" : "pending"}"
                            data-dash-toggle="${U.escapeHTML(session.id)}"
                            title="${session.completed ? "Mark as pending" : "Mark as done"}">
                        ${session.completed ? '<i class="bi bi-check2"></i> Done' : "Mark done"}
                    </button>
                </div>
            `;
        }).join(""));
    }


    // =========================================
    // LAST QUIZ
    // =========================================

    function renderLastQuiz(data) {
        const history = data.quizHistory
            .filter(item => item && item.completedAt)
            .sort((a, b) => String(b.completedAt).localeCompare(String(a.completedAt)));

        if (history.length === 0) {
            setHTML("dashLastQuiz", "");
            return;
        }

        const last = history[0];

        setHTML("dashLastQuiz", `
            <a href="quiz-results.html?id=${encodeURIComponent(last.id)}" class="last-quiz-link">
                <span class="last-quiz-score">${Number(last.percentage) || 0}%</span>
                <span>
                    <strong>Last quiz: ${U.escapeHTML(last.quizTitle)}</strong>
                    <small>${U.escapeHTML(last.subject)} · ${U.escapeHTML(U.formatDateTime(last.completedAt))}</small>
                </span>
                <i class="bi bi-chevron-right"></i>
            </a>
        `);
    }


    // =========================================
    // RENDER EVERYTHING
    // =========================================

    function render() {
        const data = ExamWiseStorage.getCurrentUserData();
        const upcoming = U.getUpcomingExams(data);

        renderWelcome(data, upcoming);
        renderStatistics(data, upcoming);
        renderUpcomingExams(upcoming);
        renderWeeklyProgress(data);
        renderTodaySessions(data);
        renderLastQuiz(data);
        U.refreshNotifications();
    }

    // Mark a session done directly from the dashboard
    document.addEventListener("click", event => {
        const button = event.target.closest("[data-dash-toggle]");

        if (!button) return;

        let completedNow = false;

        ExamWiseStorage.updateCurrentUserData(data => {
            data.revisionSessions = data.revisionSessions.map(session => {
                if (session.id !== button.dataset.dashToggle) return session;

                completedNow = !session.completed;

                return {
                    ...session,
                    completed: completedNow,
                    completedAt: completedNow ? new Date().toISOString() : null
                };
            });
            return data;
        });

        render();

        if (completedNow) U.toast("Session completed. Keep it up! 🎉", "success");
    });

    // Refresh when the user comes back to this tab (data may have
    // changed in another tab, e.g. the timer)
    window.addEventListener("storage", render);
    window.addEventListener("pageshow", event => {
        if (event.persisted) render();
    });

    render();

})();
