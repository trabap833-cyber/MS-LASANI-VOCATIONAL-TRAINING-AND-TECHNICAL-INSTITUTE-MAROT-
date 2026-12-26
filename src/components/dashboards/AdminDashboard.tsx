import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  collection,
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
  BarChart3,
  Bell,
  CalendarCheck,
  CheckCircle2,
  ClipboardCheck,
  GraduationCap,
  Mail,
  Users,
} from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import {
  createSafeId,
  db,
  generateApplicationNumber,
  handleFirestoreError,
  OperationType,
  recordAuditLog,
} from '../../lib/firebase';
import {
  AdmissionApplication,
  AttendanceRecord,
  ContactMessage,
  ExamResult,
  StudentRecord,
  UserProfile,
  UserRole,
} from '../../types/institute';
import { ReportsPanel } from './ReportsPanel';

export const AdminDashboard: React.FC = () => {
  const { lang, t, userProfile, courses, classes, announcements, refreshPublicData } = useApp();
  const isUr = lang === 'ur';

  const perms = userProfile?.permissions || {
    canApproveAdmissions: userProfile?.role === UserRole.SUPER_ADMIN,
    canManageStudents: userProfile?.role === UserRole.SUPER_ADMIN,
    canManageAttendance: userProfile?.role === UserRole.SUPER_ADMIN,
    canPublishAnnouncements: userProfile?.role === UserRole.SUPER_ADMIN,
    canViewReports: userProfile?.role === UserRole.SUPER_ADMIN,
  };

  const [tab, setTab] = useState<
    'admissions' | 'students' | 'classes' | 'attendance' | 'notices' | 'reports' | 'inquiries'
  >('admissions');

  const [admissions, setAdmissions] = useState<AdmissionApplication[]>([]);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [teachers, setTeachers] = useState<UserProfile[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [results, setResults] = useState<ExamResult[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState('');

  // Approval class selection per admission
  const [selectedClassByAdm, setSelectedClassByAdm] = useState<Record<string, string>>({});

  // Add student directly form
  const [stuName, setStuName] = useState('');
  const [stuFather, setStuFather] = useState('');
  const [stuPhone, setStuPhone] = useState('');
  const [stuEmail, setStuEmail] = useState('');
  const [stuCourseId, setStuCourseId] = useState(courses[0]?.id || '');
  const [stuClassId, setStuClassId] = useState(classes[0]?.id || '');

  // Publish announcement form
  const [annTitleEn, setAnnTitleEn] = useState('');
  const [annTitleUr, setAnnTitleUr] = useState('');
  const [annBodyEn, setAnnBodyEn] = useState('');
  const [annBodyUr, setAnnBodyUr] = useState('');
  const [annAudience, setAnnAudience] = useState<'all' | 'students' | 'teachers'>('all');
  const [annImportant, setAnnImportant] = useState(false);
  const [annExpiry, setAnnExpiry] = useState('');

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [admSnap, stuSnap, usrSnap, attSnap, resSnap, msgSnap] = await Promise.all([
        getDocs(query(collection(db, 'admissions'), limit(150))).catch(() => null),
        getDocs(query(collection(db, 'students'), limit(200))).catch(() => null),
        getDocs(query(collection(db, 'users'), limit(150))).catch(() => null),
        getDocs(query(collection(db, 'attendance'), limit(200))).catch(() => null),
        getDocs(query(collection(db, 'results'), limit(150))).catch(() => null),
        getDocs(query(collection(db, 'contactMessages'), limit(100))).catch(() => null),
      ]);

      if (admSnap) setAdmissions(admSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AdmissionApplication, 'id'>) })));
      if (stuSnap) setStudents(stuSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StudentRecord, 'id'>) })));
      if (usrSnap) {
        const allUsers = usrSnap.docs.map((d) => d.data() as UserProfile);
        setTeachers(allUsers.filter((u) => u.role === UserRole.TEACHER));
      }
      if (attSnap) setAttendance(attSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AttendanceRecord, 'id'>) })));
      if (resSnap) setResults(resSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ExamResult, 'id'>) })));
      if (msgSnap) setMessages(msgSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ContactMessage, 'id'>) })));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

  const pendingAdmissions = useMemo(
    () => admissions.filter((a) => a.status === 'pending'),
    [admissions]
  );

  const handleApproveAdmission = async (adm: AdmissionApplication) => {
    if (!userProfile) return;
    const chosenClassId =
      selectedClassByAdm[adm.id] ||
      classes.find((c) => c.courseId === adm.courseId)?.id ||
      '';
    const cls = classes.find((c) => c.id === chosenClassId);

    try {
      const batch = writeBatch(db);
      const studentId = createSafeId('stu');

      batch.update(doc(db, 'admissions', adm.id), {
        status: 'approved',
        assignedClassId: chosenClassId,
        reviewedByUid: userProfile.uid,
        reviewNote: cls ? `Assigned to ${cls.nameEn}` : 'Approved',
        updatedAt: serverTimestamp(),
      });

      batch.update(doc(db, 'admissionStatus', adm.applicationNumber), {
        status: 'approved',
        assignedClassName: cls ? `${cls.nameEn} (${cls.batchCode})` : 'Assigned Soon',
        updatedAt: serverTimestamp(),
      });

      batch.set(doc(db, 'students', studentId), {
        uid: adm.applicantUid || '',
        applicationNumber: adm.applicationNumber,
        fullName: adm.fullName,
        fatherName: adm.fatherName,
        dob: adm.dob,
        gender: adm.gender,
        phone: adm.phone,
        email: adm.email || '',
        address: adm.address,
        cnic: adm.cnic || '',
        education: adm.education,
        courseId: adm.courseId,
        courseTitle: adm.courseTitle,
        classId: chosenClassId,
        className: cls ? cls.nameEn : '',
        teacherUid: cls?.teacherUid || '',
        status: 'active',
        photoUrl: adm.photoUrl || '',
        enrolledAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (adm.email) {
        const inviteId = createSafeId('inv');
        batch.set(doc(db, 'roleInvites', inviteId), {
          email: adm.email.toLowerCase(),
          fullName: adm.fullName,
          role: UserRole.STUDENT,
          linkedStudentId: studentId,
          phone: adm.phone,
          used: false,
          createdByUid: userProfile.uid,
          createdAt: serverTimestamp(),
        });
      }

      await batch.commit();
      await recordAuditLog({
        actorUid: userProfile.uid,
        actorEmail: userProfile.email,
        actorRole: userProfile.role,
        action: 'APPROVE_ADMISSION',
        targetType: 'admission',
        targetId: adm.applicationNumber,
        details: `Approved ${adm.fullName} for ${adm.courseTitle}`,
      });
      setBanner(`Approved ${adm.fullName} (${adm.applicationNumber}) and enrolled in student roster.`);
      await loadAdminData();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `admissions/${adm.id}`);
    }
  };

  const handleRejectAdmission = async (adm: AdmissionApplication) => {
    if (!userProfile) return;
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'admissions', adm.id), {
        status: 'rejected',
        reviewedByUid: userProfile.uid,
        reviewNote: 'Rejected by Admissions Office',
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'admissionStatus', adm.applicationNumber), {
        status: 'rejected',
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      setBanner(`Application ${adm.applicationNumber} marked as rejected.`);
      await loadAdminData();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `admissions/${adm.id}`);
    }
  };

  const handleAddStudentDirectly = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile || !stuName.trim() || !stuFather.trim() || !stuPhone.trim() || !stuCourseId) return;
    const course = courses.find((c) => c.id === stuCourseId);
    const cls = classes.find((c) => c.id === stuClassId);
    if (!course) return;

    const studentId = createSafeId('stu');
    const appNo = generateApplicationNumber();

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'students', studentId), {
        uid: '',
        applicationNumber: appNo,
        fullName: stuName.trim(),
        fatherName: stuFather.trim(),
        dob: '2005-01-01',
        gender: 'Male',
        phone: stuPhone.trim(),
        email: stuEmail.trim().toLowerCase(),
        address: 'Maroot, Fort Abbas',
        education: 'Matriculation',
        courseId: course.id,
        courseTitle: course.titleEn,
        classId: cls?.id || '',
        className: cls?.nameEn || '',
        teacherUid: cls?.teacherUid || '',
        status: 'active',
        enrolledAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (stuEmail.trim()) {
        batch.set(doc(db, 'roleInvites', createSafeId('inv')), {
          email: stuEmail.trim().toLowerCase(),
          fullName: stuName.trim(),
          role: UserRole.STUDENT,
          linkedStudentId: studentId,
          phone: stuPhone.trim(),
          used: false,
          createdByUid: userProfile.uid,
          createdAt: serverTimestamp(),
        });
      }

      await batch.commit();
      setStuName('');
      setStuFather('');
      setStuPhone('');
      setStuEmail('');
      setBanner(`Student added with Application # ${appNo}.`);
      await loadAdminData();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `students/${studentId}`);
    }
  };

  const handleAssignTeacher = async (classId: string, teacherUid: string) => {
    const teacher = teachers.find((tc) => tc.uid === teacherUid);
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'classes', classId), {
        teacherUid,
        teacherName: teacher ? teacher.fullName : 'Unassigned',
        updatedAt: serverTimestamp(),
      });
      students
        .filter((s) => s.classId === classId)
        .forEach((s) => {
          batch.update(doc(db, 'students', s.id), {
            teacherUid,
            updatedAt: serverTimestamp(),
          });
        });
      await batch.commit();
      setBanner(`Assigned ${teacher ? teacher.fullName : 'none'} to class.`);
      await refreshPublicData();
      await loadAdminData();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `classes/${classId}`);
    }
  };

  const handlePublishAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile || !annTitleEn.trim() || !annBodyEn.trim()) return;
    const id = createSafeId('ann');
    try {
      await setDoc(doc(db, 'announcements', id), {
        titleEn: annTitleEn.trim(),
        titleUr: annTitleUr.trim() || annTitleEn.trim(),
        bodyEn: annBodyEn.trim(),
        bodyUr: annBodyUr.trim() || annBodyEn.trim(),
        audience: annAudience,
        important: annImportant,
        expiresAt: annExpiry || '',
        active: true,
        authorUid: userProfile.uid,
        authorName: userProfile.fullName,
        createdAt: serverTimestamp(),
      });
      setAnnTitleEn('');
      setAnnTitleUr('');
      setAnnBodyEn('');
      setAnnBodyUr('');
      setBanner('Announcement published.');
      await refreshPublicData();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `announcements/${id}`);
    }
  };

  if (loading) return <div className="p-8 text-sm text-[#5C564D] dark:text-[#A39E93]">{t('loading')}</div>;

  return (
    <div className="space-y-8">
      {/* KPI Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card rounded-xl p-5">
          <span className="text-xs text-[#5C564D] dark:text-[#A39E93] block">Total Students</span>
          <span className="font-mono-num text-2xl font-bold text-[#8A5A08] dark:text-[#E5C158] mt-1 block">{students.length}</span>
        </div>
        <div className="glass-card rounded-xl p-5">
          <span className="text-xs text-[#5C564D] dark:text-[#A39E93] block">Pending Admissions</span>
          <span className="font-mono-num text-2xl font-bold text-amber-700 dark:text-amber-300 mt-1 block">
            {pendingAdmissions.length}
          </span>
        </div>
        <div className="glass-card rounded-xl p-5">
          <span className="text-xs text-[#5C564D] dark:text-[#A39E93] block">Active Classes</span>
          <span className="font-mono-num text-2xl font-bold text-[#181613] dark:text-[#F5F3ED] mt-1 block">{classes.length}</span>
        </div>
        <div className="glass-card rounded-xl p-5">
          <span className="text-xs text-[#5C564D] dark:text-[#A39E93] block">New Contact Inquiries</span>
          <span className="font-mono-num text-2xl font-bold text-[#181613] dark:text-[#F5F3ED] mt-1 block">
            {messages.filter((m) => m.status === 'new').length}
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl glass-card no-print">
        {[
          { id: 'admissions', label: 'Admissions', icon: ClipboardCheck },
          { id: 'students', label: 'Students', icon: GraduationCap },
          { id: 'classes', label: 'Classes & Teachers', icon: Users },
          { id: 'attendance', label: 'Attendance', icon: CalendarCheck },
          { id: 'notices', label: 'Announcements', icon: Bell },
          { id: 'reports', label: 'Reports', icon: BarChart3 },
          { id: 'inquiries', label: 'Inquiries', icon: Mail },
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

      {banner && (
        <div className="p-4 rounded-xl bg-emerald-500/12 border border-emerald-600/30 dark:border-emerald-500/30 text-sm text-emerald-800 dark:text-emerald-300 flex items-center gap-2.5">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{banner}</span>
        </div>
      )}

      {tab === 'admissions' && (
        <div className="glass-card rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-black/[0.08] dark:border-white/10 flex justify-between items-center">
            <h2 className="font-display text-2xl font-semibold text-[#181613] dark:text-[#F5F3ED]">Online Admission Applications</h2>
            {!perms.canApproveAdmissions && (
              <span className="text-xs text-amber-700 dark:text-amber-300">Read-only (Approval permission controlled by Super Admin)</span>
            )}
          </div>
          <div className="divide-y divide-black/[0.08] dark:divide-white/10">
            {admissions.length === 0 ? (
              <p className="p-6 text-sm text-[#5C564D] dark:text-[#A39E93]">No admission applications submitted yet.</p>
            ) : (
              admissions.map((adm) => {
                const courseClasses = classes.filter((c) => c.courseId === adm.courseId);
                return (
                  <div key={adm.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-1 text-xs sm:text-sm">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono-num text-[#8A5A08] dark:text-[#E5C158] font-semibold">
                          {adm.applicationNumber}
                        </span>
                        <span className="text-[#181613] dark:text-[#F5F3ED] font-semibold">{adm.fullName}</span>
                        <span className="text-[#5C564D] dark:text-[#A39E93]">s/o {adm.fatherName}</span>
                        <span
                          className={`capitalize font-semibold ${
                            adm.status === 'approved'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : adm.status === 'rejected'
                                ? 'text-red-700 dark:text-red-400'
                                : 'text-amber-700 dark:text-amber-300'
                          }`}
                        >
                          · {adm.status}
                        </span>
                      </div>
                      <p className="text-xs text-[#3F3B34] dark:text-[#C8C3B8]">
                        {adm.courseTitle} · {adm.phone} · {adm.education} · {adm.address}
                      </p>
                    </div>

                    {adm.status === 'pending' && perms.canApproveAdmissions && (
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <select
                          value={selectedClassByAdm[adm.id] || courseClasses[0]?.id || ''}
                          onChange={(e) =>
                            setSelectedClassByAdm((p) => ({ ...p, [adm.id]: e.target.value }))
                          }
                          className="px-3 py-1.5 rounded-lg input-modern text-xs"
                        >
                          <option value="">Assign Class Batch</option>
                          {courseClasses.map((cl) => (
                            <option key={cl.id} value={cl.id}>
                              {cl.nameEn} ({cl.batchCode})
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => void handleApproveAdmission(adm)}
                          className="px-3.5 py-1.5 rounded-lg bg-emerald-500 text-black text-xs font-semibold hover:bg-emerald-400"
                        >
                          Approve & Enroll
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleRejectAdmission(adm)}
                          className="px-3.5 py-1.5 rounded-lg bg-red-500/15 dark:bg-red-500/20 text-red-700 dark:text-red-300 text-xs font-semibold hover:bg-red-500/25 dark:hover:bg-red-500/30"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {tab === 'students' && (
        <div className="space-y-6">
          {perms.canManageStudents && (
            <form
              onSubmit={handleAddStudentDirectly}
              className="glass-card rounded-xl p-6 space-y-4"
            >
              <h3 className="font-display text-xl font-semibold text-[#181613] dark:text-[#F5F3ED]">Register Student Directly</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <input
                  type="text"
                  required
                  placeholder="Student Full Name *"
                  value={stuName}
                  onChange={(e) => setStuName(e.target.value)}
                  className="px-3 py-2 rounded-lg input-modern"
                />
                <input
                  type="text"
                  required
                  placeholder="Father's Name *"
                  value={stuFather}
                  onChange={(e) => setStuFather(e.target.value)}
                  className="px-3 py-2 rounded-lg input-modern"
                />
                <input
                  type="tel"
                  required
                  placeholder="Phone *"
                  value={stuPhone}
                  onChange={(e) => setStuPhone(e.target.value)}
                  className="px-3 py-2 rounded-lg input-modern"
                />
                <input
                  type="email"
                  placeholder="Student Email (for Portal login)"
                  value={stuEmail}
                  onChange={(e) => setStuEmail(e.target.value)}
                  className="px-3 py-2 rounded-lg input-modern"
                />
                <select
                  value={stuCourseId}
                  onChange={(e) => setStuCourseId(e.target.value)}
                  className="px-3 py-2 rounded-lg input-modern"
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.titleEn}
                    </option>
                  ))}
                </select>
                <select
                  value={stuClassId}
                  onChange={(e) => setStuClassId(e.target.value)}
                  className="px-3 py-2 rounded-lg input-modern"
                >
                  <option value="">Assign Class</option>
                  {classes.map((cl) => (
                    <option key={cl.id} value={cl.id}>
                      {cl.nameEn}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg btn-gold text-xs font-semibold"
              >
                Add & Enroll Student
              </button>
            </form>
          )}

          <div className="glass-card rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-black/[0.08] dark:border-white/10">
              <h3 className="text-sm font-semibold text-[#181613] dark:text-[#F5F3ED]">Student Directory ({students.length})</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm">
                <thead className="bg-[#F4EFE4] dark:bg-[#090A0D] text-[#5C564D] dark:text-[#A39E93] border-b border-black/[0.08] dark:border-white/10">
                  <tr>
                    <th className="text-start px-4 py-3">App #</th>
                    <th className="text-start px-4 py-3">Name</th>
                    <th className="text-start px-4 py-3">Course</th>
                    <th className="text-start px-4 py-3">Class</th>
                    <th className="text-start px-4 py-3">Phone</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.06] dark:divide-white/5">
                  {students.map((s) => (
                    <tr key={s.id}>
                      <td className="px-4 py-3 font-mono-num text-[#8A5A08] dark:text-[#E5C158] font-medium">{s.applicationNumber}</td>
                      <td className="px-4 py-3 text-[#181613] dark:text-[#F5F3ED]">{s.fullName}</td>
                      <td className="px-4 py-3 text-[#3F3B34] dark:text-[#C8C3B8]">{s.courseTitle}</td>
                      <td className="px-4 py-3 text-[#3F3B34] dark:text-[#C8C3B8]">{s.className || 'Unassigned'}</td>
                      <td className="px-4 py-3 font-mono-num text-[#5C564D] dark:text-[#A39E93]">{s.phone}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'classes' && (
        <div className="glass-card rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-black/[0.08] dark:border-white/10">
            <h2 className="font-display text-2xl font-semibold text-[#181613] dark:text-[#F5F3ED]">Classes & Teacher Assignment</h2>
          </div>
          <div className="divide-y divide-black/[0.08] dark:divide-white/10">
            {classes.map((cl) => (
              <div key={cl.id} className="p-5 flex flex-wrap items-center justify-between gap-4 text-xs sm:text-sm">
                <div>
                  <p className="font-semibold text-[#181613] dark:text-[#F5F3ED]">
                    {cl.nameEn} <span className="font-mono-num text-[#8A5A08] dark:text-[#E5C158]">({cl.batchCode})</span>
                  </p>
                  <p className="text-xs text-[#5C564D] dark:text-[#A39E93]">
                    {cl.courseTitle} · {cl.scheduleEn}
                  </p>
                </div>
                {perms.canManageStudents && (
                  <select
                    value={cl.teacherUid || ''}
                    onChange={(e) => void handleAssignTeacher(cl.id, e.target.value)}
                    className="px-3 py-2 rounded-lg input-modern text-xs"
                  >
                    <option value="">Unassigned Teacher</option>
                    {teachers.map((tc) => (
                      <option key={tc.uid} value={tc.uid}>
                        {tc.fullName} ({tc.email})
                      </option>
                    ))}
                  </select>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'attendance' && (
        <div className="glass-card rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-black/[0.08] dark:border-white/10">
            <h2 className="font-display text-2xl font-semibold text-[#181613] dark:text-[#F5F3ED]">Recent Attendance Log</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#F4EFE4] dark:bg-[#090A0D] text-[#5C564D] dark:text-[#A39E93] border-b border-black/[0.08] dark:border-white/10">
                <tr>
                  <th className="text-start px-4 py-3">Date</th>
                  <th className="text-start px-4 py-3">Student</th>
                  <th className="text-start px-4 py-3">Status</th>
                  <th className="text-start px-4 py-3">Marked By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.06] dark:divide-white/5">
                {attendance.slice(0, 60).map((att) => (
                  <tr key={att.id}>
                    <td className="px-4 py-2.5 font-mono-num text-[#3F3B34] dark:text-[#C8C3B8]">{att.date}</td>
                    <td className="px-4 py-2.5 text-[#181613] dark:text-[#F5F3ED]">{att.studentName}</td>
                    <td className="px-4 py-2.5 capitalize text-[#3F3B34] dark:text-[#C8C3B8]">{att.status}</td>
                    <td className="px-4 py-2.5 text-[#5C564D] dark:text-[#A39E93]">{att.markedByName}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'notices' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {perms.canPublishAnnouncements && (
            <form
              onSubmit={handlePublishAnnouncement}
              className="lg:col-span-5 glass-card rounded-xl p-6 space-y-4 h-fit"
            >
              <h3 className="font-display text-2xl font-semibold text-[#181613] dark:text-[#F5F3ED]">Publish Announcement</h3>
              <input
                type="text"
                required
                placeholder="Title (English) *"
                value={annTitleEn}
                onChange={(e) => setAnnTitleEn(e.target.value)}
                className="w-full px-3 py-2 rounded-lg input-modern text-xs"
              />
              <input
                type="text"
                dir="rtl"
                placeholder="عنوان (اردو)"
                value={annTitleUr}
                onChange={(e) => setAnnTitleUr(e.target.value)}
                className="w-full px-3 py-2 rounded-lg input-modern text-xs"
              />
              <textarea
                rows={3}
                required
                placeholder="Announcement Details (English) *"
                value={annBodyEn}
                onChange={(e) => setAnnBodyEn(e.target.value)}
                className="w-full px-3 py-2 rounded-lg input-modern text-xs"
              />
              <textarea
                rows={3}
                dir="rtl"
                placeholder="تفصیل (اردو)"
                value={annBodyUr}
                onChange={(e) => setAnnBodyUr(e.target.value)}
                className="w-full px-3 py-2 rounded-lg input-modern text-xs"
              />
              <div className="grid grid-cols-2 gap-3 text-xs">
                <select
                  value={annAudience}
                  onChange={(e) => setAnnAudience(e.target.value as 'all' | 'students' | 'teachers')}
                  className="px-3 py-2 rounded-lg input-modern"
                >
                  <option value="all">Public & Everyone</option>
                  <option value="students">Students Only</option>
                  <option value="teachers">Teachers Only</option>
                </select>
                <input
                  type="date"
                  value={annExpiry}
                  onChange={(e) => setAnnExpiry(e.target.value)}
                  className="px-3 py-2 rounded-lg input-modern"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-[#3F3B34] dark:text-[#C8C3B8]">
                <input
                  type="checkbox"
                  checked={annImportant}
                  onChange={(e) => setAnnImportant(e.target.checked)}
                  className="accent-[#B58218] dark:accent-[#D4AF37]"
                />
                <span>Mark as Important Notice</span>
              </label>
              <button
                type="submit"
                className="w-full py-2.5 rounded-lg btn-gold text-xs font-semibold"
              >
                Publish Notice
              </button>
            </form>
          )}
          <div className="lg:col-span-7 space-y-3">
            {announcements.map((a) => (
              <div key={a.id} className="glass-card rounded-xl p-5 space-y-1">
                <div className="flex justify-between text-xs text-[#5C564D] dark:text-[#A39E93]">
                  <span>Audience: {a.audience}</span>
                  <span>{a.expiresAt ? `Expires ${a.expiresAt}` : 'No expiry'}</span>
                </div>
                <h4 className="font-semibold text-[#181613] dark:text-[#F5F3ED]">{isUr ? a.titleUr : a.titleEn}</h4>
                <p className="text-xs text-[#3F3B34] dark:text-[#C8C3B8]">{isUr ? a.bodyUr : a.bodyEn}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'reports' && (
        perms.canViewReports ? (
          <ReportsPanel
            isUr={isUr}
            courses={courses}
            classes={classes}
            students={students}
            admissions={admissions}
            attendance={attendance}
            results={results}
          />
        ) : (
          <div className="p-6 glass-card rounded-xl text-sm text-amber-700 dark:text-amber-300">
            Report viewing permission has not been granted by the Super Admin.
          </div>
        )
      )}

      {tab === 'inquiries' && (
        <div className="glass-card rounded-xl divide-y divide-black/[0.08] dark:divide-white/10">
          {messages.length === 0 ? (
            <p className="p-6 text-sm text-[#5C564D] dark:text-[#A39E93]">No contact form messages yet.</p>
          ) : (
            messages.map((m) => (
              <div key={m.id} className="p-5 space-y-1.5 text-xs sm:text-sm">
                <div className="flex justify-between">
                  <span className="font-semibold text-[#181613] dark:text-[#F5F3ED]">{m.subject}</span>
                  <span className="font-mono-num text-[#8A5A08] dark:text-[#E5C158] font-medium">{m.phone}</span>
                </div>
                <p className="text-[#3F3B34] dark:text-[#C8C3B8]">{m.message}</p>
                <p className="text-xs text-[#6E685E] dark:text-[#8E897E]">
                  From {m.name} {m.email ? `(${m.email})` : ''}
                </p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
