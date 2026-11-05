import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  BookOpen,
  ClipboardList,
  Copy,
  GraduationCap,
  Mail,
  Plus,
  Search,
  ShieldCheck,
  UserPlus,
  UsersRound,
  X,
} from "lucide-react";
import {
  STUDENT_OVERVIEW,
  TA_OVERVIEW,
  getDemoAccounts,
  saveDemoStaffAccount,
  setDemoStaffAccountStatus,
} from "../data/mockData";

const DIRECTORY_STORAGE_KEY = "northstar-admin-demo-directory:v1";
const ADMIN_AUDIT_STORAGE_KEY = "northstar-admin-demo-audit:v1";
const TA_ACTIVITY_PREFIX = "northstar-ta-demo-activity:";
const STUDENT_QUIZ_PREFIX = "northstar-demo-quiz-history:";

const ASSESSMENTS = [
  ["GAA", "gaa"],
  ["OPPE 1", "oppe1"],
  ["OPPE 2", "oppe2"],
  ["End-term", "endTerm"],
];

const PAGE_DETAILS = {
  overview: {
    title: "Programme overview",
    description: "A cross-programme snapshot of the available demo records.",
  },
  students: {
    title: "Students",
    description: "Review student profiles, courses and demo risk labels.",
  },
  courses: {
    title: "Courses",
    description: "Review course enrolments, risk labels and assigned TAs.",
  },
  assistants: {
    title: "Teaching assistants",
    description: "Add, assign, update or deactivate TA demo accounts.",
  },
  "admin-team": {
    title: "Admin team",
    description: "Manage the admin directory shown in this demo workspace.",
  },
  "audit-log": {
    title: "Audit log",
    description: "Review saved admin changes and available TA activity.",
  },
};

function cleanString(value) {
  if (value === null || value === undefined) return "";
  return String(value).trim();
}

function normalizeToken(value) {
  return cleanString(value).toLowerCase();
}

function firstValue(...values) {
  return values.find(
    (value) => value !== null && value !== undefined && value !== ""
  );
}

function asArray(value) {
  if (Array.isArray(value)) return value;
  if (value === null || value === undefined || value === "") return [];
  return [value];
}

function safeReadJson(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // The current page remains usable if browser storage is unavailable.
  }
}

function getCourseCatalog() {
  const courseMap = new Map();

  for (const course of STUDENT_OVERVIEW.courses ?? []) {
    courseMap.set(course.courseCode, {
      code: course.courseCode,
      name: course.courseName,
      credits: course.credits,
    });
  }

  const assignedCourse = TA_OVERVIEW.assignedCourse;

  if (assignedCourse?.code && !courseMap.has(assignedCourse.code)) {
    courseMap.set(assignedCourse.code, {
      code: assignedCourse.code,
      name: assignedCourse.name || assignedCourse.code,
      credits: null,
    });
  }

  return Array.from(courseMap.values()).sort((a, b) =>
    a.code.localeCompare(b.code)
  );
}

const COURSE_CATALOG = getCourseCatalog();

function courseNameFor(code) {
  return (
    COURSE_CATALOG.find((course) => course.code === code)?.name ||
    cleanString(code) ||
    "Unassigned"
  );
}

function normalizeRisk(value) {
  const risk = normalizeToken(value);

  if (["low", "safe", "on track"].includes(risk)) return "Low";
  if (["moderate", "medium", "needs attention"].includes(risk)) {
    return "Moderate";
  }
  if (["high", "at risk", "critical"].includes(risk)) return "High";

  return "Moderate";
}

function makeDemoStudents() {
  const byId = new Map();

  function addStudent(profile, courseRecords) {
    const id = cleanString(profile.rollNo || profile.id);
    if (!id) return;

    const key = normalizeToken(id);
    const existing = byId.get(key);

    const courseMap = new Map(
      (existing?.courses || []).map((course) => [course.code, course])
    );

    for (const course of courseRecords) {
      const previousCourse = courseMap.get(course.code);
      courseMap.set(course.code, {
        ...previousCourse,
        ...course,
      });
    }

    const nextStudent = {
      id,
      rollNo: id,
      name: cleanString(profile.name || existing?.name) || id,
      email: cleanString(profile.email || existing?.email),
      phone: cleanString(profile.phone || existing?.phone),
      academicLevel: cleanString(
        profile.academicLevel || existing?.academicLevel
      ),
      currentTerm: cleanString(profile.currentTerm || existing?.currentTerm),
      overallRisk: normalizeRisk(
        profile.overallRisk ||
          profile.riskLevel ||
          existing?.overallRisk ||
          STUDENT_OVERVIEW.risk?.level
      ),
      riskReason: cleanString(
        profile.riskReason ||
          existing?.riskReason ||
          STUDENT_OVERVIEW.risk?.reason
      ),
      courses: Array.from(courseMap.values()).sort((a, b) =>
        a.code.localeCompare(b.code)
      ),
    };

    byId.set(key, nextStudent);
  }

  for (const student of TA_OVERVIEW.students ?? []) {
    const courseCode = cleanString(
      student.courseCode ||
        student.course ||
        TA_OVERVIEW.assignedCourse?.code
    );

    const riskLevel = normalizeRisk(student.riskLevel);

    addStudent(
      {
        ...student,
        id: student.id || student.rollNo,
        rollNo: student.rollNo || student.id,
        overallRisk: student.riskLevel,
      },
      courseCode
        ? [
            {
              code: courseCode,
              name: courseNameFor(courseCode),
              credits:
                COURSE_CATALOG.find((course) => course.code === courseCode)
                  ?.credits ?? null,
              riskLevel,
              riskReason: student.riskReason || "",
              progress: student.progress ?? null,
              status: "Sample course record",
              assessments: student.assessments || {},
              requirements: student.requirements || [],
              alerts: [],
            },
          ]
        : []
    );
  }

  const studentProfile = STUDENT_OVERVIEW.profile;
  const profileRisk = normalizeRisk(STUDENT_OVERVIEW.risk?.level);

  addStudent(
    {
      ...studentProfile,
      id: studentProfile.rollNo,
      overallRisk: profileRisk,
      riskReason: STUDENT_OVERVIEW.risk?.reason || "",
    },
    (STUDENT_OVERVIEW.courses ?? []).map((course) => ({
      code: course.courseCode,
      name: course.courseName,
      credits: course.credits,
      riskLevel: profileRisk,
      riskReason:
        "Demo placeholder only; official course risk rules are not confirmed.",
      progress: course.progress ?? null,
      status: course.status || "Not recorded",
      assessments: course.assessments || {},
      requirements: course.requirements || [],
      alerts: course.alerts || [],
    }))
  );

  return Array.from(byId.values());
}

function getDefaultTas() {
  return getDemoAccounts()
    .filter((account) => account.role === "ta")
    .map((account) => ({
      id: account.id,
      name: account.name,
      email: account.email || "",
      phone: account.phone || "",
      courseCode:
        account.courseCode || TA_OVERVIEW.assignedCourse?.code || "",
      courseName:
        account.courseName ||
        (account.courseCode
          ? courseNameFor(account.courseCode)
          : TA_OVERVIEW.assignedCourse?.name || ""),
      status: account.status || "Active",
    }));
}

function getDefaultAdmins() {
  return getDemoAccounts()
    .filter((account) => account.role === "admin")
    .map((account) => ({
      id: account.id,
      name: account.name,
      email: account.email || "",
      phone: account.phone || "",
      status: account.status || "Active",
    }));
}

function mergeDirectoryRows(savedRows, defaultRows) {
  const result = new Map();

  for (const row of defaultRows) {
    result.set(normalizeToken(row.id), row);
  }

  if (Array.isArray(savedRows)) {
    for (const row of savedRows) {
      if (!row || typeof row !== "object" || !row.id) continue;

      const key = normalizeToken(row.id);

      result.set(key, {
        ...(result.get(key) || {}),
        ...row,
      });
    }
  }

  return Array.from(result.values());
}

function readDirectory() {
  const saved = safeReadJson(DIRECTORY_STORAGE_KEY, {});

  return {
    tas: mergeDirectoryRows(saved?.tas, getDefaultTas()),
    admins: mergeDirectoryRows(saved?.admins, getDefaultAdmins()),
  };
}

function readAdminAudit() {
  const saved = safeReadJson(ADMIN_AUDIT_STORAGE_KEY, []);
  return Array.isArray(saved) ? saved : [];
}

function isActive(record) {
  return normalizeToken(record?.status || "Active") !== "inactive";
}

function riskBadgeClasses(risk, isDark) {
  const normalized = normalizeRisk(risk);

  if (normalized === "High") {
    return isDark
      ? "border-rose-400/30 bg-rose-400/10 text-rose-200"
      : "border-rose-200 bg-rose-50 text-rose-800";
  }

  if (normalized === "Moderate") {
    return isDark
      ? "border-amber-400/30 bg-amber-400/10 text-amber-200"
      : "border-amber-200 bg-amber-50 text-amber-800";
  }

  return isDark
    ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-200"
    : "border-emerald-200 bg-emerald-50 text-emerald-800";
}

function displayAssessment(assessment) {
  if (!assessment) return "Not recorded";
  if (assessment.applicable === false) return "Not applicable";

  if (
    assessment.score === null ||
    assessment.score === undefined ||
    assessment.score === ""
  ) {
    return assessment.applicable ? "Pending" : "Not applicable";
  }

  return `${assessment.score}/100`;
}

function displayScore(value) {
  if (value === null || value === undefined || value === "") return "Pending";
  return `${value}/100`;
}

