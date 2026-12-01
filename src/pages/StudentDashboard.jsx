import { useEffect, useState } from "react";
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
  Info,
  Mail,
  Phone,
  Target,
  TrendingUp,
} from "lucide-react";
import { apiRequest } from "../api.js";
import {
  DEMO_POLICY_QUIZ,
} from "../data/mockData";

const ASSESSMENTS = [
  { key: "gaa", label: "GAA" },
  { key: "oppe1", label: "OPPE 1" },
  { key: "oppe2", label: "OPPE 2" },
  { key: "endTerm", label: "End-term" },
];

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

// Scoped dark-mode fixes for existing Tailwind light-mode utility classes.
const STUDENT_DARK_MODE_CSS = `
.student-dashboard-theme[data-theme="dark"] {
  color: #e2e8f0;
  color-scheme: dark;
}

.student-dashboard-theme[data-theme="dark"] .bg-white {
  background-color: #111827 !important;
}

.student-dashboard-theme[data-theme="dark"] button.bg-white {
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
  background-color: rgba(99, 102, 241, 0.16) !important;
}

.student-dashboard-theme[data-theme="dark"] [class*="bg-violet-50"],
.student-dashboard-theme[data-theme="dark"] [class*="bg-violet-100"] {
  background-color: rgba(139, 92, 246, 0.16) !important;
}

.student-dashboard-theme[data-theme="dark"] [class*="bg-emerald-50"],
.student-dashboard-theme[data-theme="dark"] [class*="bg-emerald-100"] {
  background-color: rgba(16, 185, 129, 0.14) !important;
}

.student-dashboard-theme[data-theme="dark"] [class*="bg-teal-50"],
.student-dashboard-theme[data-theme="dark"] [class*="bg-teal-100"] {
  background-color: rgba(20, 184, 166, 0.14) !important;
}

.student-dashboard-theme[data-theme="dark"] [class*="bg-amber-50"],
.student-dashboard-theme[data-theme="dark"] [class*="bg-amber-100"] {
  background-color: rgba(245, 158, 11, 0.14) !important;
}

.student-dashboard-theme[data-theme="dark"] [class*="bg-rose-50"],
.student-dashboard-theme[data-theme="dark"] [class*="bg-rose-100"] {
  background-color: rgba(244, 63, 94, 0.14) !important;
}

.student-dashboard-theme[data-theme="dark"] .text-slate-950,
.student-dashboard-theme[data-theme="dark"] .text-slate-900,
.student-dashboard-theme[data-theme="dark"] .text-slate-800 {
  color: #f1f5f9 !important;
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
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold ${BADGE_STYLES[tone] ?? BADGE_STYLES.slate
        }`}
    >
      {children}
    </span>
  );
}

