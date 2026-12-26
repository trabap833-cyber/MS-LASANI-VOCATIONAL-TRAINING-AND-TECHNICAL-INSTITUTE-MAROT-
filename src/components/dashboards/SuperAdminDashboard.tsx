import React, { useCallback, useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Database,
  Globe,
  History,
  Layers,
  RefreshCw,
  Shield,
  Trash2,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import {
  DEFAULT_ANNOUNCEMENTS,
  DEFAULT_CLASSES,
  DEFAULT_COURSES,
  DEFAULT_SITE_SETTINGS,
  DEFAULT_SUCCESS_STORIES,
} from '../../data/defaults';
import {
  createSafeId,
  db,
  handleFirestoreError,
  OperationType,
  recordAuditLog,
} from '../../lib/firebase';
import {
  AccountStatus,
  AdminPermissions,
  AuditLog,
  Course,
  InstituteClass,
  RoleInvite,
  SiteSettings,
  SuccessStory,
  UserProfile,
  UserRole,
} from '../../types/institute';
import { AdminDashboard } from './AdminDashboard';

const HERO_PRESETS = [
  {
    label: 'Campus Courtyard',
    url: '/src/assets/images/hero_institute_campus_1796817882238.jpg',
  },
  {
    label: 'Computer Lab',
    url: '/src/assets/images/course_computer_lab_1796817882581.jpg',
  },
  {
    label: 'Beautician Studio',
    url: '/src/assets/images/course_beautician_studio_1796817883830.jpg',
  },
  {
    label: 'Stitching Workshop',
    url: '/src/assets/images/course_stitching_tailoring_1796817882985.jpg',
  },
  {
    label: 'Culinary Kitchen',
    url: '/src/assets/images/course_cooking_baking_1796817883797.jpg',
  },
];

const ACCENT_SWATCHES = ['#D4AF37', '#E5C158', '#C88A3B', '#10B981'];

const DEFAULT_ADMIN_PERMS: AdminPermissions = {
  canApproveAdmissions: true,
  canManageStudents: true,
  canManageAttendance: true,
  canPublishAnnouncements: true,
  canViewReports: true,
};

export const SuperAdminDashboard: React.FC = () => {
  const {
    lang,
    t,
    userProfile,
    siteSettings,
    courses,
    classes,
    stories,
    refreshPublicData,
  } = useApp();
  const isUr = lang === 'ur';

  const [tab, setTab] = useState<'website' | 'users' | 'courses' | 'operations' | 'stories' | 'audit'>(
    'website'
  );
  const [banner, setBanner] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [busy, setBusy] = useState(false);

  // Website & Theme form state synced from siteSettings
  const [settingsForm, setSettingsForm] = useState<SiteSettings>(siteSettings);
  useEffect(() => {
    setSettingsForm(siteSettings);
  }, [siteSettings]);

  // Users, Invites, Audit Logs
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [invitesList, setInvitesList] = useState<RoleInvite[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [pendingAssignRoles, setPendingAssignRoles] = useState<Record<string, UserRole>>({});
  const [refreshingUsers, setRefreshingUsers] = useState(false);

  // Invite form state
  const [invEmail, setInvEmail] = useState('');
  const [invName, setInvName] = useState('');
  const [invRole, setInvRole] = useState<UserRole>(UserRole.TEACHER);
  const [invPhone, setInvPhone] = useState('');
  const [invSpec, setInvSpec] = useState('');
  const [invPerms, setInvPerms] = useState<AdminPermissions>(DEFAULT_ADMIN_PERMS);

  // Course CRUD form state
  const [editingCourseId, setEditingCourseId] = useState<string>('');
  const [courseCode, setCourseCode] = useState('');
  const [courseCategory, setCourseCategory] = useState('Information Technology');
  const [courseTitleEn, setCourseTitleEn] = useState('');
  const [courseTitleUr, setCourseTitleUr] = useState('');
  const [courseDescEn, setCourseDescEn] = useState('');
  const [courseDescUr, setCourseDescUr] = useState('');
  const [courseDurEn, setCourseDurEn] = useState('6 Months');
  const [courseDurUr, setCourseDurUr] = useState('6 ماہ');
  const [courseEligEn, setCourseEligEn] = useState('Matriculation');
  const [courseEligUr, setCourseEligUr] = useState('میٹرک');
  const [courseFee, setCourseFee] = useState(3500);
  const [courseOpen, setCourseOpen] = useState(true);
  const [courseImage, setCourseImage] = useState(HERO_PRESETS[1].url);

  // Class CRUD form state
  const [clsCourseId, setClsCourseId] = useState(courses[0]?.id || 'course_computer');
  const [clsNameEn, setClsNameEn] = useState('');
  const [clsNameUr, setClsNameUr] = useState('');
  const [clsBatchCode, setClsBatchCode] = useState('');
  const [clsSchedEn, setClsSchedEn] = useState('Mon – Sat · 09:00 AM – 12:00 PM');
  const [clsSchedUr, setClsSchedUr] = useState('پیر تا ہفتہ · صبح 09:00 تا دوپہر 12:00');
  const [clsTeacherUid, setClsTeacherUid] = useState('');
  const [clsCapacity, setClsCapacity] = useState(30);
  const [clsStatus, setClsStatus] = useState<'active' | 'upcoming' | 'completed'>('active');

  // Success Story form state
  const [stStudentName, setStStudentName] = useState('');
  const [stCourseEn, setStCourseEn] = useState('');
  const [stCourseUr, setStCourseUr] = useState('');
  const [stBatchYear, setStBatchYear] = useState('Batch 2026');
  const [stOutcomeEn, setStOutcomeEn] = useState('');
  const [stOutcomeUr, setStOutcomeUr] = useState('');
  const [stQuoteEn, setStQuoteEn] = useState('');
  const [stQuoteUr, setStQuoteUr] = useState('');

  const loadGovernanceData = useCallback(async () => {
    try {
      const [uSnap, iSnap, aSnap] = await Promise.all([
        getDocs(query(collection(db, 'users'), limit(200))).catch(() => null),
        getDocs(query(collection(db, 'roleInvites'), limit(150))).catch(() => null),
        getDocs(query(collection(db, 'auditLogs'), limit(120))).catch(() => null),
      ]);
      if (uSnap) setUsersList(uSnap.docs.map((d) => d.data() as UserProfile));
      if (iSnap) setInvitesList(iSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<RoleInvite, 'id'>) })));
      if (aSnap) setAuditLogs(aSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AuditLog, 'id'>) })));
    } catch (err) {
      console.warn('Governance fetch note:', err);
    }
  }, []);

  useEffect(() => {
    void loadGovernanceData();
  }, [loadGovernanceData]);

  const teachersList = usersList.filter((u) => u.role === UserRole.TEACHER);
  const pendingUsers = usersList.filter(
    (u) => u.role === UserRole.PENDING || u.status === AccountStatus.PENDING
  );

  const handleRefreshUsers = async () => {
    setRefreshingUsers(true);
    try {
      await loadGovernanceData();
    } finally {
      setRefreshingUsers(false);
    }
  };

  const handleSeedDefaultCatalog = async () => {
    if (!userProfile) return;
    setBusy(true);
    setBanner('');
    setErrorMsg('');
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'config', 'siteSettings'), {
        ...DEFAULT_SITE_SETTINGS,
        updatedAt: serverTimestamp(),
      });
      DEFAULT_COURSES.forEach((c) => {
        const { id, ...rest } = c;
        batch.set(doc(db, 'courses', id), {
          ...rest,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      DEFAULT_CLASSES.forEach((cl) => {
        const { id, ...rest } = cl;
        batch.set(doc(db, 'classes', id), {
          ...rest,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      DEFAULT_ANNOUNCEMENTS.forEach((ann) => {
        const { id, ...rest } = ann;
        batch.set(doc(db, 'announcements', id), {
          ...rest,
          authorUid: userProfile.uid,
          authorName: userProfile.fullName,
          createdAt: serverTimestamp(),
        });
      });
      DEFAULT_SUCCESS_STORIES.forEach((st) => {
        const { id, ...rest } = st;
        batch.set(doc(db, 'successStories', id), {
          ...rest,
          createdAt: serverTimestamp(),
        });
      });
      await batch.commit();
      await recordAuditLog({
        actorUid: userProfile.uid,
        actorEmail: userProfile.email,
        actorRole: userProfile.role,
        action: 'SEED_DEFAULT_CATALOG',
        targetType: 'config',
        targetId: 'siteSettings',
        details: 'Initialized default settings, 4 courses, 4 batches, announcements, and stories',
      });
      await refreshPublicData();
      setBanner('Default institute settings, courses, classes, notices, and stories synced to Firestore.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'config/siteSettings');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSiteSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile) return;
    setBusy(true);
    setBanner('');
    setErrorMsg('');
    try {
      await setDoc(doc(db, 'config', 'siteSettings'), {
        ...settingsForm,
        mapLat: Number(settingsForm.mapLat) || 29.1806,
        mapLng: Number(settingsForm.mapLng) || 72.4264,
        updatedAt: serverTimestamp(),
      });
      await recordAuditLog({
        actorUid: userProfile.uid,
        actorEmail: userProfile.email,
        actorRole: userProfile.role,
        action: 'UPDATE_SITE_SETTINGS',
        targetType: 'config',
        targetId: 'siteSettings',
        details: 'Updated bilingual branding, theme accent, and contact info',
      });
      await refreshPublicData();
      setBanner(isUr ? 'ویب سائٹ کی ترتیبات محفوظ ہو گئیں۔' : 'Website branding, bilingual copy, and theme updated.');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, 'config/siteSettings');
      } catch (e2) {
        setErrorMsg(e2 instanceof Error ? e2.message : 'Unable to save site settings.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleCreateInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile || !invEmail.trim() || !invName.trim()) return;
    setBusy(true);
    setBanner('');
    const inviteId = createSafeId('inv');
    try {
      const payload: Record<string, unknown> = {
        email: invEmail.trim().toLowerCase(),
        fullName: invName.trim(),
        role: invRole,
        phone: invPhone.trim(),
        specialization: invSpec.trim(),
        used: false,
        createdByUid: userProfile.uid,
        createdAt: serverTimestamp(),
      };
      if (invRole === UserRole.ADMIN || invRole === UserRole.SUPER_ADMIN) {
        payload.permissions = invRole === UserRole.SUPER_ADMIN ? DEFAULT_ADMIN_PERMS : invPerms;
      }
      await setDoc(doc(db, 'roleInvites', inviteId), payload);
      await recordAuditLog({
        actorUid: userProfile.uid,
        actorEmail: userProfile.email,
        actorRole: userProfile.role,
        action: 'CREATE_ROLE_INVITE',
        targetType: 'roleInvites',
        targetId: inviteId,
        details: `Invited ${invEmail.trim().toLowerCase()} as ${invRole}`,
      });
      setInvEmail('');
      setInvName('');
      setInvPhone('');
      setInvSpec('');
      setBanner(`Pre-provisioned ${invRole.replace('_', ' ')} account invite created. Ask the user to sign in with that email.`);
      await loadGovernanceData();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `roleInvites/${inviteId}`);
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateUserRole = async (target: UserProfile, nextRole: UserRole) => {
    if (!userProfile) return;
    try {
      const nextPerms =
        nextRole === UserRole.SUPER_ADMIN
          ? DEFAULT_ADMIN_PERMS
          : nextRole === UserRole.ADMIN
            ? target.permissions || DEFAULT_ADMIN_PERMS
            : undefined;
      const updatePayload: Record<string, unknown> = {
        role: nextRole,
        updatedAt: serverTimestamp(),
      };
      if (nextRole === UserRole.PENDING) {
        updatePayload.status = AccountStatus.PENDING;
      } else if (target.status === AccountStatus.PENDING) {
        updatePayload.status = AccountStatus.ACTIVE;
      }
      if (nextPerms) updatePayload.permissions = nextPerms;

      await updateDoc(doc(db, 'users', target.uid), updatePayload);
      await recordAuditLog({
        actorUid: userProfile.uid,
        actorEmail: userProfile.email,
        actorRole: userProfile.role,
        action: 'UPDATE_USER_ROLE',
        targetType: 'users',
        targetId: target.uid,
        details: `Changed ${target.email} role from ${target.role} to ${nextRole}`,
      });
      setBanner(`Updated ${target.fullName}'s role to ${nextRole.replace('_', ' ')}.`);
      await loadGovernanceData();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${target.uid}`);
    }
  };

  const handleApproveUserRole = async (target: UserProfile, assignedRole: UserRole) => {
    if (!userProfile || assignedRole === UserRole.PENDING) return;
    setBusy(true);
    setBanner('');
    setErrorMsg('');
    try {
      const updatePayload: Record<string, unknown> = {
        role: assignedRole,
        status: AccountStatus.ACTIVE,
        updatedAt: serverTimestamp(),
      };
      if (assignedRole === UserRole.SUPER_ADMIN) {
        updatePayload.permissions = DEFAULT_ADMIN_PERMS;
      } else if (assignedRole === UserRole.ADMIN) {
        updatePayload.permissions = target.permissions || DEFAULT_ADMIN_PERMS;
      }

      await updateDoc(doc(db, 'users', target.uid), updatePayload);
      await recordAuditLog({
        actorUid: userProfile.uid,
        actorEmail: userProfile.email,
        actorRole: userProfile.role,
        action: 'APPROVE_USER_ROLE',
        targetType: 'users',
        targetId: target.uid,
        details: `Approved ${target.email} and assigned role ${assignedRole}`,
      });
      setBanner(
        isUr
          ? `${target.fullName} کو منظور کر کے ${assignedRole} رول تفویض کر دیا گیا۔`
          : `Approved ${target.fullName} and assigned role: ${assignedRole.replace('_', ' ')}.`
      );
      await loadGovernanceData();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${target.uid}`);
    } finally {
      setBusy(false);
    }
  };

  const handleRejectUser = async (target: UserProfile) => {
    if (!userProfile) return;
    setBusy(true);
    setBanner('');
    setErrorMsg('');
    try {
      await updateDoc(doc(db, 'users', target.uid), {
        status: AccountStatus.REJECTED,
        updatedAt: serverTimestamp(),
      });
      await recordAuditLog({
        actorUid: userProfile.uid,
        actorEmail: userProfile.email,
        actorRole: userProfile.role,
        action: 'REJECT_USER_ACCESS',
        targetType: 'users',
        targetId: target.uid,
        details: `Declined pending registration for ${target.email}`,
      });
      setBanner(
        isUr
          ? `${target.fullName} کی رسائی مسترد کر دی گئی۔`
          : `Declined access for ${target.fullName}.`
      );
      await loadGovernanceData();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${target.uid}`);
    } finally {
      setBusy(false);
    }
  };

  const handleToggleUserStatus = async (target: UserProfile) => {
    if (!userProfile) return;
    const nextStatus =
      target.status === AccountStatus.ACTIVE ? AccountStatus.INACTIVE : AccountStatus.ACTIVE;
    try {
      await updateDoc(doc(db, 'users', target.uid), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      await recordAuditLog({
        actorUid: userProfile.uid,
        actorEmail: userProfile.email,
        actorRole: userProfile.role,
        action: 'TOGGLE_USER_STATUS',
        targetType: 'users',
        targetId: target.uid,
        details: `Set ${target.email} status to ${nextStatus}`,
      });
      setBanner(`${target.fullName} is now ${nextStatus}.`);
      await loadGovernanceData();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${target.uid}`);
    }
  };

  const handleToggleAdminPerm = async (target: UserProfile, key: keyof AdminPermissions) => {
    if (!userProfile) return;
    const current = target.permissions || DEFAULT_ADMIN_PERMS;
    const next = { ...current, [key]: !current[key] };
    try {
      await updateDoc(doc(db, 'users', target.uid), {
        permissions: next,
        updatedAt: serverTimestamp(),
      });
      setBanner(`Updated ${key} permission for ${target.fullName}.`);
      await loadGovernanceData();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${target.uid}`);
    }
  };

  const startEditCourse = (c: Course) => {
    setEditingCourseId(c.id);
    setCourseCode(c.code);
    setCourseCategory(c.category);
    setCourseTitleEn(c.titleEn);
    setCourseTitleUr(c.titleUr);
    setCourseDescEn(c.descriptionEn);
    setCourseDescUr(c.descriptionUr);
    setCourseDurEn(c.durationEn);
    setCourseDurUr(c.durationUr);
    setCourseEligEn(c.eligibilityEn);
    setCourseEligUr(c.eligibilityUr);
    setCourseFee(c.feeAmount);
    setCourseOpen(c.admissionOpen);
    setCourseImage(c.imageUrl || HERO_PRESETS[1].url);
  };

  const resetCourseForm = () => {
    setEditingCourseId('');
    setCourseCode('');
    setCourseCategory('Information Technology');
    setCourseTitleEn('');
    setCourseTitleUr('');
    setCourseDescEn('');
    setCourseDescUr('');
    setCourseDurEn('6 Months');
    setCourseDurUr('6 ماہ');
    setCourseEligEn('Matriculation');
    setCourseEligUr('میٹرک');
    setCourseFee(3500);
    setCourseOpen(true);
    setCourseImage(HERO_PRESETS[1].url);
  };

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile || !courseCode.trim() || !courseTitleEn.trim()) return;
    setBusy(true);
    const id = editingCourseId || createSafeId('course');
    try {
      const payload: Record<string, unknown> = {
        code: courseCode.trim().toUpperCase(),
        category: courseCategory.trim(),
        titleEn: courseTitleEn.trim(),
        titleUr: courseTitleUr.trim() || courseTitleEn.trim(),
        descriptionEn: courseDescEn.trim(),
        descriptionUr: courseDescUr.trim() || courseDescEn.trim(),
        durationEn: courseDurEn.trim(),
        durationUr: courseDurUr.trim() || courseDurEn.trim(),
        eligibilityEn: courseEligEn.trim(),
        eligibilityUr: courseEligUr.trim() || courseEligEn.trim(),
        feeAmount: Number(courseFee) || 0,
        admissionOpen: courseOpen,
        imageUrl: courseImage.trim(),
        updatedAt: serverTimestamp(),
      };
      if (!editingCourseId) {
        payload.createdAt = serverTimestamp();
        await setDoc(doc(db, 'courses', id), payload);
      } else {
        await setDoc(doc(db, 'courses', id), { ...payload, createdAt: serverTimestamp() }, { merge: true });
      }
      await recordAuditLog({
        actorUid: userProfile.uid,
        actorEmail: userProfile.email,
        actorRole: userProfile.role,
        action: editingCourseId ? 'UPDATE_COURSE' : 'CREATE_COURSE',
        targetType: 'courses',
        targetId: id,
        details: `${courseCode.trim()} — ${courseTitleEn.trim()}`,
      });
      resetCourseForm();
      await refreshPublicData();
      setBanner('Course saved to catalog.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `courses/${id}`);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteCourse = async (c: Course) => {
    if (!userProfile) return;
    try {
      await deleteDoc(doc(db, 'courses', c.id));
      await recordAuditLog({
        actorUid: userProfile.uid,
        actorEmail: userProfile.email,
        actorRole: userProfile.role,
        action: 'DELETE_COURSE',
        targetType: 'courses',
        targetId: c.id,
        details: c.titleEn,
      });
      await refreshPublicData();
      setBanner(`Deleted course "${c.titleEn}".`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `courses/${c.id}`);
    }
  };

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile || !clsCourseId || !clsNameEn.trim() || !clsBatchCode.trim()) return;
    const crs = courses.find((c) => c.id === clsCourseId);
    const tc = teachersList.find((u) => u.uid === clsTeacherUid);
    const id = createSafeId('cls');
    try {
      await setDoc(doc(db, 'classes', id), {
        courseId: clsCourseId,
        courseTitle: crs?.titleEn || 'Course',
        nameEn: clsNameEn.trim(),
        nameUr: clsNameUr.trim() || clsNameEn.trim(),
        batchCode: clsBatchCode.trim().toUpperCase(),
        scheduleEn: clsSchedEn.trim(),
        scheduleUr: clsSchedUr.trim() || clsSchedEn.trim(),
        teacherUid: clsTeacherUid,
        teacherName: tc ? tc.fullName : 'Faculty Assigned by Admin',
        maxCapacity: Number(clsCapacity) || 30,
        status: clsStatus,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setClsNameEn('');
      setClsNameUr('');
      setClsBatchCode('');
      await refreshPublicData();
      setBanner('New class batch created.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `classes/${id}`);
    }
  };

  const handleDeleteClass = async (cl: InstituteClass) => {
    try {
      await deleteDoc(doc(db, 'classes', cl.id));
      await refreshPublicData();
      setBanner(`Deleted batch "${cl.nameEn}".`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `classes/${cl.id}`);
    }
  };

  const handleAddStory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stStudentName.trim() || !stCourseEn.trim() || !stOutcomeEn.trim() || !stQuoteEn.trim()) return;
    const id = createSafeId('story');
    try {
      await setDoc(doc(db, 'successStories', id), {
        studentName: stStudentName.trim(),
        courseTitleEn: stCourseEn.trim(),
        courseTitleUr: stCourseUr.trim() || stCourseEn.trim(),
        batchYear: stBatchYear.trim(),
        outcomeEn: stOutcomeEn.trim(),
        outcomeUr: stOutcomeUr.trim() || stOutcomeEn.trim(),
        quoteEn: stQuoteEn.trim(),
        quoteUr: stQuoteUr.trim() || stQuoteEn.trim(),
        featured: true,
        createdAt: serverTimestamp(),
      });
      setStStudentName('');
      setStCourseEn('');
      setStCourseUr('');
      setStOutcomeEn('');
      setStOutcomeUr('');
      setStQuoteEn('');
      setStQuoteUr('');
      await refreshPublicData();
      setBanner('Student success story published.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `successStories/${id}`);
    }
  };

  const handleDeleteStory = async (story: SuccessStory) => {
    try {
      await deleteDoc(doc(db, 'successStories', story.id));
      await refreshPublicData();
      setBanner('Success story removed.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `successStories/${story.id}`);
    }
  };

  return (
    <div className="space-y-8">
      {/* Top Governance Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-4 no-print">
        <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl glass-card">
          {[
            { id: 'website', label: isUr ? 'ویب سائٹ و تھیم' : 'Website & Theme', icon: Globe },
            {
              id: 'users',
              label: `${isUr ? 'صارفین و اختیارات' : 'Users & Permissions'}${
                pendingUsers.length > 0 ? ` (${pendingUsers.length})` : ''
              }`,
              icon: Users,
            },
            { id: 'courses', label: isUr ? 'کورسز و کلاسز' : 'Courses & Classes', icon: BookOpen },
            { id: 'operations', label: isUr ? 'داخلے، رپورٹس و اعلانات' : 'Admissions, Notices & Reports', icon: Layers },
            { id: 'stories', label: isUr ? 'کامیابی کی کہانیاں' : 'Success Stories', icon: Award },
            { id: 'audit', label: isUr ? 'آڈٹ لاگز' : 'Audit Logs', icon: History },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as typeof tab)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  tab === item.id
                    ? 'btn-gold'
                    : 'text-[#4A453D] dark:text-[#C8C3B8] hover:text-[#181613] dark:hover:text-[#F5F3ED] hover:bg-black/[0.04] dark:hover:bg-white/[0.04]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={() => void handleSeedDefaultCatalog()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#B58218]/40 dark:border-[#D4AF37]/40 bg-[#FBF4E2] dark:bg-[#12100A] text-xs font-semibold text-[#8A5A08] dark:text-[#E5C158] hover:bg-[#B58218]/15 dark:hover:bg-[#D4AF37]/15 disabled:opacity-50"
        >
          <Database className="w-4 h-4" />
          <span>{isUr ? 'ڈیفالٹ ڈیٹا بیس شروع کریں' : 'Sync Default Institute Catalog'}</span>
        </button>
      </div>

      {banner && (
        <div className="p-4 rounded-xl bg-emerald-500/12 border border-emerald-600/30 dark:border-emerald-500/30 text-sm text-emerald-800 dark:text-emerald-300 flex items-center gap-2.5">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{banner}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-700 dark:text-red-300">
          {errorMsg}
        </div>
      )}

      {/* 1. WEBSITE & THEME CONTROL */}
      {tab === 'website' && (
        <form
          onSubmit={handleSaveSiteSettings}
          className="glass-card rounded-xl p-6 sm:p-8 space-y-6"
        >
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#181613] dark:text-[#F5F3ED]">
              {isUr ? 'ویب سائٹ برانڈنگ، زبان اور رابطہ کنٹرول' : 'Website Branding, Bilingual Copy & Theme'}
            </h2>
            <p className="text-xs text-[#5C564D] dark:text-[#A39E93] mt-1">
              Edit institute name, logo, hero imagery, theme accent color, homepage welcome/about content, and contact details live.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs sm:text-sm">
            <label className="block space-y-1.5">
              <span className="text-[#3F3B34] dark:text-[#C8C3B8]">Institute Name (English) *</span>
              <input
                type="text"
                required
                value={settingsForm.instituteNameEn}
                onChange={(e) => setSettingsForm((p) => ({ ...p, instituteNameEn: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-lg input-modern"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-[#3F3B34] dark:text-[#C8C3B8]">Institute Name (Urdu) *</span>
              <input
                type="text"
                dir="rtl"
                required
                value={settingsForm.instituteNameUr}
                onChange={(e) => setSettingsForm((p) => ({ ...p, instituteNameUr: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-lg input-modern"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-[#3F3B34] dark:text-[#C8C3B8]">Tagline (English)</span>
              <input
                type="text"
                value={settingsForm.taglineEn}
                onChange={(e) => setSettingsForm((p) => ({ ...p, taglineEn: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-lg input-modern"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-[#3F3B34] dark:text-[#C8C3B8]">Tagline (Urdu)</span>
              <input
                type="text"
                dir="rtl"
                value={settingsForm.taglineUr}
                onChange={(e) => setSettingsForm((p) => ({ ...p, taglineUr: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-lg input-modern"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-[#3F3B34] dark:text-[#C8C3B8]">Welcome Title (English)</span>
              <input
                type="text"
                value={settingsForm.welcomeTitleEn}
                onChange={(e) => setSettingsForm((p) => ({ ...p, welcomeTitleEn: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-lg input-modern"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-[#3F3B34] dark:text-[#C8C3B8]">Welcome Title (Urdu)</span>
              <input
                type="text"
                dir="rtl"
                value={settingsForm.welcomeTitleUr}
                onChange={(e) => setSettingsForm((p) => ({ ...p, welcomeTitleUr: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-lg input-modern"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-[#3F3B34] dark:text-[#C8C3B8]">Welcome Message (English)</span>
              <textarea
                rows={3}
                value={settingsForm.welcomeBodyEn}
                onChange={(e) => setSettingsForm((p) => ({ ...p, welcomeBodyEn: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-lg input-modern"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-[#3F3B34] dark:text-[#C8C3B8]">Welcome Message (Urdu)</span>
              <textarea
                rows={3}
                dir="rtl"
                value={settingsForm.welcomeBodyUr}
                onChange={(e) => setSettingsForm((p) => ({ ...p, welcomeBodyUr: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-lg input-modern"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-[#3F3B34] dark:text-[#C8C3B8]">About Institute (English)</span>
              <textarea
                rows={3}
                value={settingsForm.aboutEn}
                onChange={(e) => setSettingsForm((p) => ({ ...p, aboutEn: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-lg input-modern"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-[#3F3B34] dark:text-[#C8C3B8]">About Institute (Urdu)</span>
              <textarea
                rows={3}
                dir="rtl"
                value={settingsForm.aboutUr}
                onChange={(e) => setSettingsForm((p) => ({ ...p, aboutUr: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-lg input-modern"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-[#3F3B34] dark:text-[#C8C3B8]">Admission Announcement (English)</span>
              <input
                type="text"
                value={settingsForm.admissionNoticeEn}
                onChange={(e) => setSettingsForm((p) => ({ ...p, admissionNoticeEn: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-lg input-modern"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-[#3F3B34] dark:text-[#C8C3B8]">Admission Announcement (Urdu)</span>
              <input
                type="text"
                dir="rtl"
                value={settingsForm.admissionNoticeUr}
                onChange={(e) => setSettingsForm((p) => ({ ...p, admissionNoticeUr: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-lg input-modern"
              />
            </label>
          </div>

          <div className="border-t border-black/[0.08] dark:border-white/10 pt-5 grid grid-cols-1 md:grid-cols-3 gap-5 text-xs sm:text-sm">
            <label className="block space-y-1.5">
              <span className="text-[#3F3B34] dark:text-[#C8C3B8]">Phone Number *</span>
              <input
                type="text"
                required
                value={settingsForm.phone}
                onChange={(e) => setSettingsForm((p) => ({ ...p, phone: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-lg input-modern"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-[#3F3B34] dark:text-[#C8C3B8]">WhatsApp</span>
              <input
                type="text"
                value={settingsForm.whatsapp}
                onChange={(e) => setSettingsForm((p) => ({ ...p, whatsapp: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-lg input-modern"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-[#3F3B34] dark:text-[#C8C3B8]">Official Email *</span>
              <input
                type="email"
                required
                value={settingsForm.email}
                onChange={(e) => setSettingsForm((p) => ({ ...p, email: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-lg input-modern"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-[#3F3B34] dark:text-[#C8C3B8]">Address (English) *</span>
              <input
                type="text"
                required
                value={settingsForm.addressEn}
                onChange={(e) => setSettingsForm((p) => ({ ...p, addressEn: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-lg input-modern"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-[#3F3B34] dark:text-[#C8C3B8]">Address (Urdu)</span>
              <input
                type="text"
                dir="rtl"
                value={settingsForm.addressUr}
                onChange={(e) => setSettingsForm((p) => ({ ...p, addressUr: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-lg input-modern"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1.5">
                <span className="text-[#3F3B34] dark:text-[#C8C3B8]">Map Lat</span>
                <input
                  type="number"
                  step="0.0001"
                  value={settingsForm.mapLat}
                  onChange={(e) => setSettingsForm((p) => ({ ...p, mapLat: Number(e.target.value) }))}
                  className="w-full px-3 py-2.5 rounded-lg input-modern font-mono-num"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-[#3F3B34] dark:text-[#C8C3B8]">Map Lng</span>
                <input
                  type="number"
                  step="0.0001"
                  value={settingsForm.mapLng}
                  onChange={(e) => setSettingsForm((p) => ({ ...p, mapLng: Number(e.target.value) }))}
                  className="w-full px-3 py-2.5 rounded-lg input-modern font-mono-num"
                />
              </label>
            </div>
          </div>

          <div className="border-t border-black/[0.08] dark:border-white/10 pt-5 grid grid-cols-1 md:grid-cols-3 gap-5 text-xs sm:text-sm">
            <label className="block space-y-1.5">
              <span className="text-[#3F3B34] dark:text-[#C8C3B8]">Custom Logo Image URL (or leave blank for Institute Emblem)</span>
              <input
                type="text"
                placeholder="https://..."
                value={settingsForm.logoUrl}
                onChange={(e) => setSettingsForm((p) => ({ ...p, logoUrl: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-lg input-modern"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-[#3F3B34] dark:text-[#C8C3B8]">Hero Background Image</span>
              <select
                value={settingsForm.heroImageUrl}
                onChange={(e) => setSettingsForm((p) => ({ ...p, heroImageUrl: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-lg input-modern"
              >
                {HERO_PRESETS.map((hp) => (
                  <option key={hp.url} value={hp.url}>
                    {hp.label}
                  </option>
                ))}
              </select>
            </label>
            <div className="space-y-1.5">
              <span className="text-[#3F3B34] dark:text-[#C8C3B8] block">Theme Accent Color</span>
              <div className="flex items-center gap-2 pt-1">
                {ACCENT_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setSettingsForm((p) => ({ ...p, accentColor: hex }))}
                    className={`w-8 h-8 rounded-lg border-2 ${
                      settingsForm.accentColor === hex ? 'border-[#181613] dark:border-white scale-105' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: hex }}
                    aria-label={`Select accent color ${hex}`}
                  />
                ))}
                <input
                  type="color"
                  value={settingsForm.accentColor || '#D4AF37'}
                  onChange={(e) => setSettingsForm((p) => ({ ...p, accentColor: e.target.value }))}
                  className="w-10 h-8 rounded bg-transparent border border-black/20 dark:border-white/20 cursor-pointer"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="px-6 py-3 rounded-lg btn-gold text-sm font-semibold disabled:opacity-50"
          >
            {busy ? t('loading') : t('saveChanges')}
          </button>
        </form>
      )}

      {/* 2. USER MANAGEMENT & RBAC PERMISSIONS */}
      {tab === 'users' && (
        <div className="space-y-6">
          {/* Pending Account Approvals Queue */}
          <div className="glass-card-gold rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-black/[0.08] dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Clock className="w-5 h-5 text-[#8A5A08] dark:text-[#E5C158]" />
                <div>
                  <h3 className="font-display text-2xl font-semibold text-[#181613] dark:text-[#F5F3ED]">
                    {isUr
                      ? `زیر التواء اکاؤنٹ منظوریاں (${pendingUsers.length})`
                      : `Pending Account Approvals (${pendingUsers.length})`}
                  </h3>
                  <p className="text-xs text-[#5C564D] dark:text-[#A39E93]">
                    {isUr
                      ? 'نئے رجسٹرڈ صارفین کو طالب علم یا استاد کا رول تفویض کر کے فعال کریں یا رسائی مسترد کریں۔'
                      : 'Review newly signed-up accounts and manually assign them as Student, Teacher, or staff to grant dashboard access.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={refreshingUsers}
                onClick={() => void handleRefreshUsers()}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-black/15 dark:border-white/15 bg-white/80 dark:bg-transparent text-xs font-semibold text-[#181613] dark:text-[#F5F3ED] hover:border-[#B58218]/60 dark:hover:border-[#D4AF37]/50 disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshingUsers ? 'animate-spin' : ''}`} />
                <span>{isUr ? 'فہرست تازہ کریں' : 'Refresh Users'}</span>
              </button>
            </div>

            {pendingUsers.length === 0 ? (
              <div className="p-6 text-sm text-[#5C564D] dark:text-[#A39E93]">
                {isUr
                  ? 'اس وقت کوئی نیا اکاؤنٹ منظوری کا منتظر نہیں ہے۔'
                  : 'No newly registered accounts are currently waiting for approval.'}
              </div>
            ) : (
              <div className="divide-y divide-black/[0.08] dark:divide-white/10">
                {pendingUsers.map((u) => {
                  const chosenRole = pendingAssignRoles[u.uid] || UserRole.STUDENT;
                  return (
                    <div
                      key={u.uid}
                      className="p-5 flex flex-wrap items-center justify-between gap-4 text-xs sm:text-sm"
                    >
                      <div className="space-y-0.5">
                        <p className="font-semibold text-[#181613] dark:text-[#F5F3ED]">{u.fullName}</p>
                        <p className="text-xs text-[#5C564D] dark:text-[#A39E93]">{u.email}</p>
                        <span className="inline-block text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                          {isUr ? 'رول تفویض ہونا باقی ہے' : 'Awaiting Role Assignment'}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <select
                          aria-label={`Assign role for ${u.fullName}`}
                          value={chosenRole}
                          onChange={(e) =>
                            setPendingAssignRoles((prev) => ({
                              ...prev,
                              [u.uid]: e.target.value as UserRole,
                            }))
                          }
                          className="px-3 py-2 rounded-lg input-modern text-xs"
                        >
                          <option value={UserRole.STUDENT}>Student</option>
                          <option value={UserRole.TEACHER}>Teacher</option>
                          <option value={UserRole.ADMIN}>Admin</option>
                          <option value={UserRole.SUPER_ADMIN}>Super Admin</option>
                        </select>

                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleApproveUserRole(u, chosenRole)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg btn-gold text-xs font-semibold disabled:opacity-50"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{isUr ? 'منظور و رول تفویض کریں' : 'Approve & Assign Role'}</span>
                        </button>

                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleRejectUser(u)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-red-500/35 bg-red-500/10 text-red-700 dark:text-red-300 text-xs font-semibold hover:bg-red-500/20 disabled:opacity-50"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>{isUr ? 'مسترد کریں' : 'Reject'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleCreateInvite}
              className="lg:col-span-4 glass-card rounded-xl p-6 space-y-4 h-fit text-xs sm:text-sm"
            >
              <div className="flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-[#8A5A08] dark:text-[#E5C158]" />
                <h3 className="font-display text-2xl font-semibold text-[#181613] dark:text-[#F5F3ED]">
                  Create Staff / User Invite
                </h3>
              </div>
              <p className="text-xs text-[#5C564D] dark:text-[#A39E93]">
                Pre-assign Admin, Teacher, Student, or another Super Admin role by verified email.
              </p>
              <input
                type="text"
                required
                placeholder="Full Name *"
                value={invName}
                onChange={(e) => setInvName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg input-modern"
              />
              <input
                type="email"
                required
                placeholder="Verified Gmail / Official Email *"
                value={invEmail}
                onChange={(e) => setInvEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg input-modern"
              />
              <select
                value={invRole}
                onChange={(e) => setInvRole(e.target.value as UserRole)}
                className="w-full px-3.5 py-2.5 rounded-lg input-modern"
              >
                <option value={UserRole.TEACHER}>Teacher</option>
                <option value={UserRole.ADMIN}>Admin</option>
                <option value={UserRole.STUDENT}>Student</option>
                <option value={UserRole.SUPER_ADMIN}>Super Admin (Promotion)</option>
              </select>
              <input
                type="tel"
                placeholder="Phone Number"
                value={invPhone}
                onChange={(e) => setInvPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg input-modern"
              />
              {invRole === UserRole.TEACHER && (
                <input
                  type="text"
                  placeholder="Specialization (e.g., IT, Tailoring, Beautician)"
                  value={invSpec}
                  onChange={(e) => setInvSpec(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg input-modern"
                />
              )}

              {invRole === UserRole.ADMIN && (
                <div className="p-3 rounded-lg bg-[#F4EFE4]/85 dark:bg-[#090A0D] border border-black/[0.08] dark:border-white/10 space-y-2 text-xs">
                  <span className="font-semibold text-[#8A5A08] dark:text-[#E5C158] block">Admin Permissions</span>
                  {(Object.keys(DEFAULT_ADMIN_PERMS) as (keyof AdminPermissions)[]).map((perm) => (
                    <label key={perm} className="flex items-center gap-2 text-[#3F3B34] dark:text-[#C8C3B8]">
                      <input
                        type="checkbox"
                        checked={invPerms[perm]}
                        onChange={(e) => setInvPerms((p) => ({ ...p, [perm]: e.target.checked }))}
                        className="accent-[#B58218] dark:accent-[#D4AF37]"
                      />
                      <span>{perm}</span>
                    </label>
                  ))}
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 rounded-lg btn-gold text-xs font-semibold"
              >
                Provision Role Invite
              </button>

              {invitesList.length > 0 && (
                <div className="pt-4 border-t border-black/[0.08] dark:border-white/10 space-y-2">
                  <span className="text-xs font-semibold text-[#5C564D] dark:text-[#A39E93] block">
                    Recent Invites ({invitesList.length})
                  </span>
                  <div className="max-h-48 overflow-y-auto space-y-1.5 text-xs">
                    {invitesList.map((inv) => (
                      <div key={inv.id} className="p-2 rounded bg-[#F4EFE4]/85 dark:bg-[#090A0D] border border-black/[0.08] dark:border-white/10 flex justify-between">
                        <div>
                          <span className="text-[#181613] dark:text-[#F5F3ED] block">{inv.email}</span>
                          <span className="text-[#8A5A08] dark:text-[#E5C158] uppercase text-[11px] font-semibold">{inv.role}</span>
                        </div>
                        <span className={inv.used ? 'text-emerald-700 dark:text-emerald-400 font-medium' : 'text-amber-700 dark:text-amber-300 font-medium'}>
                          {inv.used ? 'Claimed' : 'Pending'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </form>

            <div className="lg:col-span-8 glass-card rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-black/[0.08] dark:border-white/10 flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#8A5A08] dark:text-[#E5C158]" />
                <h3 className="font-display text-2xl font-semibold text-[#181613] dark:text-[#F5F3ED]">
                  All User Accounts & Role Permissions ({usersList.length})
                </h3>
              </div>
              <div className="divide-y divide-black/[0.08] dark:divide-white/10">
                {usersList.map((u) => (
                  <div key={u.uid} className="p-5 space-y-3 text-xs sm:text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold text-[#181613] dark:text-[#F5F3ED]">{u.fullName}</p>
                        <p className="text-xs text-[#5C564D] dark:text-[#A39E93]">{u.email}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={u.role}
                          onChange={(e) => void handleUpdateUserRole(u, e.target.value as UserRole)}
                          className="px-3 py-1.5 rounded-lg input-modern text-xs"
                        >
                          <option value={UserRole.PENDING}>Pending (Unassigned)</option>
                          <option value={UserRole.STUDENT}>Student</option>
                          <option value={UserRole.TEACHER}>Teacher</option>
                          <option value={UserRole.ADMIN}>Admin</option>
                          <option value={UserRole.SUPER_ADMIN}>Super Admin</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => void handleToggleUserStatus(u)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                            u.status === AccountStatus.ACTIVE
                              ? 'bg-emerald-500/20 text-emerald-800 dark:text-emerald-300'
                              : u.status === AccountStatus.PENDING
                                ? 'bg-amber-500/20 text-amber-800 dark:text-amber-300'
                                : 'bg-red-500/20 text-red-700 dark:text-red-300'
                          }`}
                        >
                          {u.status === AccountStatus.ACTIVE
                            ? 'Active (Deactivate)'
                            : u.status === AccountStatus.PENDING
                              ? 'Pending (Activate)'
                              : u.status === AccountStatus.REJECTED
                                ? 'Rejected (Activate)'
                                : 'Inactive (Activate)'}
                        </button>
                      </div>
                    </div>

                    {u.role === UserRole.ADMIN && (
                      <div className="flex flex-wrap gap-3 pt-1 text-xs">
                        {(Object.keys(DEFAULT_ADMIN_PERMS) as (keyof AdminPermissions)[]).map((perm) => {
                          const checked = u.permissions ? u.permissions[perm] : false;
                          return (
                            <label key={perm} className="inline-flex items-center gap-1.5 text-[#3F3B34] dark:text-[#C8C3B8] cursor-pointer">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => void handleToggleAdminPerm(u, perm)}
                                className="accent-[#B58218] dark:accent-[#D4AF37]"
                              />
                              <span>{perm}</span>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. COURSES & CLASSES CRUD */}
      {tab === 'courses' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleSaveCourse}
              className="lg:col-span-5 glass-card rounded-xl p-6 space-y-3 text-xs sm:text-sm"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-2xl font-semibold text-[#181613] dark:text-[#F5F3ED]">
                  {editingCourseId ? 'Edit Course' : 'Add New Course'}
                </h3>
                {editingCourseId && (
                  <button
                    type="button"
                    onClick={resetCourseForm}
                    className="text-xs text-[#8A5A08] dark:text-[#E5C158] underline"
                  >
                    New Course
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Code (e.g., IT-101) *"
                  value={courseCode}
                  onChange={(e) => setCourseCode(e.target.value)}
                  className="px-3 py-2 rounded-lg input-modern font-mono-num"
                />
                <input
                  type="text"
                  placeholder="Category"
                  value={courseCategory}
                  onChange={(e) => setCourseCategory(e.target.value)}
                  className="px-3 py-2 rounded-lg input-modern"
                />
              </div>
              <input
                type="text"
                required
                placeholder="Course Name (English) *"
                value={courseTitleEn}
                onChange={(e) => setCourseTitleEn(e.target.value)}
                className="w-full px-3 py-2 rounded-lg input-modern"
              />
              <input
                type="text"
                dir="rtl"
                placeholder="کورس کا نام (اردو)"
                value={courseTitleUr}
                onChange={(e) => setCourseTitleUr(e.target.value)}
                className="w-full px-3 py-2 rounded-lg input-modern"
              />
              <textarea
                rows={2}
                placeholder="Description (English)"
                value={courseDescEn}
                onChange={(e) => setCourseDescEn(e.target.value)}
                className="w-full px-3 py-2 rounded-lg input-modern"
              />
              <textarea
                rows={2}
                dir="rtl"
                placeholder="تفصیل (اردو)"
                value={courseDescUr}
                onChange={(e) => setCourseDescUr(e.target.value)}
                className="w-full px-3 py-2 rounded-lg input-modern"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Duration (EN)"
                  value={courseDurEn}
                  onChange={(e) => setCourseDurEn(e.target.value)}
                  className="px-3 py-2 rounded-lg input-modern"
                />
                <input
                  type="text"
                  dir="rtl"
                  placeholder="مدت (UR)"
                  value={courseDurUr}
                  onChange={(e) => setCourseDurUr(e.target.value)}
                  className="px-3 py-2 rounded-lg input-modern"
                />
                <input
                  type="text"
                  placeholder="Eligibility (EN)"
                  value={courseEligEn}
                  onChange={(e) => setCourseEligEn(e.target.value)}
                  className="px-3 py-2 rounded-lg input-modern"
                />
                <input
                  type="number"
                  min={0}
                  required
                  placeholder="Fee (PKR)"
                  value={courseFee}
                  onChange={(e) => setCourseFee(Number(e.target.value))}
                  className="px-3 py-2 rounded-lg input-modern font-mono-num"
                />
              </div>
              <select
                value={courseImage}
                onChange={(e) => setCourseImage(e.target.value)}
                className="w-full px-3 py-2 rounded-lg input-modern"
              >
                {HERO_PRESETS.map((hp) => (
                  <option key={hp.url} value={hp.url}>
                    Image: {hp.label}
                  </option>
                ))}
              </select>
              <label className="flex items-center gap-2 text-xs text-[#3F3B34] dark:text-[#C8C3B8]">
                <input
                  type="checkbox"
                  checked={courseOpen}
                  onChange={(e) => setCourseOpen(e.target.checked)}
                  className="accent-[#B58218] dark:accent-[#D4AF37]"
                />
                <span>Admissions Currently Open</span>
              </label>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 rounded-lg btn-gold text-xs font-semibold"
              >
                {editingCourseId ? 'Update Course' : 'Add Course'}
              </button>
            </form>

            <div className="lg:col-span-7 space-y-4">
              <div className="glass-card rounded-xl divide-y divide-black/[0.08] dark:divide-white/10">
                <div className="px-5 py-4">
                  <h3 className="font-display text-2xl font-semibold text-[#181613] dark:text-[#F5F3ED]">
                    Manage Courses ({courses.length})
                  </h3>
                </div>
                {courses.map((c) => (
                  <div key={c.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
                    <div>
                      <p className="font-semibold text-[#181613] dark:text-[#F5F3ED]">
                        <span className="font-mono-num text-[#8A5A08] dark:text-[#E5C158]">{c.code}</span> · {c.titleEn}
                      </p>
                      <p className="text-xs text-[#5C564D] dark:text-[#A39E93]">
                        {c.durationEn} · PKR {c.feeAmount.toLocaleString()} ·{' '}
                        {c.admissionOpen ? 'Open' : 'Closed'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => startEditCourse(c)}
                        className="px-3 py-1.5 rounded bg-[#F4EFE4] dark:bg-[#181A20] border border-black/15 dark:border-white/15 text-xs text-[#181613] dark:text-[#F5F3ED] hover:border-[#B58218] dark:hover:border-[#D4AF37]"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteCourse(c)}
                        className="p-1.5 rounded bg-red-500/15 text-red-700 dark:text-red-300 hover:bg-red-500/25"
                        aria-label={`Delete ${c.titleEn}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Add Class Batch */}
              <form
                onSubmit={handleCreateClass}
                className="glass-card rounded-xl p-6 space-y-3 text-xs sm:text-sm"
              >
                <h3 className="font-display text-xl font-semibold text-[#181613] dark:text-[#F5F3ED]">Create Class / Batch</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <select
                    value={clsCourseId}
                    onChange={(e) => setClsCourseId(e.target.value)}
                    className="px-3 py-2 rounded-lg input-modern"
                  >
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.titleEn}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    required
                    placeholder="Batch Code (e.g., IT-2026-E1) *"
                    value={clsBatchCode}
                    onChange={(e) => setClsBatchCode(e.target.value)}
                    className="px-3 py-2 rounded-lg input-modern font-mono-num"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Class Name (EN) *"
                    value={clsNameEn}
                    onChange={(e) => setClsNameEn(e.target.value)}
                    className="px-3 py-2 rounded-lg input-modern"
                  />
                  <input
                    type="text"
                    dir="rtl"
                    placeholder="کلاس کا نام (UR)"
                    value={clsNameUr}
                    onChange={(e) => setClsNameUr(e.target.value)}
                    className="px-3 py-2 rounded-lg input-modern"
                  />
                  <input
                    type="text"
                    placeholder="Schedule (EN)"
                    value={clsSchedEn}
                    onChange={(e) => setClsSchedEn(e.target.value)}
                    className="px-3 py-2 rounded-lg input-modern"
                  />
                  <select
                    value={clsTeacherUid}
                    onChange={(e) => setClsTeacherUid(e.target.value)}
                    className="px-3 py-2 rounded-lg input-modern"
                  >
                    <option value="">Assign Teacher (Optional)</option>
                    {teachersList.map((tc) => (
                      <option key={tc.uid} value={tc.uid}>
                        {tc.fullName}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={clsCapacity}
                    onChange={(e) => setClsCapacity(Number(e.target.value))}
                    className="px-3 py-2 rounded-lg input-modern font-mono-num"
                  />
                  <select
                    value={clsStatus}
                    onChange={(e) => setClsStatus(e.target.value as 'active' | 'upcoming' | 'completed')}
                    className="px-3 py-2 rounded-lg input-modern"
                  >
                    <option value="active">Active</option>
                    <option value="upcoming">Upcoming</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg btn-gold text-xs font-semibold"
                >
                  Create Batch
                </button>

                {classes.length > 0 && (
                  <div className="pt-3 border-t border-black/[0.08] dark:border-white/10 space-y-2">
                    {classes.map((cl) => (
                      <div key={cl.id} className="flex items-center justify-between text-xs p-2.5 rounded bg-[#F4EFE4]/85 dark:bg-[#090A0D] border border-black/[0.08] dark:border-white/10">
                        <span className="text-[#181613] dark:text-[#F5F3ED]">
                          <span className="font-mono-num text-[#8A5A08] dark:text-[#E5C158] font-semibold">{cl.batchCode}</span> · {cl.nameEn}
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleDeleteClass(cl)}
                          className="text-red-700 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 font-medium"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </form>
            </div>
          </div>
        </div>
      )}

      {/* 4. ADMISSIONS, STUDENTS, NOTICES & REPORTS */}
      {tab === 'operations' && <AdminDashboard />}

      {/* 5. STUDENT SUCCESS STORIES CRUD */}
      {tab === 'stories' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleAddStory}
            className="lg:col-span-5 glass-card rounded-xl p-6 space-y-3 text-xs sm:text-sm h-fit"
          >
            <h3 className="font-display text-2xl font-semibold text-[#181613] dark:text-[#F5F3ED]">Add Student Success Story</h3>
            <input
              type="text"
              required
              placeholder="Graduate Name *"
              value={stStudentName}
              onChange={(e) => setStStudentName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg input-modern"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="Course (EN) *"
                value={stCourseEn}
                onChange={(e) => setStCourseEn(e.target.value)}
                className="px-3 py-2 rounded-lg input-modern"
              />
              <input
                type="text"
                placeholder="Batch Year"
                value={stBatchYear}
                onChange={(e) => setStBatchYear(e.target.value)}
                className="px-3 py-2 rounded-lg input-modern"
              />
            </div>
            <input
              type="text"
              dir="rtl"
              placeholder="کورس (اردو)"
              value={stCourseUr}
              onChange={(e) => setStCourseUr(e.target.value)}
              className="w-full px-3 py-2 rounded-lg input-modern"
            />
            <input
              type="text"
              required
              placeholder="Career Outcome (EN) *"
              value={stOutcomeEn}
              onChange={(e) => setStOutcomeEn(e.target.value)}
              className="w-full px-3 py-2 rounded-lg input-modern"
            />
            <input
              type="text"
              dir="rtl"
              placeholder="کامیابی (اردو)"
              value={stOutcomeUr}
              onChange={(e) => setStOutcomeUr(e.target.value)}
              className="w-full px-3 py-2 rounded-lg input-modern"
            />
            <textarea
              rows={3}
              required
              placeholder="Quote (EN) *"
              value={stQuoteEn}
              onChange={(e) => setStQuoteEn(e.target.value)}
              className="w-full px-3 py-2 rounded-lg input-modern"
            />
            <textarea
              rows={2}
              dir="rtl"
              placeholder="بیان (اردو)"
              value={stQuoteUr}
              onChange={(e) => setStQuoteUr(e.target.value)}
              className="w-full px-3 py-2 rounded-lg input-modern"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-lg btn-gold text-xs font-semibold"
            >
              Publish Story
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {stories.map((st) => (
              <div key={st.id} className="glass-card rounded-xl p-5 flex justify-between gap-4">
                <div className="space-y-1">
                  <h4 className="font-semibold text-[#181613] dark:text-[#F5F3ED]">
                    {st.studentName} · <span className="text-xs text-[#8A5A08] dark:text-[#E5C158]">{st.batchYear}</span>
                  </h4>
                  <p className="text-xs text-[#5C564D] dark:text-[#A39E93]">{isUr ? st.outcomeUr : st.outcomeEn}</p>
                  <p className="text-xs text-[#3F3B34] dark:text-[#C8C3B8] italic">"{isUr ? st.quoteUr : st.quoteEn}"</p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDeleteStory(st)}
                  className="p-2 h-fit rounded bg-red-500/15 text-red-700 dark:text-red-300 hover:bg-red-500/25"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6. IMMUTABLE AUDIT LOGS */}
      {tab === 'audit' && (
        <div className="glass-card rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-black/[0.08] dark:border-white/10">
            <h3 className="font-display text-2xl font-semibold text-[#181613] dark:text-[#F5F3ED]">System Audit Trail</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#F4EFE4] dark:bg-[#090A0D] text-[#5C564D] dark:text-[#A39E93] border-b border-black/[0.08] dark:border-white/10">
                <tr>
                  <th className="text-start px-4 py-3">Action</th>
                  <th className="text-start px-4 py-3">Actor</th>
                  <th className="text-start px-4 py-3">Role</th>
                  <th className="text-start px-4 py-3">Target</th>
                  <th className="text-start px-4 py-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.06] dark:divide-white/5">
                {auditLogs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-[#6E685E] dark:text-[#8E897E]">
                      No audit events logged yet.
                    </td>
                  </tr>
                ) : (
                  auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="px-4 py-2.5 font-mono-num text-[#8A5A08] dark:text-[#E5C158] font-medium">{log.action}</td>
                      <td className="px-4 py-2.5 text-[#181613] dark:text-[#F5F3ED]">{log.actorEmail || log.actorUid}</td>
                      <td className="px-4 py-2.5 uppercase text-[#3F3B34] dark:text-[#C8C3B8]">{log.actorRole}</td>
                      <td className="px-4 py-2.5 font-mono-num text-[#5C564D] dark:text-[#A39E93]">
                        {log.targetType}/{log.targetId || ''}
                      </td>
                      <td className="px-4 py-2.5 text-[#3F3B34] dark:text-[#C8C3B8]">{log.details || '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