function formatDate(value) {
  if (!value) return "Date not recorded";

  const date =
    typeof value === "number" ? new Date(value) : new Date(String(value));

  if (Number.isNaN(date.getTime())) return cleanString(value);

  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function activityItemsFromPayload(payload, sourceKey, output = [], depth = 0) {
  if (depth > 8 || payload === null || payload === undefined) return output;

  if (Array.isArray(payload)) {
    payload.forEach((item) => {
      if (typeof item === "string" && item.trim()) {
        output.push({ raw: { title: item }, sourceKey });
      } else {
        activityItemsFromPayload(item, sourceKey, output, depth + 1);
      }
    });

    return output;
  }

  if (typeof payload !== "object") return output;

  const recordKeys = [
    "action",
    "actionType",
    "type",
    "title",
    "student",
    "studentId",
    "studentName",
    "rollNo",
    "meetingTitle",
    "createdAt",
    "timestamp",
    "scheduledAt",
    "participants",
    "selectedStudents",
    "notes",
  ];

  const looksLikeRecord = recordKeys.some((key) =>
    Object.prototype.hasOwnProperty.call(payload, key)
  );

  if (looksLikeRecord) {
    output.push({ raw: payload, sourceKey });
    return output;
  }

  Object.values(payload).forEach((value) => {
    activityItemsFromPayload(value, sourceKey, output, depth + 1);
  });

  return output;
}

function readTAActivityRecords() {
  try {
    const records = [];

    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index);
      if (!key || !key.startsWith(TA_ACTIVITY_PREFIX)) continue;

      const rawValue = localStorage.getItem(key);
      if (!rawValue) continue;

      try {
        activityItemsFromPayload(JSON.parse(rawValue), key, records);
      } catch {
        // Ignore malformed or non-JSON values.
      }
    }

    return records.map(({ raw, sourceKey }, index) => {
      const studentObject =
        raw.student && typeof raw.student === "object" ? raw.student : {};
      const taObject = raw.ta && typeof raw.ta === "object" ? raw.ta : {};
      const courseObject =
        raw.course && typeof raw.course === "object" ? raw.course : {};

      const studentText =
        typeof raw.student === "string" ? raw.student : "";

      const directStudentId = cleanString(
        firstValue(
          raw.studentId,
          raw.rollNo,
          raw.studentRollNo,
          raw.learnerId,
          studentObject.id,
          studentObject.rollNo
        )
      );

      const directStudentName = cleanString(
        firstValue(
          raw.studentName,
          raw.learnerName,
          studentObject.name,
          raw.name,
          studentText && !/^[A-Z0-9_-]+$/i.test(studentText)
            ? studentText
            : ""
        )
      );

      const rawParticipants = firstValue(
        raw.participants,
        raw.attendees,
        raw.students,
        raw.selectedStudents,
        raw.groupStudents,
        raw.studentList
      );

      const participants = asArray(rawParticipants)
        .filter(Boolean)
        .map((participant) => {
          if (
            typeof participant === "string" ||
            typeof participant === "number"
          ) {
            const text = cleanString(participant);
            const looksLikeId = /^[A-Z0-9_-]+$/i.test(text);

            return {
              id: looksLikeId ? text : "",
              name: looksLikeId ? "" : text,
            };
          }

          const item = participant || {};

          return {
            id: cleanString(
              firstValue(item.id, item.rollNo, item.studentId, item.value)
            ),
            name: cleanString(
              firstValue(item.name, item.studentName, item.label)
            ),
          };
        });

      const studentIds = asArray(
        firstValue(raw.studentIds, raw.participantIds, raw.rollNumbers)
      )
        .map(cleanString)
        .filter(Boolean);

      const participantNames = asArray(
        firstValue(raw.participantNames, raw.studentNames)
      )
        .map(cleanString)
        .filter(Boolean);

      studentIds.forEach((id) => {
        const exists = participants.some(
          (person) => normalizeToken(person.id) === normalizeToken(id)
        );

        if (!exists) participants.push({ id, name: "" });
      });

      participantNames.forEach((name) => {
        const exists = participants.some(
          (person) => normalizeToken(person.name) === normalizeToken(name)
        );

        if (!exists) participants.push({ id: "", name });
      });

      if (
        participants.length === 0 &&
        (directStudentId || directStudentName)
      ) {
        participants.push({
          id: directStudentId,
          name: directStudentName,
        });
      }

      const actionValue = firstValue(
        raw.actionType,
        raw.type,
        raw.kind,
        raw.eventType,
        raw.action
      );

      const title = cleanString(
        firstValue(
          raw.title,
          raw.meetingTitle,
          raw.topic,
          raw.actionLabel,
          typeof actionValue === "string" ? actionValue : "",
          "TA support activity"
        )
      );

      const sourceTaId = sourceKey.startsWith(TA_ACTIVITY_PREFIX)
        ? sourceKey.slice(TA_ACTIVITY_PREFIX.length)
        : "";

      const taId = cleanString(
        firstValue(
          raw.taId,
          raw.actorId,
          raw.createdById,
          taObject.id,
          sourceTaId
        )
      );

      const courseCode = cleanString(
        firstValue(
          courseObject.code,
          raw.courseCode,
          raw.course_code,
          typeof raw.course === "string" ? raw.course : ""
        )
      );

      const timestamp = firstValue(
        raw.timestamp,
        raw.createdAt,
        raw.dateTime,
        raw.date,
        raw.meetingDate,
        raw.scheduledAt,
        raw.followUpDate
      );

      const groupText = `${title} ${
        typeof actionValue === "string" ? actionValue : ""
      }`.toLowerCase();

      const isGroup =
        raw.isGroup === true ||
        raw.groupMeeting === true ||
        participants.length > 1 ||
        groupText.includes("group");

      return {
        id: cleanString(raw.id) || `${sourceKey}-${index}`,
        sourceKey,
        taId,
        taName: cleanString(
          firstValue(
            raw.taName,
            raw.actorName,
            raw.createdByName,
            taObject.name,
            typeof raw.createdBy === "string" ? raw.createdBy : ""
          )
        ),
        action: cleanString(actionValue) || title,
        title,
        courseCode,
        timestamp,
        notes: cleanString(
          firstValue(raw.notes, raw.description, raw.details, raw.message)
        ),
        outcome: cleanString(firstValue(raw.outcome, raw.result)),
        followUp: cleanString(
          firstValue(raw.followUp, raw.followup, raw.nextStep)
        ),
        studentId: directStudentId,
        studentName: directStudentName,
        participants,
        isGroup,
      };
    });
  } catch {
    return [];
  }
}

function activityMatchesStudent(activity, student) {
  const studentId = normalizeToken(student.id || student.rollNo);
  const studentName = normalizeToken(student.name);

  if (studentId && normalizeToken(activity.studentId) === studentId) {
    return true;
  }

  if (studentName && normalizeToken(activity.studentName) === studentName) {
    return true;
  }

  return (activity.participants || []).some(
    (person) =>
      (studentId && normalizeToken(person.id) === studentId) ||
      (studentName && normalizeToken(person.name) === studentName)
  );
}

function activityTargetLabel(activity) {
  const names = (activity.participants || [])
    .map((person) => person.name || person.id)
    .filter(Boolean);

  if (activity.isGroup) {
    return names.length
      ? `Group · ${names.join(", ")}`
      : "Group support activity";
  }

  return (
    activity.studentName ||
    activity.studentId ||
    names[0] ||
    "Student not specified"
  );
}

function quizHistoryForStudent(studentId) {
  try {
    const target = normalizeToken(studentId);

    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index);
      if (!key || !key.startsWith(STUDENT_QUIZ_PREFIX)) continue;

      const keyStudent = normalizeToken(
        key.slice(STUDENT_QUIZ_PREFIX.length)
      );

      if (keyStudent !== target && !keyStudent.includes(target)) continue;

      const parsed = JSON.parse(localStorage.getItem(key) || "null");
      if (Array.isArray(parsed)) return parsed;
      if (Array.isArray(parsed?.attempts)) return parsed.attempts;
      if (Array.isArray(parsed?.history)) return parsed.history;
    }
  } catch {
    return [];
  }

  return [];
}

function panelClasses(isDark) {
  return isDark
    ? "border-slate-800 bg-slate-900/80 shadow-black/10"
    : "border-slate-200 bg-white shadow-slate-200/40";
}

function headingClasses(isDark) {
  return isDark ? "text-slate-100" : "text-slate-950";
}

function mutedClasses(isDark) {
  return isDark ? "text-slate-400" : "text-slate-500";
}

function inputClasses(isDark) {
  return isDark
    ? "border-slate-700 bg-slate-950 text-slate-100 placeholder:text-slate-500 focus:border-indigo-400"
    : "border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:border-indigo-500";
}

function outlineButtonClasses(isDark) {
  return isDark
    ? "border-slate-700 text-slate-200 hover:bg-slate-800"
    : "border-slate-200 text-slate-700 hover:bg-slate-50";
}

