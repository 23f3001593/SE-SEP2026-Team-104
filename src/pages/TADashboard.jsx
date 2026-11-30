import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  CircleHelp,
  ClipboardList,
  Copy,
  ExternalLink,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LockKeyhole,
  LogOut,
  Mail,
  Menu,
  Moon,
  Phone,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  Users,
  X,
} from "lucide-react";
import { apiRequest } from "../api.js";

const THEME_STORAGE_KEY = "northstar-dashboard-theme";

const DOCUMENTS = [
  {
    title: "Project Guide",
    description: "Project guide and implementation information.",
    href: "https://docs.google.com/document/d/1zxrON2MB2U0X17fe7bxECVJ8MfVbHEjUvEYS_Se6Fnc/edit?tab=t.0",
    icon: FileText,
  },
  {
    title: "Student Handbook",
    description: "Student handbook and programme information.",
    href: "https://docs.google.com/document/u/1/d/e/2PACX-1vRxGnnDCVAO3KX2CGtMIcJQuDrAasVk2JHbDxkjsGrTP5ShhZK8N6ZSPX89lexKx86QPAUswSzGLsOA/pub",
    icon: GraduationCap,
  },
  {
    title: "Project Resources",
    description: "Video resources for the project.",
    href: "https://www.youtube.com/playlist?list=PLrZ_OxhVU-splNNRJs6xc0r6DSRt_zbhL",
    icon: BookOpen,
  },
];

function readSavedTheme() {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === "dark";
  } catch {
    return false;
  }
}

function normalizeRisk(value) {
  const risk = String(value ?? "").trim().toLowerCase();

  if (["low", "safe", "on track"].includes(risk)) return "Low";
  if (["moderate", "medium", "needs attention"].includes(risk)) {
    return "Moderate";
  }
  if (["high", "at risk", "critical"].includes(risk)) return "High";

  return "Not assessed";
}

function getRiskClasses(risk, isDark) {
  const normalizedRisk = normalizeRisk(risk);

  if (normalizedRisk === "Low") {
    return isDark
      ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-200"
      : "border-emerald-200 bg-emerald-50 text-emerald-800";
  }

  if (normalizedRisk === "Moderate") {
    return isDark
      ? "border-amber-400/30 bg-amber-400/10 text-amber-200"
      : "border-amber-200 bg-amber-50 text-amber-800";
  }

  if (normalizedRisk === "High") {
    return isDark
      ? "border-rose-400/30 bg-rose-400/10 text-rose-200"
      : "border-rose-200 bg-rose-50 text-rose-800";
  }

  return isDark
    ? "border-slate-600 bg-slate-800 text-slate-200"
    : "border-slate-200 bg-slate-100 text-slate-700";
}

function RiskBadge({ risk, isDark }) {
  const normalizedRisk = normalizeRisk(risk);

  const dotColor =
    normalizedRisk === "Low"
      ? "bg-emerald-500"
      : normalizedRisk === "Moderate"
        ? "bg-amber-500"
        : normalizedRisk === "High"
          ? "bg-rose-500"
          : "bg-slate-400";

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs font-bold ${getRiskClasses(
        normalizedRisk,
        isDark
      )}`}
    >
      <span className={`h-2 w-2 rounded-full ${dotColor}`} />
      {normalizedRisk}
    </span>
  );
}

function getInitials(name = "") {
  return String(name)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

function scoreLabel(assessment) {
  if (assessment?.applicable === false) {
    return "Not applicable";
  }

  if (
    !assessment ||
    assessment.score === null ||
    assessment.score === undefined
  ) {
    return "Not recorded";
  }

  // Backend max score nahi bhej raha, isliye /100 assume nahi kar rahe.
  return String(assessment.score);
}

function eligibilityLabel(value) {
  if (value === true) return "Eligible";
  if (value === false) return "Not eligible";

  if (value === null || value === undefined || value === "") {
    return "Not recorded";
  }

  return String(value);
}

function formatBackendKey(key) {
  return String(key)
    .replace(/_/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function displayBackendValue(value) {
  if (value === null || value === undefined || value === "") {
    return "Not recorded";
  }

  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }

  if (Array.isArray(value)) {
    return value.length
      ? value.map(displayBackendValue).join(", ")
      : "None";
  }

  if (typeof value === "object") {
    const entries = Object.entries(value);

    return entries.length
      ? entries
        .map(
          ([key, nestedValue]) =>
            `${formatBackendKey(key)}: ${displayBackendValue(nestedValue)}`
        )
        .join("; ")
      : "None";
  }

  return String(value);
}

async function copyTextToClipboard(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const textArea = document.createElement("textarea");
  textArea.value = text;
  textArea.style.position = "fixed";
  textArea.style.opacity = "0";
  document.body.appendChild(textArea);
  textArea.select();

  const copied = document.execCommand("copy");
  document.body.removeChild(textArea);

  if (!copied) {
    throw new Error("Copy failed");
  }
}

function ModalFrame({
  isDark,
  title,
  subtitle,
  onClose,
  children,
  width = "max-w-2xl",
}) {
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/65 p-3 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ta-modal-title"
        className={`max-h-[92vh] w-full ${width} overflow-y-auto rounded-[1.75rem] border shadow-2xl ${isDark
          ? "border-slate-700 bg-slate-950 text-slate-100"
          : "border-slate-200 bg-white text-slate-900"
          }`}
        style={{ colorScheme: isDark ? "dark" : "light" }}
      >
        <div
          className={`sticky top-0 z-10 flex items-start justify-between gap-4 border-b px-5 py-4 backdrop-blur ${isDark
            ? "border-slate-800 bg-slate-950/95"
            : "border-slate-100 bg-white/95"
            }`}
        >
          <div>
            <h2
              id="ta-modal-title"
              className={`text-lg font-extrabold ${isDark ? "text-white" : "text-slate-900"
                }`}
            >
              {title}
            </h2>

            {subtitle && (
              <p
                className={`mt-1 text-sm ${isDark ? "text-slate-300" : "text-slate-600"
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
            className={`rounded-xl p-2 transition ${isDark
              ? "text-slate-300 hover:bg-slate-800 hover:text-white"
              : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
          >
            <X size={19} />
          </button>
        </div>

        {children}
      </div>
    </div>
  );
}

function PasswordModal({ isDark, onClose, onSave }) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const fieldClasses = isDark
    ? "border-slate-700 bg-slate-900 text-slate-100 placeholder:text-slate-400"
    : "border-slate-300 bg-white text-slate-900 placeholder:text-slate-500";

  async function handleSubmit(event) {
    event.preventDefault();

    if (isSaving) return;

    if (newPassword.length < 8) {
      setError("The new password must contain at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("The new password and confirmation do not match.");
      return;
    }

    setError("");
    setIsSaving(true);

    try {
      await onSave({ currentPassword, newPassword });
      onClose(true);
    } catch (requestError) {
      setError(requestError.message || "Could not update the password.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <ModalFrame
      isDark={isDark}
      title="Change password"
      subtitle="Choose a password with at least 8 characters."
      onClose={() => onClose(false)}
      width="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4 p-5">
        <label className="block">
          <span className="mb-1.5 block text-sm font-bold">
            Current password
          </span>
          <input
            required
            type="password"
            autoComplete="current-password"
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            className={`w-full rounded-xl border px-3.5 py-3 text-sm outline-none focus:border-indigo-500 ${fieldClasses}`}
          />
        </label>

        <label className="block">
          <span className="mb-1.5 block text-sm font-bold">New password</span>
          <input
            required
            type="password"
            autoComplete="new-password"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            className={`w-full rounded-xl border px-3.5 py-3 text-sm outline-none focus:border-indigo-500 ${fieldClasses}`}
          />
        </label>

        <label className="block">
          <span className="mb-1.5 block text-sm font-bold">
            Confirm new password
          </span>
          <input
            required
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            className={`w-full rounded-xl border px-3.5 py-3 text-sm outline-none focus:border-indigo-500 ${fieldClasses}`}
          />
        </label>

        {error && (
          <p
            className={`rounded-xl px-3 py-2 text-sm font-semibold ${isDark
              ? "bg-rose-400/10 text-rose-200"
              : "bg-rose-50 text-rose-800"
              }`}
          >
            {error}
          </p>
        )}

        <div
          className={`flex justify-end gap-3 border-t pt-4 ${isDark ? "border-slate-800" : "border-slate-200"
            }`}
        >
          <button
            type="button"
            onClick={() => onClose(false)}
            className={`rounded-xl px-4 py-2.5 text-sm font-bold ${isDark
              ? "bg-slate-800 text-slate-100 hover:bg-slate-700"
              : "bg-slate-100 text-slate-800 hover:bg-slate-200"
              }`}
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={isSaving}
            className="rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSaving ? "Updating…" : "Update password"}
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}

function StudentProfileModal({
  student,
  isDark,
  onClose,
  isLoading = false,
  error = "",
}) {
  const surface = isDark
    ? "border-slate-700 bg-slate-900"
    : "border-slate-200 bg-slate-50";

  const muted = isDark ? "text-slate-300" : "text-slate-600";

  const assessments = [
    ["GAA", student.assessments?.gaa],
    ["OPPE 1", student.assessments?.oppe1],
    ["OPPE 2", student.assessments?.oppe2],
    ["ET", student.assessments?.endTerm],
  ];

  const eligibilityItems = [
    ["OPPE eligibility", student.courseProgress?.oppe_eligibility],
    ["End-term eligibility", student.courseProgress?.end_sem_eligibility],
  ];

  const riskEntries =
    student.riskInformation &&
      typeof student.riskInformation === "object" &&
      !Array.isArray(student.riskInformation)
      ? Object.entries(student.riskInformation)
      : [];

  const selectedCourses = Array.isArray(student.selectedCourses)
    ? student.selectedCourses
    : [];

  const selectedProjects = Array.isArray(student.selectedProjects)
    ? student.selectedProjects
    : [];

  const rawProgress = student.progress;

  const progress =
    rawProgress === null ||
      rawProgress === undefined ||
      rawProgress === "" ||
      !Number.isFinite(Number(rawProgress))
      ? null
      : Math.min(100, Math.max(0, Number(rawProgress)));

  return (
    <ModalFrame
      isDark={isDark}
      title="Student profile"
      subtitle={`${student.rollNo} · ${student.courseCode}`}
      onClose={onClose}
      width="max-w-5xl"
    >
      <div className="grid gap-5 p-5 md:grid-cols-2">
        {isLoading && (
          <p
            role="status"
            className={`md:col-span-2 rounded-xl border px-3 py-2.5 text-sm ${surface} ${muted}`}
          >
            Loading student details and course assessments…
          </p>
        )}

        {error && (
          <p
            role="alert"
            className="md:col-span-2 rounded-xl border border-rose-300 bg-rose-50 px-3 py-2.5 text-sm font-semibold text-rose-800"
          >
            {error}
          </p>
        )}
        <section className={`rounded-3xl border p-5 ${surface}`}>
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-lg font-extrabold text-white">
              {getInitials(student.name)}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3
                  className={`text-xl font-extrabold ${isDark ? "text-white" : "text-slate-900"
                    }`}
                >
                  {student.name}
                </h3>
                <RiskBadge risk={student.riskLevel} isDark={isDark} />
              </div>

              <p className={`mt-1 text-sm ${muted}`}>{student.rollNo}</p>
            </div>
          </div>

          <div className="mt-5 space-y-3">
            <div
              className={`flex items-center gap-3 rounded-xl border p-3 text-sm ${surface}`}
            >
              <Mail size={16} className="shrink-0 text-indigo-500" />
              <span className="break-all">
                {student.email || "Email not available"}
              </span>
            </div>

            <div
              className={`flex items-center gap-3 rounded-xl border p-3 text-sm ${surface}`}
            >
              <Phone size={16} className="shrink-0 text-violet-500" />
              <span>{student.phone || "Phone not available"}</span>
            </div>

            <div
              className={`flex items-center gap-3 rounded-xl border p-3 text-sm ${surface}`}
            >
              <BookOpen size={16} className="shrink-0 text-cyan-500" />
              <span>
                {student.courseCode} ·{" "}
                {student.courseName || "Assigned course"}
              </span>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className={`rounded-2xl border p-4 ${surface}`}>
              <p className={`text-xs font-semibold ${muted}`}>
                Course progress
              </p>
              <p className="mt-1 text-2xl font-extrabold">
                {progress === null ? "Not provided" : `${progress}%`}
              </p>
            </div>

            <div className={`rounded-2xl border p-4 ${surface}`}>
              <p className={`text-xs font-semibold ${muted}`}>Course code</p>
              <p className="mt-1 text-2xl font-extrabold">
                {student.courseCode}
              </p>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              ["Level", student.level],
              ["Courses completed", student.coursesCompleted],
              ["Projects completed", student.projectsCompleted],
            ].map(([label, value]) => (
              <div key={label} className={`rounded-2xl border p-4 ${surface}`}>
                <p className={`text-xs font-semibold ${muted}`}>{label}</p>
                <p className="mt-1 text-lg font-extrabold">
                  {displayBackendValue(value)}
                </p>
              </div>
            ))}
          </div>

          {progress === null ? (
            <p className={`mt-5 rounded-xl border px-3 py-2.5 text-xs leading-5 ${surface} ${muted}`}>
              The TA API does not provide a course-progress percentage.
            </p>
          ) : (
            <div
              className={`mt-5 h-2.5 overflow-hidden rounded-full ${isDark ? "bg-slate-800" : "bg-slate-200"
                }`}
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-indigo-500"
                style={{ width: `${progress}%` }}
              />
            </div>
          )}
        </section>

        <section className={`rounded-3xl border p-5 ${surface}`}>
          <div className="flex items-center gap-2">
            <ClipboardList className="text-indigo-500" size={19} />
            <h3 className="font-extrabold">Course assessment snapshot</h3>
          </div>

          <p className={`mt-2 text-xs ${muted}`}>
            Only assessment values returned by the backend are shown. Missing values
            are labelled Not recorded.
          </p>

          <div className="mt-4 grid grid-cols-2 gap-3">
            {assessments.map(([label, assessment]) => (
              <div key={label} className={`rounded-2xl border p-4 ${surface}`}>
                <p className={`text-xs font-semibold ${muted}`}>{label}</p>
                <p className="mt-1 text-lg font-extrabold">
                  {scoreLabel(assessment)}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-5">
            <p className={`text-xs font-bold uppercase tracking-wide ${muted}`}>
              Eligibility
            </p>

            <div className="mt-3 grid grid-cols-2 gap-3">
              {eligibilityItems.map(([label, value]) => (
                <div
                  key={label}
                  className={`rounded-2xl border p-4 ${surface}`}
                >
                  <p className={`text-xs font-semibold ${muted}`}>{label}</p>
                  <p className="mt-1 text-sm font-extrabold">
                    {eligibilityLabel(value)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className={`rounded-3xl border p-5 md:col-span-2 ${surface}`}>
          <div className="flex items-center gap-2">
            <ShieldCheck className="text-indigo-500" size={19} />
            <h3 className="font-extrabold">Risk information</h3>
          </div>

          {riskEntries.length === 0 ? (
            <p className={`mt-3 text-sm ${muted}`}>
              No risk details returned.
            </p>
          ) : (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {riskEntries.map(([key, value]) => (
                <div
                  key={key}
                  className={`rounded-2xl border p-4 ${surface}`}
                >
                  <p className={`text-xs font-semibold ${muted}`}>
                    {formatBackendKey(key)}
                  </p>
                  <p className="mt-1 text-sm font-bold">
                    {displayBackendValue(value)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className={`rounded-3xl border p-5 md:col-span-2 ${surface}`}>
          <div className="flex items-center gap-2">
            <BookOpen className="text-indigo-500" size={19} />
            <h3 className="font-extrabold">Selected courses and projects</h3>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {[
              ["Selected course codes", selectedCourses],
              ["Selected project codes", selectedProjects],
            ].map(([label, codes]) => (
              <div key={label} className={`rounded-2xl border p-4 ${surface}`}>
                <p className={`text-xs font-semibold ${muted}`}>{label}</p>

                {codes.length === 0 ? (
                  <p className={`mt-2 text-sm ${muted}`}>None recorded</p>
                ) : (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {codes.map((code, index) => (
                      <span
                        key={`${String(code)}-${index}`}
                        className={`rounded-full border px-3 py-1.5 text-xs font-bold ${surface}`}
                      >
                        {displayBackendValue(code)}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

      </div>
    </ModalFrame>
  );
}

function StatCard({
  title,
  value,
  hint,
  icon: Icon,
  color,
  isDark,
  onClick,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group rounded-3xl border p-5 text-left shadow-sm transition hover:-translate-y-1 hover:shadow-lg ${isDark
        ? "border-slate-800 bg-slate-900 hover:border-slate-700"
        : "border-slate-200 bg-white hover:border-indigo-200"
        }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p
            className={`text-sm font-semibold ${isDark ? "text-slate-300" : "text-slate-600"
              }`}
          >
            {title}
          </p>

          <p
            className={`mt-2 text-3xl font-extrabold tracking-tight ${isDark ? "text-white" : "text-slate-900"
              }`}
          >
            {value}
          </p>

          <p
            className={`mt-1 text-xs ${isDark ? "text-slate-400" : "text-slate-600"
              }`}
          >
            {hint}
          </p>
        </div>

        <span
          className={`flex h-12 w-12 items-center justify-center rounded-2xl ${color}`}
        >
          <Icon size={21} />
        </span>
      </div>

      <div className="mt-4 flex items-center gap-1 text-xs font-extrabold text-indigo-500">
        View students
        <ArrowRight
          size={13}
          className="transition group-hover:translate-x-1"
        />
      </div>
    </button>
  );
}

export default function TADashboard({ user, onLogout }) {
  const [taProfile, setTaProfile] = useState(null);
  const [courseRecords, setCourseRecords] = useState([]);
  const [apiStudents, setApiStudents] = useState([]);
  const [allApiStudents, setAllApiStudents] = useState([]);
  const [studentFilterLoading, setStudentFilterLoading] = useState(false);
  const [studentFilterError, setStudentFilterError] = useState("");
  const [atRiskStudents, setAtRiskStudents] = useState(null);

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [isDark, setIsDark] = useState(readSavedTheme);
  const [activeView, setActiveView] = useState("overview");
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [riskFilter, setRiskFilter] = useState("All");
  const [selectedIds, setSelectedIds] = useState([]);

  const [profileStudent, setProfileStudent] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState("");

  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [toast, setToast] = useState("");

  const assignedCourse = useMemo(() => {
    const courseCode = taProfile?.course_code;

    if (!courseCode) return null;

    const normalizedCode = String(courseCode).trim().toUpperCase();

    return (
      courseRecords.find(
        (course) =>
          String(course.course_code ?? "").trim().toUpperCase() ===
          normalizedCode
      ) ?? null
    );
  }, [taProfile?.course_code, courseRecords]);

  const assignedCourseCode = taProfile?.course_code
    ? String(taProfile.course_code).trim().toUpperCase()
    : "Unassigned";

  const assignedCourseName =
    assignedCourse?.course_name ??
    (taProfile?.course_code
      ? "Course name unavailable"
      : "No course assigned");

  const taName = taProfile?.name ?? user?.name ?? "Teaching Assistant";

  const taId =
    taProfile?.roll_no ??
    user?.login_id ??
    user?.id ??
    user?.rollNo ??
    "—";

  const taEmail = taProfile?.email ?? "Email not available";

  const students = useMemo(
    () =>
      apiStudents.map((student, index) => ({
        ...student,
        id: String(student.roll_no ?? `student-${index + 1}`),
        rollNo: student.roll_no ?? `STU-${index + 1}`,
        courseCode: assignedCourseCode,
        courseName: assignedCourseName,

        level: student.level ?? null,
        coursesCompleted: student.courses_completed ?? null,
        projectsCompleted: student.projects_completed ?? null,
        riskInformation: student.risk_information ?? null,

        riskLevel: normalizeRisk(
          student.risk_information?.risk_level ?? student.risk
        ),

        // Backend course-progress percentage nahi deta.
        progress: null,
        assessments: null,
      })),
    [apiStudents, assignedCourseCode, assignedCourseName]
  );

  const riskCounts = useMemo(() => {
    const counts = {
      Low: 0,
      Moderate: 0,
      High: 0,
    };

    allApiStudents.forEach((student) => {
      const risk = normalizeRisk(
        student.risk_information?.risk_level ?? student.risk
      );

      if (Object.prototype.hasOwnProperty.call(counts, risk)) {
        counts[risk] += 1;
      }
    });

    // Backend ka dedicated at-risk route High-risk students return karta hai.
    if (Array.isArray(atRiskStudents)) {
      counts.High = atRiskStudents.length;
    }

    return counts;
  }, [allApiStudents, atRiskStudents]);

  useEffect(() => {
    let cancelled = false;

    async function loadTADashboard() {
      setIsLoading(true);
      setLoadError("");

      const [
        profileResult,
        coursesResult,
        studentsResult,
        atRiskResult,
      ] = await Promise.allSettled([
        apiRequest("/ta/profile"),
        apiRequest("/ta/courses"),
        apiRequest("/ta/students"),
        apiRequest("/ta/students/at-risk"),
      ]);

      if (cancelled) return;

      const failures = [];

      if (profileResult.status === "fulfilled") {
        setTaProfile(profileResult.value);
      } else {
        setTaProfile(null);
        failures.push(
          `Profile: ${profileResult.reason?.message ?? "request failed"}`
        );
      }

      if (coursesResult.status === "fulfilled") {
        setCourseRecords(
          Array.isArray(coursesResult.value) ? coursesResult.value : []
        );
      } else {
        setCourseRecords([]);
        failures.push(
          `Course: ${coursesResult.reason?.message ?? "request failed"}`
        );
      }

      if (studentsResult.status === "fulfilled") {
        setAllApiStudents(
          Array.isArray(studentsResult.value) ? studentsResult.value : []
        );
      } else {
        setAllApiStudents([]);
        failures.push(
          `Students: ${studentsResult.reason?.message ?? "request failed"}`
        );
      }

      if (atRiskResult.status === "fulfilled") {
        setAtRiskStudents(
          Array.isArray(atRiskResult.value) ? atRiskResult.value : []
        );
      } else {
        // Risk count falls back to the full student list.
        setAtRiskStudents(null);
        failures.push(
          `At-risk students: ${atRiskResult.reason?.message ?? "request failed"}`
        );
      }

      setLoadError(failures.join(" | "));
      setIsLoading(false);
    }

    loadTADashboard();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    if (riskFilter === "All") {
      setApiStudents(allApiStudents);
      setStudentFilterError("");
      setStudentFilterLoading(false);

      return () => {
        cancelled = true;
      };
    }

    // UI label "Moderate" hai, backend filter value "medium" leta hai.
    const backendRisk =
      riskFilter === "Moderate" ? "medium" : riskFilter.toLowerCase();

    setApiStudents([]);
    setStudentFilterError("");
    setStudentFilterLoading(true);

    apiRequest(`/ta/students?risk=${encodeURIComponent(backendRisk)}`)
      .then((result) => {
        if (!cancelled) {
          setApiStudents(Array.isArray(result) ? result : []);
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setApiStudents([]);
          setStudentFilterError(
            error.message || "Could not load students for this risk filter."
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setStudentFilterLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [riskFilter, allApiStudents]);

  useEffect(() => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? "dark" : "light");
    } catch {
      // The selected theme remains active for the current page.
    }
  }, [isDark]);

  useEffect(() => {
    if (!toast) return undefined;

    const timeout = window.setTimeout(() => setToast(""), 3500);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const filteredStudents = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    return students.filter((student) => {
      return (
        !query ||
        String(student.name ?? "").toLowerCase().includes(query) ||
        String(student.rollNo ?? "").toLowerCase().includes(query) ||
        String(student.email ?? "").toLowerCase().includes(query)
      );
    });
  }, [students, searchTerm]);

  const selectedStudents = students.filter((student) =>
    selectedIds.includes(student.id)
  );

  const allVisibleSelected =
    filteredStudents.length > 0 &&
    filteredStudents.every((student) => selectedIds.includes(student.id));

  const pageInfo = {
    overview: {
      title: "Overview",
      subtitle: "Your course at a glance",
    },
    students: {
      title: "Students",
      subtitle: `Students assigned to ${assignedCourseCode}`,
    },
    help: {
      title: "Help & Support",
      subtitle: "Frequently asked questions and programme resources",
    },
  };

  const currentPage = pageInfo[activeView] ?? pageInfo.overview;
  const studentListLoading = isLoading || studentFilterLoading;
  const muted = isDark ? "text-slate-300" : "text-slate-600";
  const panel = isDark
    ? "border-slate-800 bg-slate-900"
    : "border-slate-200 bg-white";

  function showMessage(message) {
    setToast(message);
  }

  async function openStudentProfile(student) {
    setProfileStudent(student);
    setProfileError("");
    setProfileLoading(true);

    const detailPath = `/ta/students/${encodeURIComponent(student.rollNo)}`;

    try {
      const [detailsResult, progressResult] = await Promise.allSettled([
        apiRequest(detailPath),
        apiRequest(`${detailPath}/progress`),
      ]);

      if (detailsResult.status === "rejected") {
        throw detailsResult.reason;
      }

      const details = detailsResult.value;

      const progressResponse =
        progressResult.status === "fulfilled"
          ? progressResult.value
          : null;

      // Separate progress endpoint fail ho toh detail endpoint ke progress se fallback.
      const progressData =
        progressResponse?.progress ?? details.progress ?? {};

      const assignedProgress =
        progressData.assigned_course_progress ?? null;

      if (progressResult.status === "rejected") {
        setProfileError(
          `Student details loaded, but progress request failed: ${progressResult.reason?.message ?? "request failed"
          }`
        );
      } else {
        setProfileError("");
      }

      setProfileStudent((current) => {
        if (!current || current.rollNo !== student.rollNo) {
          return current;
        }

        return {
          ...current,
          id: String(details.roll_no ?? student.id),
          rollNo: details.roll_no ?? student.rollNo,
          name: details.name ?? student.name,
          email: details.email ?? student.email,
          phone: details.phone ?? student.phone ?? null,

          level: details.level ?? student.level ?? null,
          coursesCompleted:
            details.courses_completed ??
            student.coursesCompleted ??
            null,
          projectsCompleted:
            details.projects_completed ??
            student.projectsCompleted ??
            null,

          riskLevel: normalizeRisk(
            details.risk_information?.risk_level ??
            details.risk ??
            student.riskLevel
          ),
          riskInformation:
            details.risk_information ??
            progressResponse?.risk_information ??
            student.riskInformation ??
            null,

          courseCode:
            assignedProgress?.course_code ??
            progressResponse?.course_code ??
            assignedCourseCode,
          courseName: assignedCourseName,

          // Backend percentage nahi bhejta; percentage invent nahi kar rahe.
          progress: null,

          courseProgress: assignedProgress,
          selectedCourses: progressData.selected_courses ?? [],
          selectedProjects: progressData.selected_projects ?? [],

          assessments: assignedProgress
            ? {
              gaa: { score: assignedProgress.gaa_score },
              oppe1: { score: assignedProgress.oppe1_score },
              oppe2: { score: assignedProgress.oppe2_score },
              endTerm: { score: assignedProgress.et_score },
            }
            : null,
        };
      });
    } catch (error) {
      setProfileError(
        error.message || "Could not load the student profile."
      );
    } finally {
      setProfileLoading(false);
    }
  }

  function changeView(view) {
    if (view === "students") {
      setSearchTerm("");
      setRiskFilter("All");
      setSelectedIds([]);
    }

    setActiveView(view);
    setMobileSidebarOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openStudentsWithRisk(risk) {
    setActiveView("students");
    setRiskFilter(risk);
    setSearchTerm("");
    setSelectedIds([]);
    setMobileSidebarOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function toggleStudentSelection(studentId) {
    setSelectedIds((current) =>
      current.includes(studentId)
        ? current.filter((id) => id !== studentId)
        : [...current, studentId]
    );
  }

  function toggleVisibleSelection() {
    const visibleIds = filteredStudents.map((student) => student.id);

    setSelectedIds((current) => {
      if (allVisibleSelected) {
        return current.filter((id) => !visibleIds.includes(id));
      }

      return Array.from(new Set([...current, ...visibleIds]));
    });
  }

  async function copySelectedEmails() {
    const emails = Array.from(
      new Set(
        selectedStudents
          .map((student) => String(student.email ?? "").trim())
          .filter(Boolean)
      )
    );

    if (emails.length === 0) {
      showMessage("Select students with available email addresses.");
      return;
    }

    try {
      await copyTextToClipboard(emails.join(", "));
      showMessage(
        `${emails.length} email address${emails.length === 1 ? "" : "es"} copied.`
      );
    } catch {
      showMessage(
        "Unable to copy the email addresses. Check browser clipboard permissions."
      );
    }
  }

  async function saveTAPassword({ currentPassword, newPassword }) {
    await apiRequest("/change-password", {
      method: "PUT",
      body: JSON.stringify({
        current_password: currentPassword,
        new_password: newPassword,
      }),
    });
  }

  function handleSignOut() {
    if (onLogout) {
      onLogout();
      return;
    }

    window.location.assign("/");
  }

  const navItems = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "students", label: "Students", icon: Users },
    { id: "help", label: "Help & Support", icon: CircleHelp },
  ];

  const faqItems = [
    {
      question: "Which students can I view?",
      answer: `The Students page displays learners assigned to your course, ${assignedCourseCode}.`,
    },
    {
      question: "How can I filter students by risk category?",
      answer:
        "Use the All, Low, Moderate, or High filter above the student list.",
    },
    {
      question: "How can I copy student email addresses?",
      answer:
        "Apply a risk filter, select the required students, and choose Copy emails.",
    },
  ];

  return (
    <div
      data-ta-theme={isDark ? "dark" : "light"}
      style={{ colorScheme: isDark ? "dark" : "light" }}
      className={`min-h-screen transition-colors duration-200 ${isDark
        ? "bg-[#0b1020] text-slate-100"
        : "bg-[#f5f7fc] text-slate-900"
        }`}
    >
      {mobileSidebarOpen && (
        <button
          type="button"
          onClick={() => setMobileSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/60 lg:hidden"
          aria-label="Close sidebar"
        />
      )}

      <div className="flex min-h-screen">
        <aside
          className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r transition-transform duration-300 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${mobileSidebarOpen ? "translate-x-0" : "-translate-x-full"
            } ${isDark
              ? "border-slate-800 bg-slate-950 text-white"
              : "border-slate-800 bg-[#11162c] text-white"
            }`}
        >
          <div className="flex items-center gap-3 px-5 py-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 text-white shadow-lg shadow-indigo-500/25">
              <GraduationCap size={25} />
            </div>

            <div>
              <p className="font-extrabold tracking-tight text-white">
                IITM BS
              </p>
              <p className="text-xs text-slate-300">TA workspace</p>
            </div>
          </div>

          <div
            className={`mx-4 rounded-2xl border p-4 ${isDark
              ? "border-indigo-400/30 bg-indigo-400/10"
              : "border-indigo-300/30 bg-indigo-400/10"
              }`}
          >
            <p className="text-xs font-bold uppercase tracking-wider text-indigo-100">
              Assigned course
            </p>
            <p className="mt-1 font-extrabold text-white">
              {assignedCourseCode}
            </p>
            <p className="mt-0.5 text-xs text-indigo-100">
              {assignedCourseName}
            </p>
          </div>

          <nav className="mt-6 flex-1 space-y-1 px-3">
            <p className="mb-2 px-3 text-xs font-bold uppercase tracking-wider text-slate-300">
              Workspace
            </p>

            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeView === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => changeView(item.id)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-left text-sm font-bold transition ${active
                    ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-950/30"
                    : "text-slate-200 hover:bg-white/10 hover:text-white"
                    }`}
                >
                  <Icon size={18} />
                  <span className="flex-1">{item.label}</span>
                  {active && <ChevronRight size={16} />}
                </button>
              );
            })}
          </nav>

          <div className="space-y-2 border-t border-white/10 p-4">
            <button
              type="button"
              onClick={() => setShowPasswordModal(true)}
              className="flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-bold text-slate-200 transition hover:bg-white/10 hover:text-white"
            >
              <LockKeyhole size={18} />
              Change password
            </button>

            <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 text-sm font-extrabold text-white">
                {getInitials(taName)}
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-extrabold text-white">
                  {taName}
                </p>
                <p className="truncate text-xs text-slate-300">
                  TA ID: {taId}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSignOut}
              className="flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-bold text-rose-300 transition hover:bg-rose-500/10 hover:text-rose-200"
            >
              <LogOut size={18} />
              Sign out
            </button>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <header
            className={`sticky top-0 z-30 border-b px-4 py-3 backdrop-blur-xl md:px-8 ${isDark
              ? "border-slate-800 bg-[#0b1020]/95 text-slate-100"
              : "border-slate-200 bg-white/95 text-slate-900"
              }`}
          >
            <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileSidebarOpen(true)}
                  className={`rounded-xl p-2 lg:hidden ${isDark
                    ? "text-slate-200 hover:bg-slate-800"
                    : "text-slate-700 hover:bg-slate-100"
                    }`}
                  aria-label="Open sidebar"
                >
                  <Menu size={20} />
                </button>

                <div className="min-w-0">
                  <p
                    className={`hidden text-xs font-bold uppercase tracking-wider sm:block ${isDark ? "text-indigo-300" : "text-indigo-700"
                      }`}
                  >
                    TA workspace · {assignedCourseCode}
                  </p>
                  <h1
                    className={`truncate text-lg font-extrabold md:text-xl ${isDark ? "text-white" : "text-slate-900"
                      }`}
                  >
                    {currentPage.title}
                  </h1>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <div
                  className={`hidden items-center gap-2 rounded-full border px-3 py-2 text-xs font-bold sm:flex ${isDark
                    ? "border-slate-700 bg-slate-900 text-slate-200"
                    : "border-slate-200 bg-white text-slate-700"
                    }`}
                >
                  <BookOpen size={14} className="text-indigo-500" />
                  {assignedCourseCode}
                </div>

                <button
                  type="button"
                  onClick={() => setIsDark((current) => !current)}
                  aria-label={
                    isDark ? "Switch to light mode" : "Switch to dark mode"
                  }
                  title={isDark ? "Switch to light mode" : "Switch to dark mode"}
                  className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${isDark
                    ? "border-slate-700 bg-slate-900 text-slate-100 hover:bg-slate-800"
                    : "border-slate-200 bg-white text-slate-800 hover:bg-slate-100"
                    }`}
                >
                  {isDark ? (
                    <Sun size={17} className="text-amber-400" />
                  ) : (
                    <Moon size={17} className="text-indigo-600" />
                  )}
                  <span>{isDark ? "Light mode" : "Dark mode"}</span>
                </button>
              </div>
            </div>
          </header>

          <main className="mx-auto max-w-[1440px] space-y-6 p-4 md:p-8">
            <p className={`text-sm ${muted}`}>{currentPage.subtitle}</p>
            {isLoading && (
              <div
                role="status"
                className={`rounded-2xl border px-4 py-3 text-sm ${panel} ${muted}`}
              >
                Loading TA profile, assigned course and students…
              </div>
            )}

            {loadError && (
              <div
                role="alert"
                className={`rounded-2xl border px-4 py-3 text-sm ${isDark
                  ? "border-amber-400/30 bg-amber-400/10 text-amber-100"
                  : "border-amber-200 bg-amber-50 text-amber-900"
                  }`}
              >
                Some TA data could not be loaded: {loadError}
              </div>
            )}

            {activeView === "overview" && (
              <div className="space-y-6">
                <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 p-6 text-white shadow-xl shadow-indigo-900/20 md:p-9">
                  <div className="pointer-events-none absolute -right-12 -top-16 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
                  <div className="pointer-events-none absolute -bottom-24 right-1/3 h-56 w-56 rounded-full bg-cyan-300/20 blur-3xl" />

                  <div className="relative grid gap-8 md:grid-cols-[1.25fr,0.75fr] md:items-center">
                    <div>
                      <div className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/15 px-3 py-1.5 text-xs font-bold text-white">
                        <Sparkles size={14} />
                        Teaching Assistant workspace
                      </div>

                      <h2 className="mt-5 text-3xl font-black tracking-tight text-white md:text-4xl">
                        Welcome back, {taName.split(" ")[0]}!
                      </h2>

                      <p className="mt-3 max-w-2xl text-sm leading-6 text-white md:text-base">
                        Manage student progress and contact information for
                        your assigned course.
                      </p>

                      <button
                        type="button"
                        onClick={() => changeView("students")}
                        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-extrabold text-indigo-800 shadow-md transition hover:-translate-y-0.5"
                      >
                        <Users size={17} />
                        View students
                      </button>
                    </div>

                    <div className="rounded-3xl border border-white/30 bg-white/15 p-5 text-white backdrop-blur-md">
                      <p className="text-xs font-bold uppercase tracking-widest text-white">
                        Your profile
                      </p>

                      <div className="mt-4 flex items-center gap-3">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/25 text-lg font-extrabold text-white">
                          {getInitials(taName)}
                        </div>

                        <div className="min-w-0">
                          <p className="truncate text-lg font-extrabold text-white">
                            {taName}
                          </p>
                          <p className="truncate text-sm text-white">
                            TA ID: {taId}
                          </p>
                        </div>
                      </div>

                      <div className="mt-5 space-y-3 border-t border-white/25 pt-4 text-sm text-white">
                        <div className="flex items-center gap-2">
                          <BookOpen size={16} />
                          <span>
                            {assignedCourseCode} · {assignedCourseName}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 break-all">
                          <Mail size={15} />
                          <span>{taEmail}</span>
                        </div>

                        <div className="flex items-center gap-2">
                          <Phone size={15} />
                          <span>
                            Phone: {displayBackendValue(taProfile?.phone)}
                          </span>
                        </div>
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/25 pt-4">
                        {[
                          ["Credits", assignedCourse?.credits],
                          ["Prerequisite 1", assignedCourse?.prereq_1],
                          ["Prerequisite 2", assignedCourse?.prereq_2],
                          ["Corequisite 1", assignedCourse?.coreq_1],
                          ["Corequisite 2", assignedCourse?.coreq_2],
                        ].map(([label, value]) => (
                          <div
                            key={label}
                            className="rounded-2xl border border-white/15 bg-white/10 p-3"
                          >
                            <p className="text-xs font-semibold text-indigo-100">
                              {label}
                            </p>
                            <p className="mt-1 text-sm font-bold text-white">
                              {displayBackendValue(value)}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </section>

                <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <StatCard
                    title="Total students"
                    value={allApiStudents.length}
                    hint={`Assigned to ${assignedCourseCode}`}
                    icon={Users}
                    color="bg-indigo-500/10 text-indigo-500"
                    isDark={isDark}
                    onClick={() => openStudentsWithRisk("All")}
                  />

                  <StatCard
                    title="Low risk"
                    value={riskCounts.Low}
                    hint="View this group"
                    icon={ShieldCheck}
                    color="bg-emerald-500/10 text-emerald-500"
                    isDark={isDark}
                    onClick={() => openStudentsWithRisk("Low")}
                  />

                  <StatCard
                    title="Moderate risk"
                    value={riskCounts.Moderate}
                    hint="View this group"
                    icon={Activity}
                    color="bg-amber-500/10 text-amber-500"
                    isDark={isDark}
                    onClick={() => openStudentsWithRisk("Moderate")}
                  />

                  <StatCard
                    title="High risk"
                    value={riskCounts.High}
                    hint="View this group"
                    icon={AlertTriangle}
                    color="bg-rose-500/10 text-rose-500"
                    isDark={isDark}
                    onClick={() => openStudentsWithRisk("High")}
                  />
                </section>

                <section className={`rounded-3xl border p-5 shadow-sm md:p-6 ${panel}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-extrabold">
                        Course risk summary
                      </h3>
                      <p className={`mt-1 text-sm ${muted}`}>
                        Risk distribution for {assignedCourseCode}
                      </p>
                    </div>

                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-500">
                      <Activity size={20} />
                    </div>
                  </div>

                  <div className="mt-6 space-y-5">
                    {[
                      {
                        label: "Low",
                        count: riskCounts.Low,
                        color: "bg-emerald-500",
                      },
                      {
                        label: "Moderate",
                        count: riskCounts.Moderate,
                        color: "bg-amber-500",
                      },
                      {
                        label: "High",
                        count: riskCounts.High,
                        color: "bg-rose-500",
                      },
                    ].map((item) => {
                      const percentage =
                        allApiStudents.length === 0
                          ? 0
                          : Math.round((item.count / allApiStudents.length) * 100);

                      return (
                        <button
                          key={item.label}
                          type="button"
                          onClick={() => openStudentsWithRisk(item.label)}
                          className="w-full text-left"
                        >
                          <div className="mb-2 flex items-center justify-between text-sm">
                            <span className="font-bold">{item.label}</span>
                            <span className={muted}>
                              {item.count} students · {percentage}%
                            </span>
                          </div>

                          <div
                            className={`h-2.5 overflow-hidden rounded-full ${isDark ? "bg-slate-800" : "bg-slate-100"
                              }`}
                          >
                            <div
                              className={`h-full rounded-full ${item.color}`}
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => changeView("students")}
                    className="mt-6 inline-flex items-center gap-2 text-sm font-extrabold text-indigo-500"
                  >
                    Open student list <ArrowRight size={15} />
                  </button>
                </section>
              </div>
            )}

            {activeView === "students" && (
              <div className="space-y-5">
                <section>
                  <h2 className="text-2xl font-extrabold">Your students</h2>
                  <p className={`mt-1 text-sm ${muted}`}>
                    Students assigned to {assignedCourseCode}.
                  </p>
                </section>

                <section className={`rounded-3xl border p-4 shadow-sm md:p-5 ${panel}`}>
                  <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                    <div className="relative w-full xl:max-w-sm">
                      <Search
                        size={17}
                        className={`absolute left-3 top-1/2 -translate-y-1/2 ${muted}`}
                      />
                      <input
                        value={searchTerm}
                        onChange={(event) => setSearchTerm(event.target.value)}
                        placeholder="Search name, roll number or email"
                        className={`w-full rounded-xl border py-3 pl-10 pr-3 text-sm outline-none focus:border-indigo-500 ${isDark
                          ? "border-slate-700 bg-slate-950 text-slate-100 placeholder:text-slate-400"
                          : "border-slate-300 bg-white text-slate-900 placeholder:text-slate-500"
                          }`}
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {["All", "Low", "Moderate", "High"].map((risk) => {
                        const active = riskFilter === risk;

                        return (
                          <button
                            key={risk}
                            type="button"
                            aria-pressed={active}
                            onClick={() => {
                              setRiskFilter(risk);
                              setSelectedIds([]);
                            }}
                            className={`rounded-full px-3.5 py-2 text-xs font-extrabold transition ${active
                              ? "bg-indigo-600 text-white"
                              : isDark
                                ? "bg-slate-800 text-slate-200 hover:bg-slate-700"
                                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                              }`}
                          >
                            {risk}
                            {risk === "Low" && ` · ${riskCounts.Low}`}
                            {risk === "Moderate" &&
                              ` · ${riskCounts.Moderate}`}
                            {risk === "High" && ` · ${riskCounts.High}`}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div
                    className={`mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4 ${isDark ? "border-slate-800" : "border-slate-200"
                      }`}
                  >
                    <label
                      className={`flex cursor-pointer items-center gap-2 text-sm ${muted}`}
                    >
                      <input
                        type="checkbox"
                        checked={allVisibleSelected}
                        disabled={studentListLoading || filteredStudents.length === 0}
                        onChange={toggleVisibleSelection}
                        className="h-4 w-4 accent-indigo-600"
                      />
                      Select visible students ({filteredStudents.length})
                    </label>

                    <div className="flex flex-wrap items-center gap-3">
                      <span className={`text-xs font-bold ${muted}`}>
                        {selectedIds.length} selected
                      </span>

                      <button
                        type="button"
                        disabled={selectedIds.length === 0}
                        onClick={copySelectedEmails}
                        className="inline-flex items-center gap-2 rounded-xl border border-indigo-500/30 px-3 py-2 text-xs font-extrabold text-indigo-500 transition hover:bg-indigo-500/10 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Copy size={14} />
                        Copy emails
                      </button>
                    </div>
                  </div>
                </section>

                {studentFilterError && (
                  <div
                    role="alert"
                    className={`rounded-2xl border px-4 py-3 text-sm ${isDark
                      ? "border-rose-400/30 bg-rose-400/10 text-rose-200"
                      : "border-rose-200 bg-rose-50 text-rose-800"
                      }`}
                  >
                    Could not load this risk group: {studentFilterError}
                  </div>
                )}

                <section className={`overflow-hidden rounded-3xl border shadow-sm ${panel}`}>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[1100px] border-collapse text-left">
                      <thead
                        className={
                          isDark
                            ? "bg-slate-950 text-slate-300"
                            : "bg-slate-50 text-slate-600"
                        }
                      >
                        <tr className="text-xs uppercase tracking-wider">
                          <th className="px-5 py-4">
                            <span className="sr-only">Select</span>
                          </th>
                          <th className="px-4 py-4">Student</th>
                          <th className="px-4 py-4">Level</th>
                          <th className="px-4 py-4">Email</th>
                          <th className="px-4 py-4">Completed</th>
                          <th className="px-4 py-4">Progress</th>
                          <th className="px-4 py-4">Risk</th>
                          <th className="px-5 py-4 text-right">Profile</th>
                        </tr>
                      </thead>

                      <tbody>
                        {studentListLoading && (
                          <tr>
                            <td colSpan="8" className="px-5 py-14 text-center">
                              <p className={`text-sm ${muted}`}>Loading assigned students…</p>
                            </td>
                          </tr>
                        )}
                        {filteredStudents.map((student) => (
                          <tr
                            key={student.id}
                            onClick={() => openStudentProfile(student)}
                            className={`cursor-pointer border-t transition ${isDark
                              ? "border-slate-800 hover:bg-slate-800/60"
                              : "border-slate-200 hover:bg-indigo-50"
                              }`}
                          >
                            <td
                              className="px-5 py-4"
                              onClick={(event) => event.stopPropagation()}
                            >
                              <input
                                type="checkbox"
                                checked={selectedIds.includes(student.id)}
                                onChange={() =>
                                  toggleStudentSelection(student.id)
                                }
                                className="h-4 w-4 accent-indigo-600"
                                aria-label={`Select ${student.name}`}
                              />
                            </td>

                            <td className="px-4 py-4">
                              <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-xs font-extrabold text-white">
                                  {getInitials(student.name)}
                                </div>

                                <div>
                                  <p className="font-extrabold">
                                    {student.name}
                                  </p>
                                  <p className={`mt-0.5 text-xs ${muted}`}>
                                    {student.rollNo}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className={`px-4 py-4 text-sm ${muted}`}>
                              {displayBackendValue(student.level)}
                            </td>

                            <td className={`px-4 py-4 text-sm ${muted}`}>
                              {student.email || "Email not available"}
                            </td>
                            <td className={`px-4 py-4 text-xs ${muted}`}>
                              <div>
                                Courses:{" "}
                                {displayBackendValue(student.courses_completed)}
                              </div>
                              <div className="mt-1">
                                Projects:{" "}
                                {displayBackendValue(student.projects_completed)}
                              </div>
                            </td>

                            <td className="px-4 py-4">
                              {student.progress === null || student.progress === undefined ? (
                                <span className={`text-xs ${muted}`}>Not provided by API</span>
                              ) : (
                                <div className="flex items-center gap-2">
                                  <div
                                    className={`h-2 w-24 overflow-hidden rounded-full ${isDark ? "bg-slate-800" : "bg-slate-200"
                                      }`}
                                  >
                                    <div
                                      className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-indigo-500"
                                      style={{
                                        width: `${Math.min(
                                          100,
                                          Math.max(0, Number(student.progress) || 0)
                                        )}%`,
                                      }}
                                    />
                                  </div>

                                  <span className="text-xs font-extrabold">
                                    {student.progress}%
                                  </span>
                                </div>
                              )}
                            </td>

                            <td className="px-4 py-4">
                              <RiskBadge
                                risk={student.riskLevel}
                                isDark={isDark}
                              />
                            </td>

                            <td className="px-5 py-4 text-right">
                              <button
                                type="button"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  openStudentProfile(student);
                                }}
                                className={`rounded-xl px-3 py-2 text-xs font-extrabold ${isDark
                                  ? "bg-indigo-400/10 text-indigo-200 hover:bg-indigo-400/20"
                                  : "bg-indigo-50 text-indigo-800 hover:bg-indigo-100"
                                  }`}
                              >
                                Open profile
                              </button>
                            </td>
                          </tr>
                        ))}

                        {!studentListLoading && filteredStudents.length === 0 && (
                          <tr>
                            <td colSpan="6" className="px-5 py-14 text-center">
                              <Users className={`mx-auto ${muted}`} size={28} />
                              <p className="mt-3 font-extrabold">
                                No students found
                              </p>
                              <p className={`mt-1 text-sm ${muted}`}>
                                Adjust the search or risk filter and try again.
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

            {activeView === "help" && (
              <div className="grid gap-5 xl:grid-cols-2">
                <section className={`rounded-3xl border p-6 shadow-sm ${panel}`}>
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-500">
                    <CircleHelp size={23} />
                  </div>

                  <h2 className="mt-4 text-xl font-extrabold">
                    Frequently asked questions
                  </h2>

                  <div className="mt-5 space-y-3">
                    {faqItems.map((item) => (
                      <details
                        key={item.question}
                        className={`group rounded-2xl border p-4 ${isDark
                          ? "border-slate-700 bg-slate-950"
                          : "border-slate-200 bg-slate-50"
                          }`}
                      >
                        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-extrabold">
                          <span>{item.question}</span>
                          <ChevronRight
                            size={17}
                            className="shrink-0 transition group-open:rotate-90"
                          />
                        </summary>

                        <p className={`mt-3 text-sm leading-6 ${muted}`}>
                          {item.answer}
                        </p>
                      </details>
                    ))}
                  </div>
                </section>

                <section className={`rounded-3xl border p-6 shadow-sm ${panel}`}>
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-fuchsia-500/10 text-fuchsia-500">
                    <BookOpen size={23} />
                  </div>

                  <h2 className="mt-4 text-xl font-extrabold">
                    Documentation and resources
                  </h2>

                  <div className="mt-5 space-y-3">
                    {DOCUMENTS.map((document) => {
                      const Icon = document.icon;

                      return (
                        <a
                          key={document.title}
                          href={document.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`block rounded-2xl border p-4 transition hover:-translate-y-0.5 hover:border-indigo-400 ${isDark
                            ? "border-slate-700 bg-slate-950"
                            : "border-slate-200 bg-slate-50"
                            }`}
                        >
                          <div className="flex items-start gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-500">
                              <Icon size={19} />
                            </div>

                            <div className="min-w-0 flex-1">
                              <h3 className="font-extrabold">
                                {document.title}
                              </h3>
                              <p className={`mt-1 text-sm ${muted}`}>
                                {document.description}
                              </p>
                              <span className="mt-3 inline-flex items-center gap-2 text-xs font-bold text-indigo-500">
                                Open resource
                                <ExternalLink size={14} />
                              </span>
                            </div>
                          </div>
                        </a>
                      );
                    })}
                  </div>
                </section>
              </div>
            )}
          </main>
        </div>
      </div>

      {profileStudent && (
        <StudentProfileModal
          student={profileStudent}
          isDark={isDark}
          onClose={() => setProfileStudent(null)}
          isLoading={profileLoading}
          error={profileError}
        />
      )}

      {showPasswordModal && (
        <PasswordModal
          isDark={isDark}
          onSave={saveTAPassword}
          onClose={(updated) => {
            setShowPasswordModal(false);

            if (updated) {
              showMessage("Password updated successfully.");
            }
          }}
        />
      )}

      {toast && (
        <div className="fixed bottom-5 right-5 z-[100] flex max-w-sm items-start gap-3 rounded-2xl bg-slate-950 px-4 py-3 text-sm font-bold text-white shadow-2xl">
          <CheckCircle2
            className="mt-0.5 shrink-0 text-emerald-400"
            size={18}
          />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}