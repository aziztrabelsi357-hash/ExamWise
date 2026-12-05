/* =========================================
   EXAMWISE - QUIZZES
   Quiz library, instructions, quiz player,
   timer, scoring and quiz history.
   Depends on: storage.js, main.js,
   questionBank.js (loaded in this order).
========================================= */

(() => {
    if (!currentUser) return;

    const U = window.ExamWiseUtils;
    const bank = window.ExamWiseQuestionBank;

    // ---------- Elements ----------

    const libraryView = document.getElementById("quizLibraryView");
    const player = document.getElementById("quizPlayer");
    const quizGrid = document.getElementById("quizGrid");
    const historyList = document.getElementById("quizHistoryList");
    const introModalElement = document.getElementById("quizIntroModal");

    const questionText = document.getElementById("questionText");
    const questionLabel = document.getElementById("questionLabel");
    const optionsContainer = document.getElementById("questionOptions");
    const navigator = document.getElementById("questionNavigator");
    const prevButton = document.getElementById("prevQuestionBtn");
    const nextButton = document.getElementById("nextQuestionBtn");
    const submitButton = document.getElementById("submitQuizBtn");
    const timerBox = document.getElementById("playerTimer");
    const timeLeftText = document.getElementById("playerTimeLeft");

    if (!bank || !quizGrid) return;

    // ---------- State ----------

    let activeFilter = "all";
    let selectedQuizId = null;

    // Active attempt (null when no quiz is running)
    let attempt = null;
    let timerInterval = null;


    // =========================================
    // LIBRARY
    // =========================================

    function getHistory() {
        return ExamWiseStorage.getCurrentUserData().quizHistory
            .filter(item => item && item.quizId && item.completedAt);
    }

    function getBestScore(quizId, history) {
        const scores = history
            .filter(item => item.quizId === quizId)
            .map(item => Number(item.percentage) || 0);

        return scores.length ? Math.max(...scores) : null;
    }

    function renderStatistics() {
        const quizzes = bank.getAllQuizzes();
        const history = getHistory();
        const average = U.getQuizAverage({ quizHistory: history });

        setText("statQuizCount", quizzes.length);
        setText("statQuestionCount", quizzes.reduce((sum, quiz) => sum + quiz.questions.length, 0));
        setText("statAttempts", history.length);
        setText("statAverage", average === null ? "—" : `${average}%`);
    }

    function renderLibrary() {
        const history = getHistory();

        const quizzes = bank.getAllQuizzes().filter(quiz =>
            activeFilter === "all" || quiz.subjectKey === activeFilter
        );

        quizGrid.innerHTML = quizzes.map(quiz => {
            const subject = bank.getSubject(quiz.subjectKey);
            const best = getBestScore(quiz.id, history);
            const attempts = history.filter(item => item.quizId === quiz.id).length;

            return `
                <div class="col-12 col-md-6 col-xl-3 quiz-item" data-category="${quiz.subjectKey}">
                    <div class="quiz-card">

                        <div class="quiz-card-top">
                            <div class="quiz-subject-icon ${subject.iconClass}">
                                <i class="bi ${quiz.icon}"></i>
                            </div>
                            <span class="difficulty ${quiz.difficulty.toLowerCase()}">${quiz.difficulty}</span>
                        </div>

                        <span class="quiz-subject">${U.escapeHTML(subject.name)}</span>

                        <h3>${U.escapeHTML(quiz.title)}</h3>

                        <p>${U.escapeHTML(quiz.description)}</p>

                        <div class="quiz-card-info">
                            <span><i class="bi bi-question-circle"></i> ${quiz.questions.length} Questions</span>
                            <span><i class="bi bi-clock"></i> ${quiz.timeLimit} Minutes</span>
                        </div>

                        <div class="quiz-card-score ${best === null ? "" : best >= 80 ? "great" : best >= 50 ? "good" : "low"}">
                            ${best === null
                                ? '<i class="bi bi-circle"></i> Not attempted yet'
                                : `<i class="bi bi-trophy"></i> Best: <strong>${best}%</strong> · ${attempts} attempt${attempts === 1 ? "" : "s"}`}
                        </div>

                        <button type="button" class="start-quiz-btn" data-quiz="${quiz.id}">
                            ${best === null ? "Start Quiz" : "Try Again"} <i class="bi bi-arrow-right"></i>
                        </button>

                    </div>
                </div>
            `;
        }).join("");
    }

    function renderHistory() {
        if (!historyList) return;

        const history = getHistory()
            .sort((a, b) => String(b.completedAt).localeCompare(String(a.completedAt)))
            .slice(0, 6);

        if (history.length === 0) {
            historyList.innerHTML = U.emptyState(
                "📝",
                "No quizzes completed yet",
                "Your results will appear here after your first quiz. Pick one above to get started!"
            );
            return;
        }

        historyList.innerHTML = `<div class="history-list">${history.map(item => {
            const percentage = Number(item.percentage) || 0;
            const tone = percentage >= 80 ? "great" : percentage >= 50 ? "good" : "low";

            return `
                <a class="history-item" href="quiz-results.html?id=${encodeURIComponent(item.id)}">
                    <span class="history-score ${tone}">${percentage}%</span>
                    <span class="history-details">
                        <strong>${U.escapeHTML(item.quizTitle)}</strong>
                        <small>${U.escapeHTML(item.subject)} · ${item.score}/${item.total} correct · ${U.escapeHTML(U.formatDateTime(item.completedAt))}</small>
                    </span>
                    <span class="history-link">Review <i class="bi bi-chevron-right"></i></span>
                </a>
            `;
        }).join("")}</div>`;
    }

    function setText(id, value) {
        const element = document.getElementById(id);
        if (element) element.textContent = value;
    }

    // Filters
    document.querySelectorAll(".quiz-filter").forEach(button => {
        button.addEventListener("click", () => {
            activeFilter = button.dataset.filter;

            document.querySelectorAll(".quiz-filter").forEach(other => {
                const active = other === button;
                other.classList.toggle("active", active);
                other.setAttribute("aria-pressed", String(active));
            });

            renderLibrary();
        });
    });


    // =========================================
    // INSTRUCTIONS MODAL
    // =========================================

    function openInstructions(quizId) {
        const quiz = bank.getQuiz(quizId);

        if (!quiz) {
            U.toast("This quiz could not be found.", "error");
            return;
        }

        selectedQuizId = quiz.id;

        const subject = bank.getSubject(quiz.subjectKey);
        const best = getBestScore(quiz.id, getHistory());

        setText("quizIntroTitle", quiz.title);
        setText("quizIntroSubject", subject.name);
        setText("quizIntroDescription", quiz.description);
        setText("quizIntroQuestions", quiz.questions.length);
        setText("quizIntroTime", `${quiz.timeLimit} min`);
        setText("quizIntroDifficulty", quiz.difficulty);
        setText("quizIntroBest", best === null
            ? "🌱 First attempt. Good luck!"
            : `🏆 Your best score so far: ${best}%. Can you beat it?`);

        const icon = document.getElementById("quizIntroIcon");
        if (icon) {
            icon.className = `quiz-subject-icon ${subject.iconClass}`;
            icon.innerHTML = `<i class="bi ${quiz.icon}"></i>`;
        }

        bootstrap.Modal.getOrCreateInstance(introModalElement).show();
    }

    quizGrid.addEventListener("click", event => {
        const button = event.target.closest("[data-quiz]");
        if (button) openInstructions(button.dataset.quiz);
    });

    document.getElementById("startQuizBtn")?.addEventListener("click", () => {
        if (!selectedQuizId) return;

        introModalElement.addEventListener("hidden.bs.modal", () => startQuiz(selectedQuizId), { once: true });
        bootstrap.Modal.getOrCreateInstance(introModalElement).hide();
    });


    // =========================================
    // QUIZ PLAYER
    // =========================================

    function startQuiz(quizId) {
        const quiz = bank.getQuiz(quizId);

        if (!quiz) return;

        attempt = {
            quiz,
            current: 0,
            answers: new Array(quiz.questions.length).fill(null),
            startedAt: Date.now(),
            endsAt: Date.now() + quiz.timeLimit * 60 * 1000,
            submitted: false
        };

        setText("playerTitle", quiz.title);
        setText("playerSubject", quiz.subject);

        libraryView.classList.add("d-none");
        player.classList.remove("d-none");
        window.scrollTo({ top: 0, behavior: "smooth" });

        startTimer();
        renderQuestion();
    }

    function renderQuestion() {
        if (!attempt) return;

        const { quiz, current, answers } = attempt;
        const question = quiz.questions[current];
        const total = quiz.questions.length;
        const answered = answers.filter(answer => answer !== null).length;

        questionLabel.textContent = `QUESTION ${current + 1}`;
        questionText.textContent = question.question;

        optionsContainer.innerHTML = question.options.map((option, index) => {
            const selected = answers[current] === index;

            return `
                <button type="button" class="question-option ${selected ? "selected" : ""}"
                        role="radio" aria-checked="${selected}" data-option="${index}">
                    <span class="option-letter">${String.fromCharCode(65 + index)}</span>
                    <span class="option-text">${U.escapeHTML(option)}</span>
                    <i class="bi ${selected ? "bi-check-circle-fill" : "bi-circle"}"></i>
                </button>
            `;
        }).join("");

        navigator.innerHTML = quiz.questions.map((_, index) => `
            <button type="button"
                    class="navigator-dot ${index === current ? "current" : ""} ${answers[index] !== null ? "answered" : ""}"
                    data-goto="${index}"
                    aria-label="Question ${index + 1}${answers[index] !== null ? " (answered)" : ""}">
                ${index + 1}
            </button>
        `).join("");

        setText("playerQuestionCount", `Question ${current + 1} of ${total}`);
        setText("playerAnsweredCount", `${answered} of ${total} answered`);

        const bar = document.getElementById("playerProgressBar");
        if (bar) bar.style.width = `${(answered / total) * 100}%`;

        prevButton.disabled = current === 0;
        nextButton.classList.toggle("d-none", current === total - 1);
        submitButton.classList.toggle("is-ready", answered === total);
    }

    function selectAnswer(index) {
        if (!attempt || attempt.submitted) return;

        attempt.answers[attempt.current] = index;
        renderQuestion();
    }

    function goTo(index) {
        if (!attempt) return;

        const total = attempt.quiz.questions.length;
        attempt.current = Math.max(0, Math.min(total - 1, index));
        renderQuestion();
    }

    optionsContainer.addEventListener("click", event => {
        const option = event.target.closest("[data-option]");
        if (option) selectAnswer(Number(option.dataset.option));
    });

    navigator.addEventListener("click", event => {
        const dot = event.target.closest("[data-goto]");
        if (dot) goTo(Number(dot.dataset.goto));
    });

    prevButton.addEventListener("click", () => goTo(attempt.current - 1));
    nextButton.addEventListener("click", () => goTo(attempt.current + 1));

    document.addEventListener("keydown", event => {
        if (!attempt || attempt.submitted || document.querySelector(".modal.show")) return;

        if (["1", "2", "3", "4"].includes(event.key)) {
            selectAnswer(Number(event.key) - 1);
        } else if (["a", "b", "c", "d"].includes(event.key.toLowerCase()) && !event.ctrlKey && !event.metaKey) {
            selectAnswer(event.key.toLowerCase().charCodeAt(0) - 97);
        } else if (event.key === "ArrowRight") {
            goTo(attempt.current + 1);
        } else if (event.key === "ArrowLeft") {
            goTo(attempt.current - 1);
        }
    });


    // =========================================
    // TIMER
    // Uses the real end time, so it stays
    // accurate even if the tab is in the
    // background. Only one interval can exist.
    // =========================================

    function startTimer() {
        stopTimer();
        updateTimer();
        timerInterval = setInterval(updateTimer, 250);
    }

    function stopTimer() {
        if (timerInterval) {
            clearInterval(timerInterval);
            timerInterval = null;
        }
    }

    function updateTimer() {
        if (!attempt) return;

        const remaining = Math.max(0, Math.ceil((attempt.endsAt - Date.now()) / 1000));
        const minutes = Math.floor(remaining / 60);
        const seconds = remaining % 60;

        timeLeftText.textContent = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
        timerBox.classList.toggle("is-warning", remaining <= 60);

        if (remaining === 0) {
            submitQuiz(true);
        }
    }


    // =========================================
    // SUBMIT AND SCORE
    // =========================================

    async function requestSubmit() {
        if (!attempt || attempt.submitted) return;

        const unanswered = attempt.answers.filter(answer => answer === null).length;

        const confirmed = await U.confirmDialog(unanswered > 0
            ? {
                title: "Submit with unanswered questions?",
                message: `You still have ${unanswered} unanswered question${unanswered === 1 ? "" : "s"}. Unanswered questions count as incorrect.`,
                confirmText: "Submit anyway",
                cancelText: "Keep working",
                icon: "bi-exclamation-circle"
            }
            : {
                title: "Ready to submit?",
                message: "You have answered every question. Submit now to see your score and review your answers.",
                confirmText: "Submit quiz",
                cancelText: "Review answers",
                icon: "bi-send-check"
            });

        if (confirmed) submitQuiz(false);
    }

    function submitQuiz(timedOut) {
        if (!attempt || attempt.submitted) return;

        attempt.submitted = true;
        stopTimer();

        const { quiz, answers } = attempt;
        const total = quiz.questions.length;
        const score = quiz.questions.reduce(
            (sum, question, index) => sum + (answers[index] === question.answer ? 1 : 0), 0
        );

        const record = {
            id: "attempt-" + Date.now().toString(36),
            quizId: quiz.id,
            quizTitle: quiz.title,
            subject: quiz.subject,
            subjectKey: quiz.subjectKey,
            difficulty: quiz.difficulty,
            score,
            total,
            percentage: Math.round((score / total) * 100),
            answers: answers.slice(),
            completedAt: new Date().toISOString(),
            timeTaken: Math.min(quiz.timeLimit * 60, Math.round((Date.now() - attempt.startedAt) / 1000)),
            timedOut: Boolean(timedOut)
        };

        const saved = ExamWiseStorage.updateCurrentUserData(data => {
            data.quizHistory.push(record);
            return data;
        });

        if (!saved) {
            U.toast("Your result could not be saved (storage is full or unavailable).", "error");
        }

        attempt = null;
        window.location.href = `quiz-results.html?id=${encodeURIComponent(record.id)}${timedOut ? "&timeout=1" : ""}`;
    }

    submitButton.addEventListener("click", requestSubmit);


    // =========================================
    // QUIT
    // =========================================

    document.getElementById("quitQuizBtn")?.addEventListener("click", async () => {
        if (!attempt) return;

        const confirmed = await U.confirmDialog({
            title: "Quit this quiz?",
            message: "Your answers will not be saved and this attempt will not count.",
            confirmText: "Quit quiz",
            cancelText: "Continue quiz",
            danger: true,
            icon: "bi-box-arrow-left"
        });

        if (!confirmed || !attempt) return;

        stopTimer();
        attempt = null;

        player.classList.add("d-none");
        libraryView.classList.remove("d-none");
        renderAll();
    });

    // Warn before leaving the page during a quiz
    window.addEventListener("beforeunload", event => {
        if (attempt && !attempt.submitted) {
            event.preventDefault();
            event.returnValue = "";
        }
    });


    // =========================================
    // INITIALISE
    // =========================================

    function renderAll() {
        renderStatistics();
        renderLibrary();
        renderHistory();
    }

    renderAll();

    // Deep links: quiz.html?start=<id> (retry) and quiz.html?subject=<key>
    const params = new URLSearchParams(window.location.search);
    const subjectParam = params.get("subject");

    if (subjectParam && bank.getSubject(subjectParam)) {
        document.querySelector(`.quiz-filter[data-filter="${subjectParam}"]`)?.click();
    }

    if (params.get("start")) {
        openInstructions(params.get("start"));
    }

})();
