
const express = require("express");
const session = require("express-session");
const bcrypt = require("bcryptjs");
const path = require("path");
const fs = require("fs");

require("dotenv").config({
    path: path.join(__dirname, ".env")
});

const app = express();
const PORT = process.env.PORT || 3000;

// =====================================
// 1. ENVIRONMENT VARIABLES
// =====================================

const DEMO_EMAIL = process.env.DEMO_EMAIL;
const DEMO_PASSWORD = process.env.DEMO_PASSWORD;
const SESSION_SECRET = process.env.SESSION_SECRET;

if (!DEMO_EMAIL || !DEMO_PASSWORD || !SESSION_SECRET) {
    throw new Error("Please check backend/.env file.");
}

// =====================================
// 2. DATA FILE SETUP
// =====================================

const DATA_DIR = path.join(__dirname, "data");
const DATA_FILE = path.join(DATA_DIR, "school-data.json");

const defaultData = {
    students: [],
    teachers: [],
    attendance: [],
    fees: [],
    exams: [],
    timetable: [],
    notices: [],
    approvals: []
};

function initializeDatabase() {
    if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
    }

    if (!fs.existsSync(DATA_FILE)) {
        fs.writeFileSync(
            DATA_FILE,
            JSON.stringify(defaultData, null, 2)
        );
    }
}

function readDatabase() {
    try {
        const content = fs.readFileSync(DATA_FILE, "utf8");
        return JSON.parse(content);
    } catch (error) {
        console.error("Database read error:", error);
        throw new Error("Unable to read school data.");
    }
}

function writeDatabase(data) {
    try {
        fs.writeFileSync(
            DATA_FILE,
            JSON.stringify(data, null, 2)
        );
    } catch (error) {
        console.error("Database write error:", error);
        throw new Error("Unable to save school data.");
    }
}

initializeDatabase();

// =====================================
// 3. MIDDLEWARE
// =====================================

app.use(express.json({ limit: "1mb" }));

app.use(express.static(
    path.join(__dirname, "../frunted")
));

app.use(session({
    name: "school.sid",
    secret: SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        sameSite: "lax",
        secure: false,
        maxAge: 30 * 60 * 1000
    }
}));

// =====================================
// 4. LOGIN SECURITY
// =====================================

function requireLogin(req, res, next) {
    if (!req.session.user) {
        return res.status(401).json({
            success: false,
            message: "Please login first."
        });
    }

    next();
}

// =====================================
// 5. LOGIN API
// =====================================

let passwordHash;

app.post("/api/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required."
            });
        }

        const emailCorrect =
            email.trim().toLowerCase() ===
            DEMO_EMAIL.trim().toLowerCase();

        const passwordCorrect = await bcrypt.compare(
            password,
            passwordHash
        );

        if (!emailCorrect || !passwordCorrect) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        req.session.regenerate((error) => {
            if (error) {
                return res.status(500).json({
                    success: false,
                    message: "Could not create login session."
                });
            }

            req.session.user = {
                email: DEMO_EMAIL,
                role: "principal"
            };

            return res.json({
                success: true,
                message: "Login successful."
            });
        });

    } catch (error) {
        console.error("Login error:", error);

        res.status(500).json({
            success: false,
            message: "Login failed."
        });
    }
});

// =====================================
// 6. CHECK LOGIN API
// =====================================

app.get("/api/me", (req, res) => {
    if (!req.session.user) {
        return res.json({
            loggedIn: false
        });
    }

    res.json({
        loggedIn: true,
        email: req.session.user.email,
        role: req.session.user.role
    });
});

// =====================================
// 7. LOGOUT API
// =====================================

app.post("/api/logout", (req, res) => {
    req.session.destroy((error) => {
        if (error) {
            return res.status(500).json({
                success: false,
                message: "Logout failed."
            });
        }

        res.clearCookie("school.sid");

        res.json({
            success: true,
            message: "Logout successful."
        });
    });
});

// =====================================
// 8. ALLOWED DATA COLLECTIONS
// =====================================

const allowedCollections = [
    "students",
    "teachers",
    "attendance",
    "fees",
    "exams",
    "timetable",
    "notices",
    "approvals"
];

function validCollection(collection) {
    return allowedCollections.includes(collection);
}

// =====================================
// 9. GET ALL RECORDS
// =====================================

app.get("/api/data/:collection", requireLogin, (req, res) => {
    const collection = req.params.collection;

    if (!validCollection(collection)) {
        return res.status(404).json({
            success: false,
            message: "Collection not found."
        });
    }

    const data = readDatabase();

    res.json({
        success: true,
        records: data[collection]
    });
});

// =====================================
// 10. ADD NEW RECORD
// =====================================

app.post("/api/data/:collection", requireLogin, (req, res) => {
    const collection = req.params.collection;

    if (!validCollection(collection)) {
        return res.status(404).json({
            success: false,
            message: "Collection not found."
        });
    }

    if (
        !req.body ||
        typeof req.body !== "object" ||
        Array.isArray(req.body)
    ) {
        return res.status(400).json({
            success: false,
            message: "Invalid record."
        });
    }

    const data = readDatabase();

    const record = {
        ...req.body,
        id: Date.now() + Math.floor(Math.random() * 1000)
    };

    delete record._id;

    data[collection].push(record);
    writeDatabase(data);

    res.status(201).json({
        success: true,
        message: "Record added successfully.",
        record
    });
});

