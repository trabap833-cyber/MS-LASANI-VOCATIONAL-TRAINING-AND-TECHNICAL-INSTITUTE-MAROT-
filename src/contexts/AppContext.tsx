import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  EmailAuthProvider,
  User,
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  linkWithCredential,
  reauthenticateWithPopup,
  sendPasswordResetEmail,
  updateProfile,
  signOut,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  recordAuditLog,
  setAuthRememberMe,
} from '../lib/firebase';
import {
  DEFAULT_ANNOUNCEMENTS,
  DEFAULT_COURSES,
  DEFAULT_CLASSES,
  DEFAULT_SITE_SETTINGS,
  DEFAULT_SUCCESS_STORIES,
} from '../data/defaults';
import { TRANSLATIONS } from '../i18n/translations';
import {
  AccountStatus,
  Announcement,
  Course,
  InstituteClass,
  Language,
  SiteSettings,
  SuccessStory,
  UserProfile,
  UserRole,
} from '../types/institute';

export type AppPage = 'home' | 'courses' | 'admissions' | 'contact' | 'portal' | 'dashboard';
export type ThemeMode = 'dark' | 'light';

interface AppContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  t: (key: string) => string;
  page: AppPage;
  setPage: (p: AppPage) => void;
  preselectedCourseId: string;
  setPreselectedCourseId: (id: string) => void;

  authReady: boolean;
  firebaseUser: User | null;
  userProfile: UserProfile | null;
  bootstrapDone: boolean;
  bootstrapLoading: boolean;

  siteSettings: SiteSettings;
  courses: Course[];
  classes: InstituteClass[];
  announcements: Announcement[];
  stories: SuccessStory[];
  dataLoading: boolean;

  signInGoogle: (skipAutoProfile?: boolean, rememberMe?: boolean) => Promise<User>;
  signInEmail: (email: string, pass: string, rememberMe?: boolean) => Promise<User>;
  registerEmail: (fullName: string, email: string, pass: string, rememberMe?: boolean) => Promise<User>;
  hasPasswordProvider: boolean;
  linkAccountPassword: (newPassword: string) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshPublicData: () => Promise<void>;
  refreshAuthProfile: () => Promise<void>;
  claimFirstSuperAdmin: (params: {
    fullName: string;
    email: string;
    setupCode: string;
    password?: string;
  }) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem('ms_lassani_lang');
      return saved === 'ur' ? 'ur' : 'en';
    } catch {
      return 'en';
    }
  });

  const [theme, setThemeState] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem('ms_lasani_theme');
      return saved === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  const [page, setPage] = useState<AppPage>('home');
  const [preselectedCourseId, setPreselectedCourseId] = useState<string>('');

  const skipAuthListenerRef = useRef(false);
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [hasPasswordProvider, setHasPasswordProvider] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [bootstrapDone, setBootstrapDone] = useState<boolean>(true);
  const [bootstrapLoading, setBootstrapLoading] = useState<boolean>(true);

  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [courses, setCourses] = useState<Course[]>(DEFAULT_COURSES);
  const [classes, setClasses] = useState<InstituteClass[]>(DEFAULT_CLASSES);
  const [announcements, setAnnouncements] = useState<Announcement[]>(DEFAULT_ANNOUNCEMENTS);
  const [stories, setStories] = useState<SuccessStory[]>(DEFAULT_SUCCESS_STORIES);
  const [dataLoading, setDataLoading] = useState<boolean>(true);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    try {
      localStorage.setItem('ms_lassani_lang', next);
    } catch {
      // ignore storage failure
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === 'en' ? 'ur' : 'en');
  }, [lang, setLang]);

  const setTheme = useCallback((next: ThemeMode) => {
    setThemeState(next);
    try {
      localStorage.setItem('ms_lasani_theme', next);
    } catch {
      // ignore storage failure
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  }, [theme, setTheme]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr';
  }, [lang]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
    }
  }, [theme]);

  useEffect(() => {
    const color = siteSettings.accentColor || '#D4AF37';
    document.documentElement.style.setProperty('--institute-accent', color);
  }, [siteSettings.accentColor]);

  const t = useCallback(
    (key: string) => TRANSLATIONS[lang][key] || TRANSLATIONS.en[key] || key,
    [lang]
  );

  const checkBootstrap = useCallback(async () => {
    setBootstrapLoading(true);
    try {
      const snap = await getDoc(doc(db, 'config', 'bootstrap'));
      setBootstrapDone(snap.exists());
    } catch (err) {
      console.warn('Bootstrap check note:', err);
      setBootstrapDone(false);
    } finally {
      setBootstrapLoading(false);
    }
  }, []);

  const refreshPublicData = useCallback(async () => {
    setDataLoading(true);
    try {
      const [settingsSnap, coursesSnap, classesSnap, annSnap, storiesSnap] = await Promise.all([
        getDoc(doc(db, 'config', 'siteSettings')).catch(() => null),
        getDocs(query(collection(db, 'courses'), limit(50))).catch(() => null),
        getDocs(query(collection(db, 'classes'), limit(100))).catch(() => null),
        getDocs(
          query(
            collection(db, 'announcements'),
            where('active', '==', true),
            where('audience', '==', 'all'),
            limit(30)
          )
        ).catch(() => null),
        getDocs(query(collection(db, 'successStories'), limit(30))).catch(() => null),
      ]);

      if (settingsSnap && settingsSnap.exists()) {
        const loaded = settingsSnap.data() as Partial<SiteSettings>;
        const upgraded: SiteSettings = { ...DEFAULT_SITE_SETTINGS, ...loaded };
        if (
          !loaded.instituteNameEn ||
          loaded.instituteNameEn === 'MS Lassani Vocational Training Technical & General Institute, Marot'
        ) {
          upgraded.instituteNameEn = DEFAULT_SITE_SETTINGS.instituteNameEn;
        }
        if (
          !loaded.instituteNameUr ||
          loaded.instituteNameUr === 'ایم ایس لسانی ووکیشنل ٹریننگ ٹیکنیکل اینڈ جنرل انسٹی ٹیوٹ، مروٹ'
        ) {
          upgraded.instituteNameUr = DEFAULT_SITE_SETTINGS.instituteNameUr;
        }
        if (!loaded.phone || loaded.phone.includes('+92 300 0000000')) {
          upgraded.phone = DEFAULT_SITE_SETTINGS.phone;
        }
        if (!loaded.whatsapp || loaded.whatsapp === '+92 300 0000000') {
          upgraded.whatsapp = DEFAULT_SITE_SETTINGS.whatsapp;
        }
        if (
          !loaded.addressEn ||
          loaded.addressEn.startsWith('Main Bazaar Road, Near Tehsil Chowk')
        ) {
          upgraded.addressEn = DEFAULT_SITE_SETTINGS.addressEn;
        }
        if (
          !loaded.addressUr ||
          loaded.addressUr.startsWith('مین بازار روڈ، نزد تحصیل چوک')
        ) {
          upgraded.addressUr = DEFAULT_SITE_SETTINGS.addressUr;
        }
        if (loaded.taglineEn?.includes('Trades in Marot')) {
          upgraded.taglineEn = DEFAULT_SITE_SETTINGS.taglineEn;
          upgraded.taglineUr = DEFAULT_SITE_SETTINGS.taglineUr;
        }
        if (loaded.welcomeBodyEn?.includes('MS Lassani Vocational Training')) {
          upgraded.welcomeBodyEn = DEFAULT_SITE_SETTINGS.welcomeBodyEn;
          upgraded.welcomeBodyUr = DEFAULT_SITE_SETTINGS.welcomeBodyUr;
        }
        if (loaded.aboutEn?.includes('MS Lassani Institute')) {
          upgraded.aboutEn = DEFAULT_SITE_SETTINGS.aboutEn;
          upgraded.aboutUr = DEFAULT_SITE_SETTINGS.aboutUr;
        }
        setSiteSettings(upgraded);
      }
      if (coursesSnap && !coursesSnap.empty) {
        setCourses(coursesSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Course, 'id'>) })));
      }
      if (classesSnap && !classesSnap.empty) {
        setClasses(
          classesSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<InstituteClass, 'id'>) }))
        );
      }
      if (annSnap && !annSnap.empty) {
        setAnnouncements(
          annSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Announcement, 'id'>) }))
        );
      }
      if (storiesSnap && !storiesSnap.empty) {
        setStories(
          storiesSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SuccessStory, 'id'>) }))
        );
      }
    } finally {
      setDataLoading(false);
    }
  }, []);

  const syncOrFetchProfile = useCallback(
    async (user: User, skipCreateIfUnbootstrapped = false): Promise<UserProfile | null> => {
      const userRef = doc(db, 'users', user.uid);
      const emailLower = (user.email || '').toLowerCase();
      const isDesignatedSuperAdmin = emailLower === 'trabap833@gmail.com';
      const fullPermissions = {
        canApproveAdmissions: true,
        canManageStudents: true,
        canManageAttendance: true,
        canPublishAnnouncements: true,
        canViewReports: true,
      };

      const bootSnap = await getDoc(doc(db, 'config', 'bootstrap')).catch(() => null);
      const isBootstrapped = Boolean(bootSnap && bootSnap.exists());
      if (isBootstrapped) setBootstrapDone(true);

      try {
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          const prof = snap.data() as UserProfile;
          if (
            isDesignatedSuperAdmin &&
            user.emailVerified &&
            (prof.role !== UserRole.SUPER_ADMIN || prof.status !== AccountStatus.ACTIVE)
          ) {
            const batch = writeBatch(db);
            batch.update(userRef, {
              role: UserRole.SUPER_ADMIN,
              status: AccountStatus.ACTIVE,
              permissions: fullPermissions,
              updatedAt: serverTimestamp(),
            });
            if (!isBootstrapped) {
              batch.set(doc(db, 'config', 'bootstrap'), {
                initialized: true,
                superAdminUid: user.uid,
                createdAt: serverTimestamp(),
              });
            }
            await batch.commit();
            if (!isBootstrapped) setBootstrapDone(true);
            const promoted: UserProfile = {
              ...prof,
              role: UserRole.SUPER_ADMIN,
              status: AccountStatus.ACTIVE,
              permissions: fullPermissions,
            };
            setUserProfile(promoted);
            return promoted;
          }
          setUserProfile(prof);
          return prof;
        }
      } catch (err) {
        console.warn('Profile read note:', err);
      }

      if (!user.email) {
        setUserProfile(null);
        return null;
      }

      // Check if an unused role invite exists for this verified email
      let matchedInviteId: string | undefined;
      let inviteData:
        | {
            role: UserRole;
            fullName?: string;
            permissions?: UserProfile['permissions'];
            specialization?: string;
            phone?: string;
            linkedStudentId?: string;
          }
        | undefined;

      if (user.emailVerified) {
        try {
          const invSnap = await getDocs(
            query(
              collection(db, 'roleInvites'),
              where('email', '==', emailLower),
              where('used', '==', false),
              limit(1)
            )
          );
          if (!invSnap.empty) {
            const invDoc = invSnap.docs[0];
            matchedInviteId = invDoc.id;
            inviteData = invDoc.data() as typeof inviteData;
          }
        } catch (err) {
          console.warn('Invite lookup note:', err);
        }
      }

      if (!isBootstrapped && skipCreateIfUnbootstrapped && !matchedInviteId && !isDesignatedSuperAdmin) {
        setUserProfile(null);
        return null;
      }

      const assignedRole =
        isDesignatedSuperAdmin && user.emailVerified
          ? UserRole.SUPER_ADMIN
          : inviteData?.role || UserRole.PENDING;

      const assignedStatus =
        assignedRole === UserRole.PENDING ? AccountStatus.PENDING : AccountStatus.ACTIVE;

      const newProfile: Record<string, unknown> = {
        uid: user.uid,
        fullName:
          inviteData?.fullName ||
          user.displayName ||
          (isDesignatedSuperAdmin ? 'Institute Super Admin' : emailLower.split('@')[0]),
        email: emailLower,
        role: assignedRole,
        status: assignedStatus,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (inviteData?.phone) newProfile.phone = inviteData.phone;
      if (inviteData?.specialization) newProfile.specialization = inviteData.specialization;
      if (assignedRole === UserRole.SUPER_ADMIN) {
        newProfile.permissions = fullPermissions;
      } else if (inviteData?.permissions) {
        newProfile.permissions = inviteData.permissions;
      }
      if (matchedInviteId) newProfile.inviteId = matchedInviteId;

      try {
        const batch = writeBatch(db);
        batch.set(userRef, newProfile);
        if (isDesignatedSuperAdmin && user.emailVerified && !isBootstrapped) {
          batch.set(doc(db, 'config', 'bootstrap'), {
            initialized: true,
            superAdminUid: user.uid,
            createdAt: serverTimestamp(),
          });
        }
        if (matchedInviteId) {
          batch.update(doc(db, 'roleInvites', matchedInviteId), {
            used: true,
            usedByUid: user.uid,
          });
        }
        await batch.commit();
        if (isDesignatedSuperAdmin && user.emailVerified && !isBootstrapped) {
          setBootstrapDone(true);
        }

        // Also link any student record matching email
        if (inviteData?.linkedStudentId) {
          await updateDoc(doc(db, 'students', inviteData.linkedStudentId), {
            uid: user.uid,
            updatedAt: serverTimestamp(),
          }).catch(() => {});
        }

        const createdSnap = await getDoc(userRef);
        const prof = createdSnap.exists()
          ? (createdSnap.data() as UserProfile)
          : (newProfile as unknown as UserProfile);
        setUserProfile(prof);
        return prof;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
      }
    },
    []
  );

  useEffect(() => {
    void checkBootstrap();
    void refreshPublicData();
  }, [checkBootstrap, refreshPublicData]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setHasPasswordProvider(
        Boolean(user?.providerData?.some((provider) => provider.providerId === 'password'))
      );
      if (skipAuthListenerRef.current) {
        setAuthReady(true);
        return;
      }
      if (user) {
        try {
          await syncOrFetchProfile(user, false);
        } catch (err) {
          console.error(err);
        }
      } else {
        setUserProfile(null);
      }
      setAuthReady(true);
    });
    return unsub;
  }, [syncOrFetchProfile]);

  const signInGoogle = useCallback(
    async (skipAutoProfile = false, rememberMe = true) => {
      await setAuthRememberMe(rememberMe);
      const cred = await signInWithPopup(auth, googleProvider);
      try {
        if (rememberMe && cred.user.email) {
          localStorage.setItem('ms_lasani_saved_email', cred.user.email);
        }
      } catch {
        // ignore storage failure
      }
      if (!skipAutoProfile) {
        await syncOrFetchProfile(cred.user, false);
      }
      return cred.user;
    },
    [syncOrFetchProfile]
  );

  const signInEmail = useCallback(
    async (email: string, pass: string, rememberMe = true) => {
      await setAuthRememberMe(rememberMe);
      const cred = await signInWithEmailAndPassword(auth, email, pass);
      try {
        if (rememberMe) {
          localStorage.setItem('ms_lasani_saved_email', email.trim());
        } else {
          localStorage.removeItem('ms_lasani_saved_email');
        }
      } catch {
        // ignore storage failure
      }
      await syncOrFetchProfile(cred.user, false);
      return cred.user;
    },
    [syncOrFetchProfile]
  );

  const registerEmail = useCallback(
    async (fullName: string, email: string, pass: string, rememberMe = true) => {
      skipAuthListenerRef.current = true;
      try {
        await setAuthRememberMe(rememberMe);
        const cred = await createUserWithEmailAndPassword(auth, email, pass);
        const cleanName = fullName.trim();
        await updateProfile(cred.user, { displayName: cleanName }).catch(() => {});

        const emailLower = (cred.user.email || email).toLowerCase();
        try {
          if (rememberMe) {
            localStorage.setItem('ms_lasani_saved_email', emailLower);
          } else {
            localStorage.removeItem('ms_lasani_saved_email');
          }
        } catch {
          // ignore storage failure
        }

        const userRef = doc(db, 'users', cred.user.uid);
        const payload = {
          uid: cred.user.uid,
          fullName: cleanName,
          email: emailLower,
          role: UserRole.PENDING,
          status: AccountStatus.PENDING,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };

        const batch = writeBatch(db);
        batch.set(userRef, payload);
        await batch.commit();

        const createdSnap = await getDoc(userRef);
        const prof = createdSnap.exists()
          ? (createdSnap.data() as UserProfile)
          : ({
              uid: cred.user.uid,
              fullName: cleanName,
              email: emailLower,
              role: UserRole.PENDING,
              status: AccountStatus.PENDING,
            } as UserProfile);
        setUserProfile(prof);
        setHasPasswordProvider(true);
        return cred.user;
      } finally {
        skipAuthListenerRef.current = false;
      }
    },
    []
  );

  const linkAccountPassword = useCallback(async (newPassword: string) => {
    const current = auth.currentUser;
    if (!current || !current.email) {
      throw new Error('Please sign in first to set a password.');
    }
    const cred = EmailAuthProvider.credential(current.email, newPassword);
    try {
      await linkWithCredential(current, cred);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('requires-recent-login')) {
        await reauthenticateWithPopup(current, googleProvider);
        await linkWithCredential(current, cred);
      } else {
        throw err;
      }
    }
    await current.reload().catch(() => {});
    setHasPasswordProvider(true);
  }, []);

  const sendPasswordReset = useCallback(async (targetEmail: string) => {
    const clean = targetEmail.trim();
    if (!clean) {
      throw new Error('Please enter your email address first.');
    }
    await sendPasswordResetEmail(auth, clean);
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
    setHasPasswordProvider(false);
    setUserProfile(null);
    setPage('home');
  }, []);

  const refreshAuthProfile = useCallback(async () => {
    if (auth.currentUser) {
      await syncOrFetchProfile(auth.currentUser, false);
    }
  }, [syncOrFetchProfile]);

  const claimFirstSuperAdmin = useCallback(
    async (params: { fullName: string; email: string; setupCode: string }) => {
      const res = await fetch('/api/setup/verify-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ setupCode: params.setupCode }),
      });
      const json = (await res.json()) as { valid?: boolean; message?: string };
      if (!res.ok || !json.valid) {
        throw new Error(json.message || 'Invalid setup code.');
      }

      let currentUser = auth.currentUser;
      if (!currentUser) {
        const cred = await signInWithPopup(auth, googleProvider);
        currentUser = cred.user;
      }

      const bootCheck = await getDoc(doc(db, 'config', 'bootstrap'));
      if (bootCheck.exists()) {
        setBootstrapDone(true);
        throw new Error('First Super Admin setup is already completed and permanently locked.');
      }

      const emailToSave = (currentUser.email || params.email).toLowerCase();
      const batch = writeBatch(db);
      batch.set(doc(db, 'config', 'bootstrap'), {
        initialized: true,
        superAdminUid: currentUser.uid,
        createdAt: serverTimestamp(),
      });
      batch.set(doc(db, 'users', currentUser.uid), {
        uid: currentUser.uid,
        fullName: params.fullName.trim(),
        email: emailToSave,
        role: UserRole.SUPER_ADMIN,
        status: AccountStatus.ACTIVE,
        permissions: {
          canApproveAdmissions: true,
          canManageStudents: true,
          canManageAttendance: true,
          canPublishAnnouncements: true,
          canViewReports: true,
        },
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      try {
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'config/bootstrap');
      }

      await recordAuditLog({
        actorUid: currentUser.uid,
        actorEmail: emailToSave,
        actorRole: UserRole.SUPER_ADMIN,
        action: 'FIRST_SUPER_ADMIN_CLAIMED',
        targetType: 'config',
        targetId: 'bootstrap',
        details: `Initial Super Admin claimed by ${params.fullName.trim()}`,
      });

      setBootstrapDone(true);
      await syncOrFetchProfile(currentUser, false);
      setPage('dashboard');
    },
    [syncOrFetchProfile]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      lang,
      setLang,
      toggleLang,
      theme,
      setTheme,
      toggleTheme,
      t,
      page,
      setPage,
      preselectedCourseId,
      setPreselectedCourseId,
      authReady,
      firebaseUser,
      userProfile,
      bootstrapDone,
      bootstrapLoading,
      siteSettings,
      courses,
      classes,
      announcements,
      stories,
      dataLoading,
      signInGoogle,
      signInEmail,
      registerEmail,
      hasPasswordProvider,
      linkAccountPassword,
      sendPasswordReset,
      logout,
      refreshPublicData,
      refreshAuthProfile,
      claimFirstSuperAdmin,
    }),
    [
      lang,
      setLang,
      toggleLang,
      theme,
      setTheme,
      toggleTheme,
      t,
      page,
      preselectedCourseId,
      authReady,
      firebaseUser,
      userProfile,
      bootstrapDone,
      bootstrapLoading,
      siteSettings,
      courses,
      classes,
      announcements,
      stories,
      dataLoading,
      signInGoogle,
      signInEmail,
      registerEmail,
      hasPasswordProvider,
      linkAccountPassword,
      sendPasswordReset,
      logout,
      refreshPublicData,
      refreshAuthProfile,
      claimFirstSuperAdmin,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
