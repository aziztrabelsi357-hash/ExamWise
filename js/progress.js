/* =========================================
   EXAMWISE - MY PROGRESS
   Statistics and CSS-based charts calculated
   from the user's real LocalStorage records.
   Depends on: storage.js, main.js,
   questionBank.js
========================================= */

(() => {
    if (!currentUser) return;

    const U = window.ExamWiseUtils;
    const bank = window.ExamWiseQuestionBank;

    const data = ExamWiseStorage.getCurrentUserData();
    const sessions = data.revisionSessions.filter(session => session && U.parseISODate(session.date));
    const history = data.quizHistory.filter(item => item && Number.isFinite(Number(item.percentage)));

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


    // =========================================
    // OVERALL PROGRESS
    // =========================================

    function renderOverall() {
        const completed = sessions.filter(session => session.completed).length;
        const value = percent(completed, sessions.length);

        const circle = document.getElementById("overallCircle");
        if (circle) {
            circle.style.background = `conic-gradient(#FF965E 0% ${value}%, #F7EEE7 ${value}% 100%)`;
            circle.setAttribute("aria-label", `${value}% of revision sessions completed`);
        }

        setText("overallPercent", `${value}%`);
        setText("overallLabel", `${completed} of ${sessions.length} sessions completed`);

        const bar = document.getElementById("overallBar");
        if (bar) bar.style.width = value + "%";

        let title;
        let text;

        if (sessions.length === 0) {
            title = "Let's get started! 🚀";
            text = "You haven't planned any revision yet. Add your exams and generate a study plan to start tracking your progress.";
        } else if (value === 100) {
            title = "Perfect record! 🏆";
            text = "You have completed every revision session you planned. Incredible discipline!";
        } else if (value >= 70) {
            title = "You're doing amazing! 🌟";
            text = "Most of your planned sessions are done. Keep up the great work!";
        } else if (value >= 40) {
            title = "Good progress! 💪";
            text = "You're building a solid revision habit. Stay consistent to reach your goals.";
        } else {
            title = "Every session counts 🌱";
            text = "Complete your planned sessions in the Revision Planner to boost your progress.";
        }

        setText("overallTitle", title);
        setText("overallText", text);
    }


    // =========================================
    // STATISTICS
    // =========================================

    function renderStatistics() {
        const average = U.getQuizAverage(data);

        setText("progStudyHours", U.formatHours(U.getStudyMinutes(data)));
        setText("progCompleted", sessions.filter(session => session.completed).length);
        setText("progQuizzes", history.length);
        setText("progQuizAverage", average === null ? "—" : `${average}%`);
    }


    // =========================================
    // WEEKLY ACTIVITY (last 7 days)
    // =========================================

    function niceMaximum(minutes) {
        const hours = Math.ceil(minutes / 60);
        return Math.max(1, hours) * 60;
    }

    function renderWeeklyActivity() {
        const today = U.getToday();
        const days = [];

        for (let offset = 6; offset >= 0; offset--) {
            const date = U.addDays(today, -offset);
            const iso = U.toISODate(date);

            days.push({
                iso,
                label: offset === 0 ? "Today" : date.toLocaleDateString("en-US", { weekday: "short" }),
                minutes: U.getStudyMinutes(data, iso, iso)
            });
        }

        const total = days.reduce((sum, day) => sum + day.minutes, 0);
        const maxMinutes = niceMaximum(Math.max(...days.map(day => day.minutes), 60));
        const maxHours = maxMinutes / 60;
        const steps = maxHours <= 5 ? maxHours : 5;

        setText("activityTotal", U.formatDuration(total));

        const labels = [];
        for (let i = steps; i >= 0; i--) {
            labels.push(`<span>${Math.round((maxHours / steps) * i * 10) / 10}h</span>`);
        }
        setHTML("chartYAxis", labels.join(""));

        const colors = ["bar-orange", "bar-mint", "bar-yellow", "bar-blue"];

        setHTML("chartBars", days.map((day, index) => {
            const height = maxMinutes ? (day.minutes / maxMinutes) * 100 : 0;

            return `
                <div class="chart-column ${day.label === "Today" ? "is-today" : ""}">
                    <div class="chart-bar-wrapper">
                        <div class="chart-bar ${colors[index % colors.length]} ${day.minutes ? "" : "is-empty"}"
                             style="height: ${day.minutes ? Math.max(height, 4) : 0}%"
                             title="${U.escapeHTML(U.formatShortDate(day.iso))}: ${U.formatDuration(day.minutes)}">
                            ${day.minutes ? `<em>${U.formatDuration(day.minutes)}</em>` : ""}
                        </div>
                    </div>
                    <span>${day.label}</span>
                </div>
            `;
        }).join(""));

        const goal = (Number(data.settings.dailyStudyHours) || 0) * 60;
        const activeDays = days.filter(day => day.minutes > 0).length;
        const goalDays = goal ? days.filter(day => day.minutes >= goal).length : 0;

        setText("activityCaption", total === 0
            ? "No study time recorded in the last 7 days. Complete a revision session or a focus session to see your activity here."
            : `You studied on ${activeDays} of the last 7 days` +
              (goal ? ` and reached your ${U.formatDuration(goal)} daily goal ${goalDays} time${goalDays === 1 ? "" : "s"}.` : "."));
    }


    // =========================================
    // EXAM PREPARATION
    // =========================================

    function renderExamPreparation() {
        const upcoming = U.getUpcomingExams(data);

        if (upcoming.length === 0) {
            setHTML("examPreparationList", U.emptyState(
                "🎓",
                "No upcoming exams",
                "Add your exams to follow how prepared you are for each one.",
                `<a href="exams.html?new=1" class="btn ew-btn-primary"><i class="bi bi-plus-lg"></i> Add an exam</a>`
            ));
            return;
        }

        setHTML("examPreparationList", upcoming.map(exam => {
            const examSessions = sessions.filter(session =>
                session.examId === exam.id ||
                (!session.examId && String(session.subject).toLowerCase() === exam.subject.toLowerCase())
            );
            const done = examSessions.filter(session => session.completed);
            const doneMinutes = done.reduce((sum, session) => sum + (Number(session.duration) || 0), 0);
            const value = percent(done.length, examSessions.length);
            const color = exam.color || "#FF965E";

            return `
                <div class="subject-progress-item">
                    <div class="subject-progress-header">
                        <div class="subject-name">
                            <div class="subject-icon" style="background:${U.hexToRgba(color, 0.18)}; color:${U.escapeHTML(color)}">
                                <i class="bi bi-journal-bookmark"></i>
                            </div>
                            <div>
                                <h4>${U.escapeHTML(exam.subject)}</h4>
                                <span>
                                    ${examSessions.length
                                        ? `${done.length} of ${examSessions.length} sessions · ${U.formatDuration(doneMinutes)} revised`
                                        : "No revision sessions planned yet"}
                                    · ${U.escapeHTML(U.countdownText(exam.date))}
                                </span>
                            </div>
                        </div>
                        <strong>${examSessions.length ? value + "%" : "—"}</strong>
                    </div>
                    <div class="subject-progress-track">
                        <div class="subject-progress-fill" style="width:${value}%; background:${U.escapeHTML(color)}"></div>
                    </div>
                </div>
            `;
        }).join(""));
    }


    // =========================================
    // QUIZ PERFORMANCE BY SUBJECT
    // =========================================

    function renderSubjectPerformance() {
        const subjectIcons = {
            mathematics: ["bi-calculator", "subject-orange", "fill-orange"],
            web: ["bi-code-slash", "subject-purple", "fill-mint"],
            algorithm: ["bi-diagram-3", "subject-yellow", "fill-yellow"],
            architecture: ["bi-cpu", "subject-blue", "fill-blue"]
        };

        setHTML("subjectPerformanceList", Object.values(bank.SUBJECTS).map(subject => {
            const attempts = history.filter(item =>
                item.subjectKey === subject.key || item.subject === subject.name
            );
            const average = attempts.length
                ? Math.round(attempts.reduce((sum, item) => sum + Number(item.percentage), 0) / attempts.length)
                : null;
            const best = attempts.length ? Math.max(...attempts.map(item => Number(item.percentage))) : null;
            const [icon, iconClass, fillClass] = subjectIcons[subject.key];

            return `
                <div class="subject-progress-item">
                    <div class="subject-progress-header">
                        <div class="subject-name">
                            <div class="subject-icon ${iconClass}">
                                <i class="bi ${icon}"></i>
                            </div>
                            <div>
                                <h4>${U.escapeHTML(subject.name)}</h4>
                                <span>${attempts.length
                                    ? `${attempts.length} quiz attempt${attempts.length === 1 ? "" : "s"} · best ${best}%`
                                    : `Not attempted yet · <a href="quiz.html?subject=${subject.key}">start a quiz</a>`}</span>
                            </div>
                        </div>
                        <strong>${average === null ? "—" : average + "%"}</strong>
                    </div>
                    <div class="subject-progress-track">
                        <div class="subject-progress-fill ${fillClass}" style="width: ${average || 0}%"></div>
                    </div>
                </div>
            `;
        }).join(""));
    }


    // =========================================
    // ACHIEVEMENTS
    // =========================================

    function renderAchievements() {
        const completedSessions = sessions.filter(session => session.completed).length;
        const focusSessions = data.studySessions.length;
        const bestQuiz = history.length ? Math.max(...history.map(item => Number(item.percentage))) : 0;
        const subjectsTried = new Set(history.map(item => item.subjectKey || item.subject)).size;
        const totalHours = U.getStudyMinutes(data) / 60;

        const achievements = [
            {
                title: "Getting Started",
                text: "Complete your first study session.",
                icon: "bi-fire",
                tone: "achievement-orange",
                current: completedSessions + focusSessions,
                target: 1
            },
            {
                title: "Knowledge Seeker",
                text: "Complete 10 revision sessions.",
                icon: "bi-book-half",
                tone: "achievement-mint",
                current: completedSessions,
                target: 10
            },
            {
                title: "Quiz Master",
                text: "Achieve a quiz score of 80% or more.",
                icon: "bi-star-fill",
                tone: "achievement-yellow",
                current: bestQuiz,
                target: 80,
                unit: "%"
            },
            {
                title: "Deep Focus",
                text: "Complete 5 focus sessions with the timer.",
                icon: "bi-stopwatch",
                tone: "achievement-blue",
                current: focusSessions,
                target: 5
            },
            {
                title: "Curious Mind",
                text: "Try a quiz in all 4 subjects.",
                icon: "bi-compass",
                tone: "achievement-purple",
                current: subjectsTried,
                target: 4
            },
            {
                title: "Marathon Learner",
                text: "Study for a total of 20 hours.",
                icon: "bi-trophy-fill",
                tone: "achievement-orange",
                current: Math.floor(totalHours * 10) / 10,
                target: 20,
                unit: "h"
            }
        ];

        const unlocked = achievements.filter(item => item.current >= item.target).length;

        setText("achievementsSummary", `${unlocked} of ${achievements.length} milestones unlocked. ${unlocked === achievements.length ? "Legendary! 🎉" : "Keep going!"}`);

        setHTML("achievementsGrid", achievements.map(item => {
            const done = item.current >= item.target;
            const value = percent(item.current, item.target);
            const unit = item.unit || "";

            return `
                <div class="col-12 col-md-6 col-xl-4">
                    <div class="achievement-item ${done ? "is-unlocked" : "is-locked"}">
                        <div class="achievement-icon ${item.tone}">
                            <i class="bi ${done ? item.icon : "bi-lock-fill"}"></i>
                        </div>
                        <div class="achievement-body">
                            <h4>${item.title} ${done ? '<i class="bi bi-patch-check-fill achievement-check"></i>' : ""}</h4>
                            <p>${item.text}</p>
                            <div class="achievement-progress" aria-label="${value}% complete">
                                <span style="width:${value}%"></span>
                            </div>
                            <small>${done ? "Unlocked!" : `${Math.min(item.current, item.target)}${unit} / ${item.target}${unit}`}</small>
                        </div>
                    </div>
                </div>
            `;
        }).join(""));
    }


    // =========================================
    // RENDER
    // =========================================

    renderOverall();
    renderStatistics();
    renderWeeklyActivity();
    renderExamPreparation();
    renderSubjectPerformance();
    renderAchievements();

})();
