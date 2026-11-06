// ==========================================
// GYAN STHALI ACADEMY - PRINCIPAL PORTAL
// ==========================================

const API_URL = "";

// DOM ELEMENTS
const loginPage = document.getElementById("loginPage");
const app = document.getElementById("app");
const loginForm = document.getElementById("loginForm");
const loginError = document.getElementById("loginError");
const logoutButton = document.getElementById("logoutButton");
const sidebar = document.getElementById("sidebar");
const menuButton = document.getElementById("menuButton");
const closeSidebar = document.getElementById("closeSidebar");

let currentPage = "dashboard";
let currentModalPage = "";


// ==========================================
// SAMPLE DATA
// ==========================================

const defaultData = {
    students: [
        { id: 1, name: "Aarav Sharma", className: "10", section: "A", roll: "101", parent: "Raj Sharma", phone: "9876543210" },
        { id: 2, name: "Ananya Verma", className: "9", section: "B", roll: "205", parent: "Amit Verma", phone: "9876543211" },
        { id: 3, name: "Rohan Singh", className: "8", section: "A", roll: "301", parent: "Vijay Singh", phone: "9876543212" }
    ],

    teachers: [
        { id: 1, name: "Priya Mishra", subject: "Mathematics", department: "Science", phone: "9876543220", status: "Active" },
        { id: 2, name: "Amit Kumar", subject: "English", department: "Languages", phone: "9876543221", status: "Active" },
        { id: 3, name: "Neha Gupta", subject: "Science", department: "Science", phone: "9876543222", status: "Active" }
    ],

    attendance: [
        { id: 1, name: "Aarav Sharma", className: "10-A", date: new Date().toLocaleDateString("en-IN"), status: "Present" },
        { id: 2, name: "Ananya Verma", className: "9-B", date: new Date().toLocaleDateString("en-IN"), status: "Absent" },
        { id: 3, name: "Rohan Singh", className: "8-A", date: new Date().toLocaleDateString("en-IN"), status: "Present" }
    ],

    fees: [
        { id: 1, student: "Aarav Sharma", className: "10-A", amount: "12000", status: "Paid" },
        { id: 2, student: "Ananya Verma", className: "9-B", amount: "10000", status: "Pending" },
        { id: 3, student: "Rohan Singh", className: "8-A", amount: "9000", status: "Paid" }
    ],

    exams: [
        { id: 1, name: "Half Yearly Examination", className: "10", date: "2026-11-20", subject: "All Subjects", status: "Scheduled" },
        { id: 2, name: "Unit Test", className: "9", date: "2026-11-25", subject: "Mathematics", status: "Scheduled" }
    ],

    timetable: [
        { id: 1, className: "10-A", day: "Monday", time: "09:00 AM", subject: "Mathematics", teacher: "Priya Mishra" },
        { id: 2, className: "10-A", day: "Monday", time: "10:00 AM", subject: "English", teacher: "Amit Kumar" },
        { id: 3, className: "9-B", day: "Tuesday", time: "09:00 AM", subject: "Science", teacher: "Neha Gupta" }
    ],

    notices: [
        { id: 1, title: "Parent-Teacher Meeting", audience: "All Parents", date: new Date().toLocaleDateString("en-IN"), status: "Published" },
        { id: 2, title: "Annual Sports Day", audience: "All Students", date: new Date().toLocaleDateString("en-IN"), status: "Published" }
    ],

    approvals: [
        { id: 1, request: "Leave Request", person: "Priya Mishra", date: "2026-11-06", status: "Pending" },
        { id: 2, request: "Purchase Request", person: "Amit Kumar", date: "2026-11-06", status: "Pending" }
    ]
};


// ==========================================
// LOCAL STORAGE
// ==========================================

function loadData() {
    const saved = localStorage.getItem("gyanSthaliData");

    if (saved) {
        try {
            return JSON.parse(saved);
        } catch (error) {
            console.error("Could not read saved data:", error);
        }
    }

    localStorage.setItem("gyanSthaliData", JSON.stringify(defaultData));
    return JSON.parse(JSON.stringify(defaultData));
}

