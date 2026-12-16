import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  FileText,
  GraduationCap,
  Mail,
  Phone,
  Target,
  TrendingUp,
} from "lucide-react";
import { apiRequest } from "../api.js";

const BADGE_STYLES = {
  slate: "bg-slate-100 text-slate-700",
  indigo: "bg-indigo-50 text-indigo-700",
  emerald: "bg-emerald-50 text-emerald-700",
  amber: "bg-amber-50 text-amber-800",
  rose: "bg-rose-50 text-rose-700",
};

const ALERT_STYLES = {
  amber: {
    box: "border-amber-200 bg-amber-50",
    icon: "text-amber-700",
  },
  indigo: {
    box: "border-indigo-200 bg-indigo-50",
    icon: "text-indigo-700",
  },
  emerald: {
    box: "border-emerald-200 bg-emerald-50",
    icon: "text-emerald-700",
  },
  rose: {
    box: "border-rose-200 bg-rose-50",
    icon: "text-rose-700",
  },
};

const STUDENT_DARK_MODE_CSS = `
.student-dashboard-theme[data-theme="dark"] {
  color: #e2e8f0;
  color-scheme: dark;
}

.student-dashboard-theme[data-theme="dark"] .bg-white {
  background-color: #111827 !important;
}

.student-dashboard-theme[data-theme="dark"] .bg-gradient-to-r button.bg-white {
  background-color: #ffffff !important;
  color: #312e81 !important;
}

.student-dashboard-theme[data-theme="dark"] .bg-slate-50,
.student-dashboard-theme[data-theme="dark"] [class*="bg-slate-50/"] {
  background-color: #0f172a !important;
}

.student-dashboard-theme[data-theme="dark"] .bg-slate-100,
.student-dashboard-theme[data-theme="dark"] .bg-slate-200 {
  background-color: #1e293b !important;
}

.student-dashboard-theme[data-theme="dark"] [class*="bg-indigo-50"],
.student-dashboard-theme[data-theme="dark"] [class*="bg-indigo-100"] {
  background-color: rgba(99, 102, 241, 0.18) !important;
}

.student-dashboard-theme[data-theme="dark"] [class*="bg-violet-50"],
.student-dashboard-theme[data-theme="dark"] [class*="bg-violet-100"] {
  background-color: rgba(139, 92, 246, 0.18) !important;
}

.student-dashboard-theme[data-theme="dark"] [class*="bg-emerald-50"],
.student-dashboard-theme[data-theme="dark"] [class*="bg-emerald-100"] {
  background-color: rgba(16, 185, 129, 0.16) !important;
}

.student-dashboard-theme[data-theme="dark"] [class*="bg-teal-50"],
.student-dashboard-theme[data-theme="dark"] [class*="bg-teal-100"] {
  background-color: rgba(20, 184, 166, 0.16) !important;
}

.student-dashboard-theme[data-theme="dark"] [class*="bg-amber-50"],
.student-dashboard-theme[data-theme="dark"] [class*="bg-amber-100"] {
  background-color: rgba(245, 158, 11, 0.16) !important;
}

.student-dashboard-theme[data-theme="dark"] [class*="bg-rose-50"],
.student-dashboard-theme[data-theme="dark"] [class*="bg-rose-100"] {
  background-color: rgba(244, 63, 94, 0.16) !important;
}

.student-dashboard-theme[data-theme="dark"] .text-slate-950,
.student-dashboard-theme[data-theme="dark"] .text-slate-900,
.student-dashboard-theme[data-theme="dark"] .text-slate-800 {
  color: #f8fafc !important;
}

.student-dashboard-theme[data-theme="dark"] .text-slate-700,
.student-dashboard-theme[data-theme="dark"] .text-slate-600 {
  color: #cbd5e1 !important;
}

.student-dashboard-theme[data-theme="dark"] .text-slate-500,
.student-dashboard-theme[data-theme="dark"] .text-slate-400 {
  color: #94a3b8 !important;
}

.student-dashboard-theme[data-theme="dark"] .text-indigo-600,
.student-dashboard-theme[data-theme="dark"] .text-indigo-700,
.student-dashboard-theme[data-theme="dark"] .text-indigo-800,
.student-dashboard-theme[data-theme="dark"] .text-indigo-900 {
  color: #c7d2fe !important;
}

.student-dashboard-theme[data-theme="dark"] .text-violet-700,
.student-dashboard-theme[data-theme="dark"] .text-violet-800,
.student-dashboard-theme[data-theme="dark"] .text-violet-950 {
  color: #ddd6fe !important;
}

.student-dashboard-theme[data-theme="dark"] .text-emerald-700,
.student-dashboard-theme[data-theme="dark"] .text-emerald-800 {
  color: #a7f3d0 !important;
}

.student-dashboard-theme[data-theme="dark"] .text-teal-700 {
  color: #99f6e4 !important;
}

.student-dashboard-theme[data-theme="dark"] .text-amber-700,
.student-dashboard-theme[data-theme="dark"] .text-amber-800,
.student-dashboard-theme[data-theme="dark"] .text-amber-900 {
  color: #fde68a !important;
}

.student-dashboard-theme[data-theme="dark"] .text-rose-700,
.student-dashboard-theme[data-theme="dark"] .text-rose-800,
.student-dashboard-theme[data-theme="dark"] .text-rose-900 {
  color: #fecdd3 !important;
}

.student-dashboard-theme[data-theme="dark"] [class*="border-slate-"] {
  border-color: #334155 !important;
}

.student-dashboard-theme[data-theme="dark"] [class*="border-indigo-"] {
  border-color: rgba(129, 140, 248, 0.35) !important;
}

.student-dashboard-theme[data-theme="dark"] [class*="border-violet-"] {
  border-color: rgba(167, 139, 250, 0.35) !important;
}

.student-dashboard-theme[data-theme="dark"] [class*="border-amber-"] {
  border-color: rgba(251, 191, 36, 0.35) !important;
}

.student-dashboard-theme[data-theme="dark"] [class*="border-rose-"] {
  border-color: rgba(251, 113, 133, 0.35) !important;
}

.student-dashboard-theme[data-theme="dark"] [class*="border-emerald-"] {
  border-color: rgba(52, 211, 153, 0.35) !important;
}

.student-dashboard-theme[data-theme="dark"] input:not([type="radio"]):not([type="checkbox"]),
.student-dashboard-theme[data-theme="dark"] select,
.student-dashboard-theme[data-theme="dark"] textarea {
  color: #f1f5f9 !important;
  background-color: #0f172a !important;
  border-color: #475569 !important;
}

.student-dashboard-theme[data-theme="dark"] input::placeholder,
.student-dashboard-theme[data-theme="dark"] textarea::placeholder {
  color: #94a3b8 !important;
}
`;

