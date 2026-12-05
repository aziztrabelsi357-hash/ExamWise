/* =========================================
   EXAMWISE - STUDY TIMER (POMODORO)

   Reliability rules:
   - Only ONE interval can exist (always
     cleared before a new one is created).
   - The countdown uses the real end time
     (Date.now()), so pausing, background
     tabs and slow devices never desync it.
   - A focus session is recorded exactly once,
     and only when it reaches 00:00.

   Depends on: storage.js, main.js
========================================= */

(() => {
    if (!currentUser) return;

    const U = window.ExamWiseUtils;

    const SESSIONS_BEFORE_LONG_BREAK = 4;

    const MODES = {
        focus: { label: "Focus Time", status: "Focusing", color: ["#FF965E", "#FFB58A"], track: "#FFF0E5" },
        short: { label: "Short Break", status: "On a short break", color: ["#69C6A0", "#BDE8D5"], track: "#E9F7F0" },
        long:  { label: "Long Break", status: "On a long break", color: ["#7E9FEA", "#C5D9FF"], track: "#EDF2FF" }
    };

    // ---------- Elements ----------

    const display = document.getElementById("timerDisplay");
    const modeLabel = document.getElementById("timerModeLabel");
    const circle = document.getElementById("timerCircle");
    const startButton = document.getElementById("startTimerBtn");
    const pauseButton = document.getElementById("pauseTimerBtn");
    const resetButton = document.getElementById("resetTimerBtn");
    const subjectSelect = document.getElementById("timerSubject");
    const statusBox = document.getElementById("timerStatus");
    const modeButtons = document.querySelectorAll(".timer-mode[data-mode]");

    if (!display || !startButton) return;

    // ---------- State ----------

    let settings = ExamWiseStorage.getCurrentUserData().settings;

    const state = {
        mode: "focus",
        totalSeconds: 0,
        remainingSeconds: 0,
        endsAt: null,
        running: false,
        hasStarted: false,
        intervalId: null
    };


    // =========================================
    // DURATIONS (from Settings)
    // =========================================

    function clampMinutes(value, fallback, max) {
        const number = Math.round(Number(value));
        return Number.isFinite(number) && number >= 1 && number <= max ? number : fallback;
    }

    function getDurationMinutes(mode) {
        if (mode === "short") return clampMinutes(settings.shortBreakDuration, 5, 60);
        if (mode === "long") return clampMinutes(settings.longBreakDuration, 15, 60);
        return clampMinutes(settings.focusDuration, 25, 120);
    }


    // =========================================
    // DATA
    // =========================================

    function getTodayFocusSessions() {
        const today = U.todayISO();

        return ExamWiseStorage.getCurrentUserData().studySessions
            .filter(session => session && session.date === today);
    }

    function recordFocusSession() {
        const minutes = Math.round(state.totalSeconds / 60);
        const now = new Date();

        const record = {
            id: "focus-" + now.getTime().toString(36),
            type: "focus",
            subject: subjectSelect ? subjectSelect.value : "General",
            duration: minutes,
            date: U.toISODate(now),
            completedAt: now.toISOString()
        };

        ExamWiseStorage.updateCurrentUserData(data => {
            // Duplicate protection: never store the same id twice
            if (!data.studySessions.some(session => session.id === record.id)) {
                data.studySessions.push(record);
            }
            return data;
        });

        U.refreshNotifications();
        return record;
    }


    // =========================================
    // RENDERING
    // =========================================

    function formatClock(totalSeconds) {
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;

        return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
    }

    function renderClock() {
        const mode = MODES[state.mode];
        const clock = formatClock(state.remainingSeconds);
        const fraction = state.totalSeconds ? state.remainingSeconds / state.totalSeconds : 1;
        const degrees = Math.round(fraction * 360);

        display.textContent = clock;

        if (circle) {
            circle.style.background =
                `conic-gradient(${mode.color[0]} 0deg, ${mode.color[1]} ${degrees}deg, ${mode.track} ${degrees}deg, ${mode.track} 360deg)`;
        }

        document.title = state.running || state.hasStarted
            ? `${clock} · ${mode.label} | ExamWise`
            : "Study Timer | ExamWise";
    }

    function renderControls() {
        const mode = MODES[state.mode];

        startButton.disabled = state.running;
        startButton.querySelector("span").textContent =
            state.hasStarted && !state.running ? "Resume" : "Start";
        pauseButton.disabled = !state.running;
        resetButton.disabled = !state.hasStarted;

        if (modeLabel) modeLabel.textContent = mode.label;

        modeButtons.forEach(button => {
            const active = button.dataset.mode === state.mode;
            button.classList.toggle("active", active);
            button.setAttribute("aria-selected", String(active));
        });

        if (statusBox) {
            statusBox.classList.toggle("is-running", state.running);
            statusBox.classList.toggle("is-paused", state.hasStarted && !state.running);
            statusBox.dataset.mode = state.mode;
        }

        const statusText = document.getElementById("timerStatusText");
        if (statusText) {
            statusText.textContent = state.running
                ? mode.status
                : state.hasStarted
                    ? "Paused"
                    : state.mode === "focus" ? "Ready to focus" : "Ready for a break";
        }

        if (subjectSelect) subjectSelect.disabled = state.running && state.mode === "focus";
    }

    function renderCycle() {
        const count = getTodayFocusSessions().length;
        const position = count % SESSIONS_BEFORE_LONG_BREAK;
        const label = document.getElementById("sessionCount");
        const dots = document.querySelectorAll("#timerProgress .session-dot");

        if (label) {
            label.textContent = state.mode === "focus"
                ? `Session ${position + 1} of ${SESSIONS_BEFORE_LONG_BREAK}`
                : `${position === 0 && count > 0 ? SESSIONS_BEFORE_LONG_BREAK : position} of ${SESSIONS_BEFORE_LONG_BREAK} done`;
        }

        dots.forEach((dot, index) => {
            const filled = position === 0 && count > 0 && state.mode !== "focus"
                ? true
                : index < position;

            dot.classList.toggle("active", filled);
            dot.classList.toggle("current", state.mode === "focus" && index === position);
        });
    }

    function renderToday() {
        const sessions = getTodayFocusSessions();
        const minutes = sessions.reduce((sum, session) => sum + (Number(session.duration) || 0), 0);

        const data = ExamWiseStorage.getCurrentUserData();
        const goal = (Number(data.settings.dailyStudyHours) || 0) * 60;
        const studiedToday = U.getStudyMinutes(data, U.todayISO(), U.todayISO());
        const goalPercent = goal ? Math.min(100, Math.round((studiedToday / goal) * 100)) : 0;

        setText("todayFocusCount", `${sessions.length} Session${sessions.length === 1 ? "" : "s"}`);
        setText("todayFocusMinutes", `${minutes} Minute${minutes === 1 ? "" : "s"}`);
        setText("dailyFocusText", `${studiedToday} / ${goal} min`);

        const bar = document.getElementById("dailyFocusBar");
        if (bar) bar.style.width = goalPercent + "%";

        renderRecent();
    }

    function renderRecent() {
        const list = document.getElementById("recentSessionsList");
        if (!list) return;

        const sessions = ExamWiseStorage.getCurrentUserData().studySessions
            .filter(session => session && session.completedAt)
            .sort((a, b) => String(b.completedAt).localeCompare(String(a.completedAt)))
            .slice(0, 5);

        if (sessions.length === 0) {
            list.innerHTML = U.emptyState(
                "🍅",
                "No focus sessions yet",
                "Press Start and stay focused until the end. Your completed sessions will appear here."
            );
            return;
        }

        const icons = {
            "mathematics": "bi-calculator",
            "web development": "bi-code-slash",
            "algorithm": "bi-diagram-3",
            "computer architecture": "bi-cpu"
        };

        list.innerHTML = sessions.map((session, index) => {
            const completed = new Date(session.completedAt);
            const isToday = session.date === U.todayISO();
            const when = (isToday ? "Today" : U.formatShortDate(session.date)) + " · " +
                completed.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });

            return `
                <div class="recent-session-item">
                    <div class="recent-session-icon ${index % 2 ? "session-icon-mint" : "session-icon-orange"}">
                        <i class="bi ${icons[String(session.subject).toLowerCase()] || "bi-book"}"></i>
                    </div>

                    <div class="recent-session-info">
                        <h6>${U.escapeHTML(session.subject)}</h6>
                        <span>Focus session · ${U.escapeHTML(when)}</span>
                    </div>

                    <div class="recent-session-duration">
                        <strong>${Number(session.duration) || 0} min</strong>
                        <span>Completed</span>
                    </div>
                </div>
            `;
        }).join("");
    }

    function renderGuide() {
        setText("guideFocus", `Focus for ${getDurationMinutes("focus")} minutes`);
        setText("guideShort", `Take a ${getDurationMinutes("short")}-minute break`);
        setText("guideLong", `After four sessions, enjoy a ${getDurationMinutes("long")}-minute break.`);
    }

    function renderAll() {
        renderClock();
        renderControls();
        renderCycle();
    }

    function setText(id, value) {
        const element = document.getElementById(id);
        if (element) element.textContent = value;
    }


    // =========================================
    // TIMER ENGINE
    // =========================================

    function clearTimer() {
        if (state.intervalId !== null) {
            clearInterval(state.intervalId);
            state.intervalId = null;
        }
    }

    function setMode(mode) {
        clearTimer();

        state.mode = mode;
        state.totalSeconds = getDurationMinutes(mode) * 60;
        state.remainingSeconds = state.totalSeconds;
        state.endsAt = null;
        state.running = false;
        state.hasStarted = false;

        renderAll();
    }

    function start() {
        if (state.running || state.remainingSeconds <= 0) return;

        clearTimer();

        state.endsAt = Date.now() + state.remainingSeconds * 1000;
        state.running = true;
        state.hasStarted = true;
        state.intervalId = setInterval(tick, 250);

        unlockAudio();
        renderAll();
    }

    function pause() {
        if (!state.running) return;

        clearTimer();

        state.remainingSeconds = Math.max(0, Math.ceil((state.endsAt - Date.now()) / 1000));
        state.running = false;
        state.endsAt = null;

        renderAll();
    }

    function reset() {
        setMode(state.mode);
    }

    function tick() {
        if (!state.running) return;

        state.remainingSeconds = Math.max(0, Math.ceil((state.endsAt - Date.now()) / 1000));
        renderClock();

        if (state.remainingSeconds === 0) complete();
    }

    function complete() {
        // Stop first so this can never run twice
        clearTimer();
        state.running = false;

        playChime();

        if (state.mode === "focus") {
            const record = recordFocusSession();
            const count = getTodayFocusSessions().length;
            const nextMode = count % SESSIONS_BEFORE_LONG_BREAK === 0 ? "long" : "short";

            U.toast(
                `Focus session complete: ${record.duration} min of ${record.subject} saved. Time for a ${nextMode === "long" ? "long" : "short"} break! 🎉`,
                "success"
            );

            setMode(nextMode);
            renderToday();
        } else {
            U.toast("Break is over. Ready for another focus session? 💪", "info");
            setMode("focus");
        }
    }


    // =========================================
    // SOUND (Web Audio API, no files needed)
    // =========================================

    let audioContext = null;

    function unlockAudio() {
        try {
            if (!audioContext) {
                const AudioContextClass = window.AudioContext || window.webkitAudioContext;
                if (AudioContextClass) audioContext = new AudioContextClass();
            }
            if (audioContext && audioContext.state === "suspended") audioContext.resume();
        } catch (error) {
            audioContext = null;
        }
    }

    function playChime() {
        if (!audioContext) return;

        try {
            [0, 0.18, 0.36].forEach((delay, index) => {
                const oscillator = audioContext.createOscillator();
                const gain = audioContext.createGain();
                const startTime = audioContext.currentTime + delay;

                oscillator.type = "sine";
                oscillator.frequency.value = [660, 880, 1046][index];
                gain.gain.setValueAtTime(0.0001, startTime);
                gain.gain.exponentialRampToValueAtTime(0.25, startTime + 0.02);
                gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.35);

                oscillator.connect(gain).connect(audioContext.destination);
                oscillator.start(startTime);
                oscillator.stop(startTime + 0.4);
            });
        } catch (error) {
            // Sound is optional
        }
    }


    // =========================================
    // SUBJECT SELECTOR
    // =========================================

    function fillSubjects() {
        if (!subjectSelect) return;

        const data = ExamWiseStorage.getCurrentUserData();
        const subjects = [];

        U.getUpcomingExams(data).forEach(exam => {
            if (!subjects.some(item => item.toLowerCase() === exam.subject.toLowerCase())) {
                subjects.push(exam.subject);
            }
        });

        ["Mathematics", "Web Development", "Algorithm", "Computer Architecture"].forEach(subject => {
            if (!subjects.some(item => item.toLowerCase() === subject.toLowerCase())) subjects.push(subject);
        });

        // Pre-select the subject of today's next pending revision session
        const nextSession = data.revisionSessions
            .filter(session => session.date === U.todayISO() && !session.completed)
            .sort((a, b) => String(a.time).localeCompare(String(b.time)))[0];

        subjectSelect.innerHTML = subjects.map(subject =>
            `<option value="${U.escapeHTML(subject)}">${U.escapeHTML(subject)}</option>`
        ).join("");

        if (nextSession && subjects.includes(nextSession.subject)) {
            subjectSelect.value = nextSession.subject;
        }
    }


    // =========================================
    // EVENTS
    // =========================================

    startButton.addEventListener("click", start);
    pauseButton.addEventListener("click", pause);

    resetButton.addEventListener("click", async () => {
        if (!state.hasStarted) return;

        const wasRunning = state.running;
        if (wasRunning) pause();

        const confirmed = state.mode !== "focus" || await U.confirmDialog({
            title: "Reset this focus session?",
            message: "The time already spent in this session will not be saved.",
            confirmText: "Reset timer",
            cancelText: "Keep going",
            icon: "bi-arrow-counterclockwise"
        });

        if (confirmed) {
            reset();
        } else if (wasRunning) {
            start();
        }
    });

    modeButtons.forEach(button => {
        button.addEventListener("click", async () => {
            const mode = button.dataset.mode;

            if (mode === state.mode && !state.hasStarted) return;

            if (state.hasStarted) {
                const wasRunning = state.running;
                if (wasRunning) pause();

                const confirmed = await U.confirmDialog({
                    title: "Switch timer mode?",
                    message: "Your current countdown will be stopped and its time will not be saved.",
                    confirmText: "Switch",
                    cancelText: "Stay",
                    icon: "bi-arrow-left-right"
                });

                if (!confirmed) {
                    if (wasRunning) start();
                    return;
                }
            }

            setMode(mode);
        });
    });

    // Space bar starts / pauses the timer
    document.addEventListener("keydown", event => {
        if (event.code !== "Space" || document.querySelector(".modal.show")) return;
        if (["INPUT", "SELECT", "TEXTAREA", "BUTTON", "A"].includes(document.activeElement?.tagName)) return;

        event.preventDefault();
        state.running ? pause() : start();
    });

    // Warn before leaving while a countdown is in progress
    window.addEventListener("beforeunload", event => {
        if (state.running) {
            event.preventDefault();
            event.returnValue = "";
        }
    });

    // When returning to the tab, catch up immediately
    document.addEventListener("visibilitychange", () => {
        if (!document.hidden) tick();
    });


    // =========================================
    // INITIALISE
    // =========================================

    fillSubjects();
    renderGuide();
    setMode("focus");
    renderToday();

    // Exposed only for automated testing in the browser console
    window.ExamWiseTimer = {
        getState: () => ({ ...state }),
        _fastForward(seconds) {
            if (state.running) state.endsAt -= seconds * 1000;
            tick();
        }
    };

})();