let schoolData = loadData();

function saveData() {
    localStorage.setItem("gyanSthaliData", JSON.stringify(schoolData));
}


// Prevent user-entered text from being treated as HTML.
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}


// ==========================================
// LOGIN
// ==========================================

async function checkLogin() {
    try {
        const response = await fetch(`${API_URL}/api/me`);
        const result = await response.json();

        if (result.loggedIn) {
            showApp();
        } else {
            showLogin();
        }
    } catch (error) {
        console.error("Backend connection error:", error);
        showLogin();
        loginError.textContent = "Backend connection nahi ho pa raha. Server check karo.";
    }
}

function showLogin() {
    loginPage.classList.remove("hidden");
    app.classList.add("hidden");
}

function showApp() {
    loginPage.classList.add("hidden");
    app.classList.remove("hidden");

    updateDate();
    updateDashboard();
    openPage("dashboard");
}

loginForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    loginError.textContent = "";

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    const button = loginForm.querySelector("button");
    button.disabled = true;
    button.textContent = "Signing in...";

    try {
        const response = await fetch(`${API_URL}/api/login`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ email, password })
        });

        const result = await response.json();

        if (response.ok && result.success) {
            loginForm.reset();
            showApp();
            showToast("Login successful!");
        } else {
            loginError.textContent = result.message || "Invalid email or password.";
        }
    } catch (error) {
        loginError.textContent = "Backend se connection nahi ho pa raha.";
    } finally {
        button.disabled = false;
        button.innerHTML = 'Sign In <span>→</span>';
    }
});

logoutButton.addEventListener("click", async function() {
    try {
        const response = await fetch(`${API_URL}/api/logout`, {
            method: "POST"
        });

        if (!response.ok) {
            showToast("Logout nahi ho paya. Dobara try karo.");
            return;
        }

        showLogin();
        showToast("Logged out successfully.");
    } catch (error) {
        showToast("Backend connection error.");
    }
});


// ==========================================
// DATE AND TOAST
// ==========================================

function updateDate() {
    document.getElementById("todayDate").textContent =
        new Date().toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
}

let toastTimer;

function showToast(message) {
    const toast = document.getElementById("toast");

    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 2500);
}


// ==========================================
// SIDEBAR NAVIGATION
// ==========================================

document.querySelectorAll(".nav-link").forEach(button => {
    button.addEventListener("click", () => {
        openPage(button.dataset.page);
        sidebar.classList.remove("open");
    });
});

document.querySelectorAll("[data-goto]").forEach(button => {
    button.addEventListener("click", () => {
        openPage(button.dataset.goto);
    });
});

menuButton.addEventListener("click", () => {
    sidebar.classList.add("open");
});

closeSidebar.addEventListener("click", () => {
    sidebar.classList.remove("open");
});


const pageNames = {
    dashboard: "Dashboard",
    students: "Students",
    teachers: "Teachers & Staff",
    attendance: "Attendance",
    fees: "Fees & Finance",
    exams: "Exams & Results",
    timetable: "Timetable",
    notices: "Notices",
    approvals: "Approvals",
    ai: "AI Assistant",
    reports: "Reports & Analytics",
    settings: "Settings"
};

function openPage(page) {
    currentPage = page;

    document.querySelectorAll(".page-section").forEach(section => {
        section.classList.remove("active");
    });

    document.querySelectorAll(".nav-link").forEach(button => {
        button.classList.toggle("active", button.dataset.page === page);
    });

    document.getElementById("pageTitle").textContent =
        pageNames[page] || "Dashboard";

    if (page === "dashboard") {
        document.getElementById("page-dashboard").classList.add("active");
        updateDashboard();
    } else if (page === "ai") {
        document.getElementById("page-ai").classList.add("active");
    } else if (page === "reports") {
        document.getElementById("page-reports").classList.add("active");
        updateReports();
    } else if (page === "settings") {
        document.getElementById("page-settings").classList.add("active");
    } else {
        document.getElementById("page-management").classList.add("active");
        renderManagementPage(page);
    }
}


