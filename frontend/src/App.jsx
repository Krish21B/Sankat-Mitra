
import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";

// Components
import Navbar from "./components/Navbar";
import PageLoader from "./components/PageLoader";

// Initial page
import OpeningPage from "./pages/OpeningPage";

// Lazy-loaded pages
const LoginPage = lazy(() => import("./pages/LoginPage"));
const RegisterPage = lazy(() => import("./pages/RegisterPage"));

const ForgotPasswordPage = lazy(
  () => import("./pages/ForgotPasswordPage")
);

const ResetPasswordPage = lazy(
  () => import("./pages/ResetPasswordPage")
);

const DashboardPage = lazy(
  () => import("./pages/DashboardPage")
);

const MapPage = lazy(() => import("./pages/MapPage"));
const WeatherPage = lazy(() => import("./pages/WeatherPage"));
const ChatbotPage = lazy(() => import("./pages/ChatbotPage"));
const NewsPage = lazy(() => import("./pages/NewsPage"));
const ContactsPage = lazy(() => import("./pages/ContactsPage"));
const AlertsPage = lazy(() => import("./pages/AlertsPage"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));

// Admin page
const AdminPage = lazy(() => import("./pages/AdminPage"));

// Admin route configuration
const ADMIN_ROUTE = import.meta.env.VITE_ADMIN_ROUTE;

// Authentication services
import {
  loginUser,
  registerUser,
  getAccessToken,
  getCurrentUser,
  AUTH_CHANGE_EVENT,
} from "./services/auth";

// ============================================
// AUTHENTICATION LOADING SCREEN
// ============================================

function AuthLoading() {
  return <PageLoader />;
}

// ============================================
// PROTECTED ROUTE
// ============================================

function ProtectedRoute({ authStatus, children }) {
  const location = useLocation();

  if (authStatus === "checking") {
    return <AuthLoading />;
  }

  if (authStatus !== "authenticated") {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location }}
      />
    );
  }

  return children;
}

// ============================================
// ADMIN-ONLY ROUTE
// ============================================

function AdminRoute({
  authStatus,
  currentUser,
  children,
}) {
  const location = useLocation();

  if (authStatus === "checking") {
    return <AuthLoading />;
  }

  if (authStatus !== "authenticated") {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location }}
      />
    );
  }

  if (!currentUser) {
    return <AuthLoading />;
  }

  // Only database-verified administrators are permitted.
  if (currentUser.role !== "admin") {
    return (
      <Navigate
        to="/dashboard"
        replace
      />
    );
  }

  return children;
}

// ============================================
// APPLICATION LAYOUT
// ============================================

