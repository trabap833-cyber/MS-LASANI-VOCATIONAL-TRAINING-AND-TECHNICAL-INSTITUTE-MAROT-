import React, { useState } from 'react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { useApp, AppPage } from '../contexts/AppContext';
import { BrandMark } from './BrandMark';

export const Navbar: React.FC = () => {
  const { lang, toggleLang, theme, toggleTheme, t, page, setPage, siteSettings, userProfile } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: { id: AppPage; label: string }[] = [
    { id: 'home', label: t('navHome') },
    { id: 'courses', label: t('navCourses') },
    { id: 'admissions', label: t('navAdmissions') },
    { id: 'contact', label: t('navContact') },
  ];

  const handleNav = (target: AppPage) => {
    setPage(target);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const brandTitle = lang === 'ur' ? siteSettings.instituteNameUr : siteSettings.instituteNameEn;

  return (
    <header className="sticky top-0 z-40 bg-[#FFFDF9]/90 dark:bg-[#06070B]/85 backdrop-blur-xl border-b border-black/[0.08] dark:border-white/[0.08] shadow-[0_6px_24px_rgba(24,22,19,0.06)] dark:shadow-[0_8px_32px_rgba(0,0,0,0.45)] transition-colors duration-200 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Brand wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          title={brandTitle}
          className="flex items-center gap-3 text-start shrink-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B58218] dark:focus-visible:ring-[#E5C158] rounded-lg"
        >
          <BrandMark
            logoUrl={siteSettings.logoUrl}
            size={36}
            className="transition-transform duration-200 group-hover:scale-105"
          />
          <span className="text-[11px] sm:text-xs font-semibold leading-tight tracking-wide text-[#181613] dark:text-[#F6F4EE] group-hover:text-[#8F620C] dark:group-hover:text-[#F5DA81] transition-colors max-w-[200px] sm:max-w-[300px] lg:max-w-[380px] line-clamp-2">
            {brandTitle}
          </span>
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary Navigation">
          {navItems.map((item) => {
            const active = page === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`relative text-sm font-medium whitespace-nowrap shrink-0 py-1 transition-colors ${
                  active
                    ? 'text-[#8F620C] dark:text-[#F5DA81] font-semibold'
                    : 'text-[#524D45] dark:text-[#BDB7AB] hover:text-[#181613] dark:hover:text-[#F6F4EE]'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-0.5 h-[2px] rounded-full bg-gradient-to-r from-[#B58218] via-[#D4AF37] to-[#8F620C] dark:from-[#F5DA81] dark:via-[#E5C158] dark:to-[#C3932B] shadow-[0_0_10px_rgba(212,175,55,0.45)]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleNav(userProfile ? 'dashboard' : 'portal')}
            className="hidden sm:inline-flex items-center justify-center px-5 py-2 text-xs font-semibold rounded-lg btn-gold whitespace-nowrap shrink-0 min-h-[40px]"
          >
            {userProfile ? t('dashboardBtn') : t('portalBtn')}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-black/15 dark:border-white/15 bg-white dark:bg-[#10131C] text-[#181613] dark:text-[#F6F4EE] hover:border-[#B58218] dark:hover:border-[#E5C158]/40 transition-colors"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-black/10 dark:border-white/10 bg-[#FAF8F3]/98 dark:bg-[#0B0D14]/95 backdrop-blur-xl px-4 py-4 space-y-2">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`block w-full text-start px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                page === item.id
                  ? 'bg-[#D4AF37]/15 text-[#8F620C] dark:text-[#F5DA81] border border-[#B58218]/30 dark:border-[#E5C158]/30'
                  : 'text-[#3F3B34] dark:text-[#E6E2D8] hover:bg-black/[0.04] dark:hover:bg-white/[0.05]'
              }`}
            >
              {item.label}
            </button>
          ))}
          <div className="pt-3 border-t border-black/10 dark:border-white/10 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleNav(userProfile ? 'dashboard' : 'portal')}
              className="flex-1 py-2.5 px-4 rounded-lg btn-gold text-sm font-semibold min-w-[130px]"
            >
              {userProfile ? t('dashboardBtn') : t('portalBtn')}
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? t('lightMode') : t('darkMode')}
              className="inline-flex items-center gap-1.5 py-2.5 px-3.5 rounded-lg border border-[#B58218]/35 dark:border-[#E5C158]/35 bg-white dark:bg-[#11141E] text-[#8F620C] dark:text-[#F5DA81] text-sm font-medium"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              <span>{theme === 'dark' ? t('lightMode') : t('darkMode')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                toggleLang();
                setMobileOpen(false);
              }}
              className="py-2.5 px-4 rounded-lg border border-[#B58218]/35 dark:border-[#E5C158]/35 bg-white dark:bg-[#11141E] text-[#8F620C] dark:text-[#F5DA81] text-sm font-medium"
            >
              {t('langToggle')}
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