function MetricCard({ icon: Icon, label, value, note, tone, isDark }) {
  const tones = {
    indigo: isDark
      ? "bg-indigo-400/10 text-indigo-200"
      : "bg-indigo-50 text-indigo-700",
    rose: isDark
      ? "bg-rose-400/10 text-rose-200"
      : "bg-rose-50 text-rose-700",
    violet: isDark
      ? "bg-violet-400/10 text-violet-200"
      : "bg-violet-50 text-violet-700",
    teal: isDark
      ? "bg-teal-400/10 text-teal-200"
      : "bg-teal-50 text-teal-700",
  };

  return (
    <article className={`rounded-2xl border p-5 shadow-sm ${panelClasses(isDark)}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className={`text-sm font-medium ${mutedClasses(isDark)}`}>
            {label}
          </p>
          <p className={`mt-3 text-3xl font-extrabold ${headingClasses(isDark)}`}>
            {value}
          </p>
          <p className={`mt-2 text-xs ${mutedClasses(isDark)}`}>{note}</p>
        </div>

        <div className={`rounded-xl p-3 ${tones[tone] || tones.indigo}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </article>
  );
}

function RiskBadge({ risk, isDark }) {
  const label = normalizeRisk(risk);

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-bold ${riskBadgeClasses(
        label,
        isDark
      )}`}
    >
      {label}
    </span>
  );
}

function Modal({ theme, title, subtitle, onClose, children, wide = false }) {
  const isDark = theme === "dark";

  useEffect(() => {
    function handleEscape(event) {
      if (event.key === "Escape") onClose?.();
    }

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/65 p-3 backdrop-blur-sm sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose?.();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-modal-title"
        className={`max-h-[92vh] w-full overflow-y-auto rounded-3xl border p-5 shadow-2xl sm:p-7 ${
          wide ? "max-w-4xl" : "max-w-xl"
        } ${
          isDark
            ? "border-slate-700 bg-slate-950 text-slate-100"
            : "border-slate-200 bg-white text-slate-900"
        }`}
        style={{ colorScheme: isDark ? "dark" : "light" }}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="admin-modal-title"
              className="text-xl font-extrabold tracking-tight"
            >
              {title}
            </h2>
            {subtitle && (
              <p
                className={`mt-2 text-sm leading-6 ${
                  isDark ? "text-slate-300" : "text-slate-600"
                }`}
              >
                {subtitle}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className={`rounded-xl p-2 ${
              isDark
                ? "text-slate-300 hover:bg-slate-800"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {children}
      </section>
    </div>
  );
}

function FieldLabel({ children, isDark }) {
  return (
    <span
      className={`mb-2 block text-sm font-semibold ${
        isDark ? "text-slate-200" : "text-slate-700"
      }`}
    >
      {children}
    </span>
  );
}

function TAManagementModal({
  theme,
  courses,
  initial,
  initialCourseCode,
  onClose,
  onSave,
}) {
  const isDark = theme === "dark";
  const isEditing = Boolean(initial);

  const [name, setName] = useState(initial?.name || "");
  const [taId, setTaId] = useState(initial?.id || "");
  const [email, setEmail] = useState(initial?.email || "");
  const [courseCode, setCourseCode] = useState(
    initial?.courseCode || initialCourseCode || courses[0]?.code || ""
  );
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");

  function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!name.trim() || !taId.trim() || !email.trim() || !courseCode) {
      setError("Please complete the TA name, ID, email and course.");
      return;
    }

    if (!isEditing && !password) {
      setError("Set an initial password for this TA account.");
      return;
    }

    if (password && password.length < 8) {
      setError("Use a password with at least 8 characters.");
      return;
    }

    if (password && password !== confirmPassword) {
      setError("Password and confirmation do not match.");
      return;
    }

    const result = onSave({
      name: name.trim(),
      id: taId.trim(),
      email: email.trim().toLowerCase(),
      courseCode,
      password,
    });

    if (!result?.ok) {
      setError(result?.error || "Could not save this TA account.");
    }
  }

  return (
    <Modal
      theme={theme}
      title={isEditing ? "Update TA assignment" : "Add and assign a TA"}
      subtitle={
        isEditing
          ? "Leave the password fields empty to keep the current demo password."
          : "Set the TA ID and initial password. The new TA can use them to sign in to the demo."
      }
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <label className="block">
          <FieldLabel isDark={isDark}>TA full name</FieldLabel>
          <input
            type="text"
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            className={`h-11 w-full rounded-xl border px-3 text-sm outline-none ${inputClasses(
              isDark
            )}`}
            placeholder="e.g. Priya Nair"
          />
        </label>

        <label className="block">
          <FieldLabel isDark={isDark}>TA ID</FieldLabel>
          <input
            type="text"
            required
            readOnly={isEditing}
            value={taId}
            onChange={(event) => setTaId(event.target.value)}
            className={`h-11 w-full rounded-xl border px-3 text-sm outline-none ${
              inputClasses(isDark)
            } ${isEditing ? "cursor-not-allowed opacity-75" : ""}`}
            placeholder="Admin-assigned TA ID"
          />
        </label>

        <label className="block">
          <FieldLabel isDark={isDark}>Institute email</FieldLabel>
          <input
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className={`h-11 w-full rounded-xl border px-3 text-sm outline-none ${inputClasses(
              isDark
            )}`}
            placeholder="ta@example.edu"
          />
        </label>

        <label className="block">
          <FieldLabel isDark={isDark}>Assigned course</FieldLabel>
          <select
            required
            value={courseCode}
            onChange={(event) => setCourseCode(event.target.value)}
            className={`h-11 w-full rounded-xl border px-3 text-sm outline-none ${inputClasses(
              isDark
            )}`}
          >
            {courses.map((course) => (
              <option key={course.code} value={course.code}>
                {course.code} · {course.name}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <FieldLabel isDark={isDark}>
            {isEditing ? "Set a new password (optional)" : "Initial password"}
          </FieldLabel>
          <input
            type="password"
            required={!isEditing}
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className={`h-11 w-full rounded-xl border px-3 text-sm outline-none ${inputClasses(
              isDark
            )}`}
            placeholder="At least 8 characters"
          />
        </label>

        <label className="block">
          <FieldLabel isDark={isDark}>Confirm password</FieldLabel>
          <input
            type="password"
            required={!isEditing || Boolean(password)}
            minLength={8}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            className={`h-11 w-full rounded-xl border px-3 text-sm outline-none ${inputClasses(
              isDark
            )}`}
            placeholder="Re-enter the password"
          />
        </label>

        {error && (
          <p
            role="alert"
            className={`rounded-xl border p-3 text-sm font-semibold ${
              isDark
                ? "border-rose-400/30 bg-rose-400/10 text-rose-200"
                : "border-rose-200 bg-rose-50 text-rose-800"
            }`}
          >
            {error}
          </p>
        )}

        <div
          className={`rounded-xl border p-3 text-xs leading-5 ${
            isDark
              ? "border-amber-400/20 bg-amber-400/10 text-amber-100"
              : "border-amber-200 bg-amber-50 text-amber-900"
          }`}
        >
          Demo only: credentials are kept in this browser and are not a secure
          account system. Real account provisioning needs a backend.
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className={`rounded-xl px-4 py-2.5 text-sm font-bold ${
              isDark
                ? "bg-slate-800 text-slate-100 hover:bg-slate-700"
                : "bg-slate-100 text-slate-800 hover:bg-slate-200"
            }`}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
          >
            {isEditing ? "Save assignment" : "Add and assign"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function AdminManagementModal({ theme, onClose, onSave }) {
  const isDark = theme === "dark";
  const [name, setName] = useState("");
  const [adminId, setAdminId] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");

  function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!name.trim() || !adminId.trim() || !email.trim() || !password) {
      setError("Please complete the name, Admin ID, email and password fields.");
      return;
    }

    if (password.length < 8) {
      setError("Use a password with at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Password and confirmation do not match.");
      return;
    }

    const result = onSave({
      name: name.trim(),
      id: adminId.trim(),
      email: email.trim().toLowerCase(),
      password,
    });

    if (!result?.ok) {
      setError(result?.error || "Could not save this admin account.");
    }
  }

  return (
    <Modal
      theme={theme}
      title="Add an administrator"
      subtitle="Set the new administrator's ID and initial demo password."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <label className="block">
          <FieldLabel isDark={isDark}>Full name</FieldLabel>
          <input
            type="text"
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            className={`h-11 w-full rounded-xl border px-3 text-sm outline-none ${inputClasses(
              isDark
            )}`}
            placeholder="Administrator name"
          />
        </label>

        <label className="block">
          <FieldLabel isDark={isDark}>Admin ID</FieldLabel>
          <input
            type="text"
            required
            value={adminId}
            onChange={(event) => setAdminId(event.target.value)}
            className={`h-11 w-full rounded-xl border px-3 text-sm outline-none ${inputClasses(
              isDark
            )}`}
            placeholder="Admin-assigned ID"
          />
        </label>

        <label className="block">
          <FieldLabel isDark={isDark}>Institute email</FieldLabel>
          <input
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className={`h-11 w-full rounded-xl border px-3 text-sm outline-none ${inputClasses(
              isDark
            )}`}
            placeholder="admin@example.edu"
          />
        </label>

        <label className="block">
          <FieldLabel isDark={isDark}>Initial password</FieldLabel>
          <input
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className={`h-11 w-full rounded-xl border px-3 text-sm outline-none ${inputClasses(
              isDark
            )}`}
            placeholder="At least 8 characters"
          />
        </label>

        <label className="block">
          <FieldLabel isDark={isDark}>Confirm password</FieldLabel>
          <input
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            className={`h-11 w-full rounded-xl border px-3 text-sm outline-none ${inputClasses(
              isDark
            )}`}
            placeholder="Re-enter the password"
          />
        </label>

        {error && (
          <p
            role="alert"
            className={`rounded-xl border p-3 text-sm font-semibold ${
              isDark
                ? "border-rose-400/30 bg-rose-400/10 text-rose-200"
                : "border-rose-200 bg-rose-50 text-rose-800"
            }`}
          >
            {error}
          </p>
        )}

        <div
          className={`rounded-xl border p-3 text-xs leading-5 ${
            isDark
              ? "border-amber-400/20 bg-amber-400/10 text-amber-100"
              : "border-amber-200 bg-amber-50 text-amber-900"
          }`}
        >
          Demo only: the password is stored in this browser and is not secure.
          Real account provisioning needs a backend.
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className={`rounded-xl px-4 py-2.5 text-sm font-bold ${
              isDark
                ? "bg-slate-800 text-slate-100 hover:bg-slate-700"
                : "bg-slate-100 text-slate-800 hover:bg-slate-200"
            }`}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
          >
            Add admin
          </button>
        </div>
      </form>
    </Modal>
  );
}

function ConfirmModal({
  theme,
  title,
  message,
  confirmLabel,
  onCancel,
  onConfirm,
}) {
  const isDark = theme === "dark";

  return (
    <Modal theme={theme} title={title} subtitle={message} onClose={onCancel}>
      <div className="mt-6 flex justify-end gap-3">
        <button
          type="button"
          onClick={onCancel}
          className={`rounded-xl px-4 py-2.5 text-sm font-bold ${
            isDark
              ? "bg-slate-800 text-slate-100 hover:bg-slate-700"
              : "bg-slate-100 text-slate-800 hover:bg-slate-200"
          }`}
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-rose-700"
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

function CourseTAsModal({ theme, course, tas, onClose, onAssign }) {
  const isDark = theme === "dark";

  return (
    <Modal
      theme={theme}
      title={`${course.code} · Teaching assistants`}
      subtitle={course.name}
      onClose={onClose}
    >
      <div className="mt-5 space-y-3">
        {tas.length > 0 ? (
          tas.map((ta) => (
            <article
              key={ta.id}
              className={`rounded-2xl border p-4 ${
                isDark
                  ? "border-slate-800 bg-slate-900/70"
                  : "border-slate-200 bg-slate-50"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className={`text-sm font-bold ${headingClasses(isDark)}`}>
                    {ta.name}
                  </p>
                  <p className={`mt-1 text-xs ${mutedClasses(isDark)}`}>
                    TA ID: {ta.id}
                  </p>
                  <p className={`mt-1 text-xs ${mutedClasses(isDark)}`}>
                    {ta.email}
                  </p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                    isActive(ta)
                      ? isDark
                        ? "bg-emerald-400/10 text-emerald-200"
                        : "bg-emerald-50 text-emerald-800"
                      : isDark
                        ? "bg-slate-800 text-slate-300"
                        : "bg-slate-200 text-slate-600"
                  }`}
                >
                  {isActive(ta) ? "Active" : "Inactive"}
                </span>
              </div>
            </article>
          ))
        ) : (
          <p
            className={`rounded-2xl border p-4 text-sm ${
              isDark
                ? "border-slate-800 bg-slate-900/70 text-slate-400"
                : "border-slate-200 bg-slate-50 text-slate-500"
            }`}
          >
            No TAs are currently assigned to this course in the demo directory.
          </p>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className={`rounded-xl px-4 py-2.5 text-sm font-bold ${
              isDark
                ? "bg-slate-800 text-slate-100 hover:bg-slate-700"
                : "bg-slate-100 text-slate-800 hover:bg-slate-200"
            }`}
          >
            Close
          </button>
          <button
            type="button"
            onClick={onAssign}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
          >
            <UserPlus className="h-4 w-4" />
            Assign another TA
          </button>
        </div>
      </div>
    </Modal>
  );
}

function StudentDetailsModal({ theme, student, activities, onClose }) {
  const isDark = theme === "dark";
  const isMainDemoStudent =
    normalizeToken(student.id) ===
    normalizeToken(STUDENT_OVERVIEW.profile.rollNo);

  const studentActivities = activities.filter((activity) =>
    activityMatchesStudent(activity, student)
  );

  const quizAttempts = isMainDemoStudent
    ? quizHistoryForStudent(student.id)
    : [];

  const innerPanel = isDark
    ? "border-slate-800 bg-slate-900/70"
    : "border-slate-200 bg-slate-50/80";

  return (
    <Modal
      theme={theme}
      title={student.name}
      subtitle={`${student.rollNo} · Student profile`}
      onClose={onClose}
      wide
    >
      <div className="mt-6 space-y-5">
        <section className={`rounded-2xl border p-4 sm:p-5 ${innerPanel}`}>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className={`text-sm font-bold ${headingClasses(isDark)}`}>
                {student.name}
              </p>
              <p className={`mt-1 text-xs ${mutedClasses(isDark)}`}>
                {student.rollNo}
              </p>

              <div className="mt-3 space-y-1">
                {student.email && (
                  <p
                    className={`flex items-center gap-2 text-xs ${mutedClasses(
                      isDark
                    )}`}
                  >
                    <Mail className="h-3.5 w-3.5" />
                    {student.email}
                  </p>
                )}
                {student.phone && (
                  <p className={`text-xs ${mutedClasses(isDark)}`}>
                    {student.phone}
                  </p>
                )}
                {student.academicLevel && (
                  <p className={`text-xs ${mutedClasses(isDark)}`}>
                    {student.academicLevel}
                    {student.currentTerm ? ` · ${student.currentTerm}` : ""}
                  </p>
                )}
              </div>
            </div>

            <div>
              <p
                className={`mb-2 text-[10px] font-bold uppercase tracking-wider ${mutedClasses(
                  isDark
                )}`}
              >
                Profile-level demo label
              </p>
              <RiskBadge risk={student.overallRisk} isDark={isDark} />
            </div>
          </div>

          <p className={`mt-4 text-xs leading-5 ${mutedClasses(isDark)}`}>
            Risk labels are demo placeholders; official risk criteria have not
            been confirmed.
          </p>
        </section>

        <section>
          <div className="mb-3">
            <h3 className={`text-sm font-extrabold ${headingClasses(isDark)}`}>
              Courses · {student.courses.length}
            </h3>
            <p className={`mt-1 text-xs ${mutedClasses(isDark)}`}>
              All course records attached to this student's ID are shown here.
              Pending results are not shown as zero.
            </p>
          </div>

          {student.courses.length > 0 ? (
            <div className="grid gap-3 lg:grid-cols-2">
              {student.courses.map((course) => (
                <article
                  key={`${student.id}-${course.code}`}
                  className={`rounded-2xl border p-4 ${innerPanel}`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-500">
                        {course.code}
                      </p>
                      <h4
                        className={`mt-1 text-sm font-bold ${headingClasses(
                          isDark
                        )}`}
                      >
                        {course.name}
                      </h4>
                    </div>
                    <RiskBadge risk={course.riskLevel} isDark={isDark} />
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2">
                    {ASSESSMENTS.map(([label, key]) => (
                      <div
                        key={key}
                        className={`rounded-xl border p-2.5 ${
                          isDark
                            ? "border-slate-800 bg-slate-950/70"
                            : "border-slate-200 bg-white"
                        }`}
                      >
                        <p
                          className={`text-[10px] font-semibold ${mutedClasses(
                            isDark
                          )}`}
                        >
                          {label}
                        </p>
                        <p
                          className={`mt-1 text-xs font-bold ${headingClasses(
                            isDark
                          )}`}
                        >
                          {displayAssessment(course.assessments?.[key])}
                        </p>
                      </div>
                    ))}
                  </div>

                  {course.progress !== null &&
                    course.progress !== undefined && (
                      <p className={`mt-3 text-xs ${mutedClasses(isDark)}`}>
                        Sample progress: {course.progress}%
                      </p>
                    )}

                  {(course.alerts || []).length > 0 && (
                    <div className="mt-3 space-y-2">
                      {course.alerts.map((alert) => (
                        <div
                          key={alert.id || alert.title}
                          className={`rounded-xl border p-3 text-xs leading-5 ${
                            isDark
                              ? "border-amber-400/20 bg-amber-400/10 text-amber-100"
                              : "border-amber-200 bg-amber-50 text-amber-900"
                          }`}
                        >
                          <strong>{alert.title}</strong>
                          <p className="mt-1">{alert.message}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </article>
              ))}
            </div>
          ) : (
            <p className={`rounded-2xl border p-4 text-sm ${innerPanel}`}>
              No course records are available in this sample profile.
            </p>
          )}
        </section>

        {isMainDemoStudent ? (
          <>
            <section>
              <h3
                className={`mb-3 text-sm font-extrabold ${headingClasses(
                  isDark
                )}`}
              >
                Project records
              </h3>

              <div className="grid gap-3 md:grid-cols-2">
                {(STUDENT_OVERVIEW.projects || []).map((project) => (
                  <article
                    key={project.projectCode}
                    className={`rounded-2xl border p-4 ${innerPanel}`}
                  >
                    <p className="text-[10px] font-bold uppercase tracking-wider text-violet-500">
                      {project.projectCode}
                    </p>
                    <h4
                      className={`mt-1 text-sm font-bold ${headingClasses(
                        isDark
                      )}`}
                    >
                      {project.projectName}
                    </h4>
                    <div
                      className={`mt-3 space-y-1 text-xs ${mutedClasses(
                        isDark
                      )}`}
                    >
                      <p>
                        Level 1 viva: {displayScore(project.level1VivaScore)}
                      </p>
                      <p>
                        Level 2 viva: {displayScore(project.level2VivaScore)}
                      </p>
                      <p>
                        Prerequisites:{" "}
                        {(project.prerequisites || []).join(", ") ||
                          "None listed"}
                      </p>
                      <p>
                        Corequisites:{" "}
                        {(project.corequisites || []).join(", ") ||
                          "None listed"}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <section className={`rounded-2xl border p-4 ${innerPanel}`}>
              <h3 className={`text-sm font-extrabold ${headingClasses(isDark)}`}>
                Policy quiz history
              </h3>
              <p className={`mt-1 text-xs ${mutedClasses(isDark)}`}>
                Sample quiz status:{" "}
                {STUDENT_OVERVIEW.quiz?.status || "Not recorded"}
              </p>

              {quizAttempts.length > 0 ? (
                <div className="mt-3 space-y-2">
                  {quizAttempts.map((attempt, index) => (
                    <div
                      key={attempt.id || `${student.id}-quiz-${index}`}
                      className={`rounded-xl border p-3 text-xs ${
                        isDark
                          ? "border-slate-800 bg-slate-950/70"
                          : "border-slate-200 bg-white"
                      }`}
                    >
                      <p className={`font-bold ${headingClasses(isDark)}`}>
                        Attempt {index + 1}
                        {attempt.score !== undefined && attempt.score !== null
                          ? ` · ${attempt.score}`
                          : ""}
                      </p>
                      <p className={`mt-1 ${mutedClasses(isDark)}`}>
                        {formatDate(
                          attempt.completedAt ||
                            attempt.timestamp ||
                            attempt.date
                        )}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className={`mt-3 text-xs ${mutedClasses(isDark)}`}>
                  No browser-local quiz attempts were found for this demo
                  student.
                </p>
              )}
            </section>
          </>
        ) : (
          <section className={`rounded-2xl border p-4 ${innerPanel}`}>
            <h3 className={`text-sm font-extrabold ${headingClasses(isDark)}`}>
              Projects and quiz records
            </h3>
            <p className={`mt-2 text-xs leading-5 ${mutedClasses(isDark)}`}>
              These records are not included in this sample profile.
            </p>
          </section>
        )}

        <section>
          <div className="mb-3">
            <h3 className={`text-sm font-extrabold ${headingClasses(isDark)}`}>
              TA support history
            </h3>
            <p className={`mt-1 text-xs ${mutedClasses(isDark)}`}>
              Matching records found in this browser's TA activity storage.
            </p>
          </div>

          {studentActivities.length > 0 ? (
            <div className="space-y-3">
              {studentActivities.map((activity) => (
                <article
                  key={activity.id}
                  className={`rounded-2xl border p-4 ${innerPanel}`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className={`text-sm font-bold ${headingClasses(isDark)}`}>
                        {activity.title}
                      </p>
                      <p className={`mt-1 text-xs ${mutedClasses(isDark)}`}>
                        {activity.taName || activity.taId || "Teaching Assistant"}
                        {activity.courseCode ? ` · ${activity.courseCode}` : ""}
                      </p>
                    </div>
                    <p className={`text-xs ${mutedClasses(isDark)}`}>
                      {formatDate(activity.timestamp)}
                    </p>
                  </div>

                  {activity.notes && (
                    <p
                      className={`mt-3 text-xs leading-5 ${mutedClasses(
                        isDark
                      )}`}
                    >
                      {activity.notes}
                    </p>
                  )}
                  {activity.outcome && (
                    <p className={`mt-2 text-xs ${mutedClasses(isDark)}`}>
                      Outcome: {activity.outcome}
                    </p>
                  )}
                  {activity.followUp && (
                    <p className={`mt-2 text-xs ${mutedClasses(isDark)}`}>
                      Follow-up: {activity.followUp}
                    </p>
                  )}
                </article>
              ))
            }
            </div>
          ) : (
            <p
              className={`rounded-2xl border p-4 text-sm ${
                isDark
                  ? "border-slate-800 bg-slate-900/70 text-slate-400"
                  : "border-slate-200 bg-slate-50 text-slate-500"
              }`}
            >
              No matching TA activity was found in this browser.
            </p>
          )}
        </section>
      </div>
    </Modal>
  );
}

export default function AdminDashboard({ user, theme = "light" }) {
  const isDark = theme === "dark";
  const location = useLocation();
  const navigate = useNavigate();

  const [directory, setDirectory] = useState(readDirectory);
  const [adminAudit, setAdminAudit] = useState(readAdminAudit);
  const [rawTAActivities, setRawTAActivities] = useState(readTAActivityRecords);

  const [studentSearch, setStudentSearch] = useState("");
  const [studentRiskFilter, setStudentRiskFilter] = useState("All");
  const [studentCourseFilter, setStudentCourseFilter] = useState("All");
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);

  const [auditSearch, setAuditSearch] = useState("");

  const [taModalState, setTAModalState] = useState({
    open: false,
    record: null,
    courseCode: "",
  });
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [taToRemove, setTAToRemove] = useState(null);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [selectedCourseForTAs, setSelectedCourseForTAs] = useState(null);
  const [notice, setNotice] = useState("");

  const routeParts = location.pathname.split("/").filter(Boolean);
  const routeKey = routeParts[routeParts.length - 1] || "admin";

  // Redirect old intervention-page navigation to the overview content.
  const page =
    routeKey === "admin" || routeKey === "interventions"
      ? "overview"
      : routeKey;

  const pageDetails = PAGE_DETAILS[page] || PAGE_DETAILS.overview;

  const students = useMemo(() => makeDemoStudents(), []);
  const courses = COURSE_CATALOG;

  const activeTAs = directory.tas.filter(isActive);
  const activeAdmins = directory.admins.filter(isActive);

  const taActivities = useMemo(
    () =>
      rawTAActivities.map((activity) => {
        const knownTA = directory.tas.find(
          (ta) => normalizeToken(ta.id) === normalizeToken(activity.taId)
        );

        return {
          ...activity,
          taName: activity.taName || knownTA?.name || activity.taId || "",
        };
      }),
    [rawTAActivities, directory.tas]
  );

  useEffect(() => {
    safeWriteJson(DIRECTORY_STORAGE_KEY, directory);
  }, [directory]);

  useEffect(() => {
    safeWriteJson(ADMIN_AUDIT_STORAGE_KEY, adminAudit);
  }, [adminAudit]);

  useEffect(() => {
    function refreshTAActivities() {
      setRawTAActivities(readTAActivityRecords());
    }

    const interval = window.setInterval(refreshTAActivities, 5000);
    window.addEventListener("storage", refreshTAActivities);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener("storage", refreshTAActivities);
    };
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const risk = params.get("risk");
    const course = params.get("course");

    setStudentRiskFilter(
      ["High", "Moderate", "Low"].includes(risk) ? risk : "All"
    );
    setStudentCourseFilter(course || "All");
    setSelectedStudentIds([]);
  }, [location.search]);

  function showNotice(message) {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 3500);
  }

  function addAuditEntry(action, target, details) {
    const entry = {
      id: `admin-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      source: "Admin change",
      actorName: user?.name || "Administrator",
      actorId: user?.id || "",
      action,
      target,
      details,
      timestamp: new Date().toISOString(),
    };

    setAdminAudit((current) => [entry, ...current].slice(0, 500));
  }

  function goToStudents(filters = {}) {
    const params = new URLSearchParams();

    if (filters.risk && filters.risk !== "All") {
      params.set("risk", filters.risk);
    }
    if (filters.course && filters.course !== "All") {
      params.set("course", filters.course);
    }

    const query = params.toString();
    setSelectedStudentIds([]);

    navigate(`/dashboard/admin/students${query ? `?${query}` : ""}`);
  }

  const allCourseRecords = useMemo(
    () =>
      students.flatMap((student) =>
        student.courses.map((course) => ({
          student,
          course,
          risk: normalizeRisk(course.riskLevel),
        }))
      ),
    [students]
  );

  const riskCounts = useMemo(() => {
    const counts = { High: 0, Moderate: 0, Low: 0 };

    allCourseRecords.forEach((record) => {
      counts[record.risk] += 1;
    });

    return counts;
  }, [allCourseRecords]);

  const highRiskStudentCount = useMemo(
    () =>
      new Set(
        allCourseRecords
          .filter((record) => record.risk === "High")
          .map((record) => record.student.id)
      ).size,
    [allCourseRecords]
  );

  const filteredStudents = useMemo(() => {
    const query = normalizeToken(studentSearch);

    return students.filter((student) => {
      const searchableText = [
        student.name,
        student.id,
        student.rollNo,
        student.email,
        student.phone,
        ...student.courses.flatMap((course) => [course.code, course.name]),
      ]
        .join(" ")
        .toLowerCase();

      const matchesSearch = !query || searchableText.includes(query);

      const matchesRisk =
        studentRiskFilter === "All" ||
        student.courses.some(
          (course) => normalizeRisk(course.riskLevel) === studentRiskFilter
        );

      const matchesCourse =
        studentCourseFilter === "All" ||
        student.courses.some((course) => course.code === studentCourseFilter);

      return matchesSearch && matchesRisk && matchesCourse;
    });
  }, [
    students,
    studentSearch,
    studentRiskFilter,
    studentCourseFilter,
  ]);

  const selectedStudents = useMemo(
    () =>
      students.filter((student) => selectedStudentIds.includes(student.id)),
    [students, selectedStudentIds]
  );

  const allVisibleSelected =
    filteredStudents.length > 0 &&
    filteredStudents.every((student) =>
      selectedStudentIds.includes(student.id)
    );

  const auditRows = useMemo(() => {
    const adminRows = adminAudit.map((entry) => ({
      id: entry.id,
      source: "Admin change",
      actorName: entry.actorName || "Administrator",
      action: entry.action || "Admin change",
      target: entry.target || "—",
      details: entry.details || "",
      timestamp: entry.timestamp,
    }));

    const taRows = taActivities.map((activity) => ({
      id: `ta-${activity.id}`,
      source: "TA support activity",
      actorName: activity.taName || activity.taId || "Teaching Assistant",
      action: activity.title || activity.action || "Support activity",
      target: activityTargetLabel(activity),
      details: [
        activity.courseCode ? `Course: ${activity.courseCode}` : "",
        activity.outcome ? `Outcome: ${activity.outcome}` : "",
        activity.notes || "",
        activity.followUp ? `Follow-up: ${activity.followUp}` : "",
      ]
        .filter(Boolean)
        .join(" · "),
      timestamp: activity.timestamp,
    }));

    return [...adminRows, ...taRows].sort((a, b) => {
      const timeA = a.timestamp ? new Date(a.timestamp).getTime() : 0;
      const timeB = b.timestamp ? new Date(b.timestamp).getTime() : 0;

      return (
        (Number.isNaN(timeB) ? 0 : timeB) -
        (Number.isNaN(timeA) ? 0 : timeA)
      );
    });
  }, [adminAudit, taActivities]);

  const filteredAuditRows = useMemo(() => {
    const query = normalizeToken(auditSearch);
    if (!query) return auditRows;

    return auditRows.filter((entry) =>
      [
        entry.source,
        entry.actorName,
        entry.action,
        entry.target,
        entry.details,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query)
    );
  }, [auditRows, auditSearch]);

  function toggleStudentSelection(studentId) {
    setSelectedStudentIds((current) =>
      current.includes(studentId)
        ? current.filter((id) => id !== studentId)
        : [...current, studentId]
    );
  }

  function toggleVisibleSelection() {
    const visibleIds = filteredStudents.map((student) => student.id);

    setSelectedStudentIds((current) => {
      if (allVisibleSelected) {
        return current.filter((id) => !visibleIds.includes(id));
      }

      return Array.from(new Set([...current, ...visibleIds]));
    });
  }

  async function handleCopySelectedEmails() {
    const recipients = Array.from(
      new Set(
        selectedStudents
          .map((student) => cleanString(student.email))
          .filter(Boolean)
      )
    );

    if (recipients.length === 0) {
      showNotice("Select students with available email addresses.");
      return;
    }

    const text = recipients.join(", ");

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        showNotice(
          `${recipients.length} email address${
            recipients.length === 1 ? "" : "es"
          } copied.`
        );
        return;
      }
    } catch {
      // Use the fallback copy method below.
    }

    try {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();

      const copied = document.execCommand("copy");
      textarea.remove();

      showNotice(
        copied
          ? `${recipients.length} email address${
              recipients.length === 1 ? "" : "es"
            } copied.`
          : "Could not copy automatically. Please try again."
      );
    } catch {
      showNotice("Could not copy the email addresses in this browser.");
    }
  }

  function handleSaveTA(values) {
    const normalizedEmail = normalizeToken(values.email);
    const normalizedId = normalizeToken(values.id);

    const existing = taModalState.record
      ? directory.tas.find(
          (ta) =>
            normalizeToken(ta.id) ===
            normalizeToken(taModalState.record.id)
        )
      : directory.tas.find((ta) => normalizeToken(ta.id) === normalizedId);

    const duplicateEmail = directory.tas.find(
      (ta) =>
        normalizeToken(ta.email) === normalizedEmail &&
        normalizeToken(ta.id) !== normalizeToken(existing?.id)
    );

    if (duplicateEmail) {
      return {
        ok: false,
        error: "That email is already used by another TA record.",
      };
    }

    const duplicateId = directory.tas.find(
      (ta) =>
        normalizeToken(ta.id) === normalizedId &&
        normalizeToken(ta.id) !== normalizeToken(existing?.id)
    );

    if (duplicateId) {
      return {
        ok: false,
        error: "That TA ID is already used by another TA record.",
      };
    }

    const courseName = courseNameFor(values.courseCode);

    const accountResult = saveDemoStaffAccount({
      role: "ta",
      id: values.id,
      name: values.name,
      email: normalizedEmail,
      password: values.password || undefined,
      courseCode: values.courseCode,
      courseName,
      title: `Teaching Assistant · ${values.courseCode}`,
      status: "Active",
    });

    if (!accountResult.ok) {
      return { ok: false, error: accountResult.error };
    }

    const nextRecord = {
      ...(existing || {}),
      id: values.id,
      name: values.name,
      email: normalizedEmail,
      courseCode: values.courseCode,
      courseName,
      status: "Active",
    };

    setDirectory((current) => {
      const existingIndex = current.tas.findIndex(
        (ta) => normalizeToken(ta.id) === normalizeToken(existing?.id)
      );

      if (existingIndex < 0) {
        return { ...current, tas: [...current.tas, nextRecord] };
      }

      return {
        ...current,
        tas: current.tas.map((ta, index) =>
          index === existingIndex ? nextRecord : ta
        ),
      };
    });

    const action = existing
      ? "TA record or course assignment updated"
      : "TA added and assigned";

    addAuditEntry(
      action,
      values.name,
      `${values.id} · ${normalizedEmail} · ${values.courseCode} ${courseName}`
    );

    setTAModalState({ open: false, record: null, courseCode: "" });
    showNotice(existing ? "TA assignment updated." : "TA added and assigned.");

    return { ok: true };
  }

  function handleRemoveTA() {
    if (!taToRemove) return;

    const previousCourse = taToRemove.courseCode
      ? `${taToRemove.courseCode} ${taToRemove.courseName || ""}`.trim()
      : "No course assigned";

    setDemoStaffAccountStatus("ta", taToRemove.id, "Inactive", {
      courseCode: "",
      courseName: "",
      title: "Teaching Assistant · Inactive",
    });

    setDirectory((current) => ({
      ...current,
      tas: current.tas.map((ta) =>
        normalizeToken(ta.id) === normalizeToken(taToRemove.id)
          ? {
              ...ta,
              status: "Inactive",
              courseCode: "",
              courseName: "",
            }
          : ta
      ),
    }));

    addAuditEntry(
      "TA unassigned and deactivated",
      taToRemove.name,
      `${taToRemove.id} · Previous assignment: ${previousCourse}. Existing support history is retained.`
    );

    setTAToRemove(null);
    showNotice("TA marked inactive. The record and history were retained.");
  }

  function handleAddAdmin(values) {
    const email = normalizeToken(values.email);
    const id = cleanString(values.id);

    const emailExists = directory.admins.some(
      (admin) => normalizeToken(admin.email) === email
    );
    const idExists = directory.admins.some(
      (admin) => normalizeToken(admin.id) === normalizeToken(id)
    );

    if (emailExists) {
      return {
        ok: false,
        error: "An admin record with this email already exists.",
      };
    }

    if (idExists) {
      return {
        ok: false,
        error: "An admin record with this ID already exists.",
      };
    }

    const accountResult = saveDemoStaffAccount({
      role: "admin",
      id,
      name: values.name,
      email,
      password: values.password,
      title: "Programme Administrator",
      status: "Active",
    });

    if (!accountResult.ok) {
      return { ok: false, error: accountResult.error };
    }

    const record = {
      id,
      name: values.name,
      email,
      status: "Active",
    };

    setDirectory((current) => ({
      ...current,
      admins: [...current.admins, record],
    }));

    addAuditEntry(
      "Admin added to demo directory",
      values.name,
      `${id} · ${email}`
    );

    setAdminModalOpen(false);
    showNotice("Admin account and directory record added.");

    return { ok: true };
  }

  function handleToggleAdmin(admin) {
    if (isActive(admin)) {
      if (normalizeToken(admin.id) === normalizeToken(user?.id)) {
        showNotice("You cannot deactivate the admin account currently in use.");
        return;
      }

      if (activeAdmins.length <= 1) {
        showNotice("The last active admin cannot be deactivated.");
        return;
      }
    }

    const nextStatus = isActive(admin) ? "Inactive" : "Active";

    const accountResult = setDemoStaffAccountStatus(
      "admin",
      admin.id,
      nextStatus
    );

    if (!accountResult.ok) {
      showNotice(accountResult.error);
      return;
    }

    setDirectory((current) => ({
      ...current,
      admins: current.admins.map((row) =>
        normalizeToken(row.id) === normalizeToken(admin.id)
          ? { ...row, status: nextStatus }
          : row
      ),
    }));

    addAuditEntry(
      nextStatus === "Inactive"
        ? "Admin deactivated in demo directory"
        : "Admin reactivated in demo directory",
      admin.name,
      `${admin.id} · ${admin.email}`
    );

    showNotice(
      nextStatus === "Inactive"
        ? "Admin account deactivated."
        : "Admin account reactivated."
    );
  }

  const pageHeadingClass = headingClasses(isDark);
  const pageMutedClass = mutedClasses(isDark);
  const tableHeadClass = isDark ? "text-slate-400" : "text-slate-500";
  const tableRowClass = isDark
    ? "border-slate-800 hover:bg-slate-800/40"
    : "border-slate-100 hover:bg-slate-50";

  return (
    <>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p
              className={`text-xs font-bold uppercase tracking-[0.16em] ${
                isDark ? "text-indigo-300" : "text-indigo-700"
              }`}
            >
              Administrator workspace
            </p>
            <h1
              className={`mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl ${pageHeadingClass}`}
            >
              {pageDetails.title}
            </h1>
            <p className={`mt-2 text-sm ${pageMutedClass}`}>
              {pageDetails.description}
            </p>
          </div>

          {(page === "assistants" || page === "admin-team") && (
            <div className="flex flex-wrap items-center gap-2">
              {page === "assistants" && (
                <button
                  type="button"
                  onClick={() =>
                    setTAModalState({
                      open: true,
                      record: null,
                      courseCode: "",
                    })
                  }
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-indigo-950/15 hover:from-indigo-700 hover:to-violet-700"
                >
                  <UserPlus className="h-4 w-4" />
                  Add / assign TA
                </button>
              )}

              {page === "admin-team" && (
                <button
                  type="button"
                  onClick={() => setAdminModalOpen(true)}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-indigo-950/15 hover:from-indigo-700 hover:to-violet-700"
                >
                  <Plus className="h-4 w-4" />
                  Add admin
                </button>
              )}
            </div>
          )}
        </div>


        {notice && (
          <div
            role="status"
            className={`fixed right-4 top-20 z-[120] max-w-sm rounded-2xl border px-4 py-3 text-sm font-bold shadow-xl ${
              isDark
                ? "border-emerald-400/30 bg-slate-900 text-emerald-200"
                : "border-emerald-200 bg-white text-emerald-800"
            }`}
          >
            {notice}
          </div>
        )}

        {page === "overview" && (
          <>
            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <MetricCard
                icon={GraduationCap}
                label="Students"
                value={students.length}
                note="Sample student profiles"
                tone="indigo"
                isDark={isDark}
              />
              <MetricCard
                icon={AlertCircle}
                label="Students with a high-risk course"
                value={highRiskStudentCount}
                note="Demo labels; criteria not confirmed"
                tone="rose"
                isDark={isDark}
              />
              <MetricCard
                icon={UsersRound}
                label="Active TAs"
                value={activeTAs.length}
                note="Browser-local directory"
                tone="violet"
                isDark={isDark}
              />
              <MetricCard
                icon={BookOpen}
                label="Courses"
                value={courses.length}
                note="Courses in current sample data"
                tone="teal"
                isDark={isDark}
              />
            </section>

            <section className="grid gap-5">
              <article
                className={`rounded-3xl border p-5 shadow-sm sm:p-6 ${panelClasses(
                  isDark
                )}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className={`text-base font-extrabold ${pageHeadingClass}`}>
                      Course risk snapshot
                    </h2>
                    <p className={`mt-1 text-sm ${pageMutedClass}`}>
                      Counts are based on available sample student-course
                      records.
                    </p>
                  </div>
                  <ShieldCheck className="h-5 w-5 text-indigo-500" />
                </div>

                <div className="mt-6 space-y-5">
                  {["High", "Moderate", "Low"].map((risk) => {
                    const count = riskCounts[risk] || 0;
                    const max = Math.max(1, ...Object.values(riskCounts));

                    return (
                      <button
                        type="button"
                        key={risk}
                        onClick={() => goToStudents({ risk })}
                        className="block w-full text-left"
                      >
                        <div className="mb-2 flex items-center justify-between gap-3">
                          <span
                            className={`text-sm font-semibold ${pageMutedClass}`}
                          >
                            {risk}
                          </span>
                          <span
                            className={`text-sm font-extrabold ${pageHeadingClass}`}
                          >
                            {count}
                          </span>
                        </div>
                        <div
                          className={`h-2 overflow-hidden rounded-full ${
                            isDark ? "bg-slate-800" : "bg-slate-100"
                          }`}
                        >
                          <div
                            className={`h-full rounded-full ${
                              risk === "High"
                                ? "bg-rose-500"
                                : risk === "Moderate"
                                  ? "bg-amber-500"
                                  : "bg-emerald-500"
                            }`}
                            style={{ width: `${(count / max) * 100}%` }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>

                <p className={`mt-5 text-xs leading-5 ${pageMutedClass}`}>
                  These are sample course-record counts, not official risk
                  classifications. Select a row to filter the student list.
                </p>
              </article>
            </section>

            <section
              className={`rounded-3xl border p-5 shadow-sm sm:p-6 ${panelClasses(
                isDark
              )}`}
            >
              <h2 className={`text-base font-extrabold ${pageHeadingClass}`}>
                Quick access
              </h2>
              <p className={`mt-1 text-sm ${pageMutedClass}`}>
                Open the programme area you want to review.
              </p>

              <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  {
                    label: "Review students",
                    note: "Profiles, courses and risk labels",
                    icon: GraduationCap,
                    to: "/dashboard/admin/students",
                  },
                  {
                    label: "Review courses",
                    note: "Enrolments and assigned TAs",
                    icon: BookOpen,
                    to: "/dashboard/admin/courses",
                  },
                  {
                    label: "Manage TAs",
                    note: "Add, assign or deactivate demo accounts",
                    icon: UsersRound,
                    to: "/dashboard/admin/assistants",
                  },
                  {
                    label: "Open audit log",
                    note: "Admin changes and TA activity",
                    icon: ClipboardList,
                    to: "/dashboard/admin/audit-log",
                  },
                ].map((item) => {
                  const Icon = item.icon;

                  return (
                    <button
                      type="button"
                      key={item.label}
                      onClick={() => navigate(item.to)}
                      className={`rounded-2xl border p-4 text-left transition ${
                        isDark
                          ? "border-slate-800 bg-slate-950/50 hover:border-indigo-400/40"
                          : "border-slate-200 bg-slate-50 hover:border-indigo-300"
                      }`}
                    >
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-white">
                        <Icon className="h-5 w-5" />
                      </div>
                      <p
                        className={`mt-4 text-sm font-extrabold ${pageHeadingClass}`}
                      >
                        {item.label}
                      </p>
                      <p
                        className={`mt-1 text-xs leading-5 ${pageMutedClass}`}
                      >
                        {item.note}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>
          </>
        )}

        {page === "students" && (
          <div className="space-y-5">
            <section
              className={`rounded-3xl border p-5 shadow-sm sm:p-6 ${panelClasses(
                isDark
              )}`}
            >
              <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
                <div>
                  <h2 className={`text-base font-extrabold ${pageHeadingClass}`}>
                    Student directory
                  </h2>
                  <p className={`mt-1 text-sm ${pageMutedClass}`}>
                    {filteredStudents.length} matching sample student
                    {filteredStudents.length === 1 ? "" : "s"}
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <label className="relative">
                    <Search
                      className={`absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ${pageMutedClass}`}
                    />
                    <input
                      type="search"
                      value={studentSearch}
                      onChange={(event) => setStudentSearch(event.target.value)}
                      placeholder="Search name, ID, email..."
                      className={`h-11 w-full rounded-xl border pl-9 pr-3 text-sm outline-none sm:w-64 ${inputClasses(
                        isDark
                      )}`}
                    />
                  </label>

                  <select
                    value={studentRiskFilter}
                    onChange={(event) => {
                      setStudentRiskFilter(event.target.value);
                      setSelectedStudentIds([]);
                    }}
                    className={`h-11 rounded-xl border px-3 text-sm outline-none ${inputClasses(
                      isDark
                    )}`}
                    aria-label="Filter students by course risk"
                  >
                    <option value="All">All risk labels</option>
                    <option value="High">High</option>
                    <option value="Moderate">Moderate</option>
                    <option value="Low">Low</option>
                  </select>

                  <select
                    value={studentCourseFilter}
                    onChange={(event) => {
                      setStudentCourseFilter(event.target.value);
                      setSelectedStudentIds([]);
                    }}
                    className={`h-11 rounded-xl border px-3 text-sm outline-none ${inputClasses(
                      isDark
                    )}`}
                    aria-label="Filter students by course"
                  >
                    <option value="All">All courses</option>
                    {courses.map((course) => (
                      <option key={course.code} value={course.code}>
                        {course.code}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div
                className={`mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4 ${
                  isDark ? "border-slate-800" : "border-slate-200"
                }`}
              >
                <label
                  className={`flex cursor-pointer items-center gap-2 text-sm ${pageMutedClass}`}
                >
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    disabled={filteredStudents.length === 0}
                    onChange={toggleVisibleSelection}
                    className="h-4 w-4 accent-indigo-600"
                  />
                  Select visible students ({filteredStudents.length})
                </label>

                <div className="flex flex-wrap items-center gap-3">
                  <span className={`text-xs font-bold ${pageMutedClass}`}>
                    {selectedStudentIds.length} selected
                  </span>

                  <button
                    type="button"
                    disabled={selectedStudentIds.length === 0}
                    onClick={handleCopySelectedEmails}
                    className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-extrabold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                      isDark
                        ? "border-indigo-400/30 text-indigo-200 hover:bg-indigo-400/10"
                        : "border-indigo-200 text-indigo-700 hover:bg-indigo-50"
                    }`}
                  >
                    <Copy className="h-4 w-4" />
                    Copy emails
                  </button>
                </div>
              </div>
            </section>

            <section
              className={`overflow-hidden rounded-3xl border shadow-sm ${panelClasses(
                isDark
              )}`}
            >
              <div className="overflow-x-auto">
                <table className="w-full min-w-[950px] text-left">
                  <thead>
                    <tr
                      className={`border-b text-[10px] uppercase tracking-wider ${tableHeadClass} ${
                        isDark ? "border-slate-800" : "border-slate-100"
                      }`}
                    >
                      <th className="px-5 py-3 font-bold">
                        <span className="sr-only">Select</span>
                      </th>
                      <th className="px-5 py-3 font-bold">Student</th>
                      <th className="px-5 py-3 font-bold">
                        Courses and course risk
                      </th>
                      <th className="px-5 py-3 font-bold">Contact</th>
                      <th className="px-5 py-3 font-bold">Details</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredStudents.map((student) => (
                      <tr
                        key={student.id}
                        className={`border-b transition ${tableRowClass} ${
                          isDark ? "border-slate-800" : "border-slate-100"
                        }`}
                      >
                        <td className="px-5 py-4">
                          <input
                            type="checkbox"
                            checked={selectedStudentIds.includes(student.id)}
                            onChange={() => toggleStudentSelection(student.id)}
                            className="h-4 w-4 accent-indigo-600"
                            aria-label={`Select ${student.name}`}
                          />
                        </td>

                        <td className="px-5 py-4">
                          <p
                            className={`text-sm font-bold ${pageHeadingClass}`}
                          >
                            {student.name}
                          </p>
                          <p className={`mt-1 text-xs ${pageMutedClass}`}>
                            {student.rollNo}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex max-w-[520px] flex-wrap gap-2">
                            {student.courses.map((course) => (
                              <span
                                key={`${student.id}-${course.code}`}
                                className={`inline-flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold ${
                                  isDark
                                    ? "border-slate-700 bg-slate-950/70 text-slate-200"
                                    : "border-slate-200 bg-white text-slate-700"
                                }`}
                                title={course.name}
                              >
                                {course.code}
                                <RiskBadge
                                  risk={course.riskLevel}
                                  isDark={isDark}
                                />
                              </span>
                            ))}
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <p className={`text-xs ${pageHeadingClass}`}>
                            {student.email || "Email not available"}
                          </p>
                          <p className={`mt-1 text-xs ${pageMutedClass}`}>
                            {student.phone || "Phone not available"}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <button
                            type="button"
                            onClick={() => setSelectedStudent(student)}
                            className={`rounded-xl border px-3 py-2 text-xs font-bold ${
                              isDark
                                ? "border-indigo-400/30 text-indigo-200 hover:bg-indigo-400/10"
                                : "border-indigo-200 text-indigo-700 hover:bg-indigo-50"
                            }`}
                          >
                            View profile
                          </button>
                        </td>
                      </tr>
                    ))}

                    {filteredStudents.length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-5 py-12 text-center">
                          <p
                            className={`text-sm font-bold ${pageHeadingClass}`}
                          >
                            No matching students
                          </p>
                          <p className={`mt-1 text-xs ${pageMutedClass}`}>
                            Try changing the search text or filters.
                          </p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {page === "courses" && (
          <section
            className={`overflow-hidden rounded-3xl border shadow-sm ${panelClasses(
              isDark
            )}`}
          >
            <div className="border-b border-inherit p-5 sm:p-6">
              <h2 className={`text-base font-extrabold ${pageHeadingClass}`}>
                Course directory
              </h2>
              <p className={`mt-1 text-sm ${pageMutedClass}`}>
                Risk labels and counts use the available sample course records.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[950px] text-left">
                <thead>
                  <tr
                    className={`border-b text-[10px] uppercase tracking-wider ${tableHeadClass} ${
                      isDark ? "border-slate-800" : "border-slate-100"
                    }`}
                  >
                    <th className="px-5 py-3 font-bold">Course</th>
                    <th className="px-5 py-3 font-bold">Students</th>
                    <th className="px-5 py-3 font-bold">
                      Course risk labels
                    </th>
                    <th className="px-5 py-3 font-bold">Assigned TAs</th>
                    <th className="px-5 py-3 font-bold">Action</th>
                  </tr>
                </thead>

                <tbody>
                  {courses.map((course) => {
                    const courseStudents = students.filter((student) =>
                      student.courses.some(
                        (record) => record.code === course.code
                      )
                    );

                    const courseTAs = directory.tas.filter(
                      (ta) => ta.courseCode === course.code
                    );

                    const courseRiskCounts = {
                      High: 0,
                      Moderate: 0,
                      Low: 0,
                    };

                    courseStudents.forEach((student) => {
                      const record = student.courses.find(
                        (item) => item.code === course.code
                      );
                      if (!record) return;

                      const risk = normalizeRisk(record.riskLevel);
                      courseRiskCounts[risk] += 1;
                    });

                    return (
                      <tr
                        key={course.code}
                        className={`border-b transition ${tableRowClass} ${
                          isDark ? "border-slate-800" : "border-slate-100"
                        }`}
                      >
                        <td className="px-5 py-4">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-500">
                            {course.code}
                          </p>
                          <p
                            className={`mt-1 text-sm font-bold ${pageHeadingClass}`}
                          >
                            {course.name}
                          </p>
                          <p className={`mt-1 text-xs ${pageMutedClass}`}>
                            {course.credits ?? "—"} credits
                          </p>
                        </td>

                        <td
                          className={`px-5 py-4 text-sm font-bold ${pageHeadingClass}`}
                        >
                          {courseStudents.length}
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex flex-wrap gap-2">
                            {["High", "Moderate", "Low"].map((risk) => (
                              <span
                                key={risk}
                                className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-[10px] font-bold ${riskBadgeClasses(
                                  risk,
                                  isDark
                                )}`}
                              >
                                {risk}: {courseRiskCounts[risk]}
                              </span>
                            ))}
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          {courseTAs.length > 0 ? (
                            <div className="space-y-1">
                              {courseTAs.slice(0, 2).map((ta) => (
                                <p
                                  key={ta.id}
                                  className={`text-xs font-semibold ${pageHeadingClass}`}
                                >
                                  {ta.name}
                                  {!isActive(ta) && (
                                    <span className={`ml-1 ${pageMutedClass}`}>
                                      (Inactive)
                                    </span>
                                  )}
                                </p>
                              ))}
                              {courseTAs.length > 2 && (
                                <p className={`text-xs ${pageMutedClass}`}>
                                  +{courseTAs.length - 2} more
                                </p>
                              )}
                            </div>
                          ) : (
                            <span className={`text-xs ${pageMutedClass}`}>
                              No active TA assigned
                            </span>
                          )}
                        </td>

                        <td className="px-5 py-4">
                          <button
                            type="button"
                            onClick={() => setSelectedCourseForTAs(course)}
                            className={`rounded-xl border px-3 py-2 text-xs font-bold ${
                              isDark
                                ? "border-indigo-400/30 text-indigo-200 hover:bg-indigo-400/10"
                                : "border-indigo-200 text-indigo-700 hover:bg-indigo-50"
                            }`}
                          >
                            View TAs ({courseTAs.length})
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {page === "assistants" && (
          <section
            className={`overflow-hidden rounded-3xl border shadow-sm ${panelClasses(
              isDark
            )}`}
          >
            <div className="border-b border-inherit p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className={`text-base font-extrabold ${pageHeadingClass}`}>
                    TA directory
                  </h2>
                  <p className={`mt-1 text-sm ${pageMutedClass}`}>
                    {activeTAs.length} active TA
                    {activeTAs.length === 1 ? "" : "s"} · inactive records are
                    retained
                  </p>
                </div>

                <span
                  className={`rounded-full border px-3 py-1.5 text-xs font-bold ${
                    isDark
                      ? "border-indigo-400/25 bg-indigo-400/10 text-indigo-200"
                      : "border-indigo-200 bg-indigo-50 text-indigo-800"
                  }`}
                >
                  One current course per TA in this demo
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left">
                <thead>
                  <tr
                    className={`border-b text-[10px] uppercase tracking-wider ${tableHeadClass} ${
                      isDark ? "border-slate-800" : "border-slate-100"
                    }`}
                  >
                    <th className="px-5 py-3 font-bold">TA</th>
                    <th className="px-5 py-3 font-bold">TA ID</th>
                    <th className="px-5 py-3 font-bold">Assigned course</th>
                    <th className="px-5 py-3 font-bold">Status</th>
                    <th className="px-5 py-3 font-bold">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {directory.tas.map((ta) => (
                    <tr
                      key={ta.id}
                      className={`border-b transition ${tableRowClass} ${
                        isDark ? "border-slate-800" : "border-slate-100"
                      }`}
                    >
                      <td className="px-5 py-4">
                        <p
                          className={`text-sm font-bold ${pageHeadingClass}`}
                        >
                          {ta.name}
                        </p>
                        <p className={`mt-1 text-xs ${pageMutedClass}`}>
                          {ta.email}
                        </p>
                      </td>
                      <td
                        className={`px-5 py-4 text-xs font-semibold ${pageHeadingClass}`}
                      >
                        {ta.id}
                      </td>
                      <td className="px-5 py-4">
                        <p
                          className={`text-xs font-bold ${pageHeadingClass}`}
                        >
                          {ta.courseCode || "Unassigned"}
                        </p>
                        <p className={`mt-1 text-xs ${pageMutedClass}`}>
                          {ta.courseName || "No current course"}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                            isActive(ta)
                              ? isDark
                                ? "bg-emerald-400/10 text-emerald-200"
                                : "bg-emerald-50 text-emerald-800"
                              : isDark
                                ? "bg-slate-800 text-slate-300"
                                : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {isActive(ta) ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setTAModalState({
                                open: true,
                                record: ta,
                                courseCode: ta.courseCode || "",
                              })
                            }
                            className={`rounded-xl border px-3 py-2 text-xs font-bold ${
                              isDark
                                ? "border-indigo-400/30 text-indigo-200 hover:bg-indigo-400/10"
                                : "border-indigo-200 text-indigo-700 hover:bg-indigo-50"
                            }`}
                          >
                            {isActive(ta) ? "Edit assignment" : "Reassign"}
                          </button>

                          {isActive(ta) && (
                            <button
                              type="button"
                              onClick={() => setTAToRemove(ta)}
                              className={`rounded-xl border px-3 py-2 text-xs font-bold ${
                                isDark
                                  ? "border-rose-400/30 text-rose-200 hover:bg-rose-400/10"
                                  : "border-rose-200 text-rose-700 hover:bg-rose-50"
                              }`}
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}

                  {directory.tas.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-5 py-10 text-center">
                        <p className={`text-sm ${pageMutedClass}`}>
                          No TA directory records yet.
                        </p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div
              className={`border-t p-4 text-xs leading-5 ${
                isDark
                  ? "border-slate-800 text-slate-400"
                  : "border-slate-100 text-slate-500"
              }`}
            >
              Removing a TA deactivates the account and unassigns the course.
              The TA record and previous activity are retained.
            </div>
          </section>
        )}

        {page === "admin-team" && (
          <section
            className={`overflow-hidden rounded-3xl border shadow-sm ${panelClasses(
              isDark
            )}`}
          >
            <div className="border-b border-inherit p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className={`text-base font-extrabold ${pageHeadingClass}`}>
                    Administrator directory
                  </h2>
                  <p className={`mt-1 text-sm ${pageMutedClass}`}>
                    {activeAdmins.length} active admin
                    {activeAdmins.length === 1 ? "" : "s"}
                  </p>
                </div>
                <span
                  className={`rounded-full border px-3 py-1.5 text-xs font-bold ${
                    isDark
                      ? "border-indigo-400/25 bg-indigo-400/10 text-indigo-200"
                      : "border-indigo-200 bg-indigo-50 text-indigo-800"
                  }`}
                >
                  Each admin should use their own account
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[750px] text-left">
                <thead>
                  <tr
                    className={`border-b text-[10px] uppercase tracking-wider ${tableHeadClass} ${
                      isDark ? "border-slate-800" : "border-slate-100"
                    }`}
                  >
                    <th className="px-5 py-3 font-bold">Administrator</th>
                    <th className="px-5 py-3 font-bold">Admin ID</th>
                    <th className="px-5 py-3 font-bold">Status</th>
                    <th className="px-5 py-3 font-bold">Action</th>
                  </tr>
                </thead>

                <tbody>
                  {directory.admins.map((admin) => (
                    <tr
                      key={admin.id}
                      className={`border-b transition ${tableRowClass} ${
                        isDark ? "border-slate-800" : "border-slate-100"
                      }`}
                    >
                      <td className="px-5 py-4">
                        <p
                          className={`text-sm font-bold ${pageHeadingClass}`}
                        >
                          {admin.name}
                        </p>
                        <p className={`mt-1 text-xs ${pageMutedClass}`}>
                          {admin.email}
                        </p>
                      </td>
                      <td
                        className={`px-5 py-4 text-xs font-semibold ${pageHeadingClass}`}
                      >
                        {admin.id}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                            isActive(admin)
                              ? isDark
                                ? "bg-emerald-400/10 text-emerald-200"
                                : "bg-emerald-50 text-emerald-800"
                              : isDark
                                ? "bg-slate-800 text-slate-300"
                                : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {isActive(admin) ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <button
                          type="button"
                          disabled={
                            isActive(admin) &&
                            normalizeToken(admin.id) ===
                              normalizeToken(user?.id)
                          }
                          onClick={() => handleToggleAdmin(admin)}
                          className={`rounded-xl border px-3 py-2 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-50 ${
                            isActive(admin)
                              ? isDark
                                ? "border-rose-400/30 text-rose-200 hover:bg-rose-400/10"
                                : "border-rose-200 text-rose-700 hover:bg-rose-50"
                              : isDark
                                ? "border-indigo-400/30 text-indigo-200 hover:bg-indigo-400/10"
                                : "border-indigo-200 text-indigo-700 hover:bg-indigo-50"
                          }`}
                        >
                          {isActive(admin) ? "Deactivate" : "Reactivate"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div
              className={`border-t p-4 text-xs leading-5 ${
                isDark
                  ? "border-slate-800 text-slate-400"
                  : "border-slate-100 text-slate-500"
              }`}
            >
              The signed-in admin and the last active admin cannot be
              deactivated. Passwords are not shown in this directory.
            </div>
          </section>
        )}

        {page === "audit-log" && (
          <section
            className={`overflow-hidden rounded-3xl border shadow-sm ${panelClasses(
              isDark
            )}`}
          >
            <div className="border-b border-inherit p-5 sm:p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className={`text-base font-extrabold ${pageHeadingClass}`}>
                    Audit log
                  </h2>
                  <p className={`mt-1 text-sm ${pageMutedClass}`}>
                    {filteredAuditRows.length} matching record
                    {filteredAuditRows.length === 1 ? "" : "s"}
                  </p>
                </div>

                <label className="relative">
                  <Search
                    className={`absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ${pageMutedClass}`}
                  />
                  <input
                    type="search"
                    value={auditSearch}
                    onChange={(event) => setAuditSearch(event.target.value)}
                    placeholder="Search log..."
                    className={`h-11 w-full rounded-xl border pl-9 pr-3 text-sm outline-none sm:w-72 ${inputClasses(
                      isDark
                    )}`}
                  />
                </label>
              </div>
            </div>

            {filteredAuditRows.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[900px] text-left">
                  <thead>
                    <tr
                      className={`border-b text-[10px] uppercase tracking-wider ${tableHeadClass} ${
                        isDark ? "border-slate-800" : "border-slate-100"
                      }`}
                    >
                      <th className="px-5 py-3 font-bold">Source</th>
                      <th className="px-5 py-3 font-bold">Action</th>
                      <th className="px-5 py-3 font-bold">Actor</th>
                      <th className="px-5 py-3 font-bold">Target</th>
                      <th className="px-5 py-3 font-bold">Date</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredAuditRows.map((entry) => (
                      <tr
                        key={entry.id}
                        className={`border-b transition ${tableRowClass} ${
                          isDark ? "border-slate-800" : "border-slate-100"
                        }`}
                      >
                        <td className="px-5 py-4">
                          <span
                            className={`rounded-full border px-2.5 py-1 text-[10px] font-bold ${
                              entry.source === "Admin change"
                                ? isDark
                                  ? "border-indigo-400/30 bg-indigo-400/10 text-indigo-200"
                                  : "border-indigo-200 bg-indigo-50 text-indigo-800"
                                : isDark
                                  ? "border-violet-400/30 bg-violet-400/10 text-violet-200"
                                  : "border-violet-200 bg-violet-50 text-violet-800"
                            }`}
                          >
                            {entry.source}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <p
                            className={`text-xs font-bold ${pageHeadingClass}`}
                          >
                            {entry.action}
                          </p>
                          {entry.details && (
                            <p
                              className={`mt-1 max-w-md text-xs leading-5 ${pageMutedClass}`}
                            >
                              {entry.details}
                            </p>
                          )}
                        </td>
                        <td
                          className={`px-5 py-4 text-xs ${pageHeadingClass}`}
                        >
                          {entry.actorName}
                        </td>
                        <td
                          className={`px-5 py-4 text-xs ${pageHeadingClass}`}
                        >
                          {entry.target}
                        </td>
                        <td className={`px-5 py-4 text-xs ${pageMutedClass}`}>
                          {formatDate(entry.timestamp)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-6">
                <div
                  className={`rounded-2xl border p-5 ${
                    isDark
                      ? "border-slate-800 bg-slate-950/60"
                      : "border-slate-200 bg-slate-50"
                  }`}
                >
                  <p className={`text-sm font-bold ${pageHeadingClass}`}>
                    No audit records yet
                  </p>
                  <p className={`mt-2 text-sm leading-6 ${pageMutedClass}`}>
                    Admin changes made from this dashboard and available TA
                    activity will appear here.
                  </p>
                </div>
              </div>
            )}

            <div
              className={`border-t p-4 text-xs leading-5 ${
                isDark
                  ? "border-slate-800 text-slate-400"
                  : "border-slate-100 text-slate-500"
              }`}
            >
              This audit log is stored locally in this browser.
            </div>
          </section>
        )}

        <div
          className={`flex flex-wrap items-center justify-between gap-2 px-1 text-xs ${pageMutedClass}`}
        >
          <span>Signed in as {user?.name || "Administrator"}</span>
          <span>
            {students.length} sample students · {courses.length} sample courses
          </span>
        </div>
      </div>

      {taModalState.open && page === "assistants" && (
        <TAManagementModal
          theme={theme}
          courses={courses}
          initial={taModalState.record}
          initialCourseCode={taModalState.courseCode}
          onClose={() =>
            setTAModalState({
              open: false,
              record: null,
              courseCode: "",
            })
          }
          onSave={handleSaveTA}
        />
      )}

      {adminModalOpen && (
        <AdminManagementModal
          theme={theme}
          onClose={() => setAdminModalOpen(false)}
          onSave={handleAddAdmin}
        />
      )}

      {taToRemove && (
        <ConfirmModal
          theme={theme}
          title="Remove this TA assignment?"
          message={`${taToRemove.name} will be marked inactive and unassigned from ${
            taToRemove.courseCode || "the current course"
          }. The TA record and previous support history will be retained.`}
          confirmLabel="Remove TA"
          onCancel={() => setTAToRemove(null)}
          onConfirm={handleRemoveTA}
        />
      )}

      {selectedStudent && (
        <StudentDetailsModal
          theme={theme}
          student={selectedStudent}
          activities={taActivities}
          onClose={() => setSelectedStudent(null)}
        />
      )}

      {selectedCourseForTAs && (
        <CourseTAsModal
          theme={theme}
          course={selectedCourseForTAs}
          tas={directory.tas.filter(
            (ta) => ta.courseCode === selectedCourseForTAs.code
          )}
          onClose={() => setSelectedCourseForTAs(null)}
          onAssign={() => {
            const courseCode = selectedCourseForTAs.code;
            setSelectedCourseForTAs(null);
            navigate("/dashboard/admin/assistants");
            setTAModalState({
              open: true,
              record: null,
              courseCode,
            });
          }}
        />
      )}
    </>
  );
}