function AppLayout() {
  const location = useLocation();
  const navigate = useNavigate();

  const [authStatus, setAuthStatus] = useState(
    getAccessToken() ? "checking" : "unauthenticated"
  );

  const [currentUser, setCurrentUser] = useState(null);

  const verificationSequence = useRef(0);

  // ==========================================
  // VERIFY AUTHENTICATION
  // ==========================================

  useEffect(() => {
    let active = true;

    const verifyAuthentication = async () => {
      const requestId = ++verificationSequence.current;
      const token = getAccessToken();

      if (!token) {
        if (
          active &&
          requestId === verificationSequence.current
        ) {
          setCurrentUser(null);
          setAuthStatus("unauthenticated");
        }

        return;
      }

      if (active) {
        setAuthStatus("checking");
      }

      try {
        const user = await getCurrentUser();

        if (
          active &&
          requestId === verificationSequence.current &&
          getAccessToken() === token
        ) {
          setCurrentUser(user);
          setAuthStatus("authenticated");
        }
      } catch {
        if (
          active &&
          requestId === verificationSequence.current
        ) {
          setCurrentUser(null);
          setAuthStatus("unauthenticated");
        }
      }
    };

    const handleAuthChange = () => {
      verifyAuthentication();
    };

    window.addEventListener(
      AUTH_CHANGE_EVENT,
      handleAuthChange
    );

    verifyAuthentication();

    return () => {
      active = false;
      verificationSequence.current += 1;

      window.removeEventListener(
        AUTH_CHANGE_EVENT,
        handleAuthChange
      );
    };
  }, []);

  // ==========================================
  // LOGIN CALLBACK
  // ==========================================

  const handleLogin = async (credentials) => {
    const user = await loginUser(credentials);

    setCurrentUser(user);
    setAuthStatus("authenticated");

    const destination =
      location.state?.from || "/dashboard";

    navigate(destination, {
      replace: true,
    });
  };

  // ==========================================
  // REGISTRATION CALLBACK
  // ==========================================

  const handleRegister = async (userData) => {
    return await registerUser(userData);
  };

  // ==========================================
  // NAVIGATION
  // ==========================================

  const usesCustomNavigation = [
    "/",
    "/dashboard",
    "/login",
    "/register",
    "/forgot-password",
    "/reset-password",
    "/privacy-policy",
    "/map",
    "/weather",
    "/alerts",
    "/chatbot",
    "/news",
    "/contacts",
    ADMIN_ROUTE,
  ].includes(location.pathname);

  return (
    <>
      {!usesCustomNavigation && <Navbar />}

      <Suspense fallback={<PageLoader />}>
        <Routes>

          {/* OPENING PAGE */}
          <Route
            path="/"
            element={<OpeningPage />}
          />

          {/* PUBLIC DASHBOARD */}
          <Route
            path="/dashboard"
            element={<DashboardPage />}
          />

          {/* LOGIN */}
          <Route
            path="/login"
            element={
              <LoginPage onLogin={handleLogin} />
            }
          />

          {/* REGISTER */}
          <Route
            path="/register"
            element={
              <RegisterPage onRegister={handleRegister} />
            }
          />

          {/* FORGOT PASSWORD */}
          <Route
            path="/forgot-password"
            element={<ForgotPasswordPage />}
          />

          {/* RESET PASSWORD */}
          <Route
            path="/reset-password"
            element={<ResetPasswordPage />}
          />

          {/* PRIVACY POLICY */}
          <Route
            path="/privacy-policy"
            element={<PrivacyPolicy />}
          />

          {/* PROTECTED MAP */}
          <Route
            path="/map"
            element={
              <ProtectedRoute authStatus={authStatus}>
                <MapPage />
              </ProtectedRoute>
            }
          />

          {/* PROTECTED WEATHER */}
          <Route
            path="/weather"
            element={
              <ProtectedRoute authStatus={authStatus}>
                <WeatherPage />
              </ProtectedRoute>
            }
          />

          {/* ALERTS */}
          <Route
            path="/alerts"
            element={<AlertsPage />}
          />

          {/* PROTECTED CHATBOT */}
          <Route
            path="/chatbot"
            element={
              <ProtectedRoute authStatus={authStatus}>
                <ChatbotPage />
              </ProtectedRoute>
            }
          />

          {/* NEWS */}
          <Route
            path="/news"
            element={<NewsPage />}
          />

          {/* EMERGENCY CONTACTS */}
          <Route
            path="/contacts"
            element={<ContactsPage />}
          />

          {/* PRIVATE ADMINISTRATOR DASHBOARD */}
          <Route
            path={ADMIN_ROUTE}
            element={
              <AdminRoute
                authStatus={authStatus}
                currentUser={currentUser}
              >
                <AdminPage />
              </AdminRoute>
            }
          />

          {/* INVALID ROUTES */}
          <Route
            path="*"
            element={<Navigate to="/" replace />}
          />

        </Routes>
      </Suspense>
    </>
  );
}

// ============================================
// MAIN APP
// ============================================

function App() {
  return (
    <BrowserRouter>
      <AppLayout />
    </BrowserRouter>
  );
}

export default App;
