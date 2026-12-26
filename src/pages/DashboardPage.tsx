import React, { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { CheckCircle2, Clock, Eye, EyeOff, KeyRound, LogOut, Moon, RefreshCw, ShieldAlert, Sun } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { db } from '../lib/firebase';
import { AccountStatus, UserProfile, UserRole } from '../types/institute';
import { AdminDashboard } from '../components/dashboards/AdminDashboard';
import { StudentDashboard } from '../components/dashboards/StudentDashboard';
import { SuperAdminDashboard } from '../components/dashboards/SuperAdminDashboard';
import { TeacherDashboard } from '../components/dashboards/TeacherDashboard';

export const DashboardPage: React.FC = () => {
  const {
    lang,
    toggleLang,
    theme,
    toggleTheme,
    t,
    userProfile,
    authReady,
    setPage,
    siteSettings,
    hasPasswordProvider,
    linkAccountPassword,
    logout,
    refreshAuthProfile,
  } = useApp();
  const isUr = lang === 'ur';
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [showLinkPassword, setShowLinkPassword] = useState(false);
  const [newPass, setNewPass] = useState('');
  const [confirmNewPass, setConfirmNewPass] = useState('');
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmNewPass, setShowConfirmNewPass] = useState(false);
  const [linkBusy, setLinkBusy] = useState(false);
  const [linkMsg, setLinkMsg] = useState('');
  const [linkErr, setLinkErr] = useState('');

  const pendingUid = userProfile?.uid || '';
  const isCurrentlyPending = Boolean(
    userProfile &&
      (userProfile.role === UserRole.PENDING || userProfile.status === AccountStatus.PENDING)
  );

  useEffect(() => {
    if (!pendingUid || !isCurrentlyPending) return;
    const unsub = onSnapshot(
      doc(db, 'users', pendingUid),
      (snap) => {
        if (!snap.exists()) return;
        const data = snap.data() as Partial<UserProfile>;
        if (
          (data.role && data.role !== UserRole.PENDING) ||
          (data.status && data.status !== AccountStatus.PENDING)
        ) {
          void refreshAuthProfile();
        }
      },
      () => {
        // Ignore transient listener errors; manual Refresh Approval Status remains available
      }
    );
    return unsub;
  }, [pendingUid, isCurrentlyPending, refreshAuthProfile]);

  if (!authReady) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 text-sm text-[#5C564D] dark:text-[#A39E93]">
        {t('loading')}
      </div>
    );
  }

  const handleLinkPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLinkErr('');
    setLinkMsg('');
    if (newPass.length < 6) {
      setLinkErr(
        isUr ? 'پاس ورڈ کم از کم 6 حروف کا ہونا چاہیے۔' : 'Password must be at least 6 characters.'
      );
      return;
    }
    if (newPass !== confirmNewPass) {
      setLinkErr(isUr ? 'پاس ورڈ مماثل نہیں ہیں۔' : 'Passwords do not match.');
      return;
    }
    setLinkBusy(true);
    try {
      await linkAccountPassword(newPass);
      setNewPass('');
      setConfirmNewPass('');
      setShowLinkPassword(false);
      setLinkMsg(
        isUr
          ? 'پاس ورڈ سیٹ ہو گیا! اب آپ ای میل اور پاس ورڈ یا گوگل دونوں سے لاگ ان کر سکتے ہیں۔'
          : 'Password linked! You can now sign in with Email & Password as well as Google.'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('provider-already-linked')) {
        setLinkMsg(
          isUr
            ? 'آپ کے اکاؤنٹ پر پاس ورڈ پہلے سے موجود ہے۔'
            : 'Email/Password login is already linked to this account.'
        );
        setShowLinkPassword(false);
      } else {
        setLinkErr(msg);
      }
    } finally {
      setLinkBusy(false);
    }
  };

  if (!userProfile) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-5">
        <div className="glass-card-gold rounded-2xl p-8 space-y-4">
          <h1 className="font-display text-3xl font-semibold text-[#181613] dark:text-[#F6F4EE]">
            {isUr ? 'لاگ ان درکار ہے' : 'Authentication Required'}
          </h1>
          <p className="text-sm text-[#5C564D] dark:text-[#A8A399]">
            {isUr
              ? 'اپنے اکاؤنٹ تک رسائی کے لیے براہ کرم لاگ ان کریں۔'
              : 'Please sign in to access your account.'}
          </p>
          <button
            type="button"
            onClick={() => setPage('portal')}
            className="px-6 py-2.5 rounded-xl btn-gold text-sm font-semibold"
          >
            {t('portalBtn')}
          </button>
        </div>
      </div>
    );
  }

  // Rule 2 & 4: Keep unassigned/pending users on the Pending Approval waiting screen
  if (userProfile.role === UserRole.PENDING || userProfile.status === AccountStatus.PENDING) {
    const handleCheckStatus = async () => {
      setCheckingStatus(true);
      try {
        await refreshAuthProfile();
      } finally {
        setCheckingStatus(false);
      }
    };

    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <div className="glass-card-gold rounded-2xl p-8 space-y-5 text-center">
          <Clock className="w-11 h-11 text-[#9A6B12] dark:text-[#E5C158] mx-auto" />
          <div className="space-y-2">
            <h1 className="font-display text-3xl font-semibold text-[#181613] dark:text-[#F6F4EE]">
              {isUr ? 'اکاؤنٹ منظوری کا منتظر ہے' : 'Account Pending Approval'}
            </h1>
            <p className="text-sm text-[#4A453D] dark:text-[#CBC6BA] leading-relaxed">
              {isUr
                ? 'آپ کا اکاؤنٹ کامیابی سے بن گیا ہے۔ انسٹی ٹیوٹ کا سپر ایڈمن جلد ہی آپ کا جائزہ لے کر آپ کا رول تفویض کرے گا۔ منظوری کے بعد آپ خودکار طور پر اپنے ڈیش بورڈ تک رسائی حاصل کر سکیں گے۔'
                : 'Your account has been registered and is waiting for review by the Super Admin. Once a role is assigned to your account, you will be directed to your dashboard upon login or refresh.'}
            </p>
          </div>

          <div className="bg-[#FAF8F3] dark:bg-[#08090E] border border-black/10 dark:border-white/10 rounded-xl p-4 text-xs sm:text-sm space-y-1.5 text-start">
            <div className="flex justify-between gap-4">
              <span className="text-[#6E685E] dark:text-[#8E897E]">{isUr ? 'نام' : 'Name'}</span>
              <span className="text-[#181613] dark:text-[#F6F4EE] font-medium">
                {userProfile.fullName}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#6E685E] dark:text-[#8E897E]">{isUr ? 'ای میل' : 'Email'}</span>
              <span className="text-[#181613] dark:text-[#F6F4EE]">{userProfile.email}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#6E685E] dark:text-[#8E897E]">{isUr ? 'اسٹیٹس' : 'Status'}</span>
              <span className="text-amber-700 dark:text-amber-300 font-semibold">
                {isUr ? 'منظوری کا منتظر (Pending)' : 'Pending Super Admin Assignment'}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              disabled={checkingStatus}
              onClick={() => void handleCheckStatus()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl btn-gold text-xs font-semibold disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${checkingStatus ? 'animate-spin' : ''}`} />
              <span>{isUr ? 'اسٹیٹس دوبارہ چیک کریں' : 'Refresh Approval Status'}</span>
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#B58218]/35 dark:border-[#D4AF37]/30 bg-white dark:bg-[#0D1017] text-xs font-semibold text-[#8A5A08] dark:text-[#F5DA81] hover:bg-[#D4AF37]/10"
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{theme === 'dark' ? t('lightMode') : t('darkMode')}</span>
            </button>
            <button
              type="button"
              onClick={toggleLang}
              className="px-4 py-2.5 rounded-lg border border-[#B58218]/35 dark:border-[#D4AF37]/30 text-xs font-semibold text-[#8A5A08] dark:text-[#F5DA81] hover:bg-[#D4AF37]/10"
            >
              {t('langToggle')}
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-black/15 dark:border-white/20 text-xs font-semibold text-[#181613] dark:text-[#F5F3ED] hover:border-red-500/50 hover:text-red-700 dark:hover:text-red-300"
            >
              <LogOut className="w-4 h-4" />
              <span>{t('logout')}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (
    userProfile.status === AccountStatus.INACTIVE ||
    userProfile.status === AccountStatus.REJECTED
  ) {
    const isRejected = userProfile.status === AccountStatus.REJECTED;
    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <div className="glass-card rounded-2xl border-red-500/35 p-8 space-y-4 text-center">
          <ShieldAlert className="w-10 h-10 text-red-600 dark:text-red-400 mx-auto" />
          <h1 className="font-display text-2xl font-semibold text-[#181613] dark:text-[#F5F3ED]">
            {isRejected
              ? isUr
                ? 'اکاؤنٹ مسترد کر دیا گیا'
                : 'Access Request Declined'
              : isUr
                ? 'اکاؤنٹ غیر فعال ہے'
                : 'Account Deactivated'}
          </h1>
          <p className="text-sm text-[#4A453D] dark:text-[#C8C3B8]">
            {isRejected
              ? `Access for (${userProfile.email}) was declined by the Super Admin. Please contact the institute administration if this is an error.`
              : `Your account (${userProfile.email}) is currently inactive. Please contact the Super Admin at ${siteSettings.instituteNameEn}.`}
          </p>
          <button
            type="button"
            onClick={() => void logout()}
            className="px-5 py-2 rounded-lg border border-black/20 dark:border-white/20 text-xs font-semibold text-[#181613] dark:text-[#F5F3ED]"
          >
            {t('logout')}
          </button>
        </div>
      </div>
    );
  }

  const roleLabels: Record<UserRole, { en: string; ur: string }> = {
    [UserRole.PENDING]: { en: 'Pending Approval', ur: 'منظوری کا منتظر' },
    [UserRole.SUPER_ADMIN]: { en: 'Super Admin Control Center', ur: 'سپر ایڈمن کنٹرول سینٹر' },
    [UserRole.ADMIN]: { en: 'Administration Dashboard', ur: 'ایڈمن ڈیش بورڈ' },
    [UserRole.TEACHER]: { en: 'Faculty & Teacher Dashboard', ur: 'استاد ڈیش بورڈ' },
    [UserRole.STUDENT]: { en: 'Student Academic Portal', ur: 'طالب علم پورٹل' },
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Header Bar */}
      <div className="glass-card-gold rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4 no-print">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#8A5A08] dark:text-[#F5DA81] block">
            {isUr ? roleLabels[userProfile.role].ur : roleLabels[userProfile.role].en}
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#181613] dark:text-[#F6F4EE] mt-1">
            {userProfile.fullName}
          </h1>
          <p className="text-xs text-[#5C564D] dark:text-[#A8A399] mt-0.5">{userProfile.email}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!hasPasswordProvider && (
            <button
              type="button"
              onClick={() => setShowLinkPassword((prev) => !prev)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#B58218]/40 dark:border-[#D4AF37]/40 bg-white dark:bg-[#12100A] text-xs font-semibold text-[#8A5A08] dark:text-[#E5C158] hover:bg-[#D4AF37]/15"
            >
              <KeyRound className="w-4 h-4" />
              <span>{isUr ? 'ای میل پاس ورڈ سیٹ کریں' : 'Set Email Password'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#B58218]/35 dark:border-[#D4AF37]/30 bg-white dark:bg-[#0D1017] text-xs font-semibold text-[#8A5A08] dark:text-[#F5DA81] hover:bg-[#D4AF37]/10"
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span>{theme === 'dark' ? t('lightMode') : t('darkMode')}</span>
          </button>
          <button
            type="button"
            onClick={toggleLang}
            className="px-4 py-2 rounded-lg border border-[#B58218]/35 dark:border-[#D4AF37]/30 text-xs font-semibold text-[#8A5A08] dark:text-[#F5DA81] hover:bg-[#D4AF37]/10"
          >
            {t('langToggle')}
          </button>
          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-black/15 dark:border-white/15 text-xs font-semibold text-[#181613] dark:text-[#F5F3ED] hover:border-red-500/50 hover:text-red-700 dark:hover:text-red-300"
          >
            <LogOut className="w-4 h-4" />
            <span>{t('logout')}</span>
          </button>
        </div>
      </div>

      {linkMsg && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-sm text-emerald-700 dark:text-emerald-300 flex items-center gap-2.5 no-print">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{linkMsg}</span>
        </div>
      )}

      {showLinkPassword && !hasPasswordProvider && (
        <form
          onSubmit={handleLinkPassword}
          autoComplete="on"
          className="glass-card-gold rounded-2xl p-6 space-y-4 no-print"
        >
          <div className="space-y-1">
            <h2 className="font-display text-xl font-semibold text-[#181613] dark:text-[#F5F3ED]">
              {isUr
                ? `${userProfile.email} کے لیے پاس ورڈ سیٹ کریں`
                : `Set Email & Password Login for ${userProfile.email}`}
            </h2>
            <p className="text-xs text-[#5C564D] dark:text-[#A39E93]">
              {isUr
                ? 'پاس ورڈ سیٹ کرنے کے بعد آپ گوگل اور ای میل/پاس ورڈ دونوں طریقوں سے لاگ ان کر سکیں گے۔'
                : 'Your account was created via Google Sign-In. Set a password below so you can also sign in directly with your email and password.'}
            </p>
          </div>

          {linkErr && (
            <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-700 dark:text-red-300">
              {linkErr}
            </div>
          )}

          <input type="hidden" name="username" value={userProfile.email} autoComplete="username" />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
            <label className="block space-y-1.5">
              <span className="text-[#3F3B34] dark:text-[#C8C3B8] font-medium">
                {isUr ? 'نیا پاس ورڈ' : 'New Password'} *
              </span>
              <div className="relative">
                <input
                  type={showNewPass ? 'text' : 'password'}
                  name="new-password"
                  autoComplete="new-password"
                  required
                  minLength={6}
                  value={newPass}
                  onChange={(e) => setNewPass(e.target.value)}
                  className="w-full ps-3.5 pe-10 py-2.5 rounded-lg input-modern"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPass((p) => !p)}
                  aria-label={showNewPass ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 end-0 flex items-center px-3 text-[#6E685E] dark:text-[#A39E93] hover:text-[#8A5A08] dark:hover:text-[#D4AF37]"
                >
                  {showNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </label>
            <label className="block space-y-1.5">
              <span className="text-[#3F3B34] dark:text-[#C8C3B8] font-medium">
                {isUr ? 'پاس ورڈ کی تصدیق' : 'Confirm Password'} *
              </span>
              <div className="relative">
                <input
                  type={showConfirmNewPass ? 'text' : 'password'}
                  name="confirm-password"
                  autoComplete="new-password"
                  required
                  minLength={6}
                  value={confirmNewPass}
                  onChange={(e) => setConfirmNewPass(e.target.value)}
                  className="w-full ps-3.5 pe-10 py-2.5 rounded-lg input-modern"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmNewPass((p) => !p)}
                  aria-label={showConfirmNewPass ? 'Hide confirm password' : 'Show confirm password'}
                  className="absolute inset-y-0 end-0 flex items-center px-3 text-[#6E685E] dark:text-[#A39E93] hover:text-[#8A5A08] dark:hover:text-[#D4AF37]"
                >
                  {showConfirmNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={linkBusy}
              className="px-5 py-2.5 rounded-xl btn-gold text-xs font-semibold disabled:opacity-50"
            >
              {linkBusy ? t('loading') : isUr ? 'پاس ورڈ محفوظ کریں' : 'Save Login Password'}
            </button>
            <button
              type="button"
              onClick={() => setShowLinkPassword(false)}
              className="px-4 py-2.5 rounded-lg border border-black/15 dark:border-white/15 text-xs text-[#4A453D] dark:text-[#C8C3B8]"
            >
              {isUr ? 'منسوخ کریں' : 'Cancel'}
            </button>
          </div>
        </form>
      )}

      {userProfile.role === UserRole.SUPER_ADMIN && <SuperAdminDashboard />}
      {userProfile.role === UserRole.ADMIN && <AdminDashboard />}
      {userProfile.role === UserRole.TEACHER && <TeacherDashboard />}
      {userProfile.role === UserRole.STUDENT && <StudentDashboard />}
    </div>
  );
};
