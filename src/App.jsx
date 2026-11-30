import { cloneElement, isValidElement, useEffect, useState } from "react";
import {
  Activity,
  BookOpen,
  ClipboardCheck,
  ClipboardList,
  GraduationCap,
  HelpCircle,
  LayoutDashboard,
  LockKeyhole,
  LogOut,
  Menu,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
  UsersRound,
  X,
} from "lucide-react";
import {
  Navigate,
  NavLink,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { apiRequest } from "./api.js";
import LoginRegister from "./pages/LoginRegister";
import StudentDashboard from "./pages/StudentDashboard";
import TADashboard from "./pages/TADashboard";
import AdminDashboard from "./pages/AdminDashboard";

const SESSION_KEY = "student-success-demo-user";
const THEME_KEY = "northstar-dashboard-theme";

const DASHBOARD_PATHS = {
  student: "/dashboard/student",
  ta: "/dashboard/ta",
  admin: "/dashboard/admin",
};

const ROLE_LABELS = {
  student: "Student",
  ta: "Teaching Assistant",
  admin: "Administrator",
};

const ROLE_NAV = {
  student: [
    {
      label: "Overview",
      icon: LayoutDashboard,
      to: "/dashboard/student",
      end: true,
    },
    {
      label: "Courses",
      icon: BookOpen,
      to: "/dashboard/student/courses",
    },
    {
      label: "Projects",
      icon: Target,
      to: "/dashboard/student/projects",
    },
    {
      label: "Policy & Quiz",
      icon: ClipboardCheck,
      to: "/dashboard/student/quiz",
    },
    {
      label: "Help & Support",
      icon: HelpCircle,
      to: "/dashboard/student/help",
    },
  ],

  // TA dashboard apna sidebar aur theme toggle rakhta hai.
  ta: [],

  admin: [
    {
      label: "Overview",
      icon: LayoutDashboard,
      to: "/dashboard/admin",
      end: true,
    },
    {
      label: "Students",
      icon: GraduationCap,
      to: "/dashboard/admin/students",
    },
    {
      label: "Courses",
      icon: BookOpen,
      to: "/dashboard/admin/courses",
    },
    {
      label: "Teaching Assistants",
      icon: UsersRound,
      to: "/dashboard/admin/assistants",
    },
    {
      label: "Admin Team",
      icon: ShieldCheck,
      to: "/dashboard/admin/admin-team",
    },
    {
      label: "Audit Log",
      icon: ClipboardList,
      to: "/dashboard/admin/audit-log",
    },
  ],
};

function readSavedUser() {
  try {
    const saved = sessionStorage.getItem(SESSION_KEY);
    if (!saved) return null;

    const user = JSON.parse(saved);
    return user && DASHBOARD_PATHS[user.role] ? user : null;
  } catch {
    return null;
  }
}

function readSavedTheme() {
  try {
    return localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

function initials(name = "") {
  return String(name)
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function PasswordResetModal({ theme, onClose, onChangePassword }) {
  const isDark = theme === "dark";

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fieldClasses = isDark
    ? "border-slate-700 bg-slate-900 text-slate-100 placeholder:text-slate-400"
    : "border-slate-300 bg-white text-slate-900 placeholder:text-slate-500";

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New password and confirmation do not match.");
      return;
    }

    const result = await onChangePassword?.({ currentPassword, newPassword });

    if (!result?.ok) {
      setError(result?.error || "Password change is not available.");
      return;
    }

    setSuccess(
      "Password changed successfully."
    );
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
  }

  return (
    <div className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/65 p-4 backdrop-blur-sm">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="account-password-title"
        className={`w-full max-w-md rounded-3xl border p-6 shadow-2xl ${
          isDark
            ? "border-slate-700 bg-slate-950 text-slate-100"
            : "border-slate-200 bg-white text-slate-900"
        }`}
        style={{ colorScheme: isDark ? "dark" : "light" }}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p
              className={`text-xs font-bold uppercase tracking-wider ${
                isDark ? "text-indigo-300" : "text-indigo-700"
              }`}
            >
              Account security
            </p>
            <h2
              id="account-password-title"
              className="mt-2 text-xl font-extrabold"
            >
              Change password
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close password dialog"
            className={`rounded-xl p-2 ${
              isDark
                ? "text-slate-300 hover:bg-slate-800"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <X size={19} />
          </button>
        </div>

        <p
          className={`mt-3 text-xs leading-5 ${
            isDark ? "text-slate-300" : "text-slate-600"
          }`}
        >
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <label className="block text-sm font-semibold">
            Current password
            <input
              type="password"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              className={`mt-2 h-11 w-full rounded-xl border px-3 text-sm outline-none focus:border-indigo-500 ${fieldClasses}`}
            />
          </label>

          <label className="block text-sm font-semibold">
            New password
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              className={`mt-2 h-11 w-full rounded-xl border px-3 text-sm outline-none focus:border-indigo-500 ${fieldClasses}`}
            />
          </label>

          <label className="block text-sm font-semibold">
            Confirm new password
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              className={`mt-2 h-11 w-full rounded-xl border px-3 text-sm outline-none focus:border-indigo-500 ${fieldClasses}`}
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

          {success && (
            <p
              role="status"
              className={`rounded-xl border p-3 text-sm font-semibold ${
                isDark
                  ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-200"
                  : "border-emerald-200 bg-emerald-50 text-emerald-800"
              }`}
            >
              {success}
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

            {!success && (
              <button
                type="submit"
                className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
              >
                Update password
              </button>
            )}
          </div>
        </form>
      </section>
    </div>
  );
}

function DashboardShell({ user, onLogout, onChangePassword, children }) {
  const location = useLocation();
  const navigate = useNavigate();

  const [theme, setTheme] = useState(readSavedTheme);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);

  const isDark = theme === "dark";
  const navItems = ROLE_NAV[user.role] ?? ROLE_NAV.student;
  const roleName = ROLE_LABELS[user.role] ?? "Workspace";

  const activeNavItem = navItems.find((item) => {
    if (!item.to) return false;

    if (item.end) {
      return location.pathname === item.to;
    }

    return (
      location.pathname === item.to ||
      location.pathname.startsWith(`${item.to}/`)
    );
  });

  useEffect(() => {
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Theme still works in the current page if storage is unavailable.
    }
  }, [theme]);

  function handleMenuClick(event, item) {
    if (item.to && location.pathname === item.to) {
      event.preventDefault();
      navigate(item.to, {
        replace: true,
        state: { refreshKey: Date.now() },
      });
    }

    setMobileSidebarOpen(false);
  }

  function renderMenuItem(item) {
    const Icon = item.icon;

    return (
      <NavLink
        key={item.label}
        to={item.to}
        end={item.end}
        onClick={(event) => handleMenuClick(event, item)}
        className={({ isActive }) =>
          `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition ${
            isActive
              ? "bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 text-white shadow-lg shadow-indigo-950/30"
              : "text-slate-300 hover:bg-white/10 hover:text-white"
          }`
        }
      >
        <Icon className="h-4 w-4" />
        <span>{item.label}</span>
      </NavLink>
    );
  }

  const dashboardContent =
    (user.role === "student" || user.role === "admin") &&
    isValidElement(children)
      ? cloneElement(children, { theme })
      : children;

  const showSidebarAccountActions =
    user.role === "student" || user.role === "admin";

  const idLabel = user.role === "student" ? "Roll number" : "Admin ID";

  return (
    <div
      className={`dashboard-theme min-h-screen ${
        isDark
          ? "dark-mode bg-[#0b1020] text-slate-100"
          : "bg-[#f4f6fb] text-slate-900"
      }`}
    >
      {mobileSidebarOpen && (
        <button
          type="button"
          onClick={() => setMobileSidebarOpen(false)}
          aria-label="Close sidebar"
          className="fixed inset-0 z-40 bg-slate-950/60 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col overflow-y-auto bg-[#11162c] px-5 py-6 text-white shadow-2xl transition-transform duration-300 lg:translate-x-0 ${
          mobileSidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center gap-3 px-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-fuchsia-500">
            <Sparkles className="h-5 w-5" />
          </div>

          <div>
            <p className="text-sm font-extrabold tracking-[0.16em]">
              IITM BS
            </p>
            <p className="mt-1 text-[9px] font-bold tracking-[0.16em] text-slate-300">
              Team 104 -Random 7
            </p>
          </div>
        </div>

        <div className="mt-10 flex-1">
          <p className="px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-300">
            Workspace
          </p>

          <nav className="mt-3 space-y-1">
            {navItems.map(renderMenuItem)}
          </nav>
        </div>

        <div className="mt-8 space-y-4 border-t border-white/10 pt-4">
          <div className="rounded-2xl border border-white/10 bg-white/[0.05] p-4">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <HelpCircle className="h-4 w-4 text-indigo-300" />
              {user.role === "admin" ? "Admin workspace" : "Need a hand?"}
            </div>
            <p className="mt-2 text-xs leading-5 text-slate-300">
              {user.role === "admin"
                ? "Management changes in this prototype are saved in this browser only."
                : "Contact your programme team if you need help with account access."}
            </p>
          </div>

          {showSidebarAccountActions && (
            <>
              <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.05] p-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-sm font-extrabold text-white">
                  {initials(user.name)}
                </div>

                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-white">
                    {user.name}
                  </p>
                  <p className="truncate text-xs text-slate-300">
                    {idLabel}: {user.id}
                  </p>
                  {user.email && (
                    <p className="truncate text-[10px] text-slate-400">
                      {user.email}
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setPasswordModalOpen(true);
                  setMobileSidebarOpen(false);
                }}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/10 hover:text-white"
              >
                <LockKeyhole className="h-4 w-4" />
                Reset password
              </button>

              <button
                type="button"
                onClick={onLogout}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold text-rose-300 transition hover:bg-rose-500/10 hover:text-rose-200"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            </>
          )}
        </div>
      </aside>

      <div className="lg:pl-64">
        <header
          className={`sticky top-0 z-30 flex min-h-[72px] items-center justify-between gap-3 border-b px-4 backdrop-blur-xl sm:px-7 xl:px-10 ${
            isDark
              ? "border-slate-800 bg-[#0b1020]/95 text-slate-100"
              : "border-slate-200 bg-white/95 text-slate-900"
          }`}
        >
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open sidebar"
              className={`rounded-xl p-2 lg:hidden ${
                isDark
                  ? "text-slate-200 hover:bg-slate-800"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-fuchsia-600 text-white lg:hidden">
              <Sparkles className="h-4 w-4" />
            </div>

            <div className="min-w-0">
              <p
                className={`truncate text-[10px] font-bold uppercase tracking-[0.14em] ${
                  isDark ? "text-indigo-300" : "text-indigo-700"
                }`}
              >
                IITM BS · {roleName}
              </p>
              <p
                className={`mt-1 truncate text-sm font-semibold ${
                  isDark ? "text-slate-100" : "text-slate-800"
                }`}
              >
                {activeNavItem?.label ?? "Workspace overview"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <span className="hidden rounded-full border border-amber-300 bg-amber-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-900 sm:inline-flex">
              Demo preview
            </span>

            <button
              type="button"
              onClick={() =>
                setTheme((current) =>
                  current === "dark" ? "light" : "dark"
                )
              }
              aria-label={
                isDark ? "Switch to light mode" : "Switch to dark mode"
              }
              className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                isDark
                  ? "border-slate-700 bg-slate-900 text-slate-100 hover:bg-slate-800"
                  : "border-slate-200 bg-slate-50 text-slate-800 hover:border-indigo-300"
              }`}
            >
              {isDark ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-indigo-600" />
              )}
              <span className="hidden sm:inline">
                {isDark ? "Light mode" : "Dark mode"}
              </span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-7 sm:py-8 xl:px-10">
          {dashboardContent}
        </main>
      </div>

      {passwordModalOpen && showSidebarAccountActions && (
        <PasswordResetModal
          theme={theme}
          onClose={() => setPasswordModalOpen(false)}
          onChangePassword={onChangePassword}
        />
      )}
    </div>
  );
}

function ProtectedDashboard({
  user,
  role,
  onLogout,
  onChangePassword,
  children,
}) {
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== role) {
    return <Navigate to={DASHBOARD_PATHS[user.role] ?? "/login"} replace />;
  }

  // TA ka apna sidebar/header hai; shared shell mat lagao.
  if (role === "ta") {
    return children;
  }

  return (
    <DashboardShell
      user={user}
      onLogout={onLogout}
      onChangePassword={onChangePassword}
    >
      {children}
    </DashboardShell>
  );
}

function normalizeBackendRole(value) {
  const role = String(value ?? "").trim().toLowerCase();

  if (role === "student") return "student";
  if (role === "ta" || role === "teaching assistant") return "ta";
  if (role === "admin" || role === "administrator") return "admin";

  return null;
}

function mapBackendUser(data) {
  const role = normalizeBackendRole(data?.role);
  const id = data?.login_id ?? data?.id;

  if (!role || !id) return null;

  return {
    role,
    id: String(id),
    name: data?.name || String(id),
    email: data?.email || "",
    phone: data?.phone || "",
  };
}

export default function App() {
const [user, setUser] = useState(readSavedUser);
const [authChecking, setAuthChecking] = useState(true);
const navigate = useNavigate();

useEffect(() => {
  let cancelled = false;

  apiRequest("/me")
    .then((data) => {
      if (cancelled) return;

      const restoredUser = mapBackendUser(data);
      if (!restoredUser) {
        throw new Error("Invalid session response");
      }

      sessionStorage.setItem(SESSION_KEY, JSON.stringify(restoredUser));
      setUser(restoredUser);
    })
    .catch(() => {
      if (cancelled) return;

      sessionStorage.removeItem(SESSION_KEY);
      setUser(null);
    })
    .finally(() => {
      if (!cancelled) setAuthChecking(false);
    });

  return () => {
    cancelled = true;
  };
}, []);

async function handleLogin(role, identifier, password) {
  try {
    const data = await apiRequest("/login", {
      method: "POST",
      body: JSON.stringify({
        role,
        login_id: identifier.trim(),
        password,
      }),
    });

    const signedInUser = mapBackendUser({
      ...data,
      role: data.role ?? role,
      login_id: data.login_id ?? identifier.trim(),
    });

    if (!signedInUser) return false;

    sessionStorage.setItem(SESSION_KEY, JSON.stringify(signedInUser));
    setUser(signedInUser);
    return true;
  } catch {
    return false;
  }
}

async function handleRegister(registration) {
  try {
    const data = await apiRequest("/register", {
      method: "POST",
      body: JSON.stringify({
        roll_no:
          registration.rollNo ??
          registration.roll_no ??
          registration.rollNumber ??
          registration.id,
        name: registration.name ?? registration.fullName,
        email:
          registration.email ??
          registration.instituteEmail ??
          registration.institutionalEmail,
        phone: registration.phone ?? registration.phoneNumber,
        password: registration.password,
      }),
    });

    const student = data.student;

    return {
      ok: true,
      account: {
        id: student.roll_no,
        name: student.name,
        email: student.email,
      },
    };
  } catch (error) {
    return {
      ok: false,
      error: error.message || "Registration failed.",
    };
  }
}

async function handleLogout() {
  try {
    await apiRequest("/logout", { method: "POST" });
  } catch {
    // Sign out locally even if the server request fails.
  }

  sessionStorage.removeItem(SESSION_KEY);
  setUser(null);

  navigate("/login", {
    replace: true,
    state: { message: "You have signed out successfully." },
  });
}

  async function handlePasswordChange({ currentPassword, newPassword }) {
    if (!user) {
      return { ok: false, error: "Please sign in again." };
    }

    try {
      await apiRequest("/change-password", {
        method: "PUT",
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
        }),
      });

      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        error: error.message || "Password change failed.",
      };
    }
  }
  const homePath = user
    ? DASHBOARD_PATHS[user.role] ?? "/login"
    : "/login";

  if (authChecking) {
    return (
      <div className="grid min-h-screen place-items-center text-sm text-slate-600">
        Checking your session...
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/" element={<Navigate to={homePath} replace />} />

      <Route
        path="/login"
        element={
          user ? (
            <Navigate to={homePath} replace />
          ) : (
            <LoginRegister
              onLogin={handleLogin}
              onRegister={handleRegister}
            />
          )
        }
      />

      <Route
        path="/dashboard"
        element={<Navigate to={homePath} replace />}
      />

      <Route
        path="/dashboard/student/*"
        element={
          <ProtectedDashboard
            user={user}
            role="student"
            onLogout={handleLogout}
            onChangePassword={handlePasswordChange}
          >
            <StudentDashboard user={user} />
          </ProtectedDashboard>
        }
      />

      <Route
        path="/dashboard/ta/*"
        element={
          <ProtectedDashboard
            user={user}
            role="ta"
            onLogout={handleLogout}
          >
            <TADashboard user={user} onLogout={handleLogout} />
          </ProtectedDashboard>
        }
      />

      <Route
        path="/dashboard/admin/*"
        element={
          <ProtectedDashboard
            user={user}
            role="admin"
            onLogout={handleLogout}
            onChangePassword={handlePasswordChange}
          >
            <AdminDashboard user={user} />
          </ProtectedDashboard>
        }
      />

      <Route path="*" element={<Navigate to={homePath} replace />} />
    </Routes>
  );
}