
import React, { useEffect, useState } from "react";
import {
  Link,
  NavLink,
  useNavigate,
} from "react-router-dom";

import {
  Home,
  Map,
  Bell,
  Bot,
  Newspaper,
  PhoneCall,
  CloudSun,
  LogIn,
  Menu,
  X,
  ChevronRight,
  ChevronDown,
  UserRound,
  LogOut,
  Mail,
  Phone,
  CalendarDays,
} from "lucide-react";

import ThemeToggle from "./ThemeToggle";

import {
  AUTH_CHANGE_EVENT,
  getAccessToken,
  getCurrentUser,
  logoutUser,
} from "../services/auth";

const navItems = [
  { name: "Home", path: "/dashboard", Icon: Home },
  { name: "Map", path: "/map", Icon: Map },
  { name: "Alerts", path: "/alerts", Icon: Bell },
  { name: "Weather", path: "/weather", Icon: CloudSun },
  { name: "Chatbot", path: "/chatbot", Icon: Bot },
  { name: "News", path: "/news", Icon: Newspaper },
  {
    name: "Emergency Contacts",
    path: "/contacts",
    Icon: PhoneCall,
  },
];

export default function TopNavigation() {
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [user, setUser] = useState(null);

  const closeMobileMenu = () => setMobileMenuOpen(false);

  // RESTORE AND MONITOR AUTHENTICATED USER
  useEffect(() => {
    let active = true;

    const loadUser = async () => {
      const token = getAccessToken();

      if (!token) {
        if (active) {
          setUser(null);
        }
        return;
      }

      try {
        const currentUser = await getCurrentUser();

        if (active) {
          setUser(currentUser);
        }
      } catch (error) {
        if (active) {
          setUser(null);
        }
      }
    };

    loadUser();

    window.addEventListener(AUTH_CHANGE_EVENT, loadUser);

    return () => {
      active = false;
      window.removeEventListener(AUTH_CHANGE_EVENT, loadUser);
    };
  }, []);

  // LOGOUT
  const handleLogout = () => {
    logoutUser();

    setUser(null);
    setProfileMenuOpen(false);
    setMobileMenuOpen(false);

    navigate("/login", { replace: true });
  };

  const fullName =
    user?.full_name ||
    user?.name ||
    user?.email ||
    "User";

  const initial = fullName.charAt(0).toUpperCase();

  const formatDate = (dateValue) => {
    if (!dateValue) return "Not available";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
      return dateValue;
    }

    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-200 bg-white/95 text-slate-900 shadow-lg shadow-slate-200/40 backdrop-blur-xl dark:border-white/10 dark:bg-[#091521]/95 dark:text-white dark:shadow-black/10">

      <div className="mx-auto flex min-h-[68px] max-w-[1800px] items-center justify-between gap-2 px-3 sm:min-h-[72px] sm:gap-4 sm:px-6 lg:px-8">

        {/* BRAND LOGO */}
        <Link
          to="/dashboard"
          onClick={closeMobileMenu}
          className="group flex min-w-0 shrink items-center gap-2 sm:gap-3"
        >
          <div className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-red-400/20 bg-slate-100 shadow-lg shadow-red-600/10 transition duration-300 group-hover:scale-105 dark:bg-[#07111b] dark:shadow-red-600/20 sm:h-11 sm:w-11">
            <img
              src="/sankat-mitra-logo-256.webp"
              alt="Sankat-Mitra Logo"
              className="h-full w-full object-cover"
            />
          </div>

          <div className="min-w-0 leading-tight">
            <h1 className="whitespace-nowrap text-sm font-black tracking-[0.7px] sm:text-xl sm:tracking-[1px]">
              SANKAT<span className="text-red-500">-MITRA</span>
            </h1>

            <p className="mt-1 whitespace-nowrap text-[7px] font-semibold tracking-[1.5px] text-slate-500 dark:text-slate-400 sm:text-[9px] sm:tracking-[2.5px]">
              PREDICT • ALERT • PROTECT
            </p>
          </div>
        </Link>

        {/* DESKTOP NAVIGATION */}
        <nav className="hidden items-center gap-1 xl:flex">
          {navItems.map(({ name, path, Icon }) => (
            <NavLink
              key={path}
              to={path}
              className={({ isActive }) =>
                `group relative flex items-center gap-2 rounded-lg px-3 py-2.5 text-[13px] font-semibold transition-all duration-200 ${
                  isActive
                    ? "bg-red-50 text-red-600 dark:bg-red-600/15 dark:text-red-400"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon size={16} />
                  <span>{name}</span>

                  {isActive && (
                    <span className="absolute bottom-0 left-3 right-3 h-[2px] rounded-full bg-red-500" />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* RIGHT ACTIONS */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">

          <ThemeToggle />

          {/* LOGIN: ONLY WHEN NOT AUTHENTICATED */}
          {!user && (
            <Link
              to="/login"
              onClick={closeMobileMenu}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-600 px-2.5 py-2.5 text-xs font-bold text-white shadow-md shadow-red-600/20 transition duration-200 hover:-translate-y-0.5 hover:bg-red-500 sm:gap-2 sm:px-4 sm:text-sm"
            >
              <LogIn size={15} />
              <span>Login</span>
            </Link>
          )}

          {/* AUTHENTICATED USER PROFILE */}
          {user && (
            <div className="relative">

              <button
                type="button"
                onClick={() =>
                  setProfileMenuOpen((previous) => !previous)
                }
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-2 py-1.5 transition hover:border-red-400 hover:bg-slate-50 dark:border-red-500/30 dark:bg-slate-800/80 dark:hover:border-red-400/70 dark:hover:bg-slate-800 sm:px-3"
                aria-label="Open user profile"
                aria-expanded={profileMenuOpen}
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full border border-red-400/40 bg-red-600/20 text-sm font-black text-red-600 dark:text-red-400">
                  {initial}
                </div>

                <span className="hidden max-w-[130px] truncate text-sm font-bold text-slate-900 dark:text-white sm:block">
                  {fullName}
                </span>

                <ChevronDown
                  size={15}
                  className={`hidden text-slate-500 transition-transform dark:text-slate-400 sm:block ${
                    profileMenuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {/* PROFILE DROPDOWN */}
              {profileMenuOpen && (
                <div className="absolute right-0 top-full z-[100] mt-3 w-[min(320px,calc(100vw-24px))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-300/40 dark:border-slate-700 dark:bg-[#0b1927] dark:shadow-black/50">

                  {/* PROFILE HEADER */}
                  <div className="border-b border-slate-200 bg-gradient-to-br from-red-50 to-transparent p-4 dark:border-white/10 dark:from-red-600/15">

                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-red-400/40 bg-red-600/20 text-xl font-black text-red-600 dark:text-red-400">
                        {initial}
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                          {fullName}
                        </p>

                        <p className="mt-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                          <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-emerald-500 dark:bg-emerald-400" />
                          Authenticated account
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* ACCOUNT DETAILS */}
                  <div className="space-y-3 p-4">

                    <p className="text-[10px] font-bold uppercase tracking-[2px] text-slate-600 dark:text-slate-400">
                      My Profile
                    </p>

                    {/* FULL NAME */}
                    <div className="flex items-start gap-3">
                      <UserRound
                        size={16}
                        className="mt-0.5 shrink-0 text-red-500"
                      />

                      <div className="min-w-0">
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                          Full Name
                        </p>

                        <p className="break-words text-sm text-slate-700 dark:text-slate-200">
                          {user.full_name || "Not available"}
                        </p>
                      </div>
                    </div>

                    {/* EMAIL ADDRESS */}
                    <div className="flex items-start gap-3">
                      <Mail
                        size={16}
                        className="mt-0.5 shrink-0 text-red-500"
                      />

                      <div className="min-w-0">
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                          Email Address
                        </p>

                        <p className="break-all text-sm text-slate-700 dark:text-slate-200">
                          {user.email || "Not available"}
                        </p>
                      </div>
                    </div>

                    {/* PHONE NUMBER */}
                    <div className="flex items-start gap-3">
                      <Phone
                        size={16}
                        className="mt-0.5 shrink-0 text-red-500"
                      />

                      <div className="min-w-0">
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                          Phone Number
                        </p>

                        <p className="text-sm text-slate-700 dark:text-slate-200">
                          {user.phone || "Not provided"}
                        </p>
                      </div>
                    </div>

                    {/* ACCOUNT CREATED */}
                    <div className="flex items-start gap-3">
                      <CalendarDays
                        size={16}
                        className="mt-0.5 shrink-0 text-red-500"
                      />

                      <div className="min-w-0">
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                          Account Created
                        </p>

                        <p className="text-sm text-slate-700 dark:text-slate-200">
                          {formatDate(user.created_at)}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* LOGOUT */}
                  <div className="border-t border-slate-200 p-3 dark:border-white/10">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/20 bg-red-50 px-4 py-3 text-sm font-bold text-red-600 transition hover:bg-red-600 hover:text-white dark:bg-red-600/10 dark:text-red-400 dark:hover:bg-red-600 dark:hover:text-white"
                    >
                      <LogOut size={17} />
                      Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* MOBILE MENU BUTTON */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-100 text-slate-700 transition hover:border-red-500/50 hover:bg-slate-200 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white xl:hidden"
            aria-label={
              mobileMenuOpen ? "Close menu" : "Open menu"
            }
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation"
          >
            {mobileMenuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>
      </div>

      {/* TABLET AND MOBILE NAVIGATION */}
      {mobileMenuOpen && (
        <nav
          id="mobile-navigation"
          aria-label="Mobile navigation"
          className="border-t border-slate-200 bg-white px-3 py-3 shadow-xl dark:border-white/10 dark:bg-[#091521] xl:hidden sm:px-6"
        >
          <div className="mx-auto max-w-[1800px] space-y-1">

            {navItems.map(({ name, path, Icon }) => (
              <NavLink
                key={path}
                to={path}
                onClick={closeMobileMenu}
                className={({ isActive }) =>
                  `flex min-h-12 items-center justify-between rounded-xl px-4 py-3 text-sm font-semibold transition ${
                    isActive
                      ? "border border-red-500/20 bg-red-50 text-red-600 dark:bg-red-600/10 dark:text-red-400"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span className="flex items-center gap-3">
                      <Icon size={18} />
                      {name}
                    </span>

                    <ChevronRight
                      size={16}
                      className={
                        isActive
                          ? "text-red-500 dark:text-red-400"
                          : "text-slate-500 dark:text-slate-400"
                      }
                    />
                  </>
                )}
              </NavLink>
            ))}

            {/* MOBILE ACCOUNT DETAILS */}
            {user && (
              <div className="mt-3 border-t border-slate-200 pt-3 dark:border-white/10">
                <div className="flex items-center gap-3 px-4 py-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-600/20 font-bold text-red-600 dark:text-red-400">
                    {initial}
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                      {fullName}
                    </p>

                    <p className="truncate text-xs text-slate-600 dark:text-slate-400">
                      {user.email}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-2 flex min-h-12 w-full items-center gap-3 rounded-xl px-4 text-sm font-bold text-red-600 transition hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-600/10"
                >
                  <LogOut size={18} />
                  Logout
                </button>
              </div>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
