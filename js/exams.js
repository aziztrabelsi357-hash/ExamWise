
/* =========================================
   EXAMWISE - EXAMS MANAGEMENT
   Add, Edit, Delete, Search and Filter
========================================= */

// =========================================
// GET CURRENT USER AND DATA
// =========================================
(() => {
const examsCurrentUser = ExamWiseStorage.getCurrentUser();

if (!examsCurrentUser) {
    window.location.href = "login.html";
    return;
}

const U = window.ExamWiseUtils;

let examData = examsCurrentUser
    ? ExamWiseStorage.getCurrentUserData()
    : null;

if (!examData) {
    examData = ExamWiseStorage.getDefaultData();
}


// =========================================
// GET HTML ELEMENTS
// =========================================

const examForm = document.getElementById("examForm");
const examTableBody = document.getElementById("examTableBody");

const examSearch = document.getElementById("examSearch");
const difficultyFilter = document.getElementById("difficultyFilter");

const totalExams = document.getElementById("totalExams");
const upcomingExams = document.getElementById("upcomingExams");
const completedExams = document.getElementById("completedExams");
const nextExamDays = document.getElementById("nextExamDays");

const emptyState = document.getElementById("emptyState");

const examModal = document.getElementById("examModal");
const examModalTitle = document.getElementById("examModalLabel");


// =========================================
// SAVE DATA TO LOCALSTORAGE
// =========================================

function saveExams(updateSessions) {

    // Always write on top of the freshest data so that other
    // modules' records (sessions, quizzes...) are never overwritten
    ExamWiseStorage.updateCurrentUserData(data => {

        data.exams = exams;

        if (typeof updateSessions === "function") {
            data.revisionSessions = updateSessions(data.revisionSessions);
        }

        return data;

    });

    examData = ExamWiseStorage.getCurrentUserData();

    U.refreshNotifications();

}


// =========================================
// GET EXAMS
// =========================================

let exams = examData.exams || [];


// =========================================
// DATE FUNCTIONS
// =========================================

function getToday() {

    const today = new Date();

    today.setHours(0, 0, 0, 0);

    return today;
}


function getExamDate(date) {

    return new Date(date + "T00:00:00");

}


function getDaysRemaining(date) {

    const difference = getExamDate(date) - getToday();

    return Math.ceil(difference / (1000 * 60 * 60 * 24));

}


function formatExamDate(date) {

    return getExamDate(date).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric"
    });

}


// =========================================
// SECURITY: ESCAPE HTML
// =========================================

function escapeHTML(value) {

    return String(value).replace(/[&<>"']/g, function(character) {

        const characters = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return characters[character];

    });

}


// =========================================
// DISPLAY COUNTDOWN
// =========================================

function getCountdown(date) {

    const days = getDaysRemaining(date);

    if (days < 0) {
        return `<span class="countdown-text">Completed</span>`;
    }

    if (days === 0) {
        return `<span class="countdown-text">Today!</span>`;
    }

    return `<span class="countdown-text">${days} days left</span>`;

}


// =========================================
// DISPLAY EXAM STATUS
// =========================================

function getExamStatus(date) {

    if (getDaysRemaining(date) < 0) {

        return `
            <span class="status-badge status-completed">
                Completed
            </span>
        `;

    }

    return `
        <span class="status-badge status-upcoming">
            Upcoming
        </span>
    `;

}


// =========================================
// DISPLAY DIFFICULTY
// =========================================

function getDifficultyBadge(difficulty) {

    const classes = {
        Easy: "difficulty-easy",
        Medium: "difficulty-medium",
        Hard: "difficulty-hard"
    };

    const badgeClass = classes[difficulty] || "difficulty-easy";

    return `
        <span class="difficulty-badge ${badgeClass}">
            ${escapeHTML(difficulty)}
        </span>
    `;

}


// =========================================
// DISPLAY EXAMS TABLE
// =========================================

function displayExams(list = exams) {

    examTableBody.innerHTML = "";

    if (list.length === 0) {

        const noExamsAtAll = exams.length === 0;

        emptyState.querySelector("h5").textContent = noExamsAtAll
            ? "No exams yet"
            : "No exams found";

        emptyState.querySelector("p").textContent = noExamsAtAll
            ? "Add your first exam to get a countdown and a personalised revision plan."
            : "Try another search or difficulty filter.";

        emptyState.classList.remove("d-none");

        return;

    }

    emptyState.classList.add("d-none");

    list.sort((a, b) => {

        return getExamDate(a.date) - getExamDate(b.date);

    });


    list.forEach(exam => {

        const row = document.createElement("tr");

        row.innerHTML = `

            <td>
                <div class="subject-cell">

                    <span
                        class="subject-dot"
                        style="background-color: ${escapeHTML(exam.color)}">
                    </span>

                    <div>
                        <h6>${escapeHTML(exam.subject)}</h6>

                        <small>
                            ${escapeHTML(exam.notes || "Exam")}
                        </small>
                    </div>

                </div>
            </td>

            <td>${formatExamDate(exam.date)}</td>

            <td>
                ${getDifficultyBadge(exam.difficulty)}
            </td>

            <td>
                ${getCountdown(exam.date)}
            </td>

            <td>
                ${getExamStatus(exam.date)}
            </td>

            <td>
                <div class="action-buttons">

                    <button
                        class="action-btn edit-btn"
                        data-action="edit"
                        data-id="${escapeHTML(exam.id)}"
                        title="Edit exam">

                        <i class="bi bi-pencil"></i>

                    </button>

                    <button
                        class="action-btn delete-btn"
                        data-action="delete"
                        data-id="${escapeHTML(exam.id)}"
                        title="Delete exam">

                        <i class="bi bi-trash"></i>

                    </button>

                </div>
            </td>

        `;

        examTableBody.appendChild(row);

    });

}


// =========================================
// UPDATE STATISTICS
// =========================================

function updateStatistics() {

    const today = getToday();

    const upcoming = exams.filter(exam => {

        return getExamDate(exam.date) >= today;

    });

    const completed = exams.filter(exam => {

        return getExamDate(exam.date) < today;

    });


    totalExams.textContent = exams.length;

    upcomingExams.textContent = upcoming.length;

    completedExams.textContent = completed.length;


    // Find the next upcoming exam
    upcoming.sort((a, b) => {

        return getExamDate(a.date) - getExamDate(b.date);

    });


    if (upcoming.length > 0) {

        nextExamDays.textContent = getDaysRemaining(
            upcoming[0].date
        );

    } else {

        nextExamDays.textContent = "—";

    }

}


// =========================================
// SEARCH AND FILTER
// =========================================

function filterExams() {

    const searchValue = examSearch.value.toLowerCase().trim();

    const difficultyValue = difficultyFilter.value;


    const filteredExams = exams.filter(exam => {

        const matchesSearch =
            exam.subject.toLowerCase().includes(searchValue) ||
            String(exam.notes || "").toLowerCase().includes(searchValue);

        const matchesDifficulty =
            difficultyValue === "all" ||
            exam.difficulty === difficultyValue;

        return matchesSearch && matchesDifficulty;

    });


    displayExams(filteredExams);

}


examSearch.addEventListener("input", filterExams);

difficultyFilter.addEventListener("change", filterExams);


// =========================================
// ADD NEW EXAM
// =========================================


examForm.addEventListener("submit", function(event) {

    event.preventDefault();

    // Get form values
    const id = document.getElementById("examId").value;
    const subject = document.getElementById("subject").value.trim();
    const date = document.getElementById("examDate").value;
    const difficulty = document.getElementById("difficulty").value;
    const color = document.getElementById("examColor").value;
    const notes = document.getElementById("examNotes").value.trim();

    if (!subject || !date || !difficulty) {
        U.toast("Please complete all required fields.", "error");
        return;
    }

    if (subject.length > 60) {
        U.toast("The subject name must be 60 characters or fewer.", "error");
        return;
    }

    if (!U.parseISODate(date)) {
        U.toast("Please enter a valid exam date.", "error");
        return;
    }

    const duplicate = exams.find(existingExam =>
        existingExam.id !== id &&
        existingExam.subject.toLowerCase() === subject.toLowerCase() &&
        existingExam.date === date
    );

    if (duplicate) {
        U.toast(`"${subject}" is already registered on this date.`, "error");
        return;
    }

    // Create exam object
    const exam = {
        id: id || Date.now().toString(),
        subject: subject,
        date: date,
        difficulty: difficulty,
        color: color,
        notes: notes
    };

    // Edit or add exam
    if (id) {
        exams = exams.map(existingExam =>
            existingExam.id === id ? exam : existingExam
        );

        // Keep the planner in sync: renamed subject, and no
        // unfinished session left on or after a new exam date
        saveExams(sessions => sessions
            .filter(session =>
                session.examId !== id ||
                session.completed ||
                session.date < date
            )
            .map(session =>
                session.examId === id
                    ? { ...session, subject: subject }
                    : session
            )
        );
    } else {
        exams.push(exam);
        saveExams();
    }

    // Refresh
    refreshExams();

    // Reset form
    examForm.reset();
    document.getElementById("examId").value = "";
    examModalTitle.textContent = "Add New Exam 📚";

    // Close modal first
    const modal = bootstrap.Modal.getOrCreateInstance(examModal);

    modal.hide();

    U.toast(
        id ? `"${subject}" updated successfully.` : `"${subject}" added. Generate a study plan to start revising!`,
        "success"
    );

    if (!id && U.daysUntil(date) < 0) {
        U.toast("This exam date is in the past, so it is listed as completed.", "info");
    }

});



// =========================================
// RESET MODAL WHEN ADDING AN EXAM
// =========================================

examModal.addEventListener("show.bs.modal", function(event) {

    if (event.relatedTarget &&
        event.relatedTarget.classList.contains("add-exam-btn")) {

        examForm.reset();

        document.getElementById("examId").value = "";

        examModalTitle.textContent = "Add New Exam 📚";

    }

});


// =========================================
// EDIT AND DELETE EXAMS
// =========================================

examTableBody.addEventListener("click", async function(event) {

    const button = event.target.closest("button[data-action]");

    if (!button) return;


    const id = button.dataset.id;

    const action = button.dataset.action;


    const exam = exams.find(exam => exam.id === id);

    if (!exam) return;


    // EDIT EXAM
    if (action === "edit") {

        document.getElementById("examId").value = exam.id;

        document.getElementById("subject").value = exam.subject;

        document.getElementById("examDate").value = exam.date;

        document.getElementById("difficulty").value = exam.difficulty;

        document.getElementById("examColor").value = exam.color;

        document.getElementById("examNotes").value = exam.notes || "";


        examModalTitle.textContent = "Edit Exam ✏️";


        const modal = bootstrap.Modal.getOrCreateInstance(examModal);

        modal.show();

    }


    // DELETE EXAM
    if (action === "delete") {

        const linkedSessions = (examData.revisionSessions || []).filter(session =>
            session.examId === id && !session.completed
        ).length;

        const confirmation = await U.confirmDialog({
            title: `Delete "${exam.subject}"?`,
            message: linkedSessions
                ? `This exam and its ${linkedSessions} unfinished revision session${linkedSessions === 1 ? "" : "s"} will be removed. Completed sessions stay in your progress history.`
                : "This exam will be removed from your list.",
            confirmText: "Delete exam",
            danger: true,
            icon: "bi-trash3"
        });


        if (confirmation) {

            exams = exams.filter(exam => exam.id !== id);

            saveExams(sessions => sessions.filter(session =>
                session.examId !== id || session.completed
            ));

            refreshExams();

            U.toast(`"${exam.subject}" deleted.`, "info");

        }

    }

});


// =========================================
// REFRESH EVERYTHING
// =========================================

function refreshExams() {

    displayExams();

    updateStatistics();

}


// =========================================
// INITIALIZE PAGE
// =========================================

refreshExams();

// Deep link from the dashboard: exams.html?new=1 opens the form
if (new URLSearchParams(window.location.search).get("new") === "1") {

    examForm.reset();
    document.getElementById("examId").value = "";
    examModalTitle.textContent = "Add New Exam 📚";

    bootstrap.Modal.getOrCreateInstance(examModal).show();

}


})();