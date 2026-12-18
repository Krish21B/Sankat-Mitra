
import { Moon, Sun } from "lucide-react";
import { useTheme } from "../context/ThemeContext";

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${isDark ? "light" : "dark"} theme`}
      aria-pressed={isDark}
      title={`Switch to ${isDark ? "light" : "dark"} theme`}
      className={`
        inline-flex items-center justify-center gap-2
        rounded-xl border px-3 py-2
        transition-all duration-200
        ${
          isDark
            ? "border-slate-600 bg-slate-800 text-white hover:bg-slate-700"
            : "border-slate-300 bg-white text-slate-800 hover:bg-slate-100"
        }
      `}
    >
      {isDark ? (
        <Sun size={19} className="text-yellow-400" />
      ) : (
        <Moon size={19} className="text-slate-700" />
      )}
    </button>
  );
}