function Badge({ children, tone = "slate" }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold ${
        BADGE_STYLES[tone] ?? BADGE_STYLES.slate
      }`}
    >
      {children}
    </span>
  );
}

function PageHeading({ eyebrow, title, description, action }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600">
          {eyebrow}
        </p>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
          {title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
          {description}
        </p>
      </div>
      {action}
    </div>
  );
}

function Panel({ id, title, subtitle, action, children, className = "" }) {
  return (
    <section
      id={id}
      className={`scroll-mt-24 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/30 sm:p-6 ${className}`}
    >
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">{title}</h2>
          {subtitle && (
            <p className="mt-1 text-sm leading-5 text-slate-500">{subtitle}</p>
          )}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function resolveCourseName(record, courseNameMap = {}) {
  const direct =
    record?.course_name ||
    record?.courseName ||
    record?.name ||
    record?.title ||
    "";
  if (direct) return String(direct);

  const code = record?.course_code || record?.courseCode || record?.code || "";
  if (code && courseNameMap[code]) {
    return courseNameMap[code];
  }
  return "";
}

function formatBackendLabel(key) {
  const labels = {
    course_code: "Course code",
    course_name: "Course name",
    project_code: "Project code",
    project_name: "Project name",
    gaa_score: "GAA score",
    quiz1_score: "Quiz 1 score",
    quiz2_score: "Quiz 2 score",
    oppe1_score: "OPPE 1 score",
    oppe2_score: "OPPE 2 score",
    et_score: "ET score",
    oppe_eligibility: "OPPE eligibility",
    end_sem_eligibility: "End-term eligibility",
    milestones_submitted_percent: "Milestones submitted (%)",
    level_1_viva_score: "Level 1 viva score",
    level_2_viva_score: "Level 2 viva score",
  };

  return (
    labels[key] ??
    String(key)
      .replace(/_/g, " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase())
  );
}

function formatBackendValue(value, key = "") {
  if (value === null || value === undefined || value === "") {
    return "Not recorded";
  }

  if (typeof value === "boolean") {
    return key.toLowerCase().includes("eligibility")
      ? value
        ? "Eligible"
        : "Not eligible"
      : value
        ? "Yes"
        : "No";
  }

  if (Array.isArray(value)) {
    return value.length
      ? value.map((item) => formatBackendValue(item, key)).join(", ")
      : "None";
  }

  if (typeof value === "object") {
    return Object.entries(value)
      .map(
        ([childKey, childValue]) =>
          `${formatBackendLabel(childKey)}: ${formatBackendValue(
            childValue,
            childKey
          )}`
      )
      .join("; ");
  }

  return String(value);
}

function backendRecordTitle(record, kind, index, courseNameMap = {}) {
  if (typeof record === "string" || typeof record === "number") {
    return String(record);
  }

  const code =
    record?.course_code ||
    record?.courseCode ||
    record?.project_code ||
    record?.projectCode ||
    record?.code ||
    "";
  const resolvedName = resolveCourseName(record, courseNameMap);

  if (code && resolvedName) {
    return `${code} — ${resolvedName}`;
  }
  if (code) {
    return String(code);
  }
  if (resolvedName) {
    return resolvedName;
  }

  return `${kind} ${index + 1}`;
}

function BackendCodeList({ codes, emptyMessage }) {
  if (!Array.isArray(codes) || codes.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-600">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      {codes.map((code, index) => (
        <Badge key={`${code}-${index}`} tone="indigo">
          {code}
        </Badge>
      ))}
    </div>
  );
}

function BackendRecordList({ records, kind, emptyMessage, courseNameMap = {} }) {
  if (!Array.isArray(records) || records.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-600">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {records.map((record, index) => {
        const isObject =
          record !== null &&
          typeof record === "object" &&
          !Array.isArray(record);

        const fields = isObject
          ? Object.entries(record)
          : [["value", record]];

        return (
          <article
            key={`${kind}-${index}`}
            className="rounded-xl border border-slate-200 bg-white p-4"
          >
            <h3 className="font-bold text-slate-900">
              {backendRecordTitle(record, kind, index, courseNameMap)}
            </h3>

            <dl className="mt-3 grid gap-3 sm:grid-cols-2">
              {fields.map(([key, value]) => (
                <div key={key}>
                  <dt className="text-[11px] font-bold uppercase text-slate-500">
                    {formatBackendLabel(key)}
                  </dt>
                  <dd className="mt-1 break-words text-sm text-slate-700">
                    {formatBackendValue(value, key)}
                  </dd>
                </div>
              ))}
            </dl>
          </article>
        );
      })}
    </div>
  );
}

function CourseProgressCard({
  courseCode,
  record,
  onOpenDetails,
  courseNameMap = {},
}) {
  const assessmentFields = [
    ["GAA score", "gaa_score"],
    ["Quiz 1 score", "quiz1_score"],
    ["Quiz 2 score", "quiz2_score"],
    ["OPPE 1 score", "oppe1_score"],
    ["OPPE 2 score", "oppe2_score"],
    ["ET score", "et_score"],
  ];

  const eligibilityFields = [
    ["OPPE eligibility", "oppe_eligibility"],
    ["End-term eligibility", "end_sem_eligibility"],
  ];

  const displayName = resolveCourseName(record, courseNameMap);

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-bold text-slate-900">
            {courseCode || "Course code not returned"}
            {displayName ? ` — ${displayName}` : ""}
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            {record?.credits ? `Credits: ${record.credits} · ` : ""}
            {record?.term ? `Term: ${record.term} · ` : ""}
            {record?.prerequisites?.length
              ? `Prerequisites: ${record.prerequisites.join(", ")} · `
              : ""}
            {record?.corequisites?.length
              ? `Corequisites: ${record.corequisites.join(", ")}`
              : "Course record"}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge tone={record?.status === "Completed" ? "emerald" : "indigo"}>
            {record?.status || "Enrolled"}
          </Badge>

          {courseCode && record?.enrollment_id && onOpenDetails && (
            <button
              type="button"
              onClick={() => onOpenDetails(courseCode, record)}
              className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
            >
              Details
            </button>
          )}
        </div>
      </div>

      {record?.progress_percent !== null &&
        record?.progress_percent !== undefined && (
          <div className="mt-3">
            <div className="mb-1 flex justify-between text-xs font-semibold text-slate-600">
              <span>Course progress</span>
              <span>{record.progress_percent}%</span>
            </div>
            <ProgressBar value={record.progress_percent} />
          </div>
        )}

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {assessmentFields.map(([label, key]) => (
          <div key={key} className="rounded-xl bg-slate-50 p-3">
            <p className="text-xs font-semibold text-slate-500">{label}</p>
            <p className="mt-1 text-sm font-extrabold text-slate-900">
              {formatBackendValue(record?.[key], key)}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {eligibilityFields.map(([label, key]) => (
          <div key={key} className="rounded-xl bg-slate-50 p-3">
            <p className="text-xs font-semibold text-slate-500">{label}</p>
            <p className="mt-1 text-sm font-extrabold text-slate-900">
              {formatBackendValue(record?.[key], key)}
            </p>
          </div>
        ))}
      </div>
    </article>
  );
}

function ProjectProgressCard({ projectCode, record, onOpenDetails }) {
  const milestoneValue = record?.milestones_submitted_percent;
  const milestoneLabel =
    milestoneValue === null ||
    milestoneValue === undefined ||
    milestoneValue === ""
      ? "Not recorded"
      : `${milestoneValue}${String(milestoneValue).includes("%") ? "" : "%"}`;

  const vivaFields = [
    ["Level 1 viva score", "level_1_viva_score"],
    ["Level 2 viva score", "level_2_viva_score"],
  ];

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-bold text-slate-900">
            {projectCode || "Project code not returned"}
            {record?.project_name ? ` — ${record.project_name}` : ""}
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            {record?.credits ? `Credits: ${record.credits} · ` : ""}
            {record?.term ? `Term: ${record.term} · ` : ""}
            {record?.prerequisites?.length
              ? `Prerequisites: ${record.prerequisites.join(", ")} · `
              : ""}
            {record?.corequisites?.length
              ? `Corequisites: ${record.corequisites.join(", ")}`
              : "Project details"}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge tone={record?.status === "Completed" ? "emerald" : "indigo"}>
            {record?.status || "Enrolled"}
          </Badge>

          {projectCode && record?.enrollment_id && onOpenDetails && (
            <button
              type="button"
              onClick={() => onOpenDetails(projectCode, record)}
              className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
            >
              Details
            </button>
          )}
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl bg-slate-50 p-3">
          <p className="text-xs font-semibold text-slate-500">
            Milestones submitted (%)
          </p>
          <p className="mt-1 text-sm font-extrabold text-slate-900">
            {milestoneLabel}
          </p>
        </div>

        {vivaFields.map(([label, key]) => (
          <div key={key} className="rounded-xl bg-slate-50 p-3">
            <p className="text-xs font-semibold text-slate-500">{label}</p>
            <p className="mt-1 text-sm font-extrabold text-slate-900">
              {formatBackendValue(record?.[key], key)}
            </p>
          </div>
        ))}
      </div>
    </article>
  );
}

function initials(name = "Student") {
  return String(name)
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function RiskBadge({ level, isDark }) {
  const safeLevel = level || "Not assessed";
  const value = String(safeLevel).toLowerCase();
  const isHigh = value.includes("high");
  const isModerate = value.includes("moderate") || value.includes("medium");
  const isLow = value.includes("low");

  let classes = isDark
    ? "border border-slate-600 bg-slate-800 text-slate-200"
    : "bg-slate-100 text-slate-700";

  if (isHigh) {
    classes =
      "risk-high-blink bg-rose-500 text-white shadow-lg shadow-rose-900/30";
  } else if (isModerate) {
    classes = "bg-amber-300 text-amber-950";
  } else if (isLow) {
    classes = "bg-emerald-300 text-emerald-950";
  }

  return (
    <span
      role="status"
      aria-label={`Risk level: ${safeLevel}`}
      className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-extrabold ${classes}`}
    >
      <span className="h-2 w-2 rounded-full bg-current" />
      {safeLevel}
    </span>
  );
}

