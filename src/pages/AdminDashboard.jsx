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
import { apiRequest } from "../api.js";

const ASSESSMENTS = [
  ["GAA", "gaa"],
  ["OPPE 1", "oppe1"],
  ["OPPE 2", "oppe2"],
  ["End-term", "endTerm"],
];

const PAGE_DETAILS = {
  overview: {
    title: "Programme overview",
    description: "A cross-programme snapshot of student risk, courses, TAs, and admins.",
  },
  students: {
    title: "Students",
    description: "Review student profiles, courses, and risk statuses.",
  },
  courses: {
    title: "Courses",
    description: "Review course enrolments, risk labels, and assigned TAs.",
  },
  assistants: {
    title: "Teaching assistants",
    description: "Add, assign, update, or deactivate TA accounts.",
  },
  "admin-team": {
    title: "Admin team",
    description: "Manage administrator accounts in the system.",
  },
  "audit-log": {
    title: "Audit log",
    description: "Review recorded admin actions from the audit log.",
  },
};

function cleanString(value) {
  if (value === null || value === undefined) return "";
  return String(value).trim();
}

function normalizeToken(value) {
  return cleanString(value).toLowerCase();
}

function asArray(value) {
  if (Array.isArray(value)) return value;
  if (value === null || value === undefined || value === "") return [];
  return [value];
}