// =====================================
// 11. UPDATE RECORD
// =====================================

app.put("/api/data/:collection/:id", requireLogin, (req, res) => {
    const { collection, id } = req.params;

    if (!validCollection(collection)) {
        return res.status(404).json({
            success: false,
            message: "Collection not found."
        });
    }

    if (
        !req.body ||
        typeof req.body !== "object" ||
        Array.isArray(req.body)
    ) {
        return res.status(400).json({
            success: false,
            message: "Invalid update data."
        });
    }

    const data = readDatabase();

    const index = data[collection].findIndex(
        item => String(item.id) === String(id)
    );

    if (index === -1) {
        return res.status(404).json({
            success: false,
            message: "Record not found."
        });
    }

    const updatedRecord = {
        ...data[collection][index],
        ...req.body,
        id: data[collection][index].id
    };

    data[collection][index] = updatedRecord;

    writeDatabase(data);

    res.json({
        success: true,
        message: "Record updated successfully.",
        record: updatedRecord
    });
});

// =====================================
// 12. DELETE RECORD
// =====================================

app.delete("/api/data/:collection/:id", requireLogin, (req, res) => {
    const { collection, id } = req.params;

    if (!validCollection(collection)) {
        return res.status(404).json({
            success: false,
            message: "Collection not found."
        });
    }

    const data = readDatabase();

    const oldLength = data[collection].length;

    data[collection] = data[collection].filter(
        item => String(item.id) !== String(id)
    );

    if (data[collection].length === oldLength) {
        return res.status(404).json({
            success: false,
            message: "Record not found."
        });
    }

    writeDatabase(data);

    res.json({
        success: true,
        message: "Record deleted successfully."
    });
});

// =====================================
// 13. DASHBOARD STATISTICS
// =====================================

app.get("/api/dashboard", requireLogin, (req, res) => {
    const data = readDatabase();

    const present = data.attendance.filter(
        item => item.status === "Present"
    ).length;

    const attendanceTotal = data.attendance.length;

    const attendancePercentage = attendanceTotal
        ? Math.round((present / attendanceTotal) * 100)
        : 0;

    const pendingFees = data.fees
        .filter(item => item.status === "Pending")
        .reduce((total, item) => {
            return total + Number(item.amount || 0);
        }, 0);

    const pendingApprovals = data.approvals.filter(
        item => item.status === "Pending"
    ).length;

    res.json({
        success: true,
        statistics: {
            students: data.students.length,
            teachers: data.teachers.length,
            attendancePercentage,
            pendingFees,
            pendingApprovals,
            notices: data.notices.length
        }
    });
});

// =====================================
// 14. AI ASSISTANT DEMO API
// =====================================

app.post("/api/ai/ask", requireLogin, (req, res) => {
    const question = req.body.question;

    if (typeof question !== "string" || !question.trim()) {
        return res.status(400).json({
            success: false,
            message: "Please enter a question."
        });
    }

    const data = readDatabase();
    const q = question.toLowerCase();

    let answer = "I can help with school information about students, teachers, attendance, fees, notices and approvals.";

    if (q.includes("student")) {
        answer = `There are ${data.students.length} student records.`;
    } else if (q.includes("teacher") || q.includes("staff")) {
        answer = `There are ${data.teachers.length} teacher records.`;
    } else if (q.includes("attendance")) {
        const present = data.attendance.filter(
            item => item.status === "Present"
        ).length;

        answer = `${present} out of ${data.attendance.length} attendance records are marked Present.`;
    } else if (q.includes("fee")) {
        const pending = data.fees
            .filter(item => item.status === "Pending")
            .reduce((sum, item) => sum + Number(item.amount || 0), 0);

        answer = `Pending fees in the records: ₹${pending.toLocaleString("en-IN")}.`;
    } else if (q.includes("notice")) {
        answer = `There are ${data.notices.length} notice records.`;
    } else if (q.includes("approval")) {
        const pending = data.approvals.filter(
            item => item.status === "Pending"
        ).length;

        answer = `${pending} approval requests are pending.`;
    }

    res.json({
        success: true,
        answer,
        demo: true
    });
});

// =====================================
// 15. HEALTH CHECK
// =====================================

app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "Gyan Sthali Academy backend is running."
    });
});

// =====================================
// 16. ERROR HANDLER
// =====================================

app.use((error, req, res, next) => {
    console.error(error);

    res.status(500).json({
        success: false,
        message: "Something went wrong on the server."
    });
});

// =====================================
// 17. START SERVER
// =====================================

async function startServer() {
    passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

    app.listen(PORT, () => {
        console.log("--------------------------------");
        console.log("GYAN STHALI ACADEMY");
        console.log("BACKEND STARTED SUCCESSFULLY!");
        console.log(`Website: http://localhost:${PORT}`);
        console.log("--------------------------------");
    });
}

startServer().catch(error => {
    console.error("Server startup failed:", error);
    process.exit(1);
});