// ==========================================
// DASHBOARD
// ==========================================

function updateDashboard() {
    document.getElementById("studentCount").textContent =
        schoolData.students.length;

    document.getElementById("teacherCount").textContent =
        schoolData.teachers.length;

    document.getElementById("overviewStudents").textContent =
        schoolData.students.length;

    document.getElementById("overviewTeachers").textContent =
        schoolData.teachers.length;

    document.getElementById("overviewNotices").textContent =
        schoolData.notices.length;

    const pendingApprovals = schoolData.approvals.filter(
        item => item.status === "Pending"
    ).length;

    document.getElementById("overviewApprovals").textContent =
        pendingApprovals;

    const present = schoolData.attendance.filter(
        item => item.status === "Present"
    ).length;

    const attendanceTotal = schoolData.attendance.length;

    const percentage = attendanceTotal
        ? Math.round((present / attendanceTotal) * 100)
        : 0;

    document.getElementById("attendanceRate").textContent =
        percentage + "%";

    const pendingAmount = schoolData.fees
        .filter(item => item.status === "Pending")
        .reduce((sum, item) => sum + Number(item.amount || 0), 0);

    document.getElementById("pendingFees").textContent =
        "₹" + pendingAmount.toLocaleString("en-IN");

    renderRecentNotices();
}

function renderRecentNotices() {
    const container = document.getElementById("recentNotices");

    if (!schoolData.notices.length) {
        container.innerHTML = '<p class="muted">No notices available.</p>';
        return;
    }

    container.innerHTML = schoolData.notices.slice(-4).reverse().map(notice => `
        <div class="recent-item">
            <div class="recent-bullet">▧</div>
            <div>
                <strong>${escapeHTML(notice.title)}</strong>
                <small>${escapeHTML(notice.date)} · ${escapeHTML(notice.audience)}</small>
            </div>
        </div>
    `).join("");
}


// ==========================================
// REPORTS
// ==========================================

function updateReports() {
    document.getElementById("reportStudents").textContent =
        schoolData.students.length;

    document.getElementById("reportTeachers").textContent =
        schoolData.teachers.length;

    document.getElementById("reportNotices").textContent =
        schoolData.notices.length;

    document.getElementById("reportApprovals").textContent =
        schoolData.approvals.filter(item => item.status === "Pending").length;
}


// ==========================================
// MANAGEMENT PAGE CONFIGURATION
// ==========================================

