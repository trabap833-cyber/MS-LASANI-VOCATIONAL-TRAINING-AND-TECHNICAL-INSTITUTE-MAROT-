import React from 'react';
import { Languages, Mail, MapPin, Moon, Phone, Sun } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { BrandMark } from './BrandMark';

export const Footer: React.FC = () => {
  const { lang, toggleLang, theme, toggleTheme, t, setPage, siteSettings } = useApp();
  const isUr = lang === 'ur';

  const handleLink = (target: 'home' | 'courses' | 'admissions' | 'contact' | 'portal') => {
    setPage(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="relative bg-[#F1ECE0] dark:bg-[#050609] border-t border-black/[0.08] dark:border-white/[0.08] text-[#5C564D] dark:text-[#A8A399] transition-colors duration-200 no-print">
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#B58218]/45 dark:via-[#E5C158]/45 to-transparent"
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 md:grid-cols-12 gap-10">
        <div className="md:col-span-5 space-y-4">
          <div className="flex items-start gap-3.5">
            <BrandMark logoUrl={siteSettings.logoUrl} size={40} />
            <span className="font-display text-lg sm:text-xl font-semibold text-[#181613] dark:text-[#F6F4EE] leading-snug">
              {isUr ? siteSettings.instituteNameUr : siteSettings.instituteNameEn}
            </span>
          </div>
          <p className="text-sm leading-relaxed text-[#5C564D] dark:text-[#A8A399] max-w-md">
            {isUr ? siteSettings.taglineUr : siteSettings.taglineEn}
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#B58218]/35 dark:border-[#E5C158]/30 bg-white dark:bg-[#0D1017] text-xs font-semibold text-[#8F620C] dark:text-[#F5DA81] hover:bg-[#D4AF37]/10 transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{theme === 'dark' ? t('lightMode') : t('darkMode')}</span>
            </button>
            <button
              type="button"
              onClick={toggleLang}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#B58218]/35 dark:border-[#E5C158]/30 bg-white dark:bg-[#0D1017] text-xs font-semibold text-[#8F620C] dark:text-[#F5DA81] hover:bg-[#D4AF37]/10 transition-colors"
            >
              <Languages className="w-3.5 h-3.5" />
              <span>{isUr ? 'Switch to English' : 'اردو میں دیکھیں'}</span>
            </button>
          </div>
        </div>

        <div className="md:col-span-3 space-y-3.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8F620C] dark:text-[#F5DA81]">
            {isUr ? 'فوری روابط' : 'Quick Links'}
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-1 gap-2.5 text-sm">
            <button
              type="button"
              onClick={() => handleLink('home')}
              className="text-start text-[#4A453D] dark:text-[#BDB7AB] hover:text-[#8F620C] dark:hover:text-[#F5DA81] transition-colors"
            >
              {t('navHome')}
            </button>
            <button
              type="button"
              onClick={() => handleLink('courses')}
              className="text-start text-[#4A453D] dark:text-[#BDB7AB] hover:text-[#8F620C] dark:hover:text-[#F5DA81] transition-colors"
            >
              {t('navCourses')}
            </button>
            <button
              type="button"
              onClick={() => handleLink('admissions')}
              className="text-start text-[#4A453D] dark:text-[#BDB7AB] hover:text-[#8F620C] dark:hover:text-[#F5DA81] transition-colors"
            >
              {t('navAdmissions')}
            </button>
            <button
              type="button"
              onClick={() => handleLink('contact')}
              className="text-start text-[#4A453D] dark:text-[#BDB7AB] hover:text-[#8F620C] dark:hover:text-[#F5DA81] transition-colors"
            >
              {t('navContact')}
            </button>
            <button
              type="button"
              onClick={() => handleLink('portal')}
              className="text-start text-[#4A453D] dark:text-[#BDB7AB] hover:text-[#8F620C] dark:hover:text-[#F5DA81] transition-colors"
            >
              {t('portalBtn')}
            </button>
          </div>
        </div>

        <div className="md:col-span-4 space-y-3.5 text-sm">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8F620C] dark:text-[#F5DA81]">
            {t('contactHeading')}
          </h3>
          <div className="flex items-start gap-3">
            <MapPin className="w-4 h-4 text-[#B58218] dark:text-[#E5C158] shrink-0 mt-1" />
            <span className="leading-relaxed text-[#3F3B34] dark:text-[#D5D0C5]">
              {isUr ? siteSettings.addressUr : siteSettings.addressEn}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Phone className="w-4 h-4 text-[#B58218] dark:text-[#E5C158] shrink-0" />
            <span className="font-mono-num text-[#181613] dark:text-[#F6F4EE]">{siteSettings.phone}</span>
          </div>
          <div className="flex items-center gap-3">
            <Mail className="w-4 h-4 text-[#B58218] dark:text-[#E5C158] shrink-0" />
            <a
              href={`mailto:${siteSettings.email}`}
              className="text-[#3F3B34] dark:text-[#D5D0C5] hover:text-[#8F620C] dark:hover:text-[#F5DA81] transition-colors"
            >
              {siteSettings.email}
            </a>
          </div>
        </div>
      </div>

      <div className="border-t border-black/[0.06] dark:border-white/[0.06] py-5 px-4 sm:px-6 text-center text-xs text-[#6E685E] dark:text-[#7D786E]">
        © {new Date().getFullYear()}{' '}
        {isUr ? siteSettings.instituteNameUr : siteSettings.instituteNameEn}
      </div>
    </footer>
  );
};
