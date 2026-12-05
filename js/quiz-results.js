/* =========================================
   EXAMWISE - QUIZ RESULTS
   Displays the real result of a submitted
   quiz: quiz-results.html?id=<attempt id>
   (without an id, the latest attempt).
   Depends on: storage.js, main.js,
   questionBank.js
========================================= */

(() => {
    if (!currentUser) return;

    const U = window.ExamWiseUtils;
    const bank = window.ExamWiseQuestionBank;

    const params = new URLSearchParams(window.location.search);
    const history = ExamWiseStorage.getCurrentUserData().quizHistory
        .filter(item => item && item.id && item.quizId);

    const record = params.get("id")
        ? history.find(item => item.id === params.get("id"))
        : history.slice().sort((a, b) =>
            String(b.completedAt).localeCompare(String(a.completedAt)))[0];

    const quiz = record && bank ? bank.getQuiz(record.quizId) : null;

    if (!record || !quiz) {
        document.getElementById("resultNotFound")?.classList.remove("d-none");
        return;
    }

    document.getElementById("resultContent")?.classList.remove("d-none");

    function setText(id, value) {
        const element = document.getElementById(id);
        if (element) element.textContent = value;
    }


    // =========================================
    // SCORE (recalculated from the saved
    // answers, so it always matches the review)
    // =========================================

    const answers = Array.isArray(record.answers) ? record.answers : [];
    const total = quiz.questions.length;
    const correct = quiz.questions.filter((question, index) => answers[index] === question.answer).length;
    const percentage = Math.round((correct / total) * 100);
    const unanswered = quiz.questions.filter((_, index) => answers[index] === null || answers[index] === undefined).length;


    // =========================================
    // HERO
    // =========================================

    const levels = [
        { min: 90, title: "Outstanding! 🏆", message: "Excellent mastery of this topic. You're exam-ready!", icon: "bi-trophy-fill", color: "#49A982" },
        { min: 75, title: "Great Job! 🎉", message: "Very solid work. Review the few mistakes below to reach 100%.", icon: "bi-star-fill", color: "#49A982" },
        { min: 50, title: "Good Effort! 💪", message: "You're on the right track. Revise the explanations and try again.", icon: "bi-hand-thumbs-up-fill", color: "#E8A93A" },
        { min: 0, title: "Keep Practicing! 🌱", message: "Every attempt helps you learn. Read the explanations, then retry the quiz.", icon: "bi-book-half", color: "#E66B5B" }
    ];

    const level = levels.find(item => percentage >= item.min);

    setText("resultTitle", level.title);
    setText("resultMessage", level.message);
    setText("resultPercent", percentage);
    setText("resultSubtitle", `You answered ${correct} out of ${total} questions correctly in "${quiz.title}".`);

    const icon = document.getElementById("resultIcon");
    if (icon) icon.innerHTML = `<i class="bi ${level.icon}"></i>`;

    const ring = document.getElementById("resultScoreRing");
    if (ring) {
        ring.style.borderColor = "transparent";
        ring.style.background =
            `linear-gradient(var(--ew-surface-solid, #FFFFFF), var(--ew-surface-solid, #FFFFFF)) padding-box, ` +
            `conic-gradient(${level.color} ${percentage}%, #F6EEE8 ${percentage}% 100%) border-box`;
    }

    const badge = document.getElementById("resultBadge");
    if (badge) {
        badge.textContent = record.timedOut ? "Time's up! Quiz submitted automatically" : "Quiz Completed";
        badge.classList.toggle("is-timeout", Boolean(record.timedOut));
    }

    document.title = `${percentage}% · ${quiz.title} | ExamWise`;


    // =========================================
    // STATISTICS AND INFORMATION
    // =========================================

    const seconds = Math.max(0, Number(record.timeTaken) || 0);

    setText("resultCorrect", correct);
    setText("resultIncorrect", total - correct);
    setText("resultTime", `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`);
    setText("resultTotal", total);

    setText("infoSubject", quiz.subject);
    setText("infoQuiz", quiz.title);
    setText("infoDifficulty", quiz.difficulty);
    setText("infoDate", U.formatDateTime(record.completedAt));

    const difficultyBadge = document.getElementById("infoDifficulty");
    if (difficultyBadge) difficultyBadge.dataset.level = quiz.difficulty.toLowerCase();

    const retryButton = document.getElementById("retryQuizBtn");
    if (retryButton) retryButton.href = `quiz.html?start=${encodeURIComponent(quiz.id)}`;

    if (unanswered > 0) {
        setText("resultSubtitle", `You answered ${correct} out of ${total} questions correctly in "${quiz.title}" (${unanswered} left unanswered).`);
    }


    // =========================================
    // ANSWER REVIEW
    // =========================================

    const reviewList = document.getElementById("answerReviewList");
    let reviewFilter = "all";

    function renderReview() {
        const cards = quiz.questions.map((question, index) => {
            const selected = answers[index];
            const isCorrect = selected === question.answer;
            const isUnanswered = selected === null || selected === undefined;

            if (reviewFilter === "incorrect" && isCorrect) return "";

            const options = question.options.map((option, optionIndex) => {
                let className = "answer-option";
                let marker = "";

                if (optionIndex === question.answer) {
                    className += " selected-correct";
                    marker = `<span class="answer-tag">${optionIndex === selected ? "Your answer" : "Correct answer"} <i class="bi bi-check-circle-fill"></i></span>`;
                } else if (optionIndex === selected) {
                    className += " selected-wrong";
                    marker = `<span class="answer-tag">Your answer <i class="bi bi-x-circle-fill"></i></span>`;
                }

                return `
                    <div class="${className}">
                        <span><strong class="answer-letter">${String.fromCharCode(65 + optionIndex)}.</strong> ${U.escapeHTML(option)}</span>
                        ${marker}
                    </div>
                `;
            }).join("");

            const status = isCorrect
                ? '<span class="answer-status correct-status"><i class="bi bi-check-circle-fill"></i> Correct</span>'
                : isUnanswered
                    ? '<span class="answer-status unanswered-status"><i class="bi bi-dash-circle-fill"></i> Not answered</span>'
                    : '<span class="answer-status incorrect-status"><i class="bi bi-x-circle-fill"></i> Incorrect</span>';

            return `
                <div class="answer-card ${isCorrect ? "correct-answer" : "incorrect-answer"}">
                    <div class="answer-card-header">
                        <span class="question-number">Question ${index + 1}</span>
                        ${status}
                    </div>

                    <h4>${U.escapeHTML(question.question)}</h4>

                    <div class="answer-options">${options}</div>

                    <div class="answer-explanation">
                        <strong><i class="bi bi-lightbulb"></i> Explanation:</strong>
                        ${U.escapeHTML(question.explanation)}
                    </div>
                </div>
            `;
        }).join("");

        reviewList.innerHTML = cards || U.emptyState(
            "🎯",
            "No incorrect answers",
            "Perfect! Every single answer was correct."
        );
    }

    document.querySelectorAll(".review-filter").forEach(button => {
        button.addEventListener("click", () => {
            reviewFilter = button.dataset.review;

            document.querySelectorAll(".review-filter").forEach(other => {
                const active = other === button;
                other.classList.toggle("active", active);
                other.setAttribute("aria-pressed", String(active));
            });

            renderReview();
        });
    });

    renderReview();

})();