const pageConfig = {
    students: {
        title: "Student Management",
        description: "Manage student profiles and academic records.",
        columns: ["name", "className", "section", "roll", "parent", "phone"],
        labels: ["Student Name", "Class", "Section", "Roll Number", "Parent Name", "Phone"],
        fields: [
            ["name", "Student Name", "text"],
            ["className", "Class", "text"],
            ["section", "Section", "text"],
            ["roll", "Roll Number", "text"],
            ["parent", "Parent Name", "text"],
            ["phone", "Phone Number", "tel"]
        ]
    },

    teachers: {
        title: "Teacher & Staff Management",
        description: "Manage teachers, departments and staff information.",
        columns: ["name", "subject", "department", "phone", "status"],
        labels: ["Name", "Subject", "Department", "Phone", "Status"],
        fields: [
            ["name", "Teacher Name", "text"],
            ["subject", "Subject", "text"],
            ["department", "Department", "text"],
            ["phone", "Phone Number", "tel"],
            ["status", "Status", "select", ["Active", "On Leave"]]
        ]
    },

    attendance: {
        title: "Attendance Management",
        description: "View and record student attendance.",
        columns: ["name", "className", "date", "status"],
        labels: ["Student Name", "Class", "Date", "Status"],
        fields: [
            ["name", "Student Name", "text"],
            ["className", "Class & Section", "text"],
            ["date", "Date", "date"],
            ["status", "Attendance Status", "select", ["Present", "Absent", "Late"]]
        ]
    },

    fees: {
        title: "Fees & Finance",
        description: "Track fee records and pending payments.",
        columns: ["student", "className", "amount", "status"],
        labels: ["Student", "Class", "Amount (₹)", "Status"],
        fields: [
            ["student", "Student Name", "text"],
            ["className", "Class & Section", "text"],
            ["amount", "Amount (₹)", "number"],
            ["status", "Payment Status", "select", ["Paid", "Pending"]]
        ]
    },

    exams: {
        title: "Exams & Results",
        description: "Manage examinations and schedules.",
        columns: ["name", "className", "date", "subject", "status"],
        labels: ["Exam Name", "Class", "Date", "Subject", "Status"],
        fields: [
            ["name", "Exam Name", "text"],
            ["className", "Class", "text"],
            ["date", "Exam Date", "date"],
            ["subject", "Subject", "text"],
            ["status", "Status", "select", ["Scheduled", "Completed"]]
        ]
    },

    timetable: {
        title: "Timetable Management",
        description: "Manage class schedules and teacher assignments.",
        columns: ["className", "day", "time", "subject", "teacher"],
        labels: ["Class", "Day", "Time", "Subject", "Teacher"],
        fields: [
            ["className", "Class & Section", "text"],
            ["day", "Day", "select", ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]],
            ["time", "Time", "text"],
            ["subject", "Subject", "text"],
            ["teacher", "Teacher Name", "text"]
        ]
    },

    notices: {
        title: "Communication Center",
        description: "Create announcements for students, parents and teachers.",
        columns: ["title", "audience", "date", "status"],
        labels: ["Notice Title", "Audience", "Date", "Status"],
        fields: [
            ["title", "Notice Title", "text"],
            ["audience", "Audience", "select", ["All Parents", "All Students", "All Teachers", "Everyone"]],
            ["date", "Date", "date"],
            ["status", "Status", "select", ["Published", "Draft"]]
        ]
    },

    approvals: {
        title: "Approval Center",
        description: "Review and manage pending school requests.",
        columns: ["request", "person", "date", "status"],
        labels: ["Request", "Requested By", "Date", "Status"],
        fields: [
            ["request", "Request Type", "text"],
            ["person", "Requested By", "text"],
            ["date", "Date", "date"],
            ["status", "Status", "select", ["Pending", "Approved", "Rejected"]]
        ]
    }
};


// ==========================================
// RENDER MANAGEMENT TABLE
// ==========================================

function renderManagementPage(page) {
    const config = pageConfig[page];

    if (!config) return;

    document.getElementById("sectionEyebrow").textContent =
        "SCHOOL MANAGEMENT";

    document.getElementById("sectionHeading").textContent =
        config.title;

    document.getElementById("sectionDescription").textContent =
        config.description;

    document.getElementById("tableTitle").textContent =
        "All " + config.title;

    document.getElementById("addRecordButton").textContent =
        "+ Add New";

    document.getElementById("tableHead").innerHTML = `
        <tr>
            ${config.labels.map(label => `<th>${escapeHTML(label)}</th>`).join("")}
            <th>Action</th>
        </tr>
    `;

    renderTable(page);
}