function statusTone(status) {
  if (status === "Completed") return "emerald";
  if (status === "In progress") return "indigo";
  if (status === "Needs attention") return "rose";
  return "slate";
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

function Panel({ title, subtitle, action, children, className = "" }) {
  return (
    <section
      className={`rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/30 sm:p-6 ${className}`}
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

function getCodeList(value) {
  if (!Array.isArray(value)) return [];

  return value
    .map((item) => {
      if (typeof item === "string" || typeof item === "number") {
        return String(item);
      }

      if (item && typeof item === "object") {
        return (
          item.course_code ??
          item.courseCode ??
          item.project_code ??
          item.projectCode ??
          item.code ??
          ""
        );
      }

      return "";
    })
    .filter(Boolean);
}

function formatBackendLabel(key) {
  const labels = {
    course_code: "Course code",
    project_code: "Project code",
    gaa_score: "GAA score",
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
    String(key).replace(/_/g, " ").replace(/\b\w/g, (letter) =>
      letter.toUpperCase()
    )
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

function backendRecordTitle(record, kind, index) {
  if (typeof record === "string" || typeof record === "number") {
    return String(record);
  }

  const titleFields = [
    "course_code",
    "courseCode",
    "project_code",
    "projectCode",
    "code",
    "course_name",
    "courseName",
    "project_name",
    "projectName",
    "name",
    "title",
    "id",
  ];

  for (const field of titleFields) {
    if (record?.[field] !== null && record?.[field] !== undefined) {
      return String(record[field]);
    }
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

function BackendRecordList({ records, kind, emptyMessage }) {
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
              {backendRecordTitle(record, kind, index)}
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

function CourseProgressCard({ courseCode, record }) {
  const assessmentFields = [
    ["GAA score", "gaa_score"],
    ["OPPE 1 score", "oppe1_score"],
    ["OPPE 2 score", "oppe2_score"],
    ["ET score", "et_score"],
  ];

  const eligibilityFields = [
    ["OPPE eligibility", "oppe_eligibility"],
    ["End-term eligibility", "end_sem_eligibility"],
  ];

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-bold text-slate-900">
            {courseCode || "Course code not returned"}
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            {record
              ? "Course progress record returned by the backend."
              : "Course code returned; progress record not available yet."}
          </p>
        </div>

        <Badge tone={record ? "indigo" : "amber"}>
          {record ? "Progress record" : "Not recorded"}
        </Badge>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {assessmentFields.map(([label, key]) => (
          <div key={key} className="rounded-xl bg-slate-50 p-3">
            <p className="text-xs font-semibold text-slate-500">{label}</p>
            <p className="mt-1 text-sm font-extrabold text-slate-900">
              {formatBackendValue(record?.[key], key)}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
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

function ProjectProgressCard({ projectCode, record }) {
  const milestoneValue = record?.milestones_submitted_percent;
  const milestoneLabel =
    milestoneValue === null || milestoneValue === undefined || milestoneValue === ""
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
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Project progress returned by the backend.
          </p>
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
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

function DemoNotice() {
  return (
    <div className="flex gap-3 rounded-2xl border border-violet-200 bg-violet-50 px-4 py-3 text-sm leading-6 text-violet-950">
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-violet-700" />
      <p>
      </p>
    </div>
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
    classes = "risk-high-blink bg-rose-500 text-white shadow-lg shadow-rose-900/30";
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
              {student?.level_start_term || student?.admission_term || "Term not recorded"}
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
                
              </p>
              <p className="mt-1 text-[10px] text-white/80">
                
              </p>
            </div>
            <RiskBadge level={riskInfo?.risk_level ?? student?.risk} isDark={isDark} />
          </div>

          <p className="mt-3 text-xs leading-5 text-white/80">
            {riskInfo?.message ||
              (riskInfo?.status === "calculated"
                ? "Calculated from your academic progress."
                : "Risk information is not available from the backend.")}
          </p>
        </div>
      </div>
    </section>
  );
}

function AlertsPanel({ title, alerts, emptyMessage }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-50 px-4 py-3.5 sm:px-5">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-rose-100 p-2.5 text-rose-700">
            <AlertCircle className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-slate-900">{title}</h2>
            <p className="mt-0.5 text-xs text-slate-600">
              {alerts.length
                ? `${alerts.length} sample item${alerts.length === 1 ? "" : "s"}`
                : "No urgent items"}
            </p>
          </div>
        </div>

        {alerts.length > 0 && <Badge tone="rose">Review</Badge>}
      </div>

      {alerts.length > 0 ? (
        <div className="grid gap-3 p-4 sm:grid-cols-2">
          {alerts.map((alert) => {
            const style = ALERT_STYLES[alert.tone] ?? ALERT_STYLES.indigo;

            return (
              <article
                key={alert.id}
                className={`rounded-xl border p-4 ${style.box}`}
              >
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

function MetricCard({ icon: Icon, label, value, note, tone = "indigo" }) {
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

  return (
    <article className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg">
      <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${style.bar}`} />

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
    </article>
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
  dashboardLoading,
  dashboardError,
}) {
  const data = { alerts: [] }; // alerts come from backend risk_information

  const student = profileData ?? dashboardData?.student ?? {};
  const summary = dashboardData?.academic_summary ?? {};
  const riskInfo =
    dashboardData?.risk_information ?? student?.risk_information;

  const displayName = student?.name || user?.name || "Student";

  const completedCount =
    completedCoursesData?.completed_courses_count ??
    summary?.courses_completed ??
    "—";

  const remainingCount =
    remainingCoursesData?.courses_remaining ??
    summary?.courses_remaining ??
    "—";

  const projectsCount =
    progressData?.projects_completed ??
    student?.projects_completed ??
    summary?.projects_completed ??
    "—";

  const courseRecords = Array.isArray(progressData?.course_progress)
    ? progressData.course_progress
    : [];

  return (
    <div className="space-y-5">
      <PageHeading
        eyebrow="Student workspace"
        title={`Welcome back, ${displayName.split(" ")[0]}`}
        description="Your profile, important alerts and course information in one place."
        action={<Badge tone="indigo">Live demo preview</Badge>}
      />
      {dashboardError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          Could not load backend student data: {dashboardError}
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
        alerts={data.alerts}
        emptyMessage="You have no sample alerts right now."
      />

      

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          icon={BookOpen}
          label="Courses completed"
          value={
            dashboardLoading ? "…" : (summary?.courses_completed ?? "—")
          }
          note="From your backend academic summary"
          tone="indigo"
        />

        <MetricCard
          icon={CalendarDays}
          label="Courses remaining"
          value={
            dashboardLoading ? "…" : (summary?.courses_remaining ?? "—")
          }
          note="Based on the backend level target"
          tone="teal"
        />

        <MetricCard
          icon={GraduationCap}
          label="Projects completed"
          value={
            dashboardLoading ? "…" : (summary?.projects_completed ?? "—")
          }
          note="From your backend academic summary"
          tone="violet"
        />

        <MetricCard
          icon={TrendingUp}
          label="Academic level"
          value={dashboardLoading ? "…" : (student?.level ?? "—")}
          note="From your backend student profile"
          tone="amber"
        />
      </section>

      <section className="grid gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(300px,0.8fr)]">
        <Panel
          title="Your courses"
          subtitle="Course counts and progress records returned by the backend."
          action={
            <button
              type="button"
              onClick={() => onViewCourse()}
              className="inline-flex items-center gap-1 text-xs font-extrabold text-indigo-700 hover:text-indigo-900"
            >
              View all <ArrowRight className="h-4 w-4" />
            </button>
          }
        >
          <div className="mb-4 flex flex-wrap gap-2">
            <Badge tone="emerald">Completed: {completedCount}</Badge>
            <Badge tone="amber">Remaining: {remainingCount}</Badge>
          </div>

          <BackendRecordList
            records={courseRecords}
            kind="Course progress"
            emptyMessage={
              dashboardLoading
                ? "Loading course progress…"
                : "The backend returned course counts, but no individual course-progress records for this student."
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
              ? `${quizHistory.length} demo attempt${quizHistory.length === 1 ? "" : "s"} recorded. Latest score: ${quizHistory[0].score}/${quizHistory[0].total}.`
              : "You have not submitted a demo quiz yet."}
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

function AssessmentCard({ label, assessment }) {
  const applicable = assessment?.applicable;
  const hasScore =
    assessment?.score !== null && assessment?.score !== undefined;

  let value = "Not applicable";
  let note = "Not part of this course";

  if (applicable && hasScore) {
    value = `${assessment.score} / 100`;
    note = "Sample published score";
  } else if (applicable) {
    value = "Pending";
    note = "Awaiting result";
  }

  return (
    <article className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
      <p className="text-xs font-bold text-slate-600">{label}</p>
      <p className="mt-3 text-xl font-extrabold tracking-tight text-slate-900">
        {value}
      </p>
      <p className="mt-2 text-xs text-slate-500">{note}</p>
    </article>
  );
}

function EligibilityCard({ title, value, applicable }) {
  let label = "Not applicable";
  let tone = "slate";

  if (applicable && value === null) {
    label = "Pending";
    tone = "amber";
  } else if (applicable && value === true) {
    label = "Eligible";
    tone = "emerald";
  } else if (applicable && value === false) {
    label = "Not eligible";
    tone = "rose";
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="text-xs font-semibold text-slate-600">{title}</p>
      <div className="mt-2">
        <Badge tone={tone}>{label}</Badge>
      </div>
    </div>
  );
}

function CoursePage({
  dashboardData,
  completedCoursesData,
  remainingCoursesData,
  progressData,
  dashboardLoading,
  dashboardError,
}) {
  const summary = dashboardData?.academic_summary ?? {};

  const completedCount =
    completedCoursesData?.completed_courses_count ??
    summary?.courses_completed ??
    "—";

  const remainingCount =
    remainingCoursesData?.courses_remaining ??
    summary?.courses_remaining ??
    "—";

  const totalRequired =
    remainingCoursesData?.total_courses_required ??
    summary?.total_courses_required ??
    "—";

  const completedCodes = getCodeList(
    completedCoursesData?.completed_course_codes
  );

  const remainingCodes = getCodeList(
    remainingCoursesData?.remaining_course_codes
  );

  const selectedCodes = getCodeList(
    remainingCoursesData?.selected_course_codes
  );

  const completedRecords = Array.isArray(
    completedCoursesData?.course_progress_records
  )
    ? completedCoursesData.course_progress_records
    : [];

  const courseProgressRecords = Array.isArray(progressData?.course_progress)
    ? progressData.course_progress
    : [];

  const selectedCourses = Array.isArray(progressData?.selected_courses)
    ? progressData.selected_courses
    : [];

  const allSelectedCourseCodes = Array.from(
    new Set([
      ...selectedCodes,
      ...getCodeList(selectedCourses),
    ])
  );

  // Completed endpoint aur progress endpoint dono same course records dete hain.
  // Course code se merge karke duplicate cards avoid kar rahe hain.
  const courseRecordsByCode = new Map();
  const unidentifiedCourseRecords = [];

  [...completedRecords, ...courseProgressRecords].forEach((record) => {
    if (!record || typeof record !== "object" || Array.isArray(record)) {
      return;
    }

    const courseCode = String(record.course_code ?? "").trim();

    if (!courseCode) {
      unidentifiedCourseRecords.push(record);
      return;
    }

    courseRecordsByCode.set(courseCode, {
      ...(courseRecordsByCode.get(courseCode) ?? {}),
      ...record,
    });
  });

  const courseCodes = Array.from(
    new Set([
      ...completedCodes,
      ...remainingCodes,
      ...allSelectedCourseCodes,
      ...courseRecordsByCode.keys(),
    ])
  );

  const courseCards = courseCodes.map((courseCode) => ({
    courseCode,
    record: courseRecordsByCode.get(courseCode) ?? null,
  }));

  const unidentifiedCourseCards = unidentifiedCourseRecords.map(
    (record, index) => ({
      key: `unidentified-course-${index}`,
      courseCode: null,
      record,
    })
  );

  return (
    <div className="space-y-5">
      <PageHeading
        eyebrow="Student workspace"
        title="Courses"
        description="Course counts, selected courses and progress returned by the student APIs."
        action={<Badge tone="indigo">Backend course data</Badge>}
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
          label="Courses completed"
          value={dashboardLoading ? "…" : completedCount}
          note="Backend completed-course count"
          tone="indigo"
        />

        <MetricCard
          icon={CalendarDays}
          label="Courses remaining"
          value={dashboardLoading ? "…" : remainingCount}
          note="Backend remaining-course count"
          tone="teal"
        />

        <MetricCard
          icon={GraduationCap}
          label="Courses required"
          value={dashboardLoading ? "…" : totalRequired}
          note="Backend level milestone target"
          tone="violet"
        />

        <MetricCard
          icon={TrendingUp}
          label="Academic level"
          value={
            dashboardLoading
              ? "…"
              : completedCoursesData?.level ??
              remainingCoursesData?.level ??
              summary?.level ??
              "—"
          }
          note="From the backend student record"
          tone="amber"
        />
      </section>

      <section className="grid gap-5 xl:grid-cols-2">
        <Panel
          title="Completed course codes"
          subtitle="Codes returned by the completed-courses endpoint."
        >
          <BackendCodeList
            codes={completedCodes}
            emptyMessage={
              dashboardLoading
                ? "Loading completed course codes…"
                : completedCoursesData?.message ||
                "The backend has not returned individual completed course codes."
            }
          />
        </Panel>

        <Panel
          title="Remaining course codes"
          subtitle="Codes returned by the remaining-courses endpoint."
        >
          <BackendCodeList
            codes={remainingCodes}
            emptyMessage={
              dashboardLoading
                ? "Loading remaining course codes…"
                : remainingCoursesData?.message ||
                "The backend has not returned individual remaining course codes."
            }
          />
        </Panel>
      </section>

      <section className="grid gap-5 xl:grid-cols-2">
        <Panel
          title="Selected courses"
          subtitle="Selected-course codes and records returned by the backend."
        >
          <BackendCodeList
            codes={allSelectedCourseCodes}
            emptyMessage="No selected course codes were returned."
          />
        </Panel>

        <Panel
          title="Course scores and eligibility"
          subtitle="GAA, OPPE, ET scores aur eligibility jo backend records mein available hain."
        >
          {courseCards.length === 0 &&
            unidentifiedCourseCards.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-600">
              {dashboardLoading
                ? "Loading course details…"
                : "Backend ne course counts return kiye hain, lekin is student ke liye individual course codes ya progress records nahi bheje. Course code/record aane par har course ki details yahan dikhenगी."}
            </div>
          ) : (
            <div className="space-y-3">
              {courseCards.map(({ courseCode, record }) => (
                <CourseProgressCard
                  key={courseCode}
                  courseCode={courseCode}
                  record={record}
                />
              ))}

              {unidentifiedCourseCards.map(({ key, courseCode, record }) => (
                <CourseProgressCard
                  key={key}
                  courseCode={courseCode}
                  record={record}
                />
              ))}
            </div>
          )}
        </Panel>
      </section>

      <p className="text-xs leading-5 text-slate-500">
      </p>
    </div>
  );
}

function ProjectPage({
  profileData,
  progressData,
  dashboardLoading,
  dashboardError,
}) {
  const projectCount =
    progressData?.projects_completed ??
    profileData?.projects_completed ??
    "—";

  const selectedProjects = Array.isArray(progressData?.selected_projects)
    ? progressData.selected_projects
    : [];

  const projectProgressRecords = Array.isArray(progressData?.project_progress)
    ? progressData.project_progress
    : [];
  const selectedProjectCodes = getCodeList(selectedProjects);

  const projectCodes = Array.from(
    new Set([
      ...selectedProjectCodes,
      ...projectProgressRecords
        .map((record) => String(record?.project_code ?? "").trim())
        .filter(Boolean),
    ])
  );

  const projectCards = projectCodes.map((projectCode) => ({
    projectCode,
    record:
      projectProgressRecords.find(
        (record) =>
          String(record?.project_code ?? "").trim() === projectCode
      ) ?? null,
  }));

  const unidentifiedProjectRecords = projectProgressRecords
    .filter((record) => !String(record?.project_code ?? "").trim())
    .map((record, index) => ({
      key: `unidentified-project-${index}`,
      record,
    }));

  return (
    <div className="space-y-5">
      <PageHeading
        eyebrow="Student workspace"
        title="Projects"
        description="Project counts, selections and progress returned by the student progress API."
        action={<Badge tone="indigo">Backend project progress</Badge>}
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
          icon={Target}
          label="Projects completed"
          value={dashboardLoading ? "…" : projectCount}
          note="From the backend student progress API"
          tone="violet"
        />
      </section>

      <section className="grid gap-5 xl:grid-cols-2">
        <Panel
          title="Selected projects"
          subtitle="Project selections returned by the backend."
        >
          <BackendCodeList
            codes={selectedProjectCodes}
            emptyMessage="No selected project codes were returned."
          />
        </Panel>

        <Panel
          title="Project progress records"
          subtitle="Progress records returned by the backend."
        >
          {projectCards.length === 0 &&
            unidentifiedProjectRecords.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-600">
              {dashboardLoading
                ? "Loading project details…"
                : "No individual project progress records were returned for this student."}
            </div>
          ) : (
            <div className="space-y-3">
              {projectCards.map(({ projectCode, record }) => (
                <ProjectProgressCard
                  key={projectCode}
                  projectCode={projectCode}
                  record={record}
                />
              ))}

              {unidentifiedProjectRecords.map(({ key, record }) => (
                <ProjectProgressCard
                  key={key}
                  projectCode={null}
                  record={record}
                />
              ))}
            </div>
          )}
        </Panel>
      </section>

      <p className="text-xs leading-5 text-slate-500">
        
      </p>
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

function QuizHistoryPanel({ history, compact = false }) {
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
          submit the quiz.
        </div>
      ) : (
        <div className="space-y-3">
          {shownHistory.map((attempt, index) => (
            <div
              key={attempt.id ?? `${attempt.submittedAt}-${index}`}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4"
            >
              <div>
                <p className="text-sm font-bold text-slate-800">
                  Attempt #{attempt.attemptNumber ?? history.length - index}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {formatDate(attempt.submittedAt)}
                </p>
              </div>

              <span className="rounded-xl bg-indigo-100 px-3 py-2 text-sm font-extrabold text-indigo-800">
                {attempt.score} / {attempt.total}
              </span>
            </div>
          ))}
        </div>
      )}

      <p className="mt-4 text-xs leading-5 text-slate-500">
        
      </p>
    </section>
  );
}

function QuizPage({
  started,
  setStarted,
  answers,
  setAnswers,
  history,
  currentResult,
  quizError,
  setQuizError,
  onSubmit,
  onRetake,
}) {
  return (
    <div className="space-y-5">
      <PageHeading
        eyebrow="Student workspace"
        title="Policy & quiz"
        description="Take the quiz preview and view the history of submitted attempts."
        action={<Badge tone="amber">Demo quiz only</Badge>}
      />

      

      {!started ? (
        <section className="rounded-2xl bg-gradient-to-r from-indigo-600 to-fuchsia-600 p-6 text-white shadow-lg shadow-indigo-900/15">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15">
            <ClipboardCheck className="h-6 w-6" />
          </div>

          <h2 className="mt-5 text-xl font-extrabold text-white">
            {history.length ? "Start another attempt" : "Start the sample quiz"}
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-white/90">
            
          </p>

          <button
            type="button"
            onClick={() => {
              setStarted(true);
              setQuizError("");
            }}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-extrabold text-indigo-800 transition hover:bg-indigo-50"
          >
            {history.length ? "Start next attempt" : "Take quiz"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </section>
      ) : (
        <form
          onSubmit={onSubmit}
          className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"
        >
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Sample knowledge check
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Attempt #{history.length + (currentResult ? 0 : 1)} ·{" "}
              {DEMO_POLICY_QUIZ.length} sample questions
            </p>
          </div>

          {DEMO_POLICY_QUIZ.map((question, questionIndex) => (
            <fieldset
              key={question.id}
              disabled={Boolean(currentResult)}
              className="rounded-xl border border-slate-200 p-4"
            >
              <legend className="px-1 text-sm font-bold leading-6 text-slate-800">
                {questionIndex + 1}. {question.question}
              </legend>

              <div className="mt-3 space-y-2">
                {question.options.map((option, optionIndex) => (
                  <label
                    key={option}
                    className="flex cursor-pointer items-center gap-3 rounded-lg bg-slate-50 px-3 py-3 text-sm text-slate-700 transition hover:bg-indigo-50"
                  >
                    <input
                      type="radio"
                      name={question.id}
                      checked={answers[question.id] === optionIndex}
                      onChange={() => {
                        setAnswers((current) => ({
                          ...current,
                          [question.id]: optionIndex,
                        }));
                        setQuizError("");
                      }}
                      className="h-4 w-4 accent-indigo-600"
                    />
                    {option}
                  </label>
                ))}
              </div>
            </fieldset>
          ))}

          {quizError && (
            <p
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800"
            >
              {quizError}
            </p>
          )}

          {currentResult && (
            <div
              role="status"
              className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
            >
              Attempt #{currentResult.attemptNumber} submitted. Your sample
              score is{" "}
              <strong>
                {currentResult.score}/{currentResult.total}
              </strong>
              . This is not an official pass/fail result.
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
              onClick={onRetake}
              className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
            >
              Start another attempt
            </button>
          )}
        </form>
      )}

      <QuizHistoryPanel history={history} />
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
              Are the progress, assessment results and risk level shown here
              official?
            </summary>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              No. This frontend preview displays sample data. Do not treat the
              displayed values as official programme results.
            </p>
          </details>

          <details className="py-4">
            <summary className="cursor-pointer text-sm font-bold text-slate-800 marker:text-indigo-600">
              What should I do if my profile or course information appears
              incorrect?
            </summary>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              Contact your assigned TA or programme administrator through the
              official programme communication channel. This demo does not
              update official records.
            </p>
          </details>
        </div>
      </Panel>
    </div>
  );
}

function readQuizHistory(key) {
  if (typeof window === "undefined") return [];

  try {
    const saved = window.localStorage.getItem(key);
    const history = saved ? JSON.parse(saved) : [];
    return Array.isArray(history) ? history : [];
  } catch {
    return [];
  }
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
  const studentKey = String(user?.id || "demo-student")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "_");

  const historyKey = `northstar-demo-quiz-history:${studentKey}`;
  const [quizHistory, setQuizHistory] = useState(() =>
    readQuizHistory(historyKey)
  );
  const [quizStarted, setQuizStarted] = useState(false);
  const [answers, setAnswers] = useState({});
  const [currentResult, setCurrentResult] = useState(null);
  const [quizError, setQuizError] = useState("");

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
      ]);

      if (cancelled) return;

      const [
        profileResult,
        dashboardResult,
        completedResult,
        remainingResult,
        progressResult,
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

      const failedEndpoints = [];

      if (profileResult.status === "rejected") failedEndpoints.push("profile");
      if (dashboardResult.status === "rejected") failedEndpoints.push("dashboard");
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

  useEffect(() => {
    setQuizHistory(readQuizHistory(historyKey));
  }, [historyKey]);

  const refreshKey = location.state?.refreshKey;

  useEffect(() => {
    if (!refreshKey) return;

    setQuizStarted(false);
    setAnswers({});
    setCurrentResult(null);
    setQuizError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [refreshKey]);

  function openCourse() {
    navigate("/dashboard/student/courses");
  }

  function handleQuizSubmit(event) {
    event.preventDefault();

    const unanswered = DEMO_POLICY_QUIZ.some(
      (question) => answers[question.id] === undefined
    );

    if (unanswered) {
      setQuizError("Please answer each question before submitting.");
      return;
    }

    const score = DEMO_POLICY_QUIZ.filter(
      (question) => answers[question.id] === question.correctOption
    ).length;

    const nextAttemptNumber =
      quizHistory.reduce(
        (max, attempt) => Math.max(max, Number(attempt.attemptNumber) || 0),
        0
      ) + 1;

    const attempt = {
      id: String(Date.now()),
      attemptNumber: nextAttemptNumber,
      score,
      total: DEMO_POLICY_QUIZ.length,
      submittedAt: new Date().toISOString(),
    };

    const updatedHistory = [attempt, ...quizHistory];

    setQuizHistory(updatedHistory);
    setCurrentResult(attempt);
    setQuizError("");

    try {
      window.localStorage.setItem(historyKey, JSON.stringify(updatedHistory));
    } catch {
      // Demo quiz still works if browser storage is unavailable.
    }
  }

  function startNextAttempt() {
    setQuizStarted(true);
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
        dashboardLoading={dashboardLoading}
        dashboardError={dashboardError}
      />
    );
  } else if (section === "projects") {
    pageContent = (
      <ProjectPage
        profileData={profileData}
        progressData={progressData}
        dashboardLoading={dashboardLoading}
        dashboardError={dashboardError}
      />
    );
  } else if (section === "quiz") {
    pageContent = (
      <QuizPage
        started={quizStarted}
        setStarted={setQuizStarted}
        answers={answers}
        setAnswers={setAnswers}
        history={quizHistory}
        currentResult={currentResult}
        quizError={quizError}
        setQuizError={setQuizError}
        onSubmit={handleQuizSubmit}
        onRetake={startNextAttempt}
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
        dashboardLoading={dashboardLoading}
        dashboardError={dashboardError}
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
    </div>
  );
}