export const INSTITUTE_EMAIL_DOMAIN = "ds.study.iitm.ac.in";
export const DEMO_STAFF_ACCOUNTS_STORAGE_KEY =
  "northstar-demo-staff-accounts:v1";

// Seeded backend accounts, shown under "Try a demo account".
// These logins go through the Flask API against the seeded database.
export const DEMO_ACCOUNTS = [
  {
    role: "student",
    id: "22F9000001",
    email: "22f9000001@example.com",
    password: "Student@123",
    name: "Sample Student 01",
    title: "Student · Seeded cohort",
  },
  {
    role: "ta",
    id: "23F9000052",
    email: "23f9000052@example.com",
    password: "TA@123",
    name: "Sample TA 1",
    title: "Teaching Assistant · Seeded cohort",
  },
  {
    role: "admin",
    id: "ADM-001",
    email: "admin@example.com",
    password: "Admin@123",
    name: "Sample Administrator",
    title: "Programme Administrator",
  },
];

function normalize(value) {
  return String(value ?? "").trim().toLowerCase();
}

function readSavedStaffAccounts() {
  try {
    const saved = localStorage.getItem(DEMO_STAFF_ACCOUNTS_STORAGE_KEY);
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeSavedStaffAccounts(accounts) {
  try {
    localStorage.setItem(
      DEMO_STAFF_ACCOUNTS_STORAGE_KEY,
      JSON.stringify(accounts)
    );
    return true;
  } catch {
    return false;
  }
}

function sameAccount(accountA, accountB) {
  return (
    normalize(accountA?.role) === normalize(accountB?.role) &&
    normalize(accountA?.id) === normalize(accountB?.id)
  );
}

/**
 * Returns built-in demo accounts together with staff accounts created
 * in this browser. Newly-created accounts are local demo accounts only.
 */
export function getDemoAccounts() {
  const accounts = DEMO_ACCOUNTS.map((account) => ({ ...account }));
  const savedAccounts = readSavedStaffAccounts();

  for (const savedAccount of savedAccounts) {
    if (
      !savedAccount ||
      !["ta", "admin"].includes(normalize(savedAccount.role)) ||
      !savedAccount.id
    ) {
      continue;
    }

    const existingIndex = accounts.findIndex((account) =>
      sameAccount(account, savedAccount)
    );

    if (existingIndex >= 0) {
      accounts[existingIndex] = {
        ...accounts[existingIndex],
        ...savedAccount,
      };
    } else {
      accounts.push({ ...savedAccount });
    }
  }

  // Keep the exported array in sync for current-session components
  // that may read DEMO_ACCOUNTS directly.
  for (const account of accounts) {
    const existingIndex = DEMO_ACCOUNTS.findIndex((item) =>
      sameAccount(item, account)
    );

    if (existingIndex >= 0) {
      Object.assign(DEMO_ACCOUNTS[existingIndex], account);
    } else {
      DEMO_ACCOUNTS.push({ ...account });
    }
  }

  return accounts;
}

async function apiRequest(path, { method = "GET", body } = {}) {
  const response = await fetch(`/api${path}`, {
    method,
    credentials: "include",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Request failed. Please try again.");
  }

  return data;
}

const ROLE_TITLES = {
  student: "Student",
  ta: "Teaching Assistant",
  admin: "Programme Administrator",
};

export async function authenticate(role, identifier, password) {
  try {
    const data = await apiRequest("/login", {
      method: "POST",
      body: { role, login_id: identifier, password },
    });

    return {
      role: data.role,
      id: data.login_id,
      name: data.name,
      title: ROLE_TITLES[data.role] ?? "Member",
      email: "",
      phone: "",
    };
  } catch {
    return null;
  }
}

/**
 * Creates or updates a TA/Admin demo account.
 * Password storage in this frontend-only prototype is not secure.
 */
export function saveDemoStaffAccount(values = {}) {
  const role = normalize(values.role);
  const id = String(values.id ?? "").trim();
  const name = String(values.name ?? "").trim();
  const email = normalize(values.email);
  const incomingPassword =
    values.password === undefined || values.password === null
      ? ""
      : String(values.password);

  if (!["ta", "admin"].includes(role)) {
    return { ok: false, error: "Only TA or Admin demo accounts can be added." };
  }

  if (!id || !name || !email) {
    return { ok: false, error: "Please complete the name, ID and email fields." };
  }

  if (!email.includes("@")) {
    return { ok: false, error: "Enter a valid email address." };
  }

  const allAccounts = getDemoAccounts();
  const existingById = allAccounts.find(
    (account) =>
      normalize(account.role) === role && normalize(account.id) === normalize(id)
  );

  const idCollision = allAccounts.find(
    (account) =>
      normalize(account.id) === normalize(id) &&
      !(
        normalize(account.role) === role &&
        normalize(account.id) === normalize(id)
      )
  );

  if (idCollision) {
    return {
      ok: false,
      error: "This ID is already used by another demo account.",
    };
  }

  const emailCollision = allAccounts.find(
    (account) =>
      normalize(account.email) === email &&
      !(
        normalize(account.role) === role &&
        normalize(account.id) === normalize(id)
      )
  );

  if (emailCollision) {
    return {
      ok: false,
      error: "This email is already used by another demo account.",
    };
  }

  const finalPassword = incomingPassword || existingById?.password || "";

  if (!finalPassword) {
    return {
      ok: false,
      error: "A password is required when creating a new account.",
    };
  }

  if (finalPassword.length < 8) {
    return {
      ok: false,
      error: "Use a password with at least 8 characters.",
    };
  }

  const courseCode =
    role === "ta"
      ? String(values.courseCode ?? existingById?.courseCode ?? "").trim()
      : "";

  const defaultTitle =
    role === "ta"
      ? `Teaching Assistant${courseCode ? ` · ${courseCode}` : ""}`
      : "Programme Administrator";

  const account = {
    ...(existingById || {}),
    role,
    id,
    name,
    email,
    password: finalPassword,
    title: String(values.title ?? defaultTitle),
    status: String(values.status ?? existingById?.status ?? "Active"),
  };

  if (values.phone !== undefined) {
    account.phone = String(values.phone).trim();
  }

  if (role === "ta") {
    account.courseCode = courseCode;
    account.courseName = String(
      values.courseName ?? existingById?.courseName ?? ""
    ).trim();
  } else {
    delete account.courseCode;
    delete account.courseName;
  }

  const storedAccounts = readSavedStaffAccounts().filter(
    (savedAccount) => !sameAccount(savedAccount, account)
  );

  storedAccounts.push(account);

  if (!writeSavedStaffAccounts(storedAccounts)) {
    return {
      ok: false,
      error: "This browser could not save the demo account.",
    };
  }

  const demoIndex = DEMO_ACCOUNTS.findIndex((item) =>
    sameAccount(item, account)
  );

  if (demoIndex >= 0) {
    Object.assign(DEMO_ACCOUNTS[demoIndex], account);
  } else {
    DEMO_ACCOUNTS.push({ ...account });
  }

  return { ok: true, account };
}

export function setDemoStaffAccountStatus(
  role,
  identifier,
  status,
  extraValues = {}
) {
  const existing = getDemoAccounts().find(
    (account) =>
      normalize(account.role) === normalize(role) &&
      normalize(account.id) === normalize(identifier)
  );

  if (!existing) {
    return { ok: false, error: "Could not find that demo account." };
  }

  return saveDemoStaffAccount({
    ...existing,
    ...extraValues,
    role: existing.role,
    id: existing.id,
    name: extraValues.name ?? existing.name,
    email: extraValues.email ?? existing.email,
    password: existing.password,
    status,
  });
}

export async function registerStudent(form = {}) {
  const name = String(form.name ?? "").trim();
  const phone = String(form.phone ?? "").trim();
  const rollNo = String(form.rollNo ?? "").trim().toLowerCase();
  const email = String(form.email ?? "").trim().toLowerCase();
  const password = String(form.password ?? "");
  const confirmPassword = String(form.confirmPassword ?? "");

  if (!name || !phone || !rollNo || !email || !password || !confirmPassword) {
    return { ok: false, error: "Please complete all fields." };
  }

  if (password.length < 8) {
    return {
      ok: false,
      error: "Use a password with at least 8 characters.",
    };
  }

  if (password !== confirmPassword) {
    return { ok: false, error: "The passwords do not match." };
  }

  const [emailRollNo, emailDomain, ...extraParts] = email.split("@");

  if (
    extraParts.length > 0 ||
    emailRollNo !== rollNo ||
    emailDomain !== INSTITUTE_EMAIL_DOMAIN
  ) {
    return {
      ok: false,
      error: `Use your roll number as the email name, followed by @${INSTITUTE_EMAIL_DOMAIN}.`,
    };
  }

  try {
    const data = await apiRequest("/register", {
      method: "POST",
      body: {
        roll_no: rollNo,
        name,
        email,
        phone,
        password,
      },
    });

    return {
      ok: true,
      account: {
        role: "student",
        id: data.student.roll_no,
        email: data.student.email,
        phone,
        name: data.student.name,
        title: "Student · Registered account",
      },
    };
  } catch (error) {
    return { ok: false, error: error.message };
  }
}

// Demo-only password change. This is not a production password reset.
export function changeDemoPassword(
  accountOrIdentifier,
  currentPassword,
  newPassword
) {
  let identifier = accountOrIdentifier;
  let roleFilter = null;
  let oldPassword = currentPassword;
  let nextPassword = newPassword;
  let confirmPassword;

  if (accountOrIdentifier && typeof accountOrIdentifier === "object") {
    const input = accountOrIdentifier;
    const identity = input.account ?? input.user ?? input;

    identifier =
      identity.id ??
      identity.rollNo ??
      identity.email ??
      input.identifier ??
      input.accountId;

    roleFilter = identity.role ?? input.role ?? null;
    oldPassword = input.currentPassword ?? currentPassword;
    nextPassword = input.newPassword ?? newPassword;
    confirmPassword = input.confirmPassword;
  }

  if (currentPassword && typeof currentPassword === "object") {
    oldPassword = currentPassword.currentPassword;
    nextPassword = currentPassword.newPassword;
    confirmPassword = currentPassword.confirmPassword;
  }

  const normalizedIdentifier = normalize(identifier);
  const fail = (error) => ({ ok: false, success: false, error });

  if (!normalizedIdentifier) {
    return fail("Could not find the demo account.");
  }

  const account = getDemoAccounts().find((item) => {
    const identifierMatches =
      normalize(item.id) === normalizedIdentifier ||
      normalize(item.email) === normalizedIdentifier;

    const roleMatches = !roleFilter || normalize(item.role) === normalize(roleFilter);

    return identifierMatches && roleMatches;
  });

  if (!account) {
    return fail("Could not find the demo account.");
  }

  if (!oldPassword || !nextPassword) {
    return fail("Enter your current password and a new password.");
  }

  if (account.password !== oldPassword) {
    return fail("Your current password is incorrect.");
  }

  if (String(nextPassword).length < 8) {
    return fail("Use a new password with at least 8 characters.");
  }

  if (
    confirmPassword !== undefined &&
    String(nextPassword) !== String(confirmPassword)
  ) {
    return fail("The new passwords do not match.");
  }

  if (String(nextPassword) === String(oldPassword)) {
    return fail("Your new password must be different from the current one.");
  }

  if (["ta", "admin"].includes(normalize(account.role))) {
    const result = saveDemoStaffAccount({
      ...account,
      password: String(nextPassword),
    });

    if (!result.ok) return fail(result.error);
    return { ok: true, success: true, account: result.account };
  }

  const storedStudent = DEMO_ACCOUNTS.find(
    (item) =>
      normalize(item.role) === normalize(account.role) &&
      normalize(item.id) === normalize(account.id)
  );

  if (!storedStudent) {
    return fail("Could not find the demo account.");
  }

  storedStudent.password = String(nextPassword);

  return { ok: true, success: true, account: storedStudent };
}

export const STUDENT_OVERVIEW = {
  profile: {
    name: "Aarav Mehta",
    rollNo: "ROLL-DEMO-01",
    academicLevel: "Level 1",
    currentTerm: "Term 2",
    termsCompleted: 1,
    email: `roll-demo-01@${INSTITUTE_EMAIL_DOMAIN}`,
    phone: "+91 90000 00001",
  },

  // Demo values. Actual course-completion rules need team confirmation.
  summary: {
    completedCourses: 2,
    totalCourses: 5,
    creditsEarned: 12,
    overallProgress: 72,
  },

  // Placeholder only; official risk criteria have not been confirmed.
  risk: {
    level: "Moderate",
    reason:
      "Demo placeholder only. Official risk criteria have not been confirmed.",
  },

  alerts: [
    {
      id: "alert-1",
      title: "OPPE 2 result is pending",
      message:
        "The OPPE 2 score for CS101 has not yet been published in this sample data.",
      tone: "amber",
    },
    {
      id: "alert-2",
      title: "Project progress needs an update",
      message:
        "Remainder for review of PR101 milestone submission details.",
      tone: "indigo",
    },
  ],

  courses: [
    {
      courseCode: "CS101",
      courseName: "Introduction to Python and Programming",
      credits: 4,
      status: "In progress",
      progress: 72,
      prerequisites: ["MA100"],
      corequisites: ["CS102"],
      alerts: [
        {
          id: "cs101-alert-1",
          title: "OPPE 2 result is pending",
          message: "The sample OPPE 2 score has not been published yet.",
          tone: "amber",
        },
      ],
      assessments: {
        gaa: { applicable: true, score: 42 },
        oppe1: { applicable: true, score: 68 },
        oppe2: { applicable: true, score: null },
        endTerm: { applicable: true, score: null },
      },
      oppeEligible: true,
      endTermEligible: null,
      requirements: [
        "Example rule under discussion: first five GAA scores average should be >=40/100.",
      ],
    },
    {
      courseCode: "CS102",
      courseName: "Mathematics in Data Science - II",
      credits: 4,
      status: "Completed",
      progress: 100,
      prerequisites: [],
      corequisites: [],
      alerts: [],
      assessments: {
        gaa: { applicable: true, score: 74 },
        oppe1: { applicable: false, score: null },
        oppe2: { applicable: false, score: null },
        endTerm: { applicable: true, score: 71 },
      },
      oppeEligible: null,
      endTermEligible: true,
      requirements: [
        "Demo assessment pattern: GAA + end-term; OPPE is not applicable.",
      ],
    },
    {
      courseCode: "CS103",
      courseName: "Statistics for Data Science - II",
      credits: 3,
      status: "In progress",
      progress: 38,
      prerequisites: ["CS101"],
      corequisites: [],
      alerts: [
        {
          id: "cs103-alert-1",
          title: "End-term score is pending",
          message: "The sample end-term score has not been published yet.",
          tone: "amber",
        },
      ],
      assessments: {
        gaa: { applicable: false, score: null },
        oppe1: { applicable: false, score: null },
        oppe2: { applicable: false, score: null },
        endTerm: { applicable: true, score: null },
      },
      oppeEligible: null,
      endTermEligible: null,
      requirements: [
        "Demo assessment pattern: end-term only; GAA and OPPE are not applicable.",
      ],
    },
  ],

  projects: [
    {
      projectCode: "PRJ101",
      projectName: "Student Success Portal",
      credits: 4,
      prerequisites: ["CS101"],
      corequisites: [],
      milestonesSubmittedPercent: 68,
      level1VivaScore: 74,
      level2VivaScore: null,
    },
    {
      projectCode: "PRJ102",
      projectName: "Data Analysis Project",
      credits: 4,
      prerequisites: [],
      corequisites: ["CS102"],
      milestonesSubmittedPercent: 35,
      level1VivaScore: null,
      level2VivaScore: null,
    },
  ],

recentActivity: [
  "The sample OPPE 1 score for CS101 was updated.",
  "The PRJ101 milestone submission progress was updated.",
  "The CS102 end-term score is available in the sample data.",
],

  quiz: {
    status: "Not started",
  },
};

// Sample questions for the quiz page only.
// These are NOT official programme-policy questions.
export const DEMO_POLICY_QUIZ = [
  {
    id: "q1",
    question:
      "If there is no OPPE in course then what should be displayed?",
    options: ["Not applicable", "0/100", "Failed"],
    correctOption: 0,
  },
  {
    id: "q2",
    question:
      "If the assessement score is not published what should be displayed?",
    options: ["0/100", "Pending", "Not eligible"],
    correctOption: 1,
  },
  {
    id: "q3",
    question: "Where can students see their course assessments?",
    options: ["Courses section", "Help section", "Logout menu"],
    correctOption: 0,
  },
];

export const TA_OVERVIEW = {
  assignedStudents: 6,
  followUps: 2,

  assignedCourse: {
    code: "CS101",
    name: "Introduction to Python and Programming",
  },

  students: [
    {
      id: "STU-DEMO-02",
      name: "Mira Patel",
      rollNo: "STU-DEMO-02",
      email: "mira.demo@example.invalid",
      phone: "+91 90000 00002",
      course: "CS101",
      courseCode: "CS101",
      progress: 81,
      riskLevel: "Low",
      riskReason: "Demo placeholder only; official risk criteria are pending.",
      assessments: {
        gaa: { applicable: true, score: 76 },
        oppe1: { applicable: true, score: 81 },
        oppe2: { applicable: true, score: 74 },
        endTerm: { applicable: true, score: 78 },
      },
      requirements: ["Sample assessment information only."],
    },
    {
      id: "STU-DEMO-03",
      name: "Dev Shah",
      rollNo: "STU-DEMO-03",
      email: "dev.demo@example.invalid",
      phone: "+91 90000 00003",
      course: "CS101",
      courseCode: "CS101",
      progress: 38,
      riskLevel: "High",
      riskReason: "Demo placeholder only; official risk criteria are pending.",
      assessments: {
        gaa: { applicable: true, score: 32 },
        oppe1: { applicable: true, score: 40 },
        oppe2: { applicable: true, score: null },
        endTerm: { applicable: true, score: null },
      },
      requirements: ["Sample assessment information only."],
    },
    {
      id: "STU-DEMO-04",
      name: "Rhea Iyer",
      rollNo: "STU-DEMO-04",
      email: "rhea.demo@example.invalid",
      phone: "+91 90000 00004",
      course: "CS101",
      courseCode: "CS101",
      progress: 68,
      riskLevel: "Moderate",
      riskReason: "Demo placeholder only; official risk criteria are pending.",
      assessments: {
        gaa: { applicable: true, score: 64 },
        oppe1: { applicable: true, score: 66 },
        oppe2: { applicable: true, score: null },
        endTerm: { applicable: true, score: null },
      },
      requirements: ["Sample assessment information only."],
    },
    {
      id: "STU-DEMO-05",
      name: "Kabir Rao",
      rollNo: "STU-DEMO-05",
      email: "kabir.demo@example.invalid",
      phone: "+91 90000 00005",
      course: "CS101",
      courseCode: "CS101",
      progress: 42,
      riskLevel: "High",
      riskReason: "Demo placeholder only; official risk criteria are pending.",
      assessments: {
        gaa: { applicable: true, score: 39 },
        oppe1: { applicable: true, score: 44 },
        oppe2: { applicable: true, score: null },
        endTerm: { applicable: true, score: null },
      },
      requirements: ["Sample assessment information only."],
    },
    {
      id: "STU-DEMO-06",
      name: "Anika Joshi",
      rollNo: "STU-DEMO-06",
      email: "anika.demo@example.invalid",
      phone: "+91 90000 00006",
      course: "CS101",
      courseCode: "CS101",
      progress: 91,
      riskLevel: "Low",
      riskReason: "Demo placeholder only; official risk criteria are pending.",
      assessments: {
        gaa: { applicable: true, score: 88 },
        oppe1: { applicable: true, score: 90 },
        oppe2: { applicable: true, score: 85 },
        endTerm: { applicable: true, score: null },
      },
      requirements: ["Sample assessment information only."],
    },
    {
      id: "STU-DEMO-07",
      name: "Zoya Khan",
      rollNo: "STU-DEMO-07",
      email: "zoya.demo@example.invalid",
      phone: "+91 90000 00007",
      course: "CS101",
      courseCode: "CS101",
      progress: 58,
      riskLevel: "Moderate",
      riskReason: "Demo placeholder only; official risk criteria are pending.",
      assessments: {
        gaa: { applicable: true, score: 55 },
        oppe1: { applicable: true, score: null },
        oppe2: { applicable: true, score: null },
        endTerm: { applicable: true, score: null },
      },
      requirements: ["Sample assessment information only."],
    },
  ],
};

export const ADMIN_OVERVIEW = {
  totalStudents: 128,
  flaggedForReview: 12,
  teachingAssistants: 8,
  courses: 6,
  riskBreakdown: [
    { label: "On track", count: 82, color: "bg-emerald-500" },
    { label: "Needs attention", count: 34, color: "bg-amber-500" },
    {
      label: "Follow-up recommended",
      count: 12,
      color: "bg-rose-500",
    },
  ],
  students: [
    {
      name: "Mira Patel",
      rollNo: "STU-DEMO-02",
      course: "CS101",
      progress: 38,
      status: "Needs review",
    },
    {
      name: "Dev Shah",
      rollNo: "STU-DEMO-03",
      course: "CS102",
      progress: 52,
      status: "Needs review",
    },
    {
      name: "Rhea Iyer",
      rollNo: "STU-DEMO-04",
      course: "CS101",
      progress: 73,
      status: "On track",
    },
  ],
};