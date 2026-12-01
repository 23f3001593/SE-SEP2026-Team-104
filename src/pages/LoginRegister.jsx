import { useEffect, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  Eye,
  EyeOff,
  GraduationCap,
  Hash,
  LockKeyhole,
  Mail,
  Phone,
  ShieldCheck,
  Sparkles,
  UserRound,
  UsersRound,
} from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { INSTITUTE_EMAIL_DOMAIN } from "../data/mockData";

// Demo fill accounts — frontend-only, not used for real auth
const DEMO_ACCOUNTS = [
  { role: "student", id: "ROLL-DEMO-01", password: "Student@123" },
  { role: "ta",      id: "TA-DEMO-01",  password: "TA@123" },
  { role: "admin",   id: "ADMIN-DEMO-01", password: "Admin@123" },
];

const ROLE_OPTIONS = [
  { value: "student", label: "Student", icon: GraduationCap },
  { value: "ta", label: "TA", icon: UsersRound },
  { value: "admin", label: "Admin", icon: ShieldCheck },
];

const ROLE_FIELDS = {
  student: {
    label: "Student ID, roll number, or institute email",
    placeholder: "Enter",
  },
  ta: {
    label: "TA ID provided by your administrator",
    placeholder: "Enter",
  },
  admin: {
    label: "Admin ID",
    placeholder: "Enter",
  },
};

const EMPTY_REGISTRATION = {
  name: "",
  phone: "",
  rollNo: "",
  email: "",
  password: "",
  confirmPassword: "",
};

function Field({
  id,
  label,
  icon: Icon,
  type = "text",
  value,
  onChange,
  placeholder,
  autoComplete,
  hint,
  rightElement,
  wide = false,
}) {
  return (
    <div className={wide ? "sm:col-span-2" : ""}>
      <label
        htmlFor={id}
        className="mb-2 block text-sm font-semibold text-slate-700"
      >
        {label}
      </label>

      <div className="flex items-center rounded-2xl border border-slate-200 bg-white px-4 transition focus-within:border-indigo-400 focus-within:ring-4 focus-within:ring-indigo-100">
        {Icon && <Icon className="h-4 w-4 shrink-0 text-slate-400" />}

        <input
          id={id}
          name={id}
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          autoCapitalize="none"
          spellCheck="false"
          required
          className="h-12 min-w-0 w-full bg-transparent px-3 text-sm text-slate-900 outline-none placeholder:text-slate-400"
        />

        {rightElement}
      </div>

      {hint && <p className="mt-2 text-xs leading-5 text-slate-500">{hint}</p>}
    </div>
  );
}