function renderTable(page) {
    const config = pageConfig[page];
    const records = schoolData[page];

    const search = document.getElementById("searchInput")
        .value.toLowerCase();

    const filtered = records.filter(record => {
        return Object.values(record).some(value =>
            String(value).toLowerCase().includes(search)
        );
    });

    document.getElementById("recordCount").textContent =
        filtered.length + " records";

    document.getElementById("emptyState").classList.toggle(
        "hidden",
        filtered.length > 0
    );

    document.getElementById("tableBody").innerHTML =
        filtered.map(record => `
            <tr>
                ${config.columns.map(column => {
                    const value = escapeHTML(record[column]);

                    if (column === "status") {
                        const className =
                            record[column] === "Pending" ? "pending" :
                            record[column] === "Rejected" ? "rejected" : "";

                        return `<td><span class="status ${className}">${value}</span></td>`;
                    }

                    return `<td>${value}</td>`;
                }).join("")}
                <td>
                    ${page === "approvals" && record.status === "Pending"
                        ? `<button class="row-action" data-approve="${record.id}">Review</button>`
                        : `<button class="row-action" data-delete="${record.id}">Delete</button>`
                    }
                </td>
            </tr>
        `).join("");

    document.querySelectorAll("[data-delete]").forEach(button => {
        button.addEventListener("click", () => {
            deleteRecord(page, Number(button.dataset.delete));
        });
    });

    document.querySelectorAll("[data-approve]").forEach(button => {
        button.addEventListener("click", () => {
            reviewApproval(Number(button.dataset.approve));
        });
    });
}

document.getElementById("searchInput").addEventListener("input", () => {
    if (pageConfig[currentPage]) {
        renderTable(currentPage);
    }
});


// ==========================================
// ADD RECORD MODAL
// ==========================================

document.getElementById("addRecordButton").addEventListener("click", () => {
    openRecordModal(currentPage);
});

function openRecordModal(page) {
    const config = pageConfig[page];

    if (!config) return;

    currentModalPage = page;

    document.getElementById("modalTitle").textContent =
        "Add New Record";

    document.getElementById("modalError").textContent = "";

    const fieldsContainer = document.getElementById("modalFields");

    fieldsContainer.innerHTML = config.fields.map(field => {
        const [name, label, type, options] = field;

        if (type === "select") {
            return `
                <label for="field-${name}">${escapeHTML(label)}</label>
                <select id="field-${name}" name="${name}" required>
                    ${options.map(option =>
                        `<option value="${escapeHTML(option)}">${escapeHTML(option)}</option>`
                    ).join("")}
                </select>
            `;
        }

        const value = type === "date"
            ? new Date().toISOString().split("T")[0]
            : "";

        return `
            <label for="field-${name}">${escapeHTML(label)}</label>
            <input
                id="field-${name}"
                name="${name}"
                type="${type}"
                value="${value}"
                ${type === "number" ? 'min="0"' : ""}
                required
            >
        `;
    }).join("");

    document.getElementById("recordModal").classList.remove("hidden");
}

function closeRecordModal() {
    document.getElementById("recordModal").classList.add("hidden");
    document.getElementById("recordForm").reset();
}

document.getElementById("closeModal").addEventListener("click", closeRecordModal);
document.getElementById("cancelModal").addEventListener("click", closeRecordModal);

document.getElementById("recordModal").addEventListener("click", event => {
    if (event.target.id === "recordModal") {
        closeRecordModal();
    }
});

document.getElementById("recordForm").addEventListener("submit", function(event) {
    event.preventDefault();

    const config = pageConfig[currentModalPage];
    if (!config) return;

    const formData = new FormData(this);
    const record = {
        id: Date.now()
    };

    config.fields.forEach(field => {
        const key = field[0];
        record[key] = String(formData.get(key) || "").trim();
    });

    schoolData[currentModalPage].push(record);

    saveData();
    closeRecordModal();

    renderManagementPage(currentModalPage);
    updateDashboard();
    updateReports();

    showToast("Record successfully added!");
});


// ==========================================
// DELETE RECORD
// ==========================================

function deleteRecord(page, id) {
    const confirmed = confirm("Kya tum is record ko delete karna chahte ho?");

    if (!confirmed) return;

    schoolData[page] = schoolData[page].filter(
        record => record.id !== id
    );

    saveData();
    renderManagementPage(page);
    updateDashboard();
    updateReports();

    showToast("Record deleted.");
}


// ==========================================
// APPROVAL ACTION
// ==========================================

