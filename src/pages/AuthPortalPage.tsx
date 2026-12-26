import React, { useState } from 'react';
import { Eye, EyeOff, Lock, Moon, ShieldCheck, Sun, UserCheck } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { AccountStatus, UserRole } from '../types/institute';

export const AuthPortalPage: React.FC = () => {
  const {
    lang,
    toggleLang,
    theme,
    toggleTheme,
    t,
    bootstrapDone,
    bootstrapLoading,
    firebaseUser,
    userProfile,
    setPage,
    siteSettings,
    signInGoogle,
    signInEmail,
    registerEmail,
    sendPasswordReset,
    claimFirstSuperAdmin,
  } = useApp();

  const isUr = lang === 'ur';
  const [mode, setMode] = useState<'login' | 'signup' | 'setup'>('login');

  // Login & Sign-Up form state (with remembered email & device persistence)
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState(() => {
    try {
      return localStorage.getItem('ms_lasani_saved_email') || '';
    } catch {
      return '';
    }
  });
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showSetupPassword, setShowSetupPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authNotice, setAuthNotice] = useState('');

  // First Super Admin Setup state (only visible before first-run lock is claimed)
  const [setupFullName, setSetupFullName] = useState('');
  const [setupEmail, setSetupEmail] = useState('');
  const [setupPassword, setSetupPassword] = useState('');
  const [setupConfirmPassword, setSetupConfirmPassword] = useState('');
  const [setupCode, setSetupCode] = useState('');
  const [setupBusy, setSetupBusy] = useState(false);
  const [setupError, setSetupError] = useState('');

  if (userProfile) {
    const isPending =
      userProfile.role === UserRole.PENDING || userProfile.status === AccountStatus.PENDING;

    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <div className="glass-card-gold rounded-2xl p-8 text-center space-y-5">
          <UserCheck className="w-10 h-10 text-[#9A6B12] dark:text-[#E5C158] mx-auto" />
          <h1 className="font-display text-3xl font-semibold text-[#181613] dark:text-[#F6F4EE]">
            {isPending
              ? isUr
                ? 'اکاؤنٹ منظوری کا منتظر ہے'
                : 'Account Pending Approval'
              : isUr
                ? 'آپ لاگ ان ہیں'
                : 'Signed In Successfully'}
          </h1>
          <p className="text-sm text-[#4A453D] dark:text-[#CBC6BA]">
            {userProfile.fullName} ({userProfile.email})
          </p>
          <button
            type="button"
            onClick={() => setPage('dashboard')}
            className="px-6 py-3 rounded-xl btn-gold text-sm font-semibold"
          >
            {isPending
              ? isUr
                ? 'اسٹیٹس اسکرین دیکھیں'
                : 'View Account Status'
              : isUr
                ? 'ڈیش بورڈ کھولیں'
                : 'Continue to Dashboard'}
          </button>
        </div>
      </div>
    );
  }

  const formatAuthError = (err: unknown): string => {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('operation-not-allowed') || msg.includes('configuration-not-found')) {
      return isUr
        ? 'اس وقت فائر بیس میں ای میل/پاس ورڈ لاگ ان فعال نہیں ہے۔ فوری لاگ ان کے لیے نیچے "Continue with Google" استعمال کریں، یا فائر بیس کنسول سے ای میل/پاس ورڈ فعال کریں۔'
        : 'Email/Password sign-in is disabled in Firebase Console. Use "Continue with Google" below for instant access, or enable Email/Password under Firebase Console → Authentication → Sign-in method.';
    }
    if (msg.includes('invalid-credential') || msg.includes('wrong-password') || msg.includes('user-not-found')) {
      return isUr
        ? 'ای میل یا پاس ورڈ غلط ہے، یا اس گوگل اکاؤنٹ پر ابھی پاس ورڈ سیٹ نہیں ہے۔ نیچے Google سے لاگ ان کر کے ڈیش بورڈ میں "Set Email Password" سے پاس ورڈ سیٹ کریں، یا "Forgot / Set Password" استعمال کریں۔'
        : 'Incorrect email/password, or no password is linked to this Google account yet. Sign in with Google below and click "Set Email Password" in your Dashboard, or use "Forgot / Set Password?".';
    }
    if (msg.includes('email-already-in-use')) {
      return isUr
        ? 'یہ ای میل پہلے سے رجسٹرڈ ہے (یا گوگل سے منسلک ہے)۔ براہ کرم Sign In ٹیب میں Google سے لاگ ان کر کے پاس ورڈ سیٹ کریں۔'
        : 'This email is already registered (or linked to Google Sign-In). Switch to Sign In, click "Continue with Google", and set a password in your Dashboard.';
    }
    return msg;
  };

  const handlePasswordReset = async () => {
    setAuthError('');
    setAuthNotice('');
    if (!email.trim()) {
      setAuthError(
        isUr
          ? 'پاس ورڈ سیٹ یا ری سیٹ لنک بھیجنے کے لیے پہلے ای میل درج کریں۔'
          : 'Enter your email address first to send a password setup/reset link.'
      );
      return;
    }
    setAuthBusy(true);
    try {
      await sendPasswordReset(email);
      setAuthNotice(
        isUr
          ? `${email.trim()} پر پاس ورڈ سیٹ/ری سیٹ لنک بھیج دیا گیا ہے۔ اپنا ان باکس یا اسپام فولڈر چیک کریں۔`
          : `Password setup/reset email sent to ${email.trim()}. Check your inbox (and spam folder), or sign in with Google below.`
      );
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGoogleContinue = async () => {
    setAuthError('');
    setAuthBusy(true);
    try {
      await signInGoogle(false, rememberMe);
      setPage('dashboard');
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      await signInEmail(email.trim(), password, rememberMe);
      setPage('dashboard');
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleEmailSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (fullName.trim().length < 2) {
      setAuthError(isUr ? 'براہ کرم پورا نام درج کریں۔' : 'Please enter your full name.');
      return;
    }
    if (password.length < 6) {
      setAuthError(
        isUr ? 'پاس ورڈ کم از کم 6 حروف کا ہونا چاہیے۔' : 'Password must be at least 6 characters.'
      );
      return;
    }
    if (password !== confirmPassword) {
      setAuthError(
        isUr ? 'پاس ورڈ اور تصدیقی پاس ورڈ مماثل نہیں ہیں۔' : 'Passwords do not match.'
      );
      return;
    }

    setAuthBusy(true);
    try {
      await registerEmail(fullName.trim(), email.trim(), password, rememberMe);
      setPage('dashboard');
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleClaimSuperAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSetupError('');

    if (!setupFullName.trim() || !setupEmail.trim() || !setupCode.trim()) {
      setSetupError('Please complete all required setup fields.');
      return;
    }
    if (setupPassword.length < 8) {
      setSetupError('Password must be at least 8 characters.');
      return;
    }
    if (setupPassword !== setupConfirmPassword) {
      setSetupError('Password and Confirm Password do not match.');
      return;
    }

    setSetupBusy(true);
    try {
      await claimFirstSuperAdmin({
        fullName: setupFullName.trim(),
        email: setupEmail.trim(),
        setupCode: setupCode.trim(),
      });
    } catch (err) {
      setSetupError(err instanceof Error ? err.message : 'Unable to complete initial setup.');
    } finally {
      setSetupBusy(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-8">
      <div className="text-center space-y-2.5">
        <div className="flex items-center justify-center gap-2 pb-1">
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md border border-[#B58218]/30 dark:border-[#E5C158]/30 bg-white dark:bg-[#0D1017] text-[11px] font-semibold text-[#8A5A08] dark:text-[#F5DA81] hover:bg-[#D4AF37]/10 transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span>{theme === 'dark' ? t('lightMode') : t('darkMode')}</span>
          </button>
          <button
            type="button"
            onClick={toggleLang}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md border border-[#B58218]/30 dark:border-[#E5C158]/30 bg-white dark:bg-[#0D1017] text-[11px] font-semibold text-[#8A5A08] dark:text-[#F5DA81] hover:bg-[#D4AF37]/10 transition-colors"
          >
            <span>{t('langToggle')}</span>
          </button>
        </div>

        <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#181613] dark:text-[#F6F4EE]">
          <span className="text-gold-gradient">
            {mode === 'signup'
              ? isUr
                ? 'نیا اکاؤنٹ بنائیں'
                : 'Create Account'
              : mode === 'setup'
                ? t('firstSetup')
                : isUr
                  ? 'اکاؤنٹ لاگ ان'
                  : 'Account Sign In'}
          </span>
        </h1>
        <p className="text-sm text-[#5C564D] dark:text-[#A8A399]">
          {isUr ? siteSettings.instituteNameUr : siteSettings.instituteNameEn}
        </p>
      </div>

      {/* Clean Login / Sign Up Switcher — Zero Role Selectors or Role Labels */}
      <div className="flex justify-center">
        <div className="inline-flex p-1.5 rounded-xl glass-card gap-1">
          <button
            type="button"
            onClick={() => {
              setAuthError('');
              setMode('login');
            }}
            className={`px-6 py-2 rounded-lg text-xs font-semibold transition-all ${
              mode === 'login'
                ? 'btn-gold'
                : 'text-[#4A453D] dark:text-[#CBC6BA] hover:text-[#181613] dark:hover:text-[#F6F4EE]'
            }`}
          >
            {isUr ? 'لاگ ان' : 'Sign In'}
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthError('');
              setMode('signup');
            }}
            className={`px-6 py-2 rounded-lg text-xs font-semibold transition-all ${
              mode === 'signup'
                ? 'btn-gold'
                : 'text-[#4A453D] dark:text-[#CBC6BA] hover:text-[#181613] dark:hover:text-[#F6F4EE]'
            }`}
          >
            {isUr ? 'نیا اکاؤنٹ' : 'Sign Up'}
          </button>
        </div>
      </div>

      {mode === 'setup' && !bootstrapDone ? (
        <div className="glass-card-gold rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-6 h-6 text-[#9A6B12] dark:text-[#E5C158] shrink-0 mt-0.5" />
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#181613] dark:text-[#F5F3ED]">
                {t('firstSetup')}
              </h2>
              <p className="text-xs text-[#5C564D] dark:text-[#A39E93] mt-1">
                One-time installation lock. Once completed, this page automatically disables itself.
              </p>
            </div>
          </div>

          {setupError && (
            <div className="p-3.5 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-700 dark:text-red-300">
              {setupError}
            </div>
          )}

          <form onSubmit={handleClaimSuperAdmin} className="space-y-4">
            <label className="block space-y-1.5 text-sm">
              <span className="text-[#3F3B34] dark:text-[#C8C3B8] font-medium">Full Name *</span>
              <input
                type="text"
                required
                value={setupFullName}
                onChange={(e) => setSetupFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg input-modern"
              />
            </label>

            <label className="block space-y-1.5 text-sm">
              <span className="text-[#3F3B34] dark:text-[#C8C3B8] font-medium">Email Address *</span>
              <input
                type="email"
                required
                value={setupEmail}
                onChange={(e) => setSetupEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg input-modern"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5 text-sm">
                <span className="text-[#3F3B34] dark:text-[#C8C3B8] font-medium">Password *</span>
                <div className="relative">
                  <input
                    type={showSetupPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={setupPassword}
                    onChange={(e) => setSetupPassword(e.target.value)}
                    className="w-full ps-3.5 pe-10 py-2.5 rounded-lg input-modern"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSetupPassword((p) => !p)}
                    aria-label={showSetupPassword ? 'Hide password' : 'Show password'}
                    className="absolute inset-y-0 end-0 flex items-center px-3 text-[#6E685E] dark:text-[#A39E93] hover:text-[#8A5A08] dark:hover:text-[#D4AF37]"
                  >
                    {showSetupPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </label>

              <label className="block space-y-1.5 text-sm">
                <span className="text-[#3F3B34] dark:text-[#C8C3B8] font-medium">Confirm Password *</span>
                <div className="relative">
                  <input
                    type={showSetupPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={setupConfirmPassword}
                    onChange={(e) => setSetupConfirmPassword(e.target.value)}
                    className="w-full ps-3.5 pe-10 py-2.5 rounded-lg input-modern"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSetupPassword((p) => !p)}
                    aria-label={showSetupPassword ? 'Hide password' : 'Show password'}
                    className="absolute inset-y-0 end-0 flex items-center px-3 text-[#6E685E] dark:text-[#A39E93] hover:text-[#8A5A08] dark:hover:text-[#D4AF37]"
                  >
                    {showSetupPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </label>
            </div>

            <label className="block space-y-1.5 text-sm">
              <span className="text-[#3F3B34] dark:text-[#C8C3B8] font-medium">Setup Code *</span>
              <input
                type="password"
                required
                value={setupCode}
                onChange={(e) => setSetupCode(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg input-modern"
              />
            </label>

            <p className="text-xs text-[#5C564D] dark:text-[#A39E93]">
              {firebaseUser
                ? `Authenticated as ${firebaseUser.email}. Submitting will bind installation ownership to this account.`
                : 'Submitting verifies the setup code and authenticates your Google identity.'}
            </p>

            <button
              type="submit"
              disabled={setupBusy}
              className="w-full py-3 rounded-xl btn-gold text-sm font-semibold disabled:opacity-50"
            >
              {setupBusy ? t('loading') : 'Complete Initial Setup'}
            </button>
          </form>
        </div>
      ) : (
        <div className="glass-card-gold rounded-2xl p-6 sm:p-8 space-y-6">
          {authError && (
            <div className="p-3.5 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-700 dark:text-red-300">
              {authError}
            </div>
          )}

          {authNotice && (
            <div className="p-3.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-sm text-emerald-700 dark:text-emerald-300">
              {authNotice}
            </div>
          )}

          {mode === 'signup' ? (
            <form onSubmit={handleEmailSignUp} autoComplete="on" className="space-y-4">
              <label className="block space-y-1.5 text-sm">
                <span className="text-[#3F3B34] dark:text-[#C8C3B8] font-medium">{isUr ? 'پورا نام' : 'Full Name'} *</span>
                <input
                  id="signup-fullname"
                  name="name"
                  type="text"
                  autoComplete="name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={isUr ? 'اپنا پورا نام درج کریں' : 'Enter your full name'}
                  className="w-full px-3.5 py-2.5 rounded-lg input-modern"
                />
              </label>

              <label className="block space-y-1.5 text-sm">
                <span className="text-[#3F3B34] dark:text-[#C8C3B8] font-medium">{isUr ? 'ای میل ایڈریس' : 'Email Address'} *</span>
                <input
                  id="signup-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full px-3.5 py-2.5 rounded-lg input-modern"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5 text-sm">
                  <span className="text-[#3F3B34] dark:text-[#C8C3B8] font-medium">{isUr ? 'پاس ورڈ' : 'Password'} *</span>
                  <div className="relative">
                    <input
                      id="signup-password"
                      name="new-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full ps-3.5 pe-10 py-2.5 rounded-lg input-modern"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((p) => !p)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute inset-y-0 end-0 flex items-center px-3 text-[#6E685E] dark:text-[#A39E93] hover:text-[#8A5A08] dark:hover:text-[#E5C158]"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </label>

                <label className="block space-y-1.5 text-sm">
                  <span className="text-[#3F3B34] dark:text-[#C8C3B8] font-medium">
                    {isUr ? 'پاس ورڈ کی تصدیق' : 'Confirm Password'} *
                  </span>
                  <div className="relative">
                    <input
                      id="signup-confirm-password"
                      name="confirm-password"
                      type={showConfirmPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full ps-3.5 pe-10 py-2.5 rounded-lg input-modern"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((p) => !p)}
                      aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                      className="absolute inset-y-0 end-0 flex items-center px-3 text-[#6E685E] dark:text-[#A39E93] hover:text-[#8A5A08] dark:hover:text-[#E5C158]"
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </label>
              </div>

              <label className="flex items-center gap-2.5 text-xs text-[#4A453D] dark:text-[#C8C3B8] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 accent-[#D4AF37] rounded"
                />
                <span>
                  {isUr
                    ? 'اس ڈیوائس پر اکاؤنٹ محفوظ رکھیں'
                    : 'Remember account on this device'}
                </span>
              </label>

              <button
                type="submit"
                disabled={authBusy}
                className="w-full py-3 px-5 rounded-xl btn-gold text-sm font-semibold disabled:opacity-50 min-h-[46px]"
              >
                {authBusy ? t('loading') : isUr ? 'اکاؤنٹ بنائیں' : 'Create Account'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleEmailSignIn} autoComplete="on" className="space-y-4">
              <label className="block space-y-1.5 text-sm">
                <span className="text-[#3F3B34] dark:text-[#C8C3B8] font-medium">{isUr ? 'ای میل ایڈریس' : 'Email Address'} *</span>
                <input
                  id="login-email"
                  name="username"
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full px-3.5 py-2.5 rounded-lg input-modern"
                />
              </label>

              <label className="block space-y-1.5 text-sm">
                <span className="text-[#3F3B34] dark:text-[#C8C3B8] font-medium">{isUr ? 'پاس ورڈ' : 'Password'} *</span>
                <div className="relative">
                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full ps-3.5 pe-10 py-2.5 rounded-lg input-modern"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute inset-y-0 end-0 flex items-center px-3 text-[#6E685E] dark:text-[#A39E93] hover:text-[#8A5A08] dark:hover:text-[#E5C158]"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </label>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-2.5 text-xs text-[#4A453D] dark:text-[#C8C3B8] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 accent-[#D4AF37] rounded"
                  />
                  <span>
                    {isUr
                      ? 'اس ڈیوائس پر اکاؤنٹ محفوظ رکھیں'
                      : 'Remember account on this device'}
                  </span>
                </label>

                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => void handlePasswordReset()}
                  className="text-xs font-medium text-[#8A5A08] dark:text-[#E5C158] hover:underline disabled:opacity-50"
                >
                  {isUr ? 'پاس ورڈ بھول گئے / سیٹ کریں؟' : 'Forgot / Set Password?'}
                </button>
              </div>

              <button
                type="submit"
                disabled={authBusy}
                className="w-full py-3 px-5 rounded-xl btn-gold text-sm font-semibold disabled:opacity-50 min-h-[46px]"
              >
                {authBusy ? t('loading') : isUr ? 'لاگ ان کریں' : 'Sign In'}
              </button>
            </form>
          )}

          <div className="relative py-2">
            <div className="border-t border-black/10 dark:border-white/10" />
            <span className="absolute left-1/2 -translate-x-1/2 -top-0.5 bg-[#FAF6ED] dark:bg-[#0F1119] px-3 text-xs text-[#6E685E] dark:text-[#8E897E]">
              {isUr ? 'یا' : 'Or'}
            </span>
          </div>

          <button
            type="button"
            disabled={authBusy}
            onClick={handleGoogleContinue}
            className="w-full py-3 px-5 rounded-xl border border-black/15 dark:border-white/15 bg-white dark:bg-[#08090E] text-[#181613] dark:text-[#F6F4EE] text-sm font-semibold hover:border-[#B58218]/60 dark:hover:border-[#E5C158]/50 hover:bg-[#FAF8F3] dark:hover:bg-[#11141E] disabled:opacity-50 transition-colors flex items-center justify-center gap-2 min-h-[46px]"
          >
            <Lock className="w-4 h-4 text-[#9A6B12] dark:text-[#E5C158]" />
            <span>
              {authBusy
                ? t('loading')
                : mode === 'signup'
                  ? isUr
                    ? 'گوگل کے ساتھ سائن اپ کریں'
                    : 'Sign Up with Google'
                  : isUr
                    ? 'گوگل کے ساتھ سائن ان کریں'
                    : 'Continue with Google'}
            </span>
          </button>

          {!bootstrapLoading && !bootstrapDone && (
            <div className="pt-2 text-center border-t border-black/10 dark:border-white/10">
              <button
                type="button"
                onClick={() => setMode('setup')}
                className="text-xs text-[#5C564D] dark:text-[#A39E93] hover:text-[#8A5A08] dark:hover:text-[#E5C158] underline"
              >
                {t('firstSetup')}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