function ProfileHero({ user, student, riskInfo, isDark }) {
  const name = student?.name || user?.name || "Student";
  const email = student?.email || user?.email || "Email not available";
  const phone = student?.phone || user?.phone || "Phone not available";

  return (
    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-violet-800 via-indigo-700 to-fuchsia-600 p-5 text-white shadow-xl shadow-indigo-900/20 sm:p-7">
      <div
        aria-hidden="true"
        className="absolute -right-14 -top-20 h-64 w-64 rounded-full border-[35px] border-white/10"
      />
      <div
        aria-hidden="true"
        className="absolute bottom-[-90px] right-[25%] h-48 w-48 rounded-full bg-fuchsia-400/20 blur-3xl"
      />

      <div className="relative grid gap-6 lg:grid-cols-[1fr_auto] lg:items-center">
        <div>
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/15 text-lg font-extrabold text-white shadow-inner">
              {initials(name)}
            </div>

            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/80">
                Student profile
              </p>
              <h2 className="mt-1 truncate text-xl font-extrabold text-white sm:text-2xl">
                {name}
              </h2>
              <p className="mt-1 text-xs text-white/80">
                Roll number: {student?.roll_no || user?.id || "—"}
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white">
              {student?.level ? `Level ${student.level}` : "Level unavailable"}
            </span>
            <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white">
              {student?.current_term ||
                student?.level_start_term ||
                student?.admission_term ||
                "Term not recorded"}
            </span>
          </div>

          <div className="mt-4 flex flex-col gap-2 text-xs text-white/90 sm:flex-row sm:flex-wrap sm:gap-x-5">
            <span className="flex min-w-0 items-center gap-2">
              <Mail className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{email}</span>
            </span>
            <span className="flex items-center gap-2">
              <Phone className="h-3.5 w-3.5 shrink-0" />
              {phone}
            </span>
          </div>
        </div>

        <div className="lg:max-w-[260px]">
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/20 bg-white/10 p-4 text-white backdrop-blur">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-white/90">
                Academic risk
              </p>
              <p className="mt-1 text-[10px] text-white/80">Current status</p>
            </div>
            <RiskBadge
              level={riskInfo?.risk_level ?? student?.risk}
              isDark={isDark}
            />
          </div>

          <p className="mt-3 text-xs leading-5 text-white/80">
            {riskInfo?.message ||
              (riskInfo?.status === "calculated"
                ? "Calculated from your academic progress."
                : "Risk information is not available.")}
          </p>
        </div>
      </div>
    </section>
  );
}