function PasswordToggle({ visible, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={visible ? "Hide password" : "Show password"}
      className="rounded-lg p-1 text-slate-400 transition hover:text-slate-700"
    >
      {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
    </button>
  );
}

export default function LoginRegister({ onLogin, onRegister }) {
  const navigate = useNavigate();
  const location = useLocation();

  const [mode, setMode] = useState("login");
  const [role, setRole] = useState("student");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [registration, setRegistration] = useState({
    ...EMPTY_REGISTRATION,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(location.state?.message ?? "");

  useEffect(() => {
    if (!notice) return undefined;

    const timer = window.setTimeout(() => setNotice(""), 3500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  async function handleLogin(event) {
    event.preventDefault();
    setError("");

    if (!identifier.trim() || !password) {
      setError("Enter your ID and password.");
      return;
    }

    if (!await onLogin(role, identifier, password)) {
      setError("ID or password is incorrect.");
      return;
    }

    const dashboardPaths = {
      student: "/dashboard/student",
      ta: "/dashboard/ta",
      admin: "/dashboard/admin",
    };

    navigate(dashboardPaths[role], { replace: true });
  }

  async function handleRegister(event) {
    event.preventDefault();
    setError("");

    const result = await onRegister(registration);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setMode("login");
    setRole("student");
    setIdentifier(result.account.id);
    setPassword("");
    setRegistration({ ...EMPTY_REGISTRATION });
    setError("");
    setNotice("Registration complete. Sign in with your roll number.");
  }

  function fillDemoAccount(account) {
    setMode("login");
    setRole(account.role);
    setIdentifier(account.id);
    setPassword(account.password);
    setShowPassword(false);
    setError("");
    setNotice("");
  }

  function updateRegistration(field, value) {
    setRegistration((current) => ({ ...current, [field]: value }));
    setError("");
  }

  const selectedRole = ROLE_FIELDS[role];

  return (
    <main className="login-backdrop flex min-h-screen items-center justify-center p-3 sm:p-6">
      <div className="grid min-h-[calc(100vh-24px)] w-full max-w-[1360px] overflow-hidden rounded-[28px] bg-white shadow-[0_32px_100px_-40px_rgba(15,23,42,0.35)] sm:min-h-[calc(100vh-48px)] lg:grid-cols-[1.02fr_0.98fr]">
        <section className="relative hidden overflow-hidden bg-[#11162c] text-white lg:flex">
          <div className="hero-grid absolute inset-0 opacity-70" aria-hidden="true" />
          <div
            className="absolute -right-20 top-24 h-72 w-72 rounded-full bg-indigo-500/20 blur-[100px]"
            aria-hidden="true"
          />
          <div
            className="absolute -bottom-16 -left-12 h-72 w-72 rounded-full bg-cyan-500/10 blur-[100px]"
            aria-hidden="true"
          />

          <div className="relative z-10 flex w-full flex-col justify-between gap-12 p-9 xl:p-14">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-500 shadow-lg shadow-indigo-950/30">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold tracking-[0.18em]">IITM BS</p>
                <p className="mt-1 text-[9px] font-semibold tracking-[0.2em] text-slate-400">
                  Team 104 -Random 7
                </p>
              </div>
            </div>

            <div className="max-w-xl">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3 py-2 text-xs font-medium text-indigo-100">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                A more supportive learning journey
              </div>

              <h1 className="text-4xl font-semibold leading-[1.08] tracking-tight xl:text-5xl">
                <span className="block">Student Risk</span>
                <span className="block">Identification and</span>
                <span className="block">Intervention Platform</span>
              </h1>

              <p className="mt-5 max-w-lg text-sm leading-7 text-slate-300 xl:text-base">
                A shared space for students, teaching assistants, and programme
                teams to turn progress into timely support.
              </p>

              <div className="mt-9 max-w-md rounded-3xl border border-white/10 bg-white/[0.06] p-5 shadow-2xl shadow-black/10 backdrop-blur">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-semibold">Student progress</p>
                    <p className="mt-1 text-xs text-slate-400">
                      A clear view of what comes next
                    </p>
                  </div>
                  <div className="rounded-xl bg-indigo-400/15 px-3 py-2 text-sm font-bold text-indigo-200">
                    72%
                  </div>
                </div>

                <div className="mt-5 h-2 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full w-[72%] rounded-full bg-gradient-to-r from-indigo-400 to-cyan-300" />
                </div>

                <div className="mt-5 grid grid-cols-3 gap-3 border-t border-white/10 pt-4">
                  <div>
                    <p className="text-lg font-semibold">06</p>
                    <p className="mt-1 text-[10px] text-slate-400">Milestones</p>
                  </div>
                  <div>
                    <p className="text-lg font-semibold">02</p>
                    <p className="mt-1 text-[10px] text-slate-400">In progress</p>
                  </div>
                  <div>
                    <p className="text-lg font-semibold">01</p>
                    <p className="mt-1 text-[10px] text-slate-400">Next step</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-x-6 gap-y-3 text-xs text-slate-400">
              <span>Early signals</span>
              <span>Thoughtful support</span>
              <span>Progress you can trust</span>
            </div>
          </div>
        </section>

        <section className="flex items-center justify-center px-5 py-8 sm:px-10 lg:px-14 xl:px-20">
          <div className="w-full max-w-[460px]">
            <div className="mb-8 flex items-center gap-3 lg:hidden">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold tracking-[0.15em]">IITM  BS</p>
                <p className="text-[9px] font-semibold tracking-[0.16em] text-slate-500">
                  Team 104 -Random 7
                </p>
              </div>
            </div>

            <div className="mb-7">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-600">
                {mode === "login" ? "Your workspace" : "Student registration"}
              </p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">
                {mode === "login" ? "Welcome back" : "Create your account"}
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                {mode === "login"
                  ? "Sign in to continue to your workspace."
                  : "Register using your institute details."}
              </p>
            </div>

            {notice && (
              <div
                role="status"
                className="mb-5 flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
              >
                <ShieldCheck className="h-5 w-5 shrink-0" />
                {notice}
              </div>
            )}

            {mode === "login" ? (
              <>
                <form onSubmit={handleLogin} className="space-y-5">
                  <div>
                    <p className="mb-2 text-sm font-semibold text-slate-700">
                      Choose account type
                    </p>

                    <div className="grid grid-cols-3 gap-2 rounded-2xl bg-slate-100 p-1.5">
                      {ROLE_OPTIONS.map((option) => {
                        const Icon = option.icon;
                        const isSelected = role === option.value;

                        return (
                          <button
                            key={option.value}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => {
                              setRole(option.value);
                              setIdentifier("");
                              setPassword("");
                              setError("");
                            }}
                            className={`flex items-center justify-center gap-2 rounded-xl px-2 py-3 text-sm font-semibold transition ${
                              isSelected
                                ? "bg-white text-indigo-700 shadow-sm"
                                : "text-slate-500 hover:text-slate-800"
                            }`}
                          >
                            <Icon className="h-4 w-4" />
                            {option.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <Field
                    id="identifier"
                    label={selectedRole.label}
                    icon={Hash}
                    value={identifier}
                    onChange={(event) => {
                      setIdentifier(event.target.value);
                      setError("");
                    }}
                    placeholder={selectedRole.placeholder}
                    autoComplete="username"
                    hint="Use the ID assigned to the selected account type."
                  />

                  <Field
                    id="password"
                    label="Password"
                    icon={LockKeyhole}
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(event) => {
                      setPassword(event.target.value);
                      setError("");
                    }}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    rightElement={
                      <PasswordToggle
                        visible={showPassword}
                        onClick={() => setShowPassword((current) => !current)}
                      />
                    }
                  />

                  {error && (
                    <p
                      role="alert"
                      className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
                    >
                      {error}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="group flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-200"
                  >
                    Sign in
                    <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                  </button>
                </form>

                <details className="group mt-5 rounded-2xl border border-slate-200 bg-slate-50">
                  <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-semibold text-slate-700">
                    Try a demo account
                    <ChevronDown className="h-4 w-4 text-slate-400 transition group-open:rotate-180" />
                  </summary>

                  <div className="space-y-2 border-t border-slate-200 p-3">
                    {DEMO_ACCOUNTS.slice(0, 3).map((account) => (
                      <button
                        key={account.id}
                        type="button"
                        onClick={() => fillDemoAccount(account)}
                        className="flex w-full items-center justify-between rounded-xl bg-white px-3 py-3 text-left transition hover:bg-indigo-50"
                      >
                        <span>
                          <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            {account.role}
                          </span>
                          <span className="mt-1 block text-sm font-semibold text-slate-700">
                            {account.id}
                          </span>
                        </span>
                        <span className="rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700">
                          Fill
                        </span>
                      </button>
                    ))}

                    <p className="px-1 pt-1 text-xs leading-5 text-slate-500">
                      These are fake credentials for the frontend demo only.
                    </p>
                  </div>
                </details>

                <p className="mt-6 text-center text-sm text-slate-500">
                  New student?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setMode("register");
                      setError("");
                      setNotice("");
                    }}
                    className="font-semibold text-indigo-700 hover:text-indigo-900"
                  >
                    Register here
                  </button>
                </p>

                <p className="mt-3 text-center text-xs text-slate-400">
                  TA and admin accounts are provided by the programme
                  administrator.
                </p>
              </>
            ) : (
              <>
                <form onSubmit={handleRegister} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field
                      id="reg-name"
                      label="Full name"
                      icon={UserRound}
                      value={registration.name}
                      onChange={(event) =>
                        updateRegistration("name", event.target.value)
                      }
                      placeholder="Your full name"
                      autoComplete="name"
                    />

                    <Field
                      id="reg-phone"
                      label="Phone number"
                      icon={Phone}
                      type="tel"
                      value={registration.phone}
                      onChange={(event) =>
                        updateRegistration("phone", event.target.value)
                      }
                      placeholder="Your phone number"
                      autoComplete="tel"
                    />

                    <Field
                      id="reg-roll"
                      label="Roll number"
                      icon={Hash}
                      value={registration.rollNo}
                      onChange={(event) =>
                        updateRegistration("rollNo", event.target.value)
                      }
                      placeholder="Enter"
                      wide
                    />

                    <Field
                      id="reg-email"
                      label="Institute email"
                      icon={Mail}
                      type="email"
                      value={registration.email}
                      onChange={(event) =>
                        updateRegistration("email", event.target.value)
                      }
                      placeholder={`rollnumber@${INSTITUTE_EMAIL_DOMAIN}`}
                      autoComplete="email"
                      hint="For this demo, the part before @ must match your roll number."
                      wide
                    />

                    <Field
                      id="reg-password"
                      label="Password"
                      icon={LockKeyhole}
                      type={showPassword ? "text" : "password"}
                      value={registration.password}
                      onChange={(event) =>
                        updateRegistration("password", event.target.value)
                      }
                      placeholder="At least 8 characters"
                      autoComplete="new-password"
                      rightElement={
                        <PasswordToggle
                          visible={showPassword}
                          onClick={() => setShowPassword((current) => !current)}
                        />
                      }
                    />

                    <Field
                      id="reg-confirm"
                      label="Confirm password"
                      icon={LockKeyhole}
                      type="password"
                      value={registration.confirmPassword}
                      onChange={(event) =>
                        updateRegistration(
                          "confirmPassword",
                          event.target.value
                        )
                      }
                      placeholder="Enter password again"
                      autoComplete="new-password"
                    />
                  </div>

                  {error && (
                    <p
                      role="alert"
                      className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
                    >
                      {error}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="group flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-200"
                  >
                    Create student account
                    <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                  </button>
                </form>

                <p className="mt-6 text-center text-sm text-slate-500">
                  Already registered?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setMode("login");
                      setError("");
                      setNotice("");
                    }}
                    className="font-semibold text-indigo-700 hover:text-indigo-900"
                  >
                    Sign in
                  </button>
                </p>
              </>
            )}

            <div className="mt-7 flex items-center justify-center gap-2 text-xs text-slate-400">
              <BookOpen className="h-4 w-4" />
              Student Success Platform 
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}