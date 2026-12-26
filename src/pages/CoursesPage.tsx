import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, BookOpen, Clock, Moon, Sun, Users } from 'lucide-react';
import { useApp } from '../contexts/AppContext';

export const CoursesPage: React.FC = () => {
  const { lang, theme, toggleTheme, t, courses, classes, setPreselectedCourseId, setPage } = useApp();
  const isUr = lang === 'ur';
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [failedImgs, setFailedImgs] = useState<Record<string, boolean>>({});

  const categories = useMemo(() => {
    const unique = Array.from(new Set(courses.map((c) => c.category).filter(Boolean)));
    return ['all', ...unique];
  }, [courses]);

  const filteredCourses = useMemo(
    () =>
      selectedCategory === 'all'
        ? courses
        : courses.filter((c) => c.category === selectedCategory),
    [courses, selectedCategory]
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-14 space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-black/[0.08] dark:border-white/[0.08]">
        <div className="space-y-2 max-w-2xl">
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#8A5A08] dark:text-[#F5DA81]">
              {isUr ? 'مکمل کورس کیٹلاگ' : 'Academic & Vocational Programs'}
            </p>
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#B58218]/30 dark:border-[#E5C158]/30 bg-white dark:bg-[#0D1017] text-[11px] font-semibold text-[#8A5A08] dark:text-[#F5DA81] hover:bg-[#D4AF37]/10 transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-3 h-3" /> : <Moon className="w-3 h-3" />}
              <span>{theme === 'dark' ? t('lightMode') : t('darkMode')}</span>
            </button>
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#181613] dark:text-[#F6F4EE]">
            <span className="text-gold-gradient">{t('coursesHeading')}</span>
          </h1>
          <p className="text-sm sm:text-base text-[#5C564D] dark:text-[#A8A399]">{t('coursesSub')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl glass-card">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                selectedCategory === cat
                  ? 'btn-gold'
                  : 'text-[#4A453D] dark:text-[#CBC6BA] hover:text-[#181613] dark:hover:text-[#F6F4EE] hover:bg-black/[0.04] dark:hover:bg-white/[0.04]'
              }`}
            >
              {cat === 'all' ? t('allCategories') : cat}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-8">
        {filteredCourses.map((course, idx) => {
          const courseClasses = classes.filter((cl) => cl.courseId === course.id);
          return (
            <motion.div
              key={course.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: Math.min(idx * 0.05, 0.2) }}
              className="group glass-card hover:border-[#B58218]/40 dark:hover:border-[#E5C158]/35 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 transition-colors"
            >
              <div className="lg:col-span-5 bg-[#ECE6D8] dark:bg-[#131621] min-h-[260px] relative overflow-hidden">
                {course.imageUrl && !failedImgs[course.id] ? (
                  <img
                    src={course.imageUrl}
                    alt={isUr ? course.titleUr : course.titleEn}
                    referrerPolicy="no-referrer"
                    onError={() => setFailedImgs((p) => ({ ...p, [course.id]: true }))}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-6">
                    <BookOpen className="w-10 h-10 text-[#9A6B12] dark:text-[#E5C158] mb-2" />
                    <span className="font-display text-xl text-[#181613] dark:text-[#F6F4EE]">
                      {isUr ? course.titleUr : course.titleEn}
                    </span>
                  </div>
                )}
              </div>

              <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between space-y-6">
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5C564D] dark:text-[#A8A399]">
                    <span>
                      <strong className="font-mono-num text-[#8A5A08] dark:text-[#F5DA81]">
                        {course.code}
                      </strong>{' '}
                      · {course.category}
                    </span>
                    <span
                      className={`font-semibold ${
                        course.admissionOpen
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : 'text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      {course.admissionOpen ? t('admissionsOpen') : t('admissionsClosed')}
                    </span>
                  </div>

                  <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#181613] dark:text-[#F6F4EE] group-hover:text-[#8A5A08] dark:group-hover:text-[#F5DA81] transition-colors">
                    {isUr ? course.titleUr : course.titleEn}
                  </h2>

                  <p className="text-sm sm:text-base text-[#4A453D] dark:text-[#CBC6BA] leading-relaxed">
                    {isUr ? course.descriptionUr : course.descriptionEn}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-black/[0.08] dark:border-white/[0.08] text-sm">
                    <div>
                      <span className="text-xs text-[#6E685E] dark:text-[#8E897E] block">
                        {t('duration')}
                      </span>
                      <span className="text-[#181613] dark:text-[#F6F4EE] font-medium">
                        {isUr ? course.durationUr : course.durationEn}
                      </span>
                    </div>
                    <div>
                      <span className="text-xs text-[#6E685E] dark:text-[#8E897E] block">
                        {t('eligibility')}
                      </span>
                      <span className="text-[#181613] dark:text-[#F6F4EE]">
                        {isUr ? course.eligibilityUr : course.eligibilityEn}
                      </span>
                    </div>
                    <div>
                      <span className="text-xs text-[#6E685E] dark:text-[#8E897E] block">
                        {t('fee')}
                      </span>
                      <span className="text-[#8A5A08] dark:text-[#F5DA81] font-mono-num font-semibold">
                        {t('pkr')} {Number(course.feeAmount).toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {/* Available Classes */}
                  <div className="pt-4 border-t border-black/[0.08] dark:border-white/[0.08] space-y-2.5">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8A5A08] dark:text-[#F5DA81]">
                      {t('availableClasses')}
                    </h3>
                    {courseClasses.length === 0 ? (
                      <p className="text-xs text-[#5C564D] dark:text-[#A8A399]">
                        {isUr ? 'نیا بیچ جلد شروع ہوگا۔' : 'Upcoming batch schedule announced soon.'}
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {courseClasses.map((cl) => (
                          <div
                            key={cl.id}
                            className="bg-[#FAF8F3] dark:bg-[#08090E] border border-black/[0.08] dark:border-white/[0.08] hover:border-[#B58218]/40 dark:hover:border-[#E5C158]/30 rounded-xl p-3.5 space-y-1.5 text-xs transition-colors"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-[#181613] dark:text-[#F6F4EE]">
                                {isUr ? cl.nameUr : cl.nameEn}
                              </span>
                              <span className="font-mono-num text-[#8A5A08] dark:text-[#F5DA81]">
                                {cl.batchCode}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 text-[#5C564D] dark:text-[#A8A399]">
                              <Clock className="w-3.5 h-3.5 text-[#9A6B12] dark:text-[#E5C158]" />
                              <span>{isUr ? cl.scheduleUr : cl.scheduleEn}</span>
                            </div>
                            <div className="flex items-center gap-1.5 text-[#5C564D] dark:text-[#A8A399]">
                              <Users className="w-3.5 h-3.5 text-[#9A6B12] dark:text-[#E5C158]" />
                              <span>{cl.teacherName || 'Faculty Assigned'}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <button
                    type="button"
                    disabled={!course.admissionOpen}
                    onClick={() => {
                      setPreselectedCourseId(course.id);
                      setPage('admissions');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl btn-gold text-sm font-semibold disabled:opacity-40 min-h-[44px]"
                  >
                    <span>{course.admissionOpen ? t('applyForCourse') : t('admissionsClosed')}</span>
                    {course.admissionOpen && (
                      <ArrowRight className={`w-4 h-4 ${isUr ? 'rotate-180' : ''}`} />
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};