function AlertsPanel({
  title,
  alerts,
  emptyMessage,
  onRefresh,
  onMarkAllRead,
  onMarkOneRead,
  refreshing,
}) {
  const unreadCount = alerts.filter((a) => !a.isRead).length;

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50 px-4 py-3.5 sm:px-5">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-rose-100 p-2.5 text-rose-700">
            <AlertCircle className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-slate-900">{title}</h2>
            <p className="mt-0.5 text-xs text-slate-600">
              {alerts.length
                ? `${alerts.length} notification${alerts.length === 1 ? "" : "s"} (${unreadCount} unread)`
                : "No urgent items"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {unreadCount > 0 && onMarkAllRead && (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
            >
              Mark all read
            </button>
          )}
          {onRefresh && (
            <button
              type="button"
              disabled={refreshing}
              onClick={onRefresh}
              className="rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {refreshing ? "Refreshing…" : "Refresh alerts"}
            </button>
          )}
        </div>
      </div>

      {alerts.length > 0 ? (
        <div className="grid gap-3 p-4 sm:grid-cols-2">
          {alerts.map((alert) => {
            const style = ALERT_STYLES[alert.tone] ?? ALERT_STYLES.indigo;

            return (
              <article
                key={alert.id}
                className={`rounded-xl border p-4 ${style.box} ${
                  alert.isRead ? "opacity-70" : ""
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-3">
                    <AlertCircle
                      className={`mt-0.5 h-4 w-4 shrink-0 ${style.icon}`}
                    />
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        {alert.title}
                      </h3>
                      <p className="mt-1 text-xs leading-5 text-slate-600">
                        {alert.message}
                      </p>
                    </div>
                  </div>

                  {!alert.isRead && onMarkOneRead && (
                    <button
                      type="button"
                      onClick={() => onMarkOneRead(alert.id)}
                      className="shrink-0 rounded-md bg-white/80 px-2 py-1 text-[11px] font-bold text-slate-700 hover:bg-white"
                    >
                      Mark read
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="m-4 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-slate-700">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700" />
          {emptyMessage}
        </div>
      )}
    </section>
  );
}

function MetricCard({ icon: Icon, label, value, note, tone = "indigo", onClick }) {
  const styles = {
    indigo: {
      icon: "bg-indigo-100 text-indigo-700",
      bar: "from-indigo-500 to-violet-500",
    },
    teal: {
      icon: "bg-teal-100 text-teal-700",
      bar: "from-teal-400 to-emerald-500",
    },
    violet: {
      icon: "bg-violet-100 text-violet-700",
      bar: "from-violet-500 to-fuchsia-500",
    },
    amber: {
      icon: "bg-amber-100 text-amber-700",
      bar: "from-amber-400 to-orange-500",
    },
  };

  const style = styles[tone] ?? styles.indigo;
  const Tag = onClick ? "button" : "article";

  return (
    <Tag
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={`relative w-full overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 text-left shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg ${
        onClick
          ? "cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500"
          : ""
      }`}
    >
      <div
        className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${style.bar}`}
      />

      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-600">{label}</p>
          <p className="mt-3 text-2xl font-extrabold tracking-tight text-slate-950">
            {value}
          </p>
          <p className="mt-2 text-xs leading-5 text-slate-500">{note}</p>
        </div>

        <div className={`rounded-xl p-3 ${style.icon}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </Tag>
  );
}

function ProgressBar({
  value,
  color = "bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500",
}) {
  const safeValue = Math.max(0, Math.min(100, Number(value) || 0));

  return (
    <div
      role="progressbar"
      aria-label="Course progress"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={safeValue}
      className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
    >
      <div
        className={`h-full rounded-full transition-[width] duration-700 ease-out ${color}`}
        style={{ width: `${safeValue}%` }}
      />
    </div>
  );
}

function OverviewPage({
  user,
  navigate,
  onViewCourse,
  quizHistory,
  isDark,
  dashboardData,
  profileData,
  completedCoursesData,
  remainingCoursesData,
  progressData,
  courseNameMap,
  dashboardLoading,
  dashboardError,
  onRefreshNotifications,
  onMarkAllRead,
  onMarkOneRead,
  refreshingNotifications,
}) {
  const rawNotifications = Array.isArray(dashboardData?.notifications)
    ? dashboardData.notifications
    : [];

  const alerts = rawNotifications.map((item) => ({
    id: item.notification_id,
    title: item.title,
    message: item.message,
    isRead: Boolean(item.is_read),
    tone:
      item.notification_type === "Risk Alert"
        ? "rose"
        : item.notification_type?.includes("Quiz")
          ? "amber"
          : "indigo",
  }));

  const student = profileData ?? dashboardData?.student ?? {};
  const summary = dashboardData?.academic_summary ?? {};
  const riskInfo =
    dashboardData?.risk_information ?? student?.risk_information;

  const displayName = student?.name || user?.name || "Student";

  const completedArray = Array.isArray(completedCoursesData?.completed_courses)
    ? completedCoursesData.completed_courses
    : Array.isArray(completedCoursesData?.courses)
      ? completedCoursesData.courses
      : Array.isArray(dashboardData?.completed_courses)
        ? dashboardData.completed_courses
        : [];

  const remainingArray = Array.isArray(remainingCoursesData?.remaining_courses)
    ? remainingCoursesData.remaining_courses
    : Array.isArray(remainingCoursesData?.courses)
      ? remainingCoursesData.courses
      : Array.isArray(dashboardData?.remaining_courses)
        ? dashboardData.remaining_courses
        : [];

  const completedCount =
    completedCoursesData?.completed_courses_count ??
    summary?.courses_completed ??
    (completedArray.length > 0 ? completedArray.length : 0);

  const remainingCount =
    remainingCoursesData?.courses_remaining ??
    remainingCoursesData?.remaining_courses_count ??
    (remainingArray.length > 0 ? remainingArray.length : null) ??
    summary?.courses_remaining ??
    0;

  const allProgress = Array.isArray(progressData?.course_progress)
    ? progressData.course_progress
    : [];

  const enrolledCourses =
    Array.isArray(dashboardData?.enrolled_courses) &&
    dashboardData.enrolled_courses.length > 0
      ? dashboardData.enrolled_courses
      : allProgress.filter((c) => c.status === "Enrolled");

  return (
    <div className="space-y-5">
      <PageHeading
        eyebrow="Student workspace"
        title={`Welcome back, ${displayName.split(" ")[0]}`}
        description="Your profile, important alerts and course information in one place."
        action={<Badge tone="indigo">Student dashboard</Badge>}
      />
      {dashboardError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          Could not load student data: {dashboardError}
        </div>
      )}

      <ProfileHero
        user={user}
        student={student}
        riskInfo={riskInfo}
        isDark={isDark}
      />

      <AlertsPanel
        title="Your alerts & reminders"
        alerts={alerts}
        emptyMessage="You have no alerts or reminders right now."
        onRefresh={onRefreshNotifications}
        onMarkAllRead={onMarkAllRead}
        onMarkOneRead={onMarkOneRead}
        refreshing={refreshingNotifications}
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          icon={BookOpen}
          label="Courses completed"
          value={dashboardLoading ? "…" : completedCount}
          note="Click to view completed courses"
          tone="indigo"
          onClick={() => navigate("/dashboard/student/courses#completed")}
        />

        <MetricCard
          icon={CalendarDays}
          label="Courses remaining"
          value={dashboardLoading ? "…" : remainingCount}
          note="Click to view remaining courses"
          tone="teal"
          onClick={() => navigate("/dashboard/student/courses#remaining")}
        />

        <MetricCard
          icon={GraduationCap}
          label="Projects completed"
          value={dashboardLoading ? "…" : (summary?.projects_completed ?? 0)}
          note="Click to view completed projects"
          tone="violet"
          onClick={() => navigate("/dashboard/student/projects#completed")}
        />

        <MetricCard
          icon={TrendingUp}
          label="Academic level"
          value={dashboardLoading ? "…" : (student?.level ?? "—")}
          note="From your student profile"
          tone="amber"
        />
      </section>

      <section className="grid gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(300px,0.8fr)]">
        <Panel
          title="Enrolled courses"
          subtitle="Active courses you are currently enrolled in."
          action={
            <button
              type="button"
              onClick={() => onViewCourse()}
              className="inline-flex items-center gap-1 text-xs font-extrabold text-indigo-700 hover:text-indigo-900"
            >
              View all courses <ArrowRight className="h-4 w-4" />
            </button>
          }
        >
          <div className="mb-4 flex flex-wrap gap-2">
            <Badge tone="indigo">Enrolled: {enrolledCourses.length}</Badge>
            <Badge tone="emerald">Completed: {completedCount}</Badge>
            <Badge tone="amber">Remaining: {remainingCount}</Badge>
          </div>

          <BackendRecordList
            records={enrolledCourses}
            kind="Enrolled course"
            courseNameMap={courseNameMap}
            emptyMessage={
              dashboardLoading
                ? "Loading enrolled courses…"
                : "No currently enrolled courses returned."
            }
          />
        </Panel>

        <section className="overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-600 to-fuchsia-600 p-6 text-white shadow-lg shadow-indigo-900/15">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 text-white">
            <ClipboardCheck className="h-5 w-5" />
          </div>

          <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.18em] text-white/90">
            Policy & quiz
          </p>
          <h2 className="mt-2 text-xl font-extrabold text-white">
            Programme knowledge check
          </h2>
          <p className="mt-2 text-sm leading-6 text-white/90">
            {quizHistory.length
              ? `${quizHistory.length} attempt${quizHistory.length === 1 ? "" : "s"} recorded. Latest score: ${quizHistory[0].score ?? "—"}/${quizHistory[0].total_marks ?? "—"}.`
              : "You have not submitted a quiz yet."}
          </p>

          <button
            type="button"
            onClick={() => navigate("/dashboard/student/quiz")}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-extrabold text-indigo-800 transition hover:bg-indigo-50"
          >
            {quizHistory.length ? "View quiz & history" : "Take quiz"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </section>
      </section>

      <QuizHistoryPanel history={quizHistory} compact />
    </div>
  );
}

function CoursePage({
  dashboardData,
  completedCoursesData,
  remainingCoursesData,
  progressData,
  courseNameMap,
  dashboardLoading,
  dashboardError,
  onOpenCourseDetails,
}) {
  const summary = dashboardData?.academic_summary ?? {};

  const allTermHistory = Array.isArray(progressData?.course_progress)
    ? progressData.course_progress
    : [];

  const rawCompletedList = Array.isArray(completedCoursesData?.completed_courses)
    ? completedCoursesData.completed_courses
    : Array.isArray(completedCoursesData?.courses)
      ? completedCoursesData.courses
      : Array.isArray(dashboardData?.completed_courses)
        ? dashboardData.completed_courses
        : [];

  const completedList =
    rawCompletedList.length > 0
      ? rawCompletedList
      : allTermHistory.filter((c) => c.status === "Completed");

  const remainingList = Array.isArray(remainingCoursesData?.remaining_courses)
    ? remainingCoursesData.remaining_courses
    : Array.isArray(remainingCoursesData?.courses)
      ? remainingCoursesData.courses
      : Array.isArray(dashboardData?.remaining_courses)
        ? dashboardData.remaining_courses
        : [];

  const enrolledList =
    Array.isArray(dashboardData?.enrolled_courses) &&
    dashboardData.enrolled_courses.length > 0
      ? dashboardData.enrolled_courses
      : allTermHistory.filter((c) => c.status === "Enrolled");

  const completedCount =
    completedCoursesData?.completed_courses_count ??
    summary?.courses_completed ??
    completedList.length;

  const remainingCount =
    remainingCoursesData?.courses_remaining ??
    remainingCoursesData?.remaining_courses_count ??
    (remainingList.length > 0 ? remainingList.length : null) ??
    summary?.courses_remaining ??
    0;

  const totalRequired =
    remainingCoursesData?.total_courses_required ??
    summary?.total_courses_required ??
    "—";

  const remainingLabels = remainingList.map((c) => {
    const code = c?.course_code || c?.code || "";
    const name = resolveCourseName(c, courseNameMap);
    return code && name ? `${code} — ${name}` : code || name || "Course";
  });

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Student workspace"
        title="Courses"
        description="Separate view of your enrolled courses, completed courses, and remaining courses."
        action={<Badge tone="indigo"> course data</Badge>}
      />

      {dashboardError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          {dashboardError}
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          icon={BookOpen}
          label="Enrolled courses"
          value={dashboardLoading ? "…" : enrolledList.length}
          note="Currently active courses"
          tone="indigo"
        />

        <MetricCard
          icon={CheckCircle2}
          label="Courses completed"
          value={dashboardLoading ? "…" : completedCount}
          note="Completed across terms"
          tone="teal"
        />

        <MetricCard
          icon={CalendarDays}
          label="Courses remaining"
          value={dashboardLoading ? "…" : remainingCount}
          note={`Target required: ${totalRequired}`}
          tone="violet"
        />

        <MetricCard
          icon={TrendingUp}
          label="Academic level"
          value={
            dashboardLoading
              ? "…"
              : (completedCoursesData?.level ??
                remainingCoursesData?.level ??
                summary?.level ??
                "—")
          }
          note="From the student record"
          tone="amber"
        />
      </section>

      {/* 1. ENROLLED COURSES */}
      <Panel
        id="enrolled"
        title="Enrolled courses"
        subtitle="Scores (GAA, Quiz 1/2, OPPE, ET) and eligibility for your currently enrolled courses."
        action={<Badge tone="indigo">{enrolledList.length} enrolled</Badge>}
      >
        {enrolledList.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-600">
            {dashboardLoading
              ? "Loading enrolled courses…"
              : "No currently enrolled courses found."}
          </div>
        ) : (
          <div className="space-y-4">
            {enrolledList.map((record, index) => (
              <CourseProgressCard
                key={record.enrollment_id ?? `${record.course_code}-${index}`}
                courseCode={record.course_code}
                record={record}
                courseNameMap={courseNameMap}
                onOpenDetails={onOpenCourseDetails}
              />
            ))}
          </div>
        )}
      </Panel>

      {/* 2. COMPLETED COURSES */}
      <Panel
        id="completed"
        title="Completed courses"
        subtitle="Courses you have already completed."
        action={<Badge tone="emerald">{completedCount} completed</Badge>}
      >
        {completedList.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-600">
            {dashboardLoading
              ? "Loading completed courses…"
              : Number(completedCount) > 0
                ? `${completedCount} completed courses are recorded on your profile summary, but individual completed course items were not returned.`
                : "No completed courses recorded yet."}
          </div>
        ) : (
          <div className="space-y-4">
            {completedList.map((record, index) => (
              <CourseProgressCard
                key={record.enrollment_id ?? `${record.course_code}-${index}`}
                courseCode={record.course_code}
                record={record}
                courseNameMap={courseNameMap}
                onOpenDetails={onOpenCourseDetails}
              />
            ))}
          </div>
        )}
      </Panel>

      {/* 3. REMAINING COURSES */}
      <Panel
        id="remaining"
        title="Remaining courses"
        subtitle="Courses remaining to complete your current academic level."
        action={<Badge tone="amber">{remainingCount} remaining</Badge>}
      >
        <BackendCodeList
          codes={remainingLabels}
          emptyMessage={
            dashboardLoading
              ? "Loading remaining courses…"
              : remainingCoursesData?.message ||
                "No remaining courses listed for your level."
          }
        />
      </Panel>

      {/* 4. ALL TERM ENROLLMENT HISTORY (IF ANY) */}
      {allTermHistory.length > 0 && (
        <Panel
          id="history"
          title="All term course history"
          subtitle="All historical course enrollment records across previous terms."
          action={<Badge tone="slate">{allTermHistory.length} records</Badge>}
        >
          <div className="space-y-4">
            {allTermHistory.map((record, index) => (
              <CourseProgressCard
                key={record.enrollment_id ?? `${record.course_code}-${index}`}
                courseCode={record.course_code}
                record={record}
                courseNameMap={courseNameMap}
                onOpenDetails={onOpenCourseDetails}
              />
            ))}
          </div>
        </Panel>
      )}
    </div>
  );
}

function ProjectPage({
  dashboardData,
  profileData,
  progressData,
  dashboardLoading,
  dashboardError,
  onOpenProjectDetails,
}) {
  const projectCount =
    progressData?.projects_completed ??
    profileData?.projects_completed ??
    "—";

  const allProjectProgress = Array.isArray(progressData?.project_progress)
    ? progressData.project_progress
    : [];

  const completedProjectsList = Array.isArray(dashboardData?.completed_projects)
    ? dashboardData.completed_projects
    : Array.isArray(progressData?.completed_projects)
      ? progressData.completed_projects
      : [];

  const remainingProjectsList = Array.isArray(dashboardData?.remaining_projects)
    ? dashboardData.remaining_projects
    : [];

  const enrolledProjectsList =
    Array.isArray(dashboardData?.enrolled_projects) &&
    dashboardData.enrolled_projects.length > 0
      ? dashboardData.enrolled_projects
      : allProjectProgress.filter((p) => p.status === "Enrolled");

  const remainingProjectLabels = remainingProjectsList.map(
    (p) => `${p.project_code}${p.project_name ? ` — ${p.project_name}` : ""}`
  );

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Student workspace"
        title="Projects"
        description="Separate view of your enrolled projects, completed projects, and remaining projects."
        action={<Badge tone="indigo">project progress</Badge>}
      />

      {dashboardError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          {dashboardError}
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-3">
        <MetricCard
          icon={Target}
          label="Enrolled projects"
          value={dashboardLoading ? "…" : enrolledProjectsList.length}
          note="Currently active projects"
          tone="indigo"
        />

        <MetricCard
          icon={CheckCircle2}
          label="Projects completed"
          value={dashboardLoading ? "…" : projectCount}
          note="Completed across terms"
          tone="violet"
        />

        <MetricCard
          icon={CalendarDays}
          label="Projects remaining"
          value={dashboardLoading ? "…" : remainingProjectsList.length}
          note="Remaining for your level"
          tone="teal"
        />
      </section>

      {/* 1. ENROLLED PROJECTS */}
      <Panel
        id="enrolled"
        title="Enrolled projects"
        subtitle="Milestones and viva scores for your active projects."
        action={
          <Badge tone="indigo">{enrolledProjectsList.length} enrolled</Badge>
        }
      >
        {enrolledProjectsList.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-600">
            {dashboardLoading
              ? "Loading enrolled projects…"
              : "No currently enrolled projects found."}
          </div>
        ) : (
          <div className="space-y-4">
            {enrolledProjectsList.map((record, index) => (
              <ProjectProgressCard
                key={record.enrollment_id ?? `${record.project_code}-${index}`}
                projectCode={record.project_code}
                record={record}
                onOpenDetails={onOpenProjectDetails}
              />
            ))}
          </div>
        )}
      </Panel>

      {/* 2. COMPLETED PROJECTS */}
      <Panel
        id="completed"
        title="Completed projects"
        subtitle="Projects marked completed in your academic record."
        action={
          <Badge tone="emerald">{completedProjectsList.length} completed</Badge>
        }
      >
        {completedProjectsList.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-600">
            No completed projects recorded yet.
          </div>
        ) : (
          <div className="space-y-4">
            {completedProjectsList.map((record, index) => (
              <ProjectProgressCard
                key={record.enrollment_id ?? `${record.project_code}-${index}`}
                projectCode={record.project_code}
                record={record}
                onOpenDetails={onOpenProjectDetails}
              />
            ))}
          </div>
        )}
      </Panel>

      {/* 3. REMAINING PROJECTS */}
      <Panel
        id="remaining"
        title="Remaining projects"
        subtitle="Projects remaining for your current academic level."
        action={
          <Badge tone="amber">{remainingProjectsList.length} remaining</Badge>
        }
      >
        <BackendCodeList
          codes={remainingProjectLabels}
          emptyMessage="No remaining projects listed for your level."
        />
      </Panel>
    </div>
  );
}

function formatDate(value) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return date.toLocaleString([], {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function QuizHistoryPanel({ history, compact = false, onReviewAttempt }) {
  const shownHistory = compact ? history.slice(0, 3) : history;

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">
            Quiz attempt history
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Previous scores and submitted attempts.
          </p>
        </div>
        <Badge tone="indigo">
          {history.length} attempt{history.length === 1 ? "" : "s"}
        </Badge>
      </div>

      {history.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-600">
          No quiz attempts yet. Your score history will appear here after you
          submit a quiz.
        </div>
      ) : (
        <div className="space-y-3">
          {shownHistory.map((attempt, index) => (
            <div
              key={attempt.attempt_id ?? `${attempt.submitted_at}-${index}`}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4"
            >
              <div>
                <p className="text-sm font-bold text-slate-800">
                  {attempt.quiz_title || `Attempt #${attempt.attempt_id}`} (
                  {attempt.status})
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {formatDate(attempt.submitted_at || attempt.started_at)}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="rounded-xl bg-indigo-100 px-3 py-2 text-sm font-extrabold text-indigo-800">
                  {attempt.score ?? "—"} / {attempt.total_marks ?? "—"}
                </span>

                {attempt.status === "Submitted" && onReviewAttempt && (
                  <button
                    type="button"
                    onClick={() => onReviewAttempt(attempt.attempt_id)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
                  >
                    Review
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function QuizPage({
  quizzes,
  activeAttempt,
  questions,
  started,
  answers,
  setAnswers,
  history,
  currentResult,
  quizError,
  setQuizError,
  onStartQuiz,
  onSubmit,
  onBackToList,
  onReviewAttempt,
}) {
  return (
    <div className="space-y-5">
      <PageHeading
        eyebrow="Student workspace"
        title="Policy & quiz"
        description="Take active quizzes for your level and review submitted attempt answers."
        action={<Badge tone="indigo">Live quizzes</Badge>}
      />

      {quizError && (
        <p
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800"
        >
          {quizError}
        </p>
      )}

      {!started ? (
        <Panel
          title="Available quizzes"
          subtitle="Select an active quiz to start or resume an attempt."
        >
          {quizzes.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-600">
              No active quizzes are available for your level right now.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {quizzes.map((quiz) => (
                <article
                  key={quiz.quiz_id}
                  className="rounded-2xl border border-slate-200 bg-slate-50 p-5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-extrabold text-slate-900">
                      {quiz.title}
                    </h3>
                    <Badge tone="indigo">{quiz.total_marks ?? 0} marks</Badge>
                  </div>
                  {quiz.description && (
                    <p className="mt-2 text-sm text-slate-600">
                      {quiz.description}
                    </p>
                  )}
                  <p className="mt-2 text-xs text-slate-500">
                    {quiz.question_count} questions
                    {quiz.duration_minutes
                      ? ` · ${quiz.duration_minutes} mins`
                      : ""}
                  </p>
                  <button
                    type="button"
                    onClick={() => onStartQuiz(quiz.quiz_id)}
                    className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
                  >
                    Start quiz
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </article>
              ))}
            </div>
          )}
        </Panel>
      ) : (
        <form
          onSubmit={onSubmit}
          className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                {activeAttempt?.quiz_title || "Quiz Attempt"}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Attempt #{activeAttempt?.attempt_id} · {questions.length}{" "}
                questions
              </p>
            </div>
            <button
              type="button"
              onClick={onBackToList}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              Back to quizzes
            </button>
          </div>

          {questions.map((question, questionIndex) => (
            <fieldset
              key={question.question_id}
              disabled={Boolean(currentResult)}
              className="rounded-xl border border-slate-200 p-4"
            >
              <legend className="px-1 text-sm font-bold leading-6 text-slate-800">
                {questionIndex + 1}. {question.question_text} ({question.marks}{" "}
                marks)
              </legend>

              <div className="mt-3 space-y-2">
                {(question.options || []).map((option) => (
                  <label
                    key={option.option_id}
                    className="flex cursor-pointer items-center gap-3 rounded-lg bg-slate-50 px-3 py-3 text-sm text-slate-700 transition hover:bg-indigo-50"
                  >
                    <input
                      type="radio"
                      name={`q-${question.question_id}`}
                      checked={
                        answers[question.question_id] === option.option_id
                      }
                      onChange={() => {
                        setAnswers((current) => ({
                          ...current,
                          [question.question_id]: option.option_id,
                        }));
                        setQuizError("");
                      }}
                      className="h-4 w-4 accent-indigo-600"
                    />
                    <span>{option.option_text}</span>
                    {currentResult && option.is_correct && (
                      <Badge tone="emerald">Correct</Badge>
                    )}
                  </label>
                ))}
              </div>
            </fieldset>
          ))}

          {currentResult && (
            <div
              role="status"
              className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
            >
              Attempt #{currentResult.attempt_id} ({currentResult.status}).
              Score:{" "}
              <strong>
                {currentResult.score} / {currentResult.total_marks}
              </strong>
              .
            </div>
          )}

          {!currentResult ? (
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-indigo-700"
            >
              Submit quiz
            </button>
          ) : (
            <button
              type="button"
              onClick={onBackToList}
              className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
            >
              Return to quiz list
            </button>
          )}
        </form>
      )}

      <QuizHistoryPanel
        history={history}
        onReviewAttempt={onReviewAttempt}
      />
    </div>
  );
}

function HelpPage() {
  const resources = [
    {
      title: "Project Guide",
      description:
        "Review the project overview, milestones, requirements and submission guidance.",
      href: "https://docs.google.com/document/d/1zxrON2MB2U0X17fe7bxECVJ8MfVbHEjUvEYS_Se6Fnc/edit?tab=t.0",
      icon: BookOpen,
      iconStyle: "bg-indigo-100 text-indigo-700",
    },
    {
      title: "Student Handbook",
      description:
        "Read the handbook for student and programme-related information.",
      href: "https://docs.google.com/document/u/1/d/e/2PACX-1vRxGnnDCVAO3KX2CGtMIcJQuDrAasVk2JHbDxkjsGrTP5ShhZK8N6ZSPX89lexKx86QPAUswSzGLsOA/pub",
      icon: GraduationCap,
      iconStyle: "bg-violet-100 text-violet-700",
    },
    {
      title: "Project Resources",
      description:
        "Explore the project resource videos in the YouTube playlist.",
      href: "https://www.youtube.com/playlist?list=PLrZ_OxhVU-splNNRJs6xc0r6DSRt_zbhL",
      icon: FileText,
      iconStyle: "bg-rose-100 text-rose-700",
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Student workspace"
        title="Help & support"
        description="Find programme resources and answers to common questions."
        action={<Badge tone="indigo">Student resources</Badge>}
      />

      <section aria-label="Programme resources">
        <div className="mb-4">
          <h2 className="text-base font-extrabold text-slate-900">
            Programme resources
          </h2>
          <p className="mt-1 text-sm leading-5 text-slate-500">
            Open a resource below. Each link opens in a new tab.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {resources.map((resource) => {
            const Icon = resource.icon;

            return (
              <a
                key={resource.title}
                href={resource.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-lg focus:outline-none focus:ring-4 focus:ring-indigo-100"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className={`rounded-xl p-3 ${resource.iconStyle}`}>
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <ExternalLink
                    className="h-4 w-4 text-slate-400 transition group-hover:text-indigo-600"
                    aria-hidden="true"
                  />
                </div>

                <h3 className="mt-4 text-sm font-extrabold text-slate-900">
                  {resource.title}
                </h3>
                <p className="mt-2 min-h-10 text-sm leading-6 text-slate-500">
                  {resource.description}
                </p>
                <span className="mt-4 inline-flex items-center gap-2 text-xs font-extrabold text-indigo-700">
                  Open resource
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  <span className="sr-only">Opens in a new tab</span>
                </span>
              </a>
            );
          })}
        </div>
      </section>

      <Panel
        title="Frequently asked questions"
        subtitle="Answers to common questions about programme resources and the dashboard."
      >
        <div className="divide-y divide-slate-100">
          <details className="py-4 first:pt-1">
            <summary className="cursor-pointer text-sm font-bold text-slate-800 marker:text-indigo-600">
              Where can I find the project documents and learning resources?
            </summary>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              Use the Project Guide, Student Handbook and Project Resources
              links above. They open in a new browser tab.
            </p>
          </details>

          <details className="py-4">
            <summary className="cursor-pointer text-sm font-bold text-slate-800 marker:text-indigo-600">
              How is my risk level calculated?
            </summary>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              Your academic risk level is computed automatically
              based on your academic level, start term, and completed courses and
              projects against programme milestones.
            </p>
          </details>

          <details className="py-4">
            <summary className="cursor-pointer text-sm font-bold text-slate-800 marker:text-indigo-600">
              What should I do if my profile or course information appears
              incorrect?
            </summary>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              Contact your assigned TA or programme administrator through the
              official programme communication channel.
            </p>
          </details>
        </div>
      </Panel>
    </div>
  );
}

export default function StudentDashboard({ user, theme = "light" }) {
  const location = useLocation();
  const navigate = useNavigate();
  const isDark = theme === "dark";

  const [dashboardData, setDashboardData] = useState(null);
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState("");
  const [profileData, setProfileData] = useState(null);
  const [completedCoursesData, setCompletedCoursesData] = useState(null);
  const [remainingCoursesData, setRemainingCoursesData] = useState(null);
  const [progressData, setProgressData] = useState(null);

  const [availableQuizzes, setAvailableQuizzes] = useState([]);
  const [activeAttempt, setActiveAttempt] = useState(null);
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [quizHistory, setQuizHistory] = useState([]);
  const [quizStarted, setQuizStarted] = useState(false);
  const [answers, setAnswers] = useState({});
  const [currentResult, setCurrentResult] = useState(null);
  const [quizError, setQuizError] = useState("");
  const [refreshingNotifications, setRefreshingNotifications] = useState(false);
  const [detailModal, setDetailModal] = useState(null);

  const courseNameMap = useMemo(() => {
    const map = {};
    const sources = [
      ...(Array.isArray(remainingCoursesData?.remaining_courses)
        ? remainingCoursesData.remaining_courses
        : []),
      ...(Array.isArray(remainingCoursesData?.courses)
        ? remainingCoursesData.courses
        : []),
      ...(Array.isArray(completedCoursesData?.completed_courses)
        ? completedCoursesData.completed_courses
        : []),
      ...(Array.isArray(completedCoursesData?.courses)
        ? completedCoursesData.courses
        : []),
      ...(Array.isArray(dashboardData?.enrolled_courses)
        ? dashboardData.enrolled_courses
        : []),
      ...(Array.isArray(dashboardData?.completed_courses)
        ? dashboardData.completed_courses
        : []),
      ...(Array.isArray(dashboardData?.remaining_courses)
        ? dashboardData.remaining_courses
        : []),
      ...(Array.isArray(dashboardData?.courses) ? dashboardData.courses : []),
      ...(Array.isArray(progressData?.course_progress)
        ? progressData.course_progress
        : []),
    ];

    sources.forEach((item) => {
      if (!item || typeof item !== "object") return;
      const code = item.course_code || item.courseCode || item.code;
      const name = item.course_name || item.courseName || item.name || item.title;
      if (code && name) {
        map[String(code)] = String(name);
      }
    });

    return map;
  }, [
    remainingCoursesData,
    completedCoursesData,
    dashboardData,
    progressData,
  ]);

  useEffect(() => {
    let cancelled = false;

    async function loadStudentData() {
      setDashboardLoading(true);
      setDashboardError("");

      const results = await Promise.allSettled([
        apiRequest("/student/profile"),
        apiRequest("/student/dashboard"),
        apiRequest("/student/courses/completed"),
        apiRequest("/student/courses/remaining"),
        apiRequest("/student/progress"),
        apiRequest("/student/quizzes"),
        apiRequest("/student/quiz-history"),
      ]);

      if (cancelled) return;

      const [
        profileResult,
        dashboardResult,
        completedResult,
        remainingResult,
        progressResult,
        quizzesResult,
        quizHistoryResult,
      ] = results;

      setProfileData(
        profileResult.status === "fulfilled" ? profileResult.value : null
      );
      setDashboardData(
        dashboardResult.status === "fulfilled" ? dashboardResult.value : null
      );
      setCompletedCoursesData(
        completedResult.status === "fulfilled" ? completedResult.value : null
      );
      setRemainingCoursesData(
        remainingResult.status === "fulfilled" ? remainingResult.value : null
      );
      setProgressData(
        progressResult.status === "fulfilled" ? progressResult.value : null
      );
      setAvailableQuizzes(
        quizzesResult.status === "fulfilled"
          ? quizzesResult.value.quizzes || []
          : []
      );
      setQuizHistory(
        quizHistoryResult.status === "fulfilled"
          ? quizHistoryResult.value.attempts || []
          : []
      );

      const failedEndpoints = [];
      if (profileResult.status === "rejected") failedEndpoints.push("profile");
      if (dashboardResult.status === "rejected") {
        failedEndpoints.push("dashboard");
      }
      if (completedResult.status === "rejected") {
        failedEndpoints.push("completed courses");
      }
      if (remainingResult.status === "rejected") {
        failedEndpoints.push("remaining courses");
      }
      if (progressResult.status === "rejected") {
        failedEndpoints.push("progress");
      }

      setDashboardError(
        failedEndpoints.length
          ? `Some student API requests failed: ${failedEndpoints.join(", ")}.`
          : ""
      );

      setDashboardLoading(false);
    }

    loadStudentData();

    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  // Scroll to #completed, #remaining, or #enrolled when navigating from Overview cards
  useEffect(() => {
    if (!location.hash) return;
    const target = document.getElementById(location.hash.slice(1));
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [location.pathname, location.hash, dashboardLoading]);

  const refreshKey = location.state?.refreshKey;

  useEffect(() => {
    if (!refreshKey) return;

    setQuizStarted(false);
    setActiveAttempt(null);
    setQuizQuestions([]);
    setAnswers({});
    setCurrentResult(null);
    setQuizError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [refreshKey]);

  function openCourse() {
    navigate("/dashboard/student/courses");
  }

  async function handleRefreshNotifications() {
    setRefreshingNotifications(true);
    try {
      await apiRequest("/student/notifications/refresh", { method: "POST" });
      const fresh = await apiRequest("/student/notifications");
      setDashboardData((prev) =>
        prev ? { ...prev, notifications: fresh.notifications || [] } : prev
      );
    } catch (err) {
      setDashboardError(err.message || "Could not refresh notifications.");
    } finally {
      setRefreshingNotifications(false);
    }
  }

  async function handleMarkAllRead() {
    try {
      await apiRequest("/student/notifications/read-all", { method: "PUT" });
      setDashboardData((prev) =>
        prev
          ? {
              ...prev,
              notifications: (prev.notifications || []).map((n) => ({
                ...n,
                is_read: true,
              })),
            }
          : prev
      );
    } catch (err) {
      setDashboardError(err.message || "Could not update notifications.");
    }
  }

  async function handleMarkOneRead(notificationId) {
    try {
      await apiRequest(`/student/notifications/${notificationId}/read`, {
        method: "PUT",
      });
      setDashboardData((prev) =>
        prev
          ? {
              ...prev,
              notifications: (prev.notifications || []).map((n) =>
                n.notification_id === notificationId
                  ? { ...n, is_read: true }
                  : n
              ),
            }
          : prev
      );
    } catch (err) {
      setDashboardError(err.message || "Could not mark notification read.");
    }
  }

  async function handleOpenCourseDetails(courseCode, fallbackRecord = null) {
    try {
      const data = await apiRequest(
        `/student/courses/${encodeURIComponent(courseCode)}`
      );
      setDetailModal({
        title: `${data.course_code} — ${data.course_name || courseNameMap[data.course_code] || ""}`,
        subtitle: `Credits: ${data.credits ?? "—"} · Prerequisites: ${(data.prerequisites || []).join(", ") || "None"} · Corequisites: ${(data.corequisites || []).join(", ") || "None"}`,
        history: data.enrollment_history || [],
      });
    } catch (err) {
      if (fallbackRecord) {
        const name = resolveCourseName(fallbackRecord, courseNameMap);
        setDetailModal({
          title: `${fallbackRecord.course_code}${name ? ` — ${name}` : ""}`,
          subtitle: `Credits: ${fallbackRecord.credits ?? "—"} · Prerequisites: ${(fallbackRecord.prerequisites || []).join(", ") || "None"} · Corequisites: ${(fallbackRecord.corequisites || []).join(", ") || "None"}`,
          history: [fallbackRecord],
        });
      } else {
        setDashboardError(err.message || "Could not load course details.");
      }
    }
  }

  async function handleOpenProjectDetails(projectCode, fallbackRecord = null) {
    try {
      const data = await apiRequest(
        `/student/projects/${encodeURIComponent(projectCode)}`
      );
      setDetailModal({
        title: `${data.project_code} — ${data.project_name}`,
        subtitle: `Credits: ${data.credits ?? "—"} · Prerequisites: ${(data.prerequisites || []).join(", ") || "None"} · Corequisites: ${(data.corequisites || []).join(", ") || "None"}`,
        history: data.enrollment_history || [],
      });
    } catch (err) {
      if (fallbackRecord) {
        setDetailModal({
          title: `${fallbackRecord.project_code} — ${fallbackRecord.project_name || ""}`,
          subtitle: `Credits: ${fallbackRecord.credits ?? "—"} · Prerequisites: ${(fallbackRecord.prerequisites || []).join(", ") || "None"} · Corequisites: ${(fallbackRecord.corequisites || []).join(", ") || "None"}`,
          history: [fallbackRecord],
        });
      } else {
        setDashboardError(err.message || "Could not load project details.");
      }
    }
  }

  async function handleStartQuiz(quizId) {
    setQuizError("");
    try {
      const res = await apiRequest(`/student/quizzes/${quizId}/start`, {
        method: "POST",
      });
      setActiveAttempt(res.attempt);
      setQuizQuestions(res.questions || []);
      setAnswers({});
      setCurrentResult(null);
      setQuizStarted(true);
    } catch (err) {
      setQuizError(err.message || "Could not start quiz.");
    }
  }

  async function handleReviewAttempt(attemptId) {
    setQuizError("");
    try {
      const res = await apiRequest(`/student/quiz-attempts/${attemptId}`);
      const prefilled = {};
      (res.questions || []).forEach((q) => {
        if (
          q.selected_option_id !== null &&
          q.selected_option_id !== undefined
        ) {
          prefilled[q.question_id] = q.selected_option_id;
        }
      });
      setActiveAttempt(res.attempt);
      setQuizQuestions(res.questions || []);
      setAnswers(prefilled);
      setCurrentResult(res.attempt);
      setQuizStarted(true);
    } catch (err) {
      setQuizError(err.message || "Could not load attempt details.");
    }
  }

  async function handleQuizSubmit(event) {
    event.preventDefault();
    if (!activeAttempt) return;

    const unanswered = quizQuestions.some(
      (question) => answers[question.question_id] === undefined
    );

    if (unanswered) {
      setQuizError("Please answer each question before submitting.");
      return;
    }

    try {
      const payload = {
        answers: quizQuestions.map((question) => ({
          question_id: question.question_id,
          selected_option_id: answers[question.question_id],
        })),
      };

      const res = await apiRequest(
        `/student/quiz-attempts/${activeAttempt.attempt_id}/submit`,
        {
          method: "POST",
          body: JSON.stringify(payload),
        }
      );

      setCurrentResult(res.attempt);
      setQuizHistory((prev) => [
        res.attempt,
        ...prev.filter((item) => item.attempt_id !== res.attempt.attempt_id),
      ]);
      setQuizError("");
    } catch (err) {
      setQuizError(err.message || "Quiz submission failed.");
    }
  }

  function returnToQuizList() {
    setQuizStarted(false);
    setActiveAttempt(null);
    setQuizQuestions([]);
    setAnswers({});
    setCurrentResult(null);
    setQuizError("");
  }

  const pathParts = location.pathname.split("/").filter(Boolean);
  const lastPathPart = pathParts[pathParts.length - 1];

  const section = ["courses", "projects", "quiz", "help"].includes(lastPathPart)
    ? lastPathPart
    : "overview";

  let pageContent;

  if (section === "courses") {
    pageContent = (
      <CoursePage
        dashboardData={dashboardData}
        completedCoursesData={completedCoursesData}
        remainingCoursesData={remainingCoursesData}
        progressData={progressData}
        courseNameMap={courseNameMap}
        dashboardLoading={dashboardLoading}
        dashboardError={dashboardError}
        onOpenCourseDetails={handleOpenCourseDetails}
      />
    );
  } else if (section === "projects") {
    pageContent = (
      <ProjectPage
        dashboardData={dashboardData}
        profileData={profileData}
        progressData={progressData}
        dashboardLoading={dashboardLoading}
        dashboardError={dashboardError}
        onOpenProjectDetails={handleOpenProjectDetails}
      />
    );
  } else if (section === "quiz") {
    pageContent = (
      <QuizPage
        quizzes={availableQuizzes}
        activeAttempt={activeAttempt}
        questions={quizQuestions}
        started={quizStarted}
        answers={answers}
        setAnswers={setAnswers}
        history={quizHistory}
        currentResult={currentResult}
        quizError={quizError}
        setQuizError={setQuizError}
        onStartQuiz={handleStartQuiz}
        onSubmit={handleQuizSubmit}
        onBackToList={returnToQuizList}
        onReviewAttempt={handleReviewAttempt}
      />
    );
  } else if (section === "help") {
    pageContent = <HelpPage />;
  } else {
    pageContent = (
      <OverviewPage
        user={user}
        navigate={navigate}
        onViewCourse={openCourse}
        quizHistory={quizHistory}
        isDark={isDark}
        dashboardData={dashboardData}
        profileData={profileData}
        completedCoursesData={completedCoursesData}
        remainingCoursesData={remainingCoursesData}
        progressData={progressData}
        courseNameMap={courseNameMap}
        dashboardLoading={dashboardLoading}
        dashboardError={dashboardError}
        onRefreshNotifications={handleRefreshNotifications}
        onMarkAllRead={handleMarkAllRead}
        onMarkOneRead={handleMarkOneRead}
        refreshingNotifications={refreshingNotifications}
      />
    );
  }

  return (
    <div
      className="student-dashboard-theme"
      data-theme={isDark ? "dark" : "light"}
      style={{ colorScheme: isDark ? "dark" : "light" }}
    >
      <style>{STUDENT_DARK_MODE_CSS}</style>
      {pageContent}

      {detailModal && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 p-4 backdrop-blur-sm"
          onClick={() => setDetailModal(null)}
        >
          <div
            className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  {detailModal.title}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  {detailModal.subtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailModal(null)}
                className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-200"
              >
                Close
              </button>
            </div>
            <div className="mt-4">
              <BackendRecordList
                records={detailModal.history}
                kind="Term enrollment"
                courseNameMap={courseNameMap}
                emptyMessage="No term enrollment records found."
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