function reviewApproval(id) {
    const record = schoolData.approvals.find(
        item => item.id === id
    );

    if (!record) return;

    const choice = prompt(
        "Request: " + record.request +
        "\nRequested by: " + record.person +
        "\n\nType APPROVED or REJECTED:"
    );

    if (!choice) return;

    const decision = choice.trim().toLowerCase();

    if (decision === "approved") {
        record.status = "Approved";
    } else if (decision === "rejected") {
        record.status = "Rejected";
    } else {
        showToast("Please type APPROVED or REJECTED.");
        return;
    }

    saveData();
    renderManagementPage("approvals");
    updateDashboard();
    updateReports();

    showToast("Approval status updated.");
}


// ==========================================
// AI ASSISTANT DEMO
// ==========================================

const chatForm = document.getElementById("chatForm");
const chatInput = document.getElementById("chatInput");
const chatMessages = document.getElementById("chatMessages");

function addChatMessage(message, type) {
    const div = document.createElement("div");

    div.className = "chat-message " +
        (type === "user" ? "user-message" : "assistant-message");

    div.textContent = message;

    chatMessages.appendChild(div);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function getAIResponse(question) {
    const q = question.toLowerCase();

    if (q.includes("student")) {
        return `There are currently ${schoolData.students.length} student records in this demo portal. You can view or add records in Student Management.`;
    }

    if (q.includes("teacher") || q.includes("staff")) {
        return `There are currently ${schoolData.teachers.length} teacher records. Visit Teachers & Staff to manage them.`;
    }

    if (q.includes("attendance")) {
        const total = schoolData.attendance.length;
        const present = schoolData.attendance.filter(
            item => item.status === "Present"
        ).length;

        return `The demo attendance records show ${present} present out of ${total}. Review the Attendance section for individual entries.`;
    }

    if (q.includes("fee") || q.includes("payment")) {
        const pending = schoolData.fees
            .filter(item => item.status === "Pending")
            .reduce((sum, item) => sum + Number(item.amount || 0), 0);

        return `The demo records show ₹${pending.toLocaleString("en-IN")} in pending fees. Please verify the actual payment records before taking action.`;
    }

    if (q.includes("notice")) {
        return `There are ${schoolData.notices.length} notice records in this demo portal. You can create a new announcement from the Notices section.`;
    }

    if (q.includes("approval")) {
        const pending = schoolData.approvals.filter(
            item => item.status === "Pending"
        ).length;

        return `There are ${pending} pending approval requests in the demo data. Open the Approvals section to review them.`;
    }

    return "I can help with sample information about students, teachers, attendance, fees, notices and approvals. Try asking about one of these topics.";
}

chatForm.addEventListener("submit", function(event) {
    event.preventDefault();

    const question = chatInput.value.trim();

    if (!question) return;

    addChatMessage(question, "user");

    chatInput.value = "";

    setTimeout(() => {
        addChatMessage(getAIResponse(question), "assistant");
    }, 350);
});

document.querySelectorAll(".suggestion").forEach(button => {
    button.addEventListener("click", () => {
        const question = button.dataset.question;

        addChatMessage(question, "user");

        setTimeout(() => {
            addChatMessage(getAIResponse(question), "assistant");
        }, 350);
    });
});


// ==========================================
// NOTIFICATION BUTTON
// ==========================================

document.getElementById("notificationButton").addEventListener("click", () => {
    const pending = schoolData.approvals.filter(
        item => item.status === "Pending"
    ).length;

    alert(
        "School Notifications\n\n" +
        "Pending approvals: " + pending + "\n" +
        "Total notices: " + schoolData.notices.length
    );
});


// ==========================================
// RESET DEMO DATA
// ==========================================

document.getElementById("resetDataButton").addEventListener("click", () => {
    const confirmed = confirm(
        "Kya tum saare demo records reset karna chahte ho?"
    );

    if (!confirmed) return;

    schoolData = JSON.parse(JSON.stringify(defaultData));

    saveData();
    updateDashboard();
    updateReports();

    showToast("Demo data reset successfully.");
});


// ==========================================
// START APPLICATION
// ==========================================

checkLogin();