function isActive(record) {
  return normalizeToken(record?.status || "Active") !== "inactive";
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
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (saving) return;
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

    setSaving(true);
    try {
      const result = await onSave({
        name: name.trim(),
        id: taId.trim(),
        email: email.trim().toLowerCase(),
        courseCode,
        password,
      });

      if (!result?.ok) {
        setError(result?.error || "Could not save this TA account.");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      theme={theme}
      title={isEditing ? "Update TA assignment" : "Add and assign a TA"}
      subtitle={
        isEditing
          ? "Update TA details or course assignment. Leave password blank to keep existing password."
          : "Set the TA ID (must match an existing student roll number) and initial password."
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
          <FieldLabel isDark={isDark}>TA ID / Roll No</FieldLabel>
          <input
            type="text"
            required
            readOnly={isEditing}
            value={taId}
            onChange={(event) => setTaId(event.target.value)}
            className={`h-11 w-full rounded-xl border px-3 text-sm outline-none ${inputClasses(
              isDark
            )} ${isEditing ? "cursor-not-allowed opacity-75" : ""}`}
            placeholder="e.g. 23F9000052"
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
            disabled={saving}
            className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {saving ? "Saving…" : isEditing ? "Save assignment" : "Add and assign"}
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
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (saving) return;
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

    setSaving(true);
    try {
      const result = await onSave({
        name: name.trim(),
        id: adminId.trim(),
        email: email.trim().toLowerCase(),
        password,
      });

      if (!result?.ok) {
        setError(result?.error || "Could not save this admin account.");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      theme={theme}
      title="Add an administrator"
      subtitle="Set the new administrator's ID and initial password."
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
            placeholder="e.g. ADM-002"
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
            disabled={saving}
            className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {saving ? "Adding…" : "Add admin"}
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
            No TAs are currently assigned to this course.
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

function StudentDetailsModal({ theme, student, onClose }) {
  const isDark = theme === "dark";
  const [detail, setDetail] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoadingDetail(true);

    apiRequest(`/admin/students/${encodeURIComponent(student.rollNo || student.id)}`)
      .then((res) => {
        if (!cancelled) setDetail(res);
      })
      .catch(() => {
        if (!cancelled) setDetail(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingDetail(false);
      });

    return () => {
      cancelled = true;
    };
  }, [student.id, student.rollNo]);

  const courseRows = useMemo(() => {
    const rawProgress = asArray(detail?.progress?.course_progress);
    return rawProgress.map((item) => ({
      code: item.course_code || "—",
      name: item.course_name || item.course_code || "Course",
      riskLevel: student.overallRisk,
      progress: item.progress_percent,
      assessments: {
        gaa: { score: item.gaa_score, applicable: true },
        oppe1: { score: item.oppe1_score, applicable: true },
        oppe2: { score: item.oppe2_score, applicable: true },
        endTerm: { score: item.et_score, applicable: true },
      },
    }));
  }, [detail, student.overallRisk]);

  const projectRows = useMemo(() => {
    return asArray(detail?.progress?.project_progress);
  }, [detail]);

  const quizAttempts = useMemo(() => {
    return asArray(detail?.quiz_history);
  }, [detail]);

  const supportRows = useMemo(() => {
    return asArray(detail?.support_history);
  }, [detail]);

  const innerPanel = isDark
    ? "border-slate-800 bg-slate-900/70"
    : "border-slate-200 bg-slate-50/80";

  return (
    <Modal
      theme={theme}
      title={detail?.name || student.name}
      subtitle={`${student.rollNo} · Student profile`}
      onClose={onClose}
      wide
    >
      <div className="mt-6 space-y-5">
        <section className={`rounded-2xl border p-4 sm:p-5 ${innerPanel}`}>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className={`text-sm font-bold ${headingClasses(isDark)}`}>
                {detail?.name || student.name}
              </p>
              <p className={`mt-1 text-xs ${mutedClasses(isDark)}`}>
                {student.rollNo}
              </p>

              <div className="mt-3 space-y-1">
                {(detail?.email || student.email) && (
                  <p
                    className={`flex items-center gap-2 text-xs ${mutedClasses(
                      isDark
                    )}`}
                  >
                    <Mail className="h-3.5 w-3.5" />
                    {detail?.email || student.email}
                  </p>
                )}
                {(detail?.phone || student.phone) && (
                  <p className={`text-xs ${mutedClasses(isDark)}`}>
                    {detail?.phone || student.phone}
                  </p>
                )}
                {(detail?.level || student.academicLevel) && (
                  <p className={`text-xs ${mutedClasses(isDark)}`}>
                    Level {detail?.level || student.academicLevel}
                    {(detail?.admission_term || student.currentTerm)
                      ? ` · ${detail?.admission_term || student.currentTerm}`
                      : ""}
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
                Calculated risk
              </p>
              <RiskBadge
                risk={detail?.risk_information?.risk_level || detail?.risk || student.overallRisk}
                isDark={isDark}
              />
            </div>
          </div>

          {detail?.risk_information?.message && (
            <p className={`mt-4 text-xs leading-5 ${mutedClasses(isDark)}`}>
              {detail.risk_information.message}
            </p>
          )}
        </section>

        {loadingDetail ? (
          <p className={`text-sm ${mutedClasses(isDark)}`}>
            Loading student academic details…
          </p>
        ) : (
          <>
            <section>
              <div className="mb-3">
                <h3 className={`text-sm font-extrabold ${headingClasses(isDark)}`}>
                  Course progress · {courseRows.length}
                </h3>
              </div>

              {courseRows.length > 0 ? (
                <div className="grid gap-3 lg:grid-cols-2">
                  {courseRows.map((course, idx) => (
                    <article
                      key={`${student.id}-${course.code}-${idx}`}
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
                            Progress: {course.progress}%
                          </p>
                        )}
                    </article>
                  ))}
                </div>
              ) : (
                <p className={`rounded-2xl border p-4 text-sm ${innerPanel}`}>
                  No course enrollment records found for this student.
                </p>
              )}
            </section>

            <section>
              <h3
                className={`mb-3 text-sm font-extrabold ${headingClasses(
                  isDark
                )}`}
              >
                Project records · {projectRows.length}
              </h3>

              {projectRows.length > 0 ? (
                <div className="grid gap-3 md:grid-cols-2">
                  {projectRows.map((project, idx) => (
                    <article
                      key={project.project_code || idx}
                      className={`rounded-2xl border p-4 ${innerPanel}`}
                    >
                      <p className="text-[10px] font-bold uppercase tracking-wider text-violet-500">
                        {project.project_code}
                      </p>
                      <h4
                        className={`mt-1 text-sm font-bold ${headingClasses(
                          isDark
                        )}`}
                      >
                        {project.project_name || project.project_code}
                      </h4>
                      <div
                        className={`mt-3 space-y-1 text-xs ${mutedClasses(
                          isDark
                        )}`}
                      >
                        <p>
                          Level 1 viva: {displayScore(project.level_1_viva_score)}
                        </p>
                        <p>
                          Level 2 viva: {displayScore(project.level_2_viva_score)}
                        </p>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <p className={`rounded-2xl border p-4 text-sm ${innerPanel}`}>
                  No project progress records found for this student.
                </p>
              )}
            </section>

            <section className={`rounded-2xl border p-4 ${innerPanel}`}>
              <h3 className={`text-sm font-extrabold ${headingClasses(isDark)}`}>
                Policy quiz history · {quizAttempts.length}
              </h3>

              {quizAttempts.length > 0 ? (
                <div className="mt-3 space-y-2">
                  {quizAttempts.map((attempt, index) => (
                    <div
                      key={attempt.attempt_id || `${student.id}-quiz-${index}`}
                      className={`rounded-xl border p-3 text-xs ${
                        isDark
                          ? "border-slate-800 bg-slate-950/70"
                          : "border-slate-200 bg-white"
                      }`}
                    >
                      <p className={`font-bold ${headingClasses(isDark)}`}>
                        {attempt.quiz_title || `Attempt ${index + 1}`}
                        {attempt.score !== undefined && attempt.score !== null
                          ? ` · ${attempt.score}/${attempt.total_marks ?? "—"}`
                          : ""}
                      </p>
                      <p className={`mt-1 ${mutedClasses(isDark)}`}>
                        {attempt.status} · {attempt.submitted_at || attempt.started_at || ""}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className={`mt-2 text-xs ${mutedClasses(isDark)}`}>
                  No quiz attempts recorded for this student.
                </p>
              )}
            </section>

            <section>
              <div className="mb-3">
                <h3 className={`text-sm font-extrabold ${headingClasses(isDark)}`}>
                  TA support history · {supportRows.length}
                </h3>
              </div>

              {supportRows.length > 0 ? (
                <div className="space-y-3">
                  {supportRows.map((record) => (
                    <article
                      key={record.support_id}
                      className={`rounded-2xl border p-4 ${innerPanel}`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className={`text-sm font-bold ${headingClasses(isDark)}`}>
                            {record.issue}
                          </p>
                          <p className={`mt-1 text-xs ${mutedClasses(isDark)}`}>
                            {record.ta_name || record.ta_id || "Teaching Assistant"} · {record.status}
                          </p>
                        </div>
                        <p className={`text-xs ${mutedClasses(isDark)}`}>
                          {record.created_at}
                        </p>
                      </div>

                      {record.action_taken && (
                        <p className={`mt-2 text-xs ${mutedClasses(isDark)}`}>
                          Action taken: {record.action_taken}
                        </p>
                      )}
                      {record.recommendation && (
                        <p className={`mt-1 text-xs ${mutedClasses(isDark)}`}>
                          Recommendation: {record.recommendation}
                        </p>
                      )}
                    </article>
                  ))}
                </div>
              ) : (
                <p
                  className={`rounded-2xl border p-4 text-sm ${
                    isDark
                      ? "border-slate-800 bg-slate-900/70 text-slate-400"
                      : "border-slate-200 bg-slate-50 text-slate-500"
                  }`}
                >
                  No support records recorded for this student.
                </p>
              )}
            </section>
          </>
        )}
      </div>
    </Modal>
  );
}

export default function AdminDashboard({ user, theme = "light" }) {
  const isDark = theme === "dark";
  const location = useLocation();
  const navigate = useNavigate();

  const [dashboardSummary, setDashboardSummary] = useState(null);
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [tas, setTas] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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

  const page =
    routeKey === "admin" || routeKey === "interventions"
      ? "overview"
      : routeKey;

  const pageDetails = PAGE_DETAILS[page] || PAGE_DETAILS.overview;

  async function refreshAdminData() {
    setError("");
    const [
      dashRes,
      studentsRes,
      coursesRes,
      tasRes,
      adminsRes,
      auditRes,
    ] = await Promise.all([
      apiRequest("/admin/dashboard"),
      apiRequest("/admin/students"),
      apiRequest("/admin/courses"),
      apiRequest("/admin/tas"),
      apiRequest("/admin/admins"),
      apiRequest("/admin/audit-logs"),
    ]);

    setDashboardSummary(dashRes || null);

    setStudents(
      (studentsRes.students || []).map((s) => ({
        id: s.roll_no,
        rollNo: s.roll_no,
        name: s.name || s.roll_no,
        email: s.email || "",
        phone: s.phone || "",
        academicLevel: s.level || "",
        currentTerm: s.level_start_term || s.admission_term || "",
        overallRisk: normalizeRisk(s.risk),
        courses: [],
      }))
    );

    setCourses(
      (coursesRes.courses || []).map((c) => ({
        code: c.course_code,
        name: c.course_name || c.course_code,
        credits: c.credits ?? null,
        studentCount: c.student_count ?? 0,
        riskSummary: c.risk_summary || { High: 0, Moderate: 0, Low: 0 },
        assignedTas: c.assigned_tas || [],
      }))
    );

    setTas(
      (tasRes.tas || []).map((t) => ({
        id: t.roll_no,
        name: t.name,
        email: t.email || "",
        phone: t.phone || "",
        courseCode: t.course_code || "",
        courseName: t.course_code || "Unassigned",
        assignedCourseCodes: t.assigned_course_codes || [],
        status: t.status || "Active",
      }))
    );

    setAdmins(
      (adminsRes.admins || []).map((a) => ({
        id: a.login_id,
        adminId: a.admin_id,
        name: a.name,
        email: a.email || "",
        phone: a.phone || "",
        status: "Active",
      }))
    );

    setAuditLogs(auditRes.audit_logs || []);
  }

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    refreshAdminData()
      .catch((err) => {
        if (!cancelled) setError(err.message || "Could not load admin data.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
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

  const activeTAs = tas.filter(isActive);
  const activeAdmins = admins.filter(isActive);

  const riskCounts = useMemo(() => {
    if (dashboardSummary?.risk_summary) {
      return {
        High: dashboardSummary.risk_summary.High ?? 0,
        Moderate: dashboardSummary.risk_summary.Medium ?? 0,
        Low: dashboardSummary.risk_summary.Low ?? 0,
      };
    }

    const counts = { High: 0, Moderate: 0, Low: 0 };
    students.forEach((student) => {
      if (counts[student.overallRisk] !== undefined) {
        counts[student.overallRisk] += 1;
      }
    });
    return counts;
  }, [dashboardSummary, students]);

  const highRiskStudentCount =
    dashboardSummary?.high_risk_students ??
    students.filter((student) => student.overallRisk === "High").length;

  const filteredStudents = useMemo(() => {
    const query = normalizeToken(studentSearch);

    return students.filter((student) => {
      const searchableText = [
        student.name,
        student.id,
        student.rollNo,
        student.email,
        student.phone,
      ]
        .join(" ")
        .toLowerCase();

      const matchesSearch = !query || searchableText.includes(query);
      const matchesRisk =
        studentRiskFilter === "All" || student.overallRisk === studentRiskFilter;
      const matchesCourse =
        studentCourseFilter === "All" ||
        courses
          .find((c) => c.code === studentCourseFilter)
          ?.assignedTas?.some((t) => t.course_code === studentCourseFilter);

      return matchesSearch && matchesRisk && matchesCourse;
    });
  }, [students, studentSearch, studentRiskFilter, studentCourseFilter, courses]);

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
    return auditLogs.map((entry) => ({
      id: entry.log_id,
      source: entry.entity_type || "Admin",
      actorName: entry.actor_name || entry.actor_login_id || "Administrator",
      action: entry.action || "Action",
      target: entry.entity_id || "—",
      details: entry.description || "",
      timestamp: entry.created_at,
    }));
  }, [auditLogs]);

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
      // Fallback below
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

  async function handleSaveTA(values) {
    const isEditing = Boolean(taModalState.record);
    const targetId = isEditing ? taModalState.record.id : values.id;

    try {
      if (isEditing) {
        const payload = {
          name: values.name,
          email: values.email,
          course_codes: [values.courseCode],
          status: "Active",
        };
        if (values.password) {
          payload.password = values.password;
        }
        await apiRequest(`/admin/tas/${encodeURIComponent(targetId)}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest("/admin/tas", {
          method: "POST",
          body: JSON.stringify({
            roll_no: values.id,
            name: values.name,
            email: values.email,
            password: values.password,
            course_codes: [values.courseCode],
          }),
        });
      }

      await refreshAdminData();
      setTAModalState({ open: false, record: null, courseCode: "" });
      showNotice(isEditing ? "TA assignment updated." : "TA added and assigned.");
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  }

  async function handleRemoveTA() {
    if (!taToRemove) return;

    try {
      await apiRequest(`/admin/tas/${encodeURIComponent(taToRemove.id)}`, {
        method: "DELETE",
      });
      await refreshAdminData();
      setTAToRemove(null);
      showNotice("TA deactivated and unassigned.");
    } catch (err) {
      showNotice(err.message);
    }
  }

  async function handleAddAdmin(values) {
    try {
      await apiRequest("/admin/admins", {
        method: "POST",
        body: JSON.stringify({
          login_id: values.id,
          name: values.name,
          email: values.email,
          password: values.password,
        }),
      });
      await refreshAdminData();
      setAdminModalOpen(false);
      showNotice("Admin account added.");
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  }

  async function handleToggleAdmin(admin) {
    if (normalizeToken(admin.id) === normalizeToken(user?.id)) {
      showNotice("You cannot remove the admin account currently in use.");
      return;
    }

    if (activeAdmins.length <= 1) {
      showNotice("The last active admin cannot be removed.");
      return;
    }

    if (!admin.adminId) return;

    try {
      await apiRequest(`/admin/admins/${admin.adminId}`, {
        method: "DELETE",
      });
      await refreshAdminData();
      showNotice("Admin account removed.");
    } catch (err) {
      showNotice(err.message);
    }
  }

  const pageHeadingClass = headingClasses(isDark);
  const pageMutedClass = mutedClasses(isDark);
  const tableHeadClass = isDark ? "text-slate-400" : "text-slate-500";
  const tableRowClass = isDark
    ? "border-slate-800 hover:bg-slate-800/40"
    : "border-slate-100 hover:bg-slate-50";

  if (loading) return <p className="p-6 text-sm text-slate-500">Loading...</p>;
  if (error) return <p className="p-6 text-sm text-rose-600">{error}</p>;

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
                value={dashboardSummary?.total_students ?? students.length}
                note="Total enrolled students"
                tone="indigo"
                isDark={isDark}
              />
              <MetricCard
                icon={AlertCircle}
                label="High-risk students"
                value={highRiskStudentCount}
                note="Calculated academic risk"
                tone="rose"
                isDark={isDark}
              />
              <MetricCard
                icon={UsersRound}
                label="Active TAs"
                value={dashboardSummary?.active_tas ?? activeTAs.length}
                note="Assigned teaching assistants"
                tone="violet"
                isDark={isDark}
              />
              <MetricCard
                icon={BookOpen}
                label="Courses"
                value={dashboardSummary?.total_courses ?? courses.length}
                note="Active programme courses"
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
                      Risk snapshot
                    </h2>
                    <p className={`mt-1 text-sm ${pageMutedClass}`}>
                      Student distribution across risk levels.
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
                    note: "Profiles, courses and risk status",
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
                    note: "Add, assign or deactivate TA accounts",
                    icon: UsersRound,
                    to: "/dashboard/admin/assistants",
                  },
                  {
                    label: "Open audit log",
                    note: "Recorded admin actions",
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
                    {filteredStudents.length} matching student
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
                    aria-label="Filter students by risk"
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
                      <th className="px-5 py-3 font-bold">Risk status</th>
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
                          <RiskBadge
                            risk={student.overallRisk}
                            isDark={isDark}
                          />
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
                Enrolment counts, risk labels, and assigned TAs.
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
                    const courseTAs = tas.filter(
                      (ta) =>
                        ta.courseCode === course.code ||
                        (ta.assignedCourseCodes || []).includes(course.code)
                    );

                    const courseRiskCounts = {
                      High: course.riskSummary?.High ?? 0,
                      Moderate: course.riskSummary?.Medium ?? 0,
                      Low: course.riskSummary?.Low ?? 0,
                    };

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
                          {course.studentCount ?? 0}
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
                    {activeTAs.length === 1 ? "" : "s"}
                  </p>
                </div>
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
                  {tas.map((ta) => (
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

                  {tas.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-5 py-10 text-center">
                        <p className={`text-sm ${pageMutedClass}`}>
                          No TA records found.
                        </p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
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
                  {admins.map((admin) => (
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
                            isDark
                              ? "border-rose-400/30 text-rose-200 hover:bg-rose-400/10"
                              : "border-rose-200 text-rose-700 hover:bg-rose-50"
                          }`}
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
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
                      <th className="px-5 py-3 font-bold">Entity</th>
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
                              isDark
                                ? "border-indigo-400/30 bg-indigo-400/10 text-indigo-200"
                                : "border-indigo-200 bg-indigo-50 text-indigo-800"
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
                </div>
              </div>
            )}
          </section>
        )}

        <div
          className={`flex flex-wrap items-center justify-between gap-2 px-1 text-xs ${pageMutedClass}`}
        >
          <span>Signed in as {user?.name || "Administrator"}</span>
          <span>
            {students.length} students · {courses.length} courses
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
          }.`}
          confirmLabel="Remove TA"
          onCancel={() => setTAToRemove(null)}
          onConfirm={handleRemoveTA}
        />
      )}

      {selectedStudent && (
        <StudentDetailsModal
          theme={theme}
          student={selectedStudent}
          onClose={() => setSelectedStudent(null)}
        />
      )}

      {selectedCourseForTAs && (
        <CourseTAsModal
          theme={theme}
          course={selectedCourseForTAs}
          tas={tas.filter(
            (ta) =>
              ta.courseCode === selectedCourseForTAs.code ||
              (ta.assignedCourseCodes || []).includes(selectedCourseForTAs.code)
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