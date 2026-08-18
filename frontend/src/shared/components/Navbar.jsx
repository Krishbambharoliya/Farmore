import React from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import LanguageSwitcher from './LanguageSwitcher.jsx';
import { FaSeedling, FaUser, FaSun, FaMoon } from 'react-icons/fa';

const Navbar = ({ title }) => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between px-6 py-4 bg-white/80 dark:bg-black/80 backdrop-blur-md border-b border-slate-200/60 dark:border-slate-800 transition-all">
      <div className="flex items-center gap-3">
        <div className="flex items-center justify-center p-2 rounded-xl bg-primary-100 text-primary-600 dark:bg-primary-950">
          <FaSeedling className="w-5 h-5" />
        </div>
        <h1 className="text-lg font-bold text-slate-800 dark:text-slate-100 font-mono tracking-wide">
          {title || t('navbar.brand')}
        </h1>
      </div>

      <div className="flex items-center gap-4">
        {/* Theme Toggle Button */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleTheme();
          }}
          className="flex items-center justify-center p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-black/80 hover:bg-slate-100 dark:hover:bg-zinc-900 text-slate-700 dark:text-slate-200 text-xs font-semibold shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-primary-500 cursor-pointer"
          title={isDark ? t('common.lightTheme') : t('common.darkTheme')}
        >
          {isDark ? <FaSun className="w-4 h-4 text-amber-500" /> : <FaMoon className="w-4 h-4 text-slate-600 dark:text-slate-300" />}
        </button>

        {/* Language Switcher with Globe Icon in Top Right */}
        <LanguageSwitcher />

        {user && (
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800">
            <FaUser className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{user.name}</span>
          </div>
        )}
      </div>
    </header>
  );
};

export default Navbar;
