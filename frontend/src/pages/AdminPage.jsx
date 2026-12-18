
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  Activity,
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Clock,
  Mail,
  Phone,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
  UserCheck,
  XCircle,
} from "lucide-react";

import TopNavigation from "../components/TopNavigation";

import {
  getAdminDashboard,
  getAdminUsers,
} from "../services/auth";

// ============================================
// FORMAT HELPERS
// ============================================

function formatDate(value) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatNumber(value) {
  return Number(value || 0).toLocaleString("en-IN");
}

// ============================================
// STATISTIC CARD
// ============================================

function StatCard({
  title,
  value,
  description,
  icon: Icon,
  accent = "red",
}) {
  const accentStyles = {
    red: "text-red-500 bg-red-500/10 border-red-500/20",
    green:
      "text-emerald-500 bg-emerald-500/10 border-emerald-500/20",
    blue: "text-blue-500 bg-blue-500/10 border-blue-500/20",
    purple:
      "text-purple-500 bg-purple-500/10 border-purple-500/20",
  };

  return (
    <div className="group rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-red-500/40 hover:shadow-lg dark:border-white/10 dark:bg-[#111111]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
            {title}
          </p>

          <h3 className="mt-3 text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
            {formatNumber(value)}
          </h3>

          <p className="mt-2 text-xs text-gray-500 dark:text-gray-500">
            {description}
          </p>
        </div>

        <div
          className={`rounded-xl border p-3 ${
            accentStyles[accent] || accentStyles.red
          }`}
        >
          <Icon size={22} />
        </div>
      </div>
    </div>
  );
}

// ============================================
// STATUS BADGE
// ============================================

function StatusBadge({ active }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
        active
          ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
          : "border-red-500/20 bg-red-500/10 text-red-600 dark:text-red-400"
      }`}
    >
      {active ? (
        <CheckCircle2 size={13} />
      ) : (
        <XCircle size={13} />
      )}

      {active ? "Active" : "Inactive"}
    </span>
  );
}

// ============================================
// ROLE BADGE
// ============================================

function RoleBadge({ role }) {
  const isAdmin = role === "admin";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
        isAdmin
          ? "border-red-500/20 bg-red-500/10 text-red-600 dark:text-red-400"
          : "border-gray-300 bg-gray-100 text-gray-600 dark:border-white/10 dark:bg-white/5 dark:text-gray-300"
      }`}
    >
      {isAdmin && <ShieldCheck size={13} />}

      {isAdmin ? "Administrator" : "User"}
    </span>
  );
}

// ============================================
// LOADING SKELETON
// ============================================

function LoadingSkeleton() {
  return (
    <div className="animate-pulse space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-36 rounded-2xl bg-gray-200 dark:bg-white/5"
          />
        ))}
      </div>

      <div className="h-80 rounded-2xl bg-gray-200 dark:bg-white/5" />
    </div>
  );
}

// ============================================
// ADMIN PAGE
// ============================================

