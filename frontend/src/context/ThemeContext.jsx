
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

const ThemeContext = createContext(null);

const STORAGE_KEY = "sankat-mitra-theme";

const VALID_THEMES = ["light", "dark"];

/* -----------------------------------------
   GET INITIAL THEME
----------------------------------------- */

function getInitialTheme() {
  try {
    const savedTheme = localStorage.getItem(STORAGE_KEY);

    if (VALID_THEMES.includes(savedTheme)) {
      return savedTheme;
    }
  } catch (error) {
    console.warn("Unable to read saved theme:", error);
  }

  // Use the operating system preference if no
  // previously selected theme exists.
  try {
    return window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  } catch {
    return "light";
  }
}

/* -----------------------------------------
   APPLY GLOBAL THEME
----------------------------------------- */

function applyTheme(theme) {
  if (!VALID_THEMES.includes(theme)) return;

  const root = document.documentElement;
  const body = document.body;

  // Apply theme classes to the document.
  root.classList.remove("light", "dark");
  body.classList.remove("light", "dark");

  root.classList.add(theme);
  body.classList.add(theme);

  // Set global theme attributes.
  root.dataset.theme = theme;
  body.dataset.theme = theme;

  // Update browser-native controls and scrollbars.
  root.style.colorScheme = theme;
  body.style.colorScheme = theme;

  // Expose CSS variables for global styling.
  if (theme === "dark") {
    root.style.setProperty("--app-bg", "#07111b");
    root.style.setProperty("--app-surface", "#0d1b2a");
    root.style.setProperty("--app-text", "#f8fafc");
    root.style.setProperty("--app-muted", "#94a3b8");
    root.style.setProperty("--app-border", "#263648");
  } else {
    root.style.setProperty("--app-bg", "#f4f7fb");
    root.style.setProperty("--app-surface", "#ffffff");
    root.style.setProperty("--app-text", "#172033");
    root.style.setProperty("--app-muted", "#64748b");
    root.style.setProperty("--app-border", "#dbe3ee");
  }
}

/* -----------------------------------------
   THEME PROVIDER
----------------------------------------- */

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(getInitialTheme);

  /* Apply and persist theme changes. */
  useEffect(() => {
    applyTheme(theme);

    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch (error) {
      console.warn("Unable to save theme:", error);
    }
  }, [theme]);

  /* Set a specific theme. */
  const changeTheme = useCallback((newTheme) => {
    if (!VALID_THEMES.includes(newTheme)) {
      console.warn("Invalid theme:", newTheme);
      return;
    }

    setThemeState((currentTheme) =>
      currentTheme === newTheme ? currentTheme : newTheme
    );
  }, []);

  /* Toggle between light and dark. */
  const toggleTheme = useCallback(() => {
    setThemeState((currentTheme) =>
      currentTheme === "dark" ? "light" : "dark"
    );
  }, []);

  /* Synchronize theme across browser tabs. */
  useEffect(() => {
    const handleStorageChange = (event) => {
      if (
        event.key === STORAGE_KEY &&
        VALID_THEMES.includes(event.newValue)
      ) {
        setThemeState(event.newValue);
      }
    };

    window.addEventListener("storage", handleStorageChange);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
    };
  }, []);

  /* Keep theme available to all components. */
  const value = useMemo(
    () => ({
      theme,
      setTheme: changeTheme,
      changeTheme,
      toggleTheme,
      isDark: theme === "dark",
      isLight: theme === "light",
    }),
    [theme, changeTheme, toggleTheme]
  );

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

/* -----------------------------------------
   THEME HOOK
----------------------------------------- */

export function useTheme() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error(
      "useTheme must be used inside ThemeProvider"
    );
  }

  return context;
}

export default ThemeContext;
