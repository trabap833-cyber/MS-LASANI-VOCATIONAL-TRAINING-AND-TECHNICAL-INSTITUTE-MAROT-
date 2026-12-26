import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  GraduationCap,
  Languages,
  Mail,
  MapPin,
  Moon,
  Phone,
  ShieldCheck,
  Sun,
  Users,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { BrandMark } from '../components/BrandMark';

export const HomePage: React.FC = () => {
  const {
    lang,
    toggleLang,
    theme,
    toggleTheme,
    t,
    setPage,
    setPreselectedCourseId,
    siteSettings,
    courses,
    classes,
    announcements,
    stories,
    bootstrapDone,
    userProfile,
  } = useApp();

  const isUr = lang === 'ur';
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [failedCourseImgs, setFailedCourseImgs] = useState<Record<string, boolean>>({});

  const todayIso = new Date().toISOString().slice(0, 10);
  const activeAnnouncements = announcements.filter(
    (a) => a.active && (!a.expiresAt || a.expiresAt >= todayIso)
  );

  const handleApplyCourse = (courseId: string) => {
    setPreselectedCourseId(courseId);
    setPage('admissions');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const pillars = [
    {
      num: '01.',
      title: isUr ? 'عملی لیب و ورکشاپ' : 'Dedicated Computer & Skill Labs',
      desc: isUr
        ? 'کمپیوٹر، سلائی، بیوٹیشن اور کوکنگ کی جدید عملی تربیت'
        : 'Equipped computer workstations, sewing studios, and practical workshops.',
    },
    {
      num: '02.',
      title: isUr ? 'آن لائن امتحانی نظام' : 'Online MCQ & Written Exams',
      desc: isUr
        ? 'ماہانہ ڈیجیٹل ٹیسٹ، فوری نتائج اور گریڈ ریکارڈ'
        : 'Structured monthly assessments with instant grading and verified transcripts.',
    },
    {
      num: '03.',
      title: isUr ? 'روزانہ حاضری پورٹل' : 'Digital Attendance & Progress',
      desc: isUr
        ? 'طلبہ اور اساتذہ کے لیے بروقت حاضری اور فیس ریکارڈ'
        : 'Real-time batch attendance, schedules, and student progress tracking.',
    },
  ];

  return (
    <div className="space-y-0 overflow-x-hidden">
      {/* Admission Announcement Strip */}
      <div className="bg-gradient-to-r from-[#F3EBD8] via-[#FBF7EE] to-[#F3EBD8] dark:from-[#12100B] dark:via-[#19150C] dark:to-[#12100B] border-b border-[#B58218]/25 dark:border-[#E5C158]/25 px-4 sm:px-6 py-2.5 transition-colors">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
          <p className="text-[#784F07] dark:text-[#F5DA81] font-medium">
            {isUr ? siteSettings.admissionNoticeUr : siteSettings.admissionNoticeEn}
          </p>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? t('lightMode') : t('darkMode')}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md border border-[#B58218]/35 dark:border-[#E5C158]/35 bg-white/85 dark:bg-[#0D1017]/80 text-[#181613] dark:text-[#F6F4EE] hover:bg-[#D4AF37]/15 transition-colors whitespace-nowrap"
            >
              {theme === 'dark' ? (
                <Sun className="w-3.5 h-3.5 text-[#E5C158]" />
              ) : (
                <Moon className="w-3.5 h-3.5 text-[#9A6B12]" />
              )}
              <span>{theme === 'dark' ? t('lightMode') : t('darkMode')}</span>
            </button>
            <button
              type="button"
              onClick={toggleLang}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md border border-[#B58218]/35 dark:border-[#E5C158]/35 bg-white/85 dark:bg-[#0D1017]/80 text-[#181613] dark:text-[#F6F4EE] hover:bg-[#D4AF37]/15 transition-colors whitespace-nowrap"
            >
              <Languages className="w-3.5 h-3.5 text-[#9A6B12] dark:text-[#E5C158]" />
              <span>{t('langToggle')}</span>
            </button>
            <button
              type="button"
              onClick={() => setPage('admissions')}
              className="text-[#8A5A08] dark:text-[#F5DA81] font-semibold hover:underline whitespace-nowrap"
            >
              {t('applyOnline')}
            </button>
          </div>
        </div>
      </div>

      {/* Hero Section: Modern 2-Column Editorial Split */}
      <section className="relative bg-obsidian-grid border-b border-black/[0.07] dark:border-white/[0.08] overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 start-1/4 w-[520px] h-[520px] rounded-full bg-[#D4AF37]/[0.12] dark:bg-[#E5C158]/[0.08] blur-[110px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 end-10 w-[420px] h-[420px] rounded-full bg-[#38BDF8]/[0.05] dark:bg-[#38BDF8]/[0.06] blur-[110px]"
        />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            {/* Left Copy Column */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-7 flex flex-col justify-center space-y-6"
            >
              <div className="flex items-center gap-3.5">
                <BrandMark logoUrl={siteSettings.logoUrl} size={46} />
                <div className="text-xs sm:text-sm font-semibold tracking-wide text-[#8A5A08] dark:text-[#F5DA81] leading-snug">
                  {isUr ? siteSettings.instituteNameUr : siteSettings.instituteNameEn}
                </div>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight text-[#181613] dark:text-[#F6F4EE] leading-[1.12] [text-wrap:balance]">
                <span className="text-gold-gradient">
                  {isUr ? siteSettings.welcomeTitleUr : siteSettings.welcomeTitleEn}
                </span>
              </h1>

              <p className="text-base sm:text-lg text-[#4A453D] dark:text-[#CBC6BA] leading-relaxed max-w-2xl">
                {isUr ? siteSettings.welcomeBodyUr : siteSettings.welcomeBodyEn}
              </p>

              {/* Primary CTA + Secondary Portal Actions */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setPage('admissions')}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl btn-gold font-semibold text-sm whitespace-nowrap shrink-0 min-h-[46px]"
                >
                  <span>{t('applyOnline')}</span>
                  <ArrowRight className={`w-4 h-4 ${isUr ? 'rotate-180' : ''}`} />
                </button>

                <button
                  type="button"
                  onClick={() => setPage(userProfile ? 'dashboard' : 'portal')}
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl glass-card-gold text-[#181613] dark:text-[#F6F4EE] font-medium text-sm hover:border-[#B58218] dark:hover:border-[#E5C158]/55 transition-colors whitespace-nowrap shrink-0 min-h-[46px]"
                >
                  <GraduationCap className="w-4 h-4 text-[#9A6B12] dark:text-[#E5C158]" />
                  <span>{userProfile ? t('dashboardBtn') : t('studentLogin')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPage(userProfile ? 'dashboard' : 'portal')}
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white dark:bg-[#0E1119]/90 border border-black/15 dark:border-white/15 text-[#2F2B25] dark:text-[#E6E2D8] font-medium text-sm hover:border-[#B58218]/60 dark:hover:border-[#E5C158]/45 hover:text-[#8A5A08] dark:hover:text-[#F5DA81] transition-colors whitespace-nowrap shrink-0 min-h-[46px]"
                >
                  <Users className="w-4 h-4 text-[#9A6B12] dark:text-[#E5C158]" />
                  <span>{t('teacherLogin')}</span>
                </button>

                {!bootstrapDone && (
                  <button
                    type="button"
                    onClick={() => setPage('portal')}
                    className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-amber-500/50 bg-amber-500/10 text-amber-800 dark:text-amber-200 font-medium text-sm hover:bg-amber-500/20 transition-colors whitespace-nowrap shrink-0 min-h-[46px]"
                  >
                    <ShieldCheck className="w-4 h-4 text-amber-700 dark:text-amber-300" />
                    <span>{t('firstSetup')}</span>
                  </button>
                )}
              </div>

              {/* Clean Contact Quick-Strip */}
              <div className="pt-4 border-t border-black/[0.08] dark:border-white/[0.08] flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#5C564D] dark:text-[#A8A399]">
                <span className="inline-flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-[#9A6B12] dark:text-[#E5C158]" />
                  <span>{isUr ? siteSettings.addressUr : siteSettings.addressEn}</span>
                </span>
                <span className="inline-flex items-center gap-2 font-mono-num text-[#181613] dark:text-[#E6E2D8]">
                  <Phone className="w-3.5 h-3.5 text-[#9A6B12] dark:text-[#E5C158]" />
                  <span>{siteSettings.phone}</span>
                </span>
              </div>
            </motion.div>

            {/* Right Framed Campus Showcase Card (measured dark scrim guarantees >= 4.5:1 text contrast in both themes) */}
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-5 flex"
            >
              <div className="relative w-full min-h-[320px] lg:min-h-[440px] rounded-2xl overflow-hidden border border-[#B58218]/30 dark:border-[#E5C158]/28 shadow-xl bg-[#0D1017] group">
                {!heroImgFailed && siteSettings.heroImageUrl ? (
                  <img
                    src={siteSettings.heroImageUrl}
                    alt="MS LASANI VOCATIONAL, TRAINING, TECHNICAL AND GENERAL EDUCATION INSTITUTE"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                ) : (
                  <div className="absolute inset-0 bg-gradient-to-br from-[#19160E] via-[#0D1017] to-[#06070B]" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#06070B]/95 via-[#06070B]/40 to-transparent" />

                <div className="relative z-10 h-full flex flex-col justify-end p-6 sm:p-7 space-y-2">
                  <p className="font-mono-num text-xs uppercase tracking-widest text-[#F5DA81]">
                    {isUr ? 'مروٹ کیمپس · فورٹ عباس' : 'MAROOT CAMPUS · FORT ABBAS'}
                  </p>
                  <p className="font-display text-2xl sm:text-3xl font-semibold text-[#F6F4EE] leading-snug">
                    {isUr
                      ? 'ہنرمند مستقبل، عملی تربیت اور جدید تعلیم'
                      : 'Practical Skills, Modern Labs & Certified Career Paths'}
                  </p>
                  <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-[#E5DFD2]">
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#E5C158]" />
                      <span>{isUr ? 'کمپیوٹر و آئی ٹی' : 'Computer & IT'}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#E5C158]" />
                      <span>{isUr ? 'بیوٹیشن و ٹیلرنگ' : 'Vocational Trades'}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#E5C158]" />
                      <span>{isUr ? 'صبح و شام بیچز' : 'Morning & Evening'}</span>
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 4-Column Institute Metrics Strip */}
      <section className="bg-[#F3EFE5]/80 dark:bg-[#090B11]/90 border-b border-black/[0.07] dark:border-white/[0.08]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="border-e border-black/[0.08] dark:border-white/[0.08] pe-4">
            <p className="font-mono-num text-3xl sm:text-4xl font-semibold text-gold-gradient">
              {courses.length}
            </p>
            <p className="text-xs sm:text-sm text-[#5C564D] dark:text-[#A8A399] mt-1">
              {isUr ? 'مستند فنی و ووکیشنل کورسز' : 'Certified Vocational Tracks'}
            </p>
          </div>
          <div className="lg:border-e border-black/[0.08] dark:border-white/[0.08] pe-4">
            <p className="font-mono-num text-3xl sm:text-4xl font-semibold text-gold-gradient">
              {classes.length}
            </p>
            <p className="text-xs sm:text-sm text-[#5C564D] dark:text-[#A8A399] mt-1">
              {isUr ? 'صبح و شام کے فعال بیچز' : 'Active Morning & Evening Batches'}
            </p>
          </div>
          <div className="border-e border-black/[0.08] dark:border-white/[0.08] pe-4">
            <p className="font-mono-num text-3xl sm:text-4xl font-semibold text-gold-gradient">
              100%
            </p>
            <p className="text-xs sm:text-sm text-[#5C564D] dark:text-[#A8A399] mt-1">
              {isUr ? 'عملی لیب اور ورکشاپ تربیت' : 'Hands-On Workshop Training'}
            </p>
          </div>
          <div>
            <p className="font-display text-2xl sm:text-3xl font-semibold text-[#181613] dark:text-[#F6F4EE]">
              {isUr ? 'مروٹ کیمپس' : 'Maroot Campus'}
            </p>
            <p className="text-xs sm:text-sm text-[#5C564D] dark:text-[#A8A399] mt-1">
              {isUr ? 'فورٹ عباس، مدینہ کالونی 319/HR' : '319/HR Maroot, Fort Abbas'}
            </p>
          </div>
        </div>
      </section>

      {/* About Our Institute */}
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.45 }}
        className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20 border-b border-black/[0.07] dark:border-white/[0.08]"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#8A5A08] dark:text-[#F5DA81]">
              {isUr ? siteSettings.instituteNameUr : siteSettings.instituteNameEn}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#181613] dark:text-[#F6F4EE] [text-wrap:balance]">
              {t('aboutHeading')}
            </h2>
            <p className="text-base text-[#4A453D] dark:text-[#CBC6BA] leading-relaxed">
              {isUr ? siteSettings.aboutUr : siteSettings.aboutEn}
            </p>
            <button
              type="button"
              onClick={() => setPage('courses')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#8A5A08] dark:text-[#F5DA81] hover:underline pt-1"
            >
              <span>{isUr ? 'تمام کورسز کی تفصیل دیکھیں' : 'Explore All Course Schedules'}</span>
              <ArrowRight className={`w-4 h-4 ${isUr ? 'rotate-180' : ''}`} />
            </button>
          </div>

          <div className="lg:col-span-6 grid grid-cols-1 gap-4">
            {pillars.map((pillar) => (
              <div
                key={pillar.num}
                className="glass-card rounded-xl p-5 sm:p-6 flex items-start gap-4 hover:border-[#B58218]/40 dark:hover:border-[#E5C158]/35 transition-colors"
              >
                <span className="font-mono-num text-lg font-semibold text-[#8A5A08] dark:text-[#F5DA81] shrink-0">
                  {pillar.num}
                </span>
                <div className="space-y-1">
                  <h3 className="font-semibold text-[#181613] dark:text-[#F6F4EE] text-base">
                    {pillar.title}
                  </h3>
                  <p className="text-sm text-[#5C564D] dark:text-[#A8A399] leading-relaxed">
                    {pillar.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </motion.section>

      {/* Available Courses Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20 border-b border-black/[0.07] dark:border-white/[0.08]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#8A5A08] dark:text-[#F5DA81]">
              {isUr ? 'کیریئر و ہنر پروگرام' : 'Vocational & Technical Catalog'}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#181613] dark:text-[#F6F4EE]">
              {t('coursesHeading')}
            </h2>
            <p className="text-sm sm:text-base text-[#5C564D] dark:text-[#A8A399]">{t('coursesSub')}</p>
          </div>
          <button
            type="button"
            onClick={() => setPage('courses')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#8A5A08] dark:text-[#F5DA81] hover:underline whitespace-nowrap shrink-0"
          >
            <span>{isUr ? 'مکمل کورس کیٹلاگ' : 'View Full Catalog'}</span>
            <ArrowRight className={`w-4 h-4 ${isUr ? 'rotate-180' : ''}`} />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
          {courses.map((course, idx) => {
            const courseClasses = classes.filter((c) => c.courseId === course.id);
            const imgFailed = failedCourseImgs[course.id];
            return (
              <motion.article
                key={course.id}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.12 }}
                transition={{ duration: 0.4, delay: Math.min(idx * 0.06, 0.24) }}
                className="group glass-card hover:border-[#B58218]/45 dark:hover:border-[#E5C158]/40 rounded-2xl overflow-hidden transition-colors flex flex-col"
              >
                <div className="aspect-[16/10] bg-[#ECE6D8] dark:bg-[#131621] relative overflow-hidden">
                  {course.imageUrl && !imgFailed ? (
                    <img
                      src={course.imageUrl}
                      alt={isUr ? course.titleUr : course.titleEn}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedCourseImgs((prev) => ({ ...prev, [course.id]: true }))
                      }
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#EFE8D8] to-[#E2D8C3] dark:from-[#181C28] dark:to-[#0B0D14] p-6 text-center">
                      <BookOpen className="w-9 h-9 text-[#9A6B12] dark:text-[#E5C158] mb-2" />
                      <span className="font-display text-lg text-[#181613] dark:text-[#F6F4EE]">
                        {isUr ? course.titleUr : course.titleEn}
                      </span>
                    </div>
                  )}
                  <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#0C0E15]/90 via-[#0C0E15]/55 to-transparent" />
                  <div className="absolute inset-x-5 bottom-3 flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono-num font-semibold text-[#F5DA81]">
                      {course.code}
                    </span>
                    <span
                      className={`font-semibold ${
                        course.admissionOpen ? 'text-emerald-300' : 'text-amber-300'
                      }`}
                    >
                      {course.admissionOpen ? t('admissionsOpen') : t('admissionsClosed')}
                    </span>
                  </div>
                </div>

                <div className="p-6 flex-1 flex flex-col justify-between space-y-5">
                  <div className="space-y-2.5">
                    <h3 className="font-display text-2xl sm:text-[26px] font-semibold text-[#181613] dark:text-[#F6F4EE] group-hover:text-[#8A5A08] dark:group-hover:text-[#F5DA81] transition-colors">
                      {isUr ? course.titleUr : course.titleEn}
                    </h3>

                    <p className="text-sm text-[#4A453D] dark:text-[#CBC6BA] leading-relaxed">
                      {isUr ? course.descriptionUr : course.descriptionEn}
                    </p>
                  </div>

                  <div className="space-y-4 pt-4 border-t border-black/[0.08] dark:border-white/[0.08]">
                    <div className="grid grid-cols-2 gap-3.5 text-xs">
                      <div>
                        <span className="text-[#6E685E] dark:text-[#8E897E] block">{t('duration')}</span>
                        <span className="text-[#181613] dark:text-[#F6F4EE] font-medium">
                          {isUr ? course.durationUr : course.durationEn}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#6E685E] dark:text-[#8E897E] block">{t('fee')}</span>
                        <span className="text-[#8A5A08] dark:text-[#F5DA81] font-mono-num font-semibold">
                          {t('pkr')} {Number(course.feeAmount).toLocaleString()}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#6E685E] dark:text-[#8E897E] block">{t('eligibility')}</span>
                        <span className="text-[#181613] dark:text-[#F6F4EE]">
                          {isUr ? course.eligibilityUr : course.eligibilityEn}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#6E685E] dark:text-[#8E897E] block">
                          {t('availableClasses')}
                        </span>
                        <span className="text-[#181613] dark:text-[#F6F4EE] font-mono-num">
                          {courseClasses.length} {isUr ? 'بیچز' : 'Batches'}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!course.admissionOpen}
                      onClick={() => handleApplyCourse(course.id)}
                      className="w-full py-2.5 px-4 rounded-xl btn-gold text-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed min-h-[44px]"
                    >
                      {course.admissionOpen ? t('applyForCourse') : t('admissionsClosed')}
                    </button>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </section>

      {/* Announcements & Success Stories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20 border-b border-black/[0.07] dark:border-white/[0.08]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Latest News & Announcements */}
          <div className="lg:col-span-5 space-y-6">
            <h2 className="font-display text-3xl font-semibold text-[#181613] dark:text-[#F6F4EE]">
              {t('noticesHeading')}
            </h2>
            <div className="space-y-4">
              {activeAnnouncements.length === 0 ? (
                <p className="text-sm text-[#5C564D] dark:text-[#A8A399]">
                  {isUr
                    ? 'فی الحال کوئی نیا اعلان موجود نہیں ہے۔'
                    : 'No active announcements at this time.'}
                </p>
              ) : (
                activeAnnouncements.map((ann) => (
                  <div
                    key={ann.id}
                    className="glass-card rounded-xl p-5 space-y-2 hover:border-[#B58218]/35 dark:hover:border-[#E5C158]/30 transition-colors"
                  >
                    <div className="flex items-center gap-2 text-xs text-[#5C564D] dark:text-[#A8A399]">
                      <Calendar className="w-3.5 h-3.5 text-[#9A6B12] dark:text-[#E5C158]" />
                      <span>{ann.authorName || 'Administration'}</span>
                      {ann.important && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#8A5A08] dark:text-[#F5DA81] font-semibold">
                            {isUr ? 'اہم اطلاع' : 'Important Notice'}
                          </span>
                        </>
                      )}
                    </div>
                    <h3 className="text-base font-semibold text-[#181613] dark:text-[#F6F4EE]">
                      {isUr ? ann.titleUr : ann.titleEn}
                    </h3>
                    <p className="text-sm text-[#4A453D] dark:text-[#CBC6BA] leading-relaxed">
                      {isUr ? ann.bodyUr : ann.bodyEn}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Student Success Stories */}
          <div className="lg:col-span-7 space-y-6">
            <h2 className="font-display text-3xl font-semibold text-[#181613] dark:text-[#F6F4EE]">
              {t('storiesHeading')}
            </h2>
            <div className="grid grid-cols-1 gap-4">
              {stories.map((story) => (
                <blockquote
                  key={story.id}
                  className="glass-card rounded-xl p-6 space-y-3 hover:border-[#B58218]/35 dark:hover:border-[#E5C158]/30 transition-colors"
                >
                  <p className="text-sm sm:text-base text-[#2F2B25] dark:text-[#EBE7DD] leading-relaxed">
                    “{isUr ? story.quoteUr : story.quoteEn}”
                  </p>
                  <footer className="pt-3 border-t border-black/[0.06] dark:border-white/[0.06] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <span className="font-semibold text-[#181613] dark:text-[#F6F4EE]">
                        {story.studentName}
                      </span>
                      <span className="text-[#5C564D] dark:text-[#A8A399]">
                        {' '}
                        · {isUr ? story.courseTitleUr : story.courseTitleEn} · {story.batchYear}
                      </span>
                    </div>
                    <span className="text-[#8A5A08] dark:text-[#F5DA81] font-medium">
                      {isUr ? story.outcomeUr : story.outcomeEn}
                    </span>
                  </footer>
                </blockquote>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Contact Summary Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="glass-card-gold rounded-2xl p-8 sm:p-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8 relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -end-20 -top-20 w-72 h-72 rounded-full bg-[#D4AF37]/15 dark:bg-[#E5C158]/10 blur-3xl"
          />
          <div className="relative z-10 space-y-3 max-w-2xl">
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#181613] dark:text-[#F6F4EE]">
              {t('contactHeading')}
            </h2>
            <div className="space-y-2 text-sm text-[#4A453D] dark:text-[#CBC6BA]">
              <p className="flex items-center gap-2.5">
                <MapPin className="w-4 h-4 text-[#9A6B12] dark:text-[#E5C158] shrink-0" />
                <span>{isUr ? siteSettings.addressUr : siteSettings.addressEn}</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#9A6B12] dark:text-[#E5C158] shrink-0" />
                <span className="font-mono-num text-[#181613] dark:text-[#F6F4EE]">
                  {siteSettings.phone}
                </span>
              </p>
              <p className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#9A6B12] dark:text-[#E5C158] shrink-0" />
                <span>{siteSettings.email}</span>
              </p>
            </div>
          </div>

          <div className="relative z-10 flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setPage('contact')}
              className="px-5 py-3 rounded-xl border border-[#B58218]/40 dark:border-[#E5C158]/40 bg-white dark:bg-[#0D1017]/80 text-[#181613] dark:text-[#F6F4EE] text-sm font-semibold hover:bg-[#D4AF37]/15 transition-colors min-h-[46px]"
            >
              {t('navContact')}
            </button>
            <button
              type="button"
              onClick={() => setPage('admissions')}
              className="px-6 py-3 rounded-xl btn-gold text-sm font-semibold min-h-[46px]"
            >
              {t('applyOnline')}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