export default function AdminPage() {
  const [dashboard, setDashboard] = useState(null);
  const [users, setUsers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const requestSequence = useRef(0);

  // ==========================================
  // LOAD ADMIN DATA
  // ==========================================

  const loadAdminData = useCallback(async () => {
    const requestId = ++requestSequence.current;

    setRefreshing(true);
    setError("");

    if (!dashboard) {
      setLoading(true);
    }

    try {
      const [dashboardData, userData] = await Promise.all([
        getAdminDashboard(),
        getAdminUsers(),
      ]);

      if (requestId !== requestSequence.current) {
        return;
      }

      setDashboard(dashboardData);
      setUsers(Array.isArray(userData) ? userData : []);
    } catch (err) {
      if (requestId !== requestSequence.current) {
        return;
      }

      setError(
        err.message ||
          "Unable to load administrator dashboard."
      );
    } finally {
      if (requestId === requestSequence.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [dashboard]);

  // ==========================================
  // INITIAL LOAD
  // ==========================================

  useEffect(() => {
    loadAdminData();

    return () => {
      requestSequence.current += 1;
    };
  }, [loadAdminData]);

  // ==========================================
  // USER FILTERING
  // ==========================================

  const filteredUsers = useMemo(() => {
    const normalizedSearch = searchTerm
      .trim()
      .toLowerCase();

    return users.filter((user) => {
      const matchesSearch =
        !normalizedSearch ||
        String(user.id).includes(normalizedSearch) ||
        (user.full_name || "")
          .toLowerCase()
          .includes(normalizedSearch) ||
        (user.email || "")
          .toLowerCase()
          .includes(normalizedSearch);

      const matchesRole =
        roleFilter === "all" ||
        user.role === roleFilter;

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && user.is_active) ||
        (statusFilter === "inactive" && !user.is_active);

      return (
        matchesSearch &&
        matchesRole &&
        matchesStatus
      );
    });
  }, [users, searchTerm, roleFilter, statusFilter]);

  // ==========================================
  // STATISTICS
  // ==========================================

  const statistics = dashboard?.statistics || {};

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 transition-colors duration-300 dark:bg-[#080808] dark:text-white">

      {/* TOP NAVIGATION */}
      <TopNavigation />

      <main className="mx-auto max-w-[1600px] px-4 pb-12 pt-8 sm:px-6 lg:px-8">

        {/* ================================== */}
        {/* HEADER */}
        {/* ================================== */}

        <section className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-center">

          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-red-500/20 bg-red-500/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-red-600 dark:text-red-400">
              <ShieldCheck size={14} />
              Restricted administrator area
            </div>

            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Administration
              <span className="text-red-500"> Center</span>
            </h1>

            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              Monitor registered accounts and platform activity.
            </p>
          </div>

          <button
            type="button"
            onClick={loadAdminData}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-semibold text-gray-700 shadow-sm transition hover:border-red-500 hover:text-red-500 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/10 dark:bg-[#151515] dark:text-gray-200"
          >
            <RefreshCw
              size={17}
              className={refreshing ? "animate-spin" : ""}
            />

            {refreshing ? "Refreshing..." : "Refresh Data"}
          </button>

        </section>

        {/* ================================== */}
        {/* ADMIN IDENTITY */}
        {/* ================================== */}

        {dashboard?.admin && (
          <section className="mb-8 rounded-2xl border border-red-500/20 bg-gradient-to-r from-red-500/10 via-white to-white p-5 dark:via-[#111111] dark:to-[#111111]">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-red-500">
                  Authenticated administrator
                </p>

                <h2 className="mt-1 text-lg font-bold">
                  {dashboard.admin.full_name}
                </h2>

                <p className="mt-1 flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                  <Mail size={14} />
                  {dashboard.admin.email}
                </p>
              </div>

              <RoleBadge role={dashboard.admin.role} />

            </div>
          </section>
        )}

        {/* ================================== */}
        {/* ERROR MESSAGE */}
        {/* ================================== */}

        {error && (
          <div
            role="alert"
            className="mb-6 flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-600 dark:text-red-400"
          >
            <AlertCircle
              size={20}
              className="mt-0.5 shrink-0"
            />

            <div>
              <p className="font-semibold">
                Dashboard data could not be loaded.
              </p>

              <p className="mt-1">
                {error}
              </p>

              <button
                type="button"
                onClick={loadAdminData}
                className="mt-2 font-semibold underline underline-offset-4"
              >
                Try again
              </button>
            </div>
          </div>
        )}

        {/* ================================== */}
        {/* LOADING */}
        {/* ================================== */}

        {loading ? (
          <LoadingSkeleton />
        ) : (
          <>
            {/* ============================== */}
            {/* STATISTICS */}
            {/* ============================== */}

            <section className="mb-10">

              <div className="mb-5 flex items-center gap-2">
                <Activity
                  size={19}
                  className="text-red-500"
                />

                <h2 className="text-lg font-bold">
                  Platform Overview
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">

                <StatCard
                  title="Total Registered Users"
                  value={statistics.total_users}
                  description="All registered accounts"
                  icon={Users}
                  accent="red"
                />

                <StatCard
                  title="Active Accounts"
                  value={statistics.active_users}
                  description="Accounts currently active"
                  icon={UserCheck}
                  accent="green"
                />

                <StatCard
                  title="Administrator Accounts"
                  value={statistics.admin_users}
                  description="Accounts with administrator role"
                  icon={ShieldCheck}
                  accent="purple"
                />

              </div>
            </section>

            {/* ============================== */}
            {/* USER MANAGEMENT TABLE */}
            {/* ============================== */}

            <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-white/10 dark:bg-[#111111]">

              {/* TABLE HEADER */}

              <div className="flex flex-col justify-between gap-4 border-b border-gray-200 p-5 dark:border-white/10 lg:flex-row lg:items-center">

                <div>
                  <h2 className="text-lg font-bold">
                    Registered Users
                  </h2>

                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    {formatNumber(filteredUsers.length)} accounts displayed
                  </p>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">

                  {/* SEARCH */}

                  <div className="relative">
                    <Search
                      size={17}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                    />

                    <input
                      type="search"
                      value={searchTerm}
                      onChange={(event) =>
                        setSearchTerm(event.target.value)
                      }
                      placeholder="Search name, email or ID..."
                      className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-red-500 sm:w-64 dark:border-white/10 dark:bg-[#080808] dark:text-white"
                    />
                  </div>

                  {/* ROLE FILTER */}

                  <select
                    value={roleFilter}
                    onChange={(event) =>
                      setRoleFilter(event.target.value)
                    }
                    className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm outline-none focus:border-red-500 dark:border-white/10 dark:bg-[#080808] dark:text-white"
                  >
                    <option value="all">All Roles</option>
                    <option value="admin">Administrators</option>
                    <option value="user">Users</option>
                  </select>

                  {/* STATUS FILTER */}

                  <select
                    value={statusFilter}
                    onChange={(event) =>
                      setStatusFilter(event.target.value)
                    }
                    className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm outline-none focus:border-red-500 dark:border-white/10 dark:bg-[#080808] dark:text-white"
                  >
                    <option value="all">All Status</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>

                </div>
              </div>

              {/* TABLE */}

              <div className="overflow-x-auto">

                <table className="w-full min-w-[900px] text-left text-sm">

                  <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500 dark:bg-white/[0.03] dark:text-gray-400">

                    <tr>
                      <th className="px-5 py-4 font-semibold">
                        User
                      </th>

                      <th className="px-5 py-4 font-semibold">
                        Contact
                      </th>

                      <th className="px-5 py-4 font-semibold">
                        Role
                      </th>

                      <th className="px-5 py-4 font-semibold">
                        Status
                      </th>

                      <th className="px-5 py-4 font-semibold">
                        Registered
                      </th>
                    </tr>

                  </thead>

                  <tbody className="divide-y divide-gray-100 dark:divide-white/5">

                    {filteredUsers.length > 0 ? (
                      filteredUsers.map((user) => (
                        <tr
                          key={user.id}
                          className="transition hover:bg-gray-50 dark:hover:bg-white/[0.025]"
                        >
                          {/* USER */}

                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">

                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-red-500/20 bg-red-500/10 font-bold text-red-500">
                                {(user.full_name || "U")
                                  .charAt(0)
                                  .toUpperCase()}
                              </div>

                              <div>
                                <p className="font-semibold text-gray-900 dark:text-white">
                                  {user.full_name || "Unknown"}
                                </p>

                                <p className="mt-1 text-xs text-gray-500">
                                  ID: {user.id}
                                </p>
                              </div>

                            </div>
                          </td>

                          {/* CONTACT */}

                          <td className="px-5 py-4">
                            <div className="space-y-1.5">

                              <p className="flex items-center gap-2 text-gray-700 dark:text-gray-300">
                                <Mail
                                  size={13}
                                  className="text-gray-400"
                                />
                                {user.email || "Not provided"}
                              </p>

                              <p className="flex items-center gap-2 text-xs text-gray-500">
                                <Phone
                                  size={13}
                                  className="text-gray-400"
                                />
                                {user.phone || "Not provided"}
                              </p>

                            </div>
                          </td>

                          {/* ROLE */}

                          <td className="px-5 py-4">
                            <RoleBadge role={user.role} />
                          </td>

                          {/* STATUS */}

                          <td className="px-5 py-4">
                            <StatusBadge active={user.is_active} />
                          </td>

                          {/* DATE */}

                          <td className="px-5 py-4">
                            <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                              <CalendarDays
                                size={15}
                                className="text-gray-400"
                              />

                              {formatDate(user.created_at)}
                            </div>
                          </td>

                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-5 py-16 text-center"
                        >
                          <div className="flex flex-col items-center">

                            <Search
                              size={30}
                              className="mb-3 text-gray-400"
                            />

                            <p className="font-semibold">
                              No users found
                            </p>

                            <p className="mt-1 text-sm text-gray-500">
                              Try changing your search or filters.
                            </p>

                          </div>
                        </td>
                      </tr>
                    )}

                  </tbody>

                </table>

              </div>

              {/* TABLE FOOTER */}

              <div className="flex flex-col justify-between gap-2 border-t border-gray-200 px-5 py-4 text-xs text-gray-500 sm:flex-row sm:items-center dark:border-white/10">

                <p>
                  Showing {formatNumber(filteredUsers.length)} of{" "}
                  {formatNumber(users.length)} registered accounts
                </p>

                <p className="flex items-center gap-1.5">
                  <Clock size={13} />
                  Data retrieved from the server
                </p>

              </div>

            </section>

          </>
        )}

        {/* ================================== */}
        {/* SECURITY NOTICE */}
        {/* ================================== */}

        <section className="mt-8 flex items-start gap-3 rounded-xl border border-gray-200 bg-white p-4 dark:border-white/10 dark:bg-[#111111]">

          <ShieldCheck
            size={20}
            className="mt-0.5 shrink-0 text-red-500"
          />

          <div>
            <p className="text-sm font-semibold">
              Administrator security
            </p>

            <p className="mt-1 text-xs leading-relaxed text-gray-500 dark:text-gray-400">
              This dashboard provides read-only account information.
              Administrative API requests are independently protected
              by backend authentication and administrator-role
              verification.
            </p>
          </div>

        </section>

      </main>
    </div>
  );
}
