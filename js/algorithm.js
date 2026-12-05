/* =========================================
   EXAMWISE - REVISION PLANNING ALGORITHM

   How the plan is built (easy to explain):

   1. Only valid exams that are AFTER the start
      date are planned (you cannot revise on or
      after the exam day).
   2. Each exam gets a study target based on its
      difficulty: Easy 4h, Medium 7h, Hard 10h.
   3. Sessions are spread over a revision window
      before the exam (Easy 10 days, Medium 14,
      Hard 21). They get closer together as the
      exam approaches, and the last session is
      always the day before the exam.
   4. The closest exams are placed first. A day
      never receives more minutes than the daily
      limit, and one subject is studied at most
      twice per day.
   5. Times start at the preferred study time,
      with a 15-minute break between sessions,
      and never overlap existing sessions. When
      the plan starts today, only the time that
      is left today is used.
========================================= */

(() => {

    const DAY_IN_MS = 86400000;

    const DIFFICULTY = {
        easy:   { weight: 1, targetMinutes: 240, windowDays: 10 },
        medium: { weight: 2, targetMinutes: 420, windowDays: 14 },
        hard:   { weight: 3, targetMinutes: 600, windowDays: 21 }
    };

    const START_TIMES = {
        morning: 9 * 60,
        afternoon: 14 * 60,
        evening: 18 * 60,
        flexible: 10 * 60
    };

    const BREAK_MINUTES = 15;
    const MAX_SESSIONS_PER_SUBJECT_PER_DAY = 2;
    const EARLIEST_START = 7 * 60;
    const LATEST_END = 23 * 60;


    // ---------- Date helpers ----------

    function toDate(value) {
        if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;

        const date = new Date(value + "T00:00:00");

        return Number.isNaN(date.getTime()) ? null : date;
    }

    function formatDate(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    }

    function addDays(date, amount) {
        const result = new Date(date);
        result.setDate(result.getDate() + amount);
        return result;
    }

    function daysBetween(from, to) {
        return Math.round((to - from) / DAY_IN_MS);
    }

    function timeToMinutes(time) {
        if (typeof time !== "string" || !/^\d{2}:\d{2}$/.test(time)) return null;

        const [hours, minutes] = time.split(":").map(Number);

        return hours * 60 + minutes;
    }

    function minutesToTime(total) {
        return String(Math.floor(total / 60)).padStart(2, "0") + ":" +
            String(total % 60).padStart(2, "0");
    }

    function getDifficulty(exam) {
        return DIFFICULTY[String(exam.difficulty || "").toLowerCase()] || DIFFICULTY.medium;
    }


    // ---------- Priority (closer + harder = higher) ----------

    function calculatePriority(exam, currentDate) {
        const examDate = toDate(exam.date);
        const remainingDays = Math.max(1, daysBetween(currentDate, examDate));

        return (getDifficulty(exam).weight * 10) / remainingDays;
    }


    // ---------- Time slot search ----------
    // busy = array of [start, end] minutes for one day

    function overlaps(busy, start, end) {
        return busy.some(([busyStart, busyEnd]) =>
            start < busyEnd + BREAK_MINUTES && end + BREAK_MINUTES > busyStart
        );
    }

    function findFreeSlot(busy, duration, preferredStart, earliest = EARLIEST_START) {
        const first = Math.max(preferredStart, earliest);

        // First try from the preferred time until the evening...
        for (let start = first; start + duration <= LATEST_END; start += 15) {
            if (!overlaps(busy, start, start + duration)) return start;
        }

        // ...then earlier in the day if the evening is full.
        for (let start = Math.max(EARLIEST_START, earliest); start < first; start += 15) {
            if (start + duration <= LATEST_END && !overlaps(busy, start, start + duration)) {
                return start;
            }
        }

        return null;
    }


    // ---------- Main algorithm ----------

    function createStudyPlan(exams, options) {
        const result = {
            sessions: [],
            plannedExams: [],
            skippedExams: [],
            unscheduledSessions: 0,
            error: null
        };

        const dailyMinutes = Number(options.dailyHours) * 60;
        const sessionDuration = Number(options.sessionDuration);
        const today = toDate(options.today) || toDate(formatDate(new Date()));
        let startDate = toDate(options.startDate);

        if (!Array.isArray(exams) || exams.length === 0) {
            result.error = "NO_EXAMS";
            return result;
        }

        if (!Number.isFinite(dailyMinutes) || dailyMinutes <= 0 ||
            !Number.isFinite(sessionDuration) || sessionDuration < 15 ||
            sessionDuration > dailyMinutes || !startDate) {
            result.error = "INVALID_OPTIONS";
            return result;
        }

        // Never plan in the past
        if (startDate < today) startDate = today;

        // Today: only the time that is still ahead can be used
        // (next quarter hour, at least 15 minutes from now)
        const todayString = formatDate(today);
        const nowMinutes = Number.isFinite(options.nowMinutes)
            ? options.nowMinutes
            : new Date().getHours() * 60 + new Date().getMinutes();
        const earliestToday = Math.ceil((nowMinutes + 15) / 15) * 15;
        const sessionsLeftToday = Math.max(0, Math.floor(
            (LATEST_END - earliestToday + BREAK_MINUTES) / (sessionDuration + BREAK_MINUTES)
        ));
        const todayCapacity = Math.min(dailyMinutes, sessionsLeftToday * sessionDuration);

        function capacityOf(dateString) {
            return dateString === todayString ? todayCapacity : dailyMinutes;
        }

        function earliestOf(dateString) {
            return dateString === todayString ? earliestToday : EARLIEST_START;
        }

        // 1. Keep only valid exams after the start date
        const validExams = [];

        exams.forEach(exam => {
            const examDate = exam && toDate(exam.date);

            if (!exam || !exam.id || !exam.subject || !examDate) return;

            if (examDate <= startDate) {
                result.skippedExams.push(exam.subject);
                return;
            }

            validExams.push(exam);
        });

        if (validExams.length === 0) {
            result.error = "NO_UPCOMING_EXAMS";
            return result;
        }

        // Closest exams first, then the most difficult
        validExams.sort((a, b) =>
            a.date.localeCompare(b.date) ||
            getDifficulty(b).weight - getDifficulty(a).weight
        );

        // 2. Daily capacity, reduced by sessions that already exist
        const usedMinutes = {};
        const busyTimes = {};

        (options.existingSessions || []).forEach(session => {
            const start = timeToMinutes(session.time);
            const duration = Number(session.duration) || 0;

            if (!session.date || start === null) return;

            usedMinutes[session.date] = (usedMinutes[session.date] || 0) + duration;
            (busyTimes[session.date] = busyTimes[session.date] || []).push([start, start + duration]);
        });

        // dateString -> list of exams studied that day
        const assignments = {};

        function canPlace(dateString, exam) {
            const used = usedMinutes[dateString] || 0;
            const sameSubject = (assignments[dateString] || []).filter(item => item.id === exam.id).length;

            return used + sessionDuration <= capacityOf(dateString) &&
                sameSubject < MAX_SESSIONS_PER_SUBJECT_PER_DAY;
        }

        function place(dateString, exam) {
            usedMinutes[dateString] = (usedMinutes[dateString] || 0) + sessionDuration;
            (assignments[dateString] = assignments[dateString] || []).push(exam);
        }

        // 3. Spread each exam's sessions across its window
        validExams.forEach(exam => {
            const difficulty = getDifficulty(exam);
            const examDate = toDate(exam.date);

            const windowStart = new Date(Math.max(
                startDate.getTime(),
                addDays(examDate, -difficulty.windowDays).getTime()
            ));

            const availableDays = [];
            for (let day = new Date(windowStart); day < examDate; day = addDays(day, 1)) {
                availableDays.push(formatDate(day));
            }

            const needed = Math.max(2, Math.ceil(difficulty.targetMinutes / sessionDuration));
            const total = Math.min(needed, availableDays.length * MAX_SESSIONS_PER_SUBJECT_PER_DAY);
            const lastIndex = availableDays.length - 1;
            let placed = 0;

            for (let k = 0; k < total; k++) {
                // Positions get denser near the exam (power curve)
                const t = (k + 1) / total;
                const ideal = Math.round(lastIndex * Math.pow(t, 0.75));

                // Search the ideal day first, then the closest days around it
                let chosen = null;

                for (let distance = 0; distance <= lastIndex && chosen === null; distance++) {
                    const candidates = distance === 0
                        ? [ideal]
                        : [ideal - distance, ideal + distance];

                    for (const index of candidates) {
                        if (index >= 0 && index <= lastIndex && canPlace(availableDays[index], exam)) {
                            chosen = availableDays[index];
                            break;
                        }
                    }
                }

                if (chosen) {
                    place(chosen, exam);
                    placed++;
                }
            }

            result.unscheduledSessions += needed - placed;
            result.plannedExams.push({
                examId: exam.id,
                subject: exam.subject,
                sessions: placed,
                minutes: placed * sessionDuration
            });
        });

        // 4. Give each day's sessions a start time
        const preferredStart = START_TIMES[options.preferredStudyTime] || START_TIMES.afternoon;
        const idBase = "session-" + Date.now().toString(36);
        let counter = 0;

        Object.keys(assignments).sort().forEach(dateString => {
            const dayExams = assignments[dateString];
            const busy = (busyTimes[dateString] || []).slice();

            // Alternate subjects so the same one is not studied twice in a row
            const ordered = [];
            const queue = dayExams.slice().sort((a, b) =>
                calculatePriority(b, toDate(dateString)) - calculatePriority(a, toDate(dateString))
            );

            while (queue.length) {
                const lastId = ordered.length ? ordered[ordered.length - 1].id : null;
                const index = queue.findIndex(exam => exam.id !== lastId);
                ordered.push(queue.splice(index === -1 ? 0 : index, 1)[0]);
            }

            ordered.forEach(exam => {
                const start = findFreeSlot(busy, sessionDuration, preferredStart, earliestOf(dateString));

                if (start === null) {
                    result.unscheduledSessions++;
                    return;
                }

                busy.push([start, start + sessionDuration]);

                result.sessions.push({
                    id: `${idBase}-${counter++}`,
                    examId: exam.id,
                    subject: exam.subject,
                    date: dateString,
                    time: minutesToTime(start),
                    duration: sessionDuration,
                    completed: false,
                    source: "generated"
                });
            });
        });

        result.sessions.sort((a, b) =>
            a.date.localeCompare(b.date) || a.time.localeCompare(b.time)
        );

        // Final number of sessions per exam (after time slots were assigned)
        result.plannedExams.forEach(item => {
            item.sessions = result.sessions.filter(session => session.examId === item.examId).length;
            item.minutes = item.sessions * sessionDuration;
        });

        return result;
    }

    // Backwards-compatible API: returns only the session list
    function generatePlan(exams, options) {
        return createStudyPlan(exams, options).sessions;
    }

    window.ExamWiseAlgorithm = {
        createStudyPlan,
        generatePlan,
        calculatePriority
    };

})();
