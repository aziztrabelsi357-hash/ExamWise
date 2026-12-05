
/* =========================================
   EXAMWISE - STORAGE SYSTEM
   LocalStorage Management

   Keys used by the application:
   - examwise_users           -> array of registered users
   - examwise_current_user    -> email of the logged-in user
   - examwise_data_<email>    -> one data object per user
========================================= */

const ExamWiseStorage = {

    // Storage keys
    KEYS: {
        USERS: "examwise_users",
        CURRENT_USER: "examwise_current_user",
        DATA_PREFIX: "examwise_data_"
    },


    // =====================================
    // SAFE JSON READ
    // Returns the fallback if the key is
    // missing or contains corrupted JSON.
    // =====================================

    readJSON(key, fallback) {
        try {
            const raw = localStorage.getItem(key);

            if (raw === null) return fallback;

            const value = JSON.parse(raw);

            return value === null || value === undefined ? fallback : value;

        } catch (error) {
            console.error(`Corrupted data found in "${key}":`, error);
            return fallback;
        }
    },


    // =====================================
    // SAFE JSON WRITE
    // =====================================

    writeJSON(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (error) {
            console.error(`Unable to save "${key}":`, error);
            return false;
        }
    },


    // =====================================
    // GET USERS
    // =====================================

    getUsers() {
        const users = this.readJSON(this.KEYS.USERS, []);

        return Array.isArray(users) ? users : [];
    },


    // =====================================
    // SAVE USERS
    // =====================================

    saveUsers(users) {
        return this.writeJSON(this.KEYS.USERS, users);
    },


    // =====================================
    // GET CURRENT USER
    // =====================================

    getCurrentUser() {
        const email = localStorage.getItem(
            this.KEYS.CURRENT_USER
        );

        if (!email) return null;

        return this.getUsers().find(
            user => user && user.email === email
        ) || null;
    },


    // =====================================
    // SET CURRENT USER
    // =====================================

    setCurrentUser(email) {
        localStorage.setItem(
            this.KEYS.CURRENT_USER,
            email.toLowerCase()
        );
    },


    // =====================================
    // UPDATE A USER ACCOUNT (name / email)
    // If the email changes, the user's data
    // is moved to the new storage key so that
    // nothing is lost.
    // =====================================

    updateUserAccount(currentEmail, changes) {
        const users = this.getUsers();
        const oldEmail = String(currentEmail || "").toLowerCase();
        const index = users.findIndex(user => user.email === oldEmail);

        if (index === -1) {
            return { success: false, message: "Account not found." };
        }

        const newEmail = String(changes.email || oldEmail).trim().toLowerCase();
        const newName = String(changes.name || users[index].name).trim();

        if (newEmail !== oldEmail &&
            users.some(user => user.email === newEmail)) {
            return { success: false, message: "This email is already used by another account." };
        }

        if (newEmail !== oldEmail) {
            const data = this.getUserData(oldEmail);

            if (!this.saveUserData(newEmail, data)) {
                return { success: false, message: "Unable to move your data. Please try again." };
            }

            localStorage.removeItem(this.getUserStorageKey(oldEmail));
        }

        users[index] = { ...users[index], name: newName, email: newEmail };
        this.saveUsers(users);

        if (localStorage.getItem(this.KEYS.CURRENT_USER) === oldEmail) {
            this.setCurrentUser(newEmail);
        }

        return { success: true, user: users[index] };
    },


    // =====================================
    // LOGOUT
    // =====================================

    logout() {
        localStorage.removeItem(this.KEYS.CURRENT_USER);
    },


    // =====================================
    // GET USER STORAGE KEY
    // =====================================

    getUserStorageKey(email) {
        return this.KEYS.DATA_PREFIX +
            encodeURIComponent(email.toLowerCase());
    },


    // =====================================
    // DEFAULT USER DATA
    // =====================================

    getDefaultData() {
        return {
            exams: [],

            revisionSessions: [],

            quizHistory: [],

            studySessions: [],

            settings: {
                dailyStudyHours: 3,
                preferredStudyTime: "afternoon",

                focusDuration: 25,
                shortBreakDuration: 5,
                longBreakDuration: 15,

                theme: "light",

                notifications: {
                    exams: true,
                    revisions: true,
                    goals: true
                }
            }
        };
    },


    // =====================================
    // NORMALIZE USER DATA
    // Fills in any missing field with its
    // default value so that older or damaged
    // records never break a page.
    // =====================================

    normalizeData(data) {
        const defaults = this.getDefaultData();
        const source = data && typeof data === "object" ? data : {};
        const savedSettings = source.settings && typeof source.settings === "object"
            ? source.settings
            : {};

        return {
            ...defaults,
            ...source,

            exams: Array.isArray(source.exams) ? source.exams : [],
            revisionSessions: Array.isArray(source.revisionSessions) ? source.revisionSessions : [],
            quizHistory: Array.isArray(source.quizHistory) ? source.quizHistory : [],
            studySessions: Array.isArray(source.studySessions) ? source.studySessions : [],

            settings: {
                ...defaults.settings,
                ...savedSettings,
                notifications: {
                    ...defaults.settings.notifications,
                    ...(savedSettings.notifications || {})
                }
            }
        };
    },


    // =====================================
    // GET USER DATA
    // =====================================

    getUserData(email) {
        if (!email) return null;

        const key = this.getUserStorageKey(email);

        return this.normalizeData(this.readJSON(key, null));
    },


    // =====================================
    // SAVE USER DATA
    // =====================================

    saveUserData(email, data) {
        if (!email || !data) return false;

        const key = this.getUserStorageKey(email);

        return this.writeJSON(key, data);
    },


    // =====================================
    // GET CURRENT USER DATA
    // =====================================

    getCurrentUserData() {
        const user = this.getCurrentUser();

        if (!user) return null;

        return this.getUserData(user.email);
    },


    // =====================================
    // UPDATE CURRENT USER DATA
    // Always reads fresh data before
    // applying the change.
    // =====================================

    updateCurrentUserData(callback) {
        const user = this.getCurrentUser();

        if (!user) return false;

        const data = this.getUserData(user.email);

        const updatedData = callback(data);

        if (updatedData) {
            return this.saveUserData(
                user.email,
                updatedData
            );
        }

        return false;
    },


    // =====================================
    // RESET CURRENT USER DATA
    // Only touches the logged-in user's key.
    // keepSettings = true keeps preferences.
    // =====================================

    resetCurrentUserData(keepSettings = false) {
        const user = this.getCurrentUser();

        if (!user) return false;

        const freshData = this.getDefaultData();

        if (keepSettings) {
            freshData.settings = this.getUserData(user.email).settings;
        }

        return this.saveUserData(
            user.email,
            freshData
        );
    }

};


// Make storage available to all JavaScript files
window.ExamWiseStorage = ExamWiseStorage;
