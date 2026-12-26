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
  where,
  writeBatch,
} from 'firebase/firestore';
import { Bell, CalendarCheck, CheckCircle2, ClipboardList, FileEdit, GraduationCap, Plus } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { createSafeId, db, handleFirestoreError, OperationType, recordAuditLog } from '../../lib/firebase';
import {
  AttendanceRecord,
  ExamQuestion,
  ExamResult,
  ExamSubmission,
  ExamTest,
  StudentRecord,
} from '../../types/institute';

function computeGrade(pct: number): string {
  if (pct >= 85) return 'A+';
  if (pct >= 75) return 'A';
  if (pct >= 65) return 'B';
  if (pct >= 50) return 'C';
  return 'F';
}

export const TeacherDashboard: React.FC = () => {
  const { lang, t, userProfile, classes, announcements } = useApp();
  const isUr = lang === 'ur';

  const [tab, setTab] = useState<'classes' | 'attendance' | 'exams' | 'grading' | 'notices'>('classes');
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [tests, setTests] = useState<ExamTest[]>([]);
  const [submissions, setSubmissions] = useState<ExamSubmission[]>([]);
  const [results, setResults] = useState<ExamResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusBanner, setStatusBanner] = useState('');

  // Attendance state
  const [attClassId, setAttClassId] = useState('');
  const [attDate, setAttDate] = useState(new Date().toISOString().slice(0, 10));
  const [attMap, setAttMap] = useState<Record<string, 'present' | 'absent' | 'leave'>>({});
  const [attRemarks, setAttRemarks] = useState<Record<string, string>>({});
  const [savingAtt, setSavingAtt] = useState(false);

  // Create Test state
  const [testClassId, setTestClassId] = useState('');
  const [testTitleEn, setTestTitleEn] = useState('');
  const [testTitleUr, setTestTitleUr] = useState('');
  const [testDuration, setTestDuration] = useState(30);
  const [testTotalMarks, setTestTotalMarks] = useState(50);
  const [testStartDate, setTestStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [testEndDate, setTestEndDate] = useState('');

  // Question Builder state
  const [selectedTestId, setSelectedTestId] = useState('');
  const [testQuestions, setTestQuestions] = useState<ExamQuestion[]>([]);
  const [qType, setQType] = useState<'mcq' | 'written'>('mcq');
  const [qPromptEn, setQPromptEn] = useState('');
  const [qPromptUr, setQPromptUr] = useState('');
  const [qMarks, setQMarks] = useState(5);
  const [qOpt0, setQOpt0] = useState('');
  const [qOpt1, setQOpt1] = useState('');
  const [qOpt2, setQOpt2] = useState('');
  const [qOpt3, setQOpt3] = useState('');
  const [qCorrect, setQCorrect] = useState(0);

  // Grading state
  const [gradingSub, setGradingSub] = useState<ExamSubmission | null>(null);
  const [writtenScores, setWrittenScores] = useState<Record<string, number>>({});
  const [writtenFeedback, setWrittenFeedback] = useState<Record<string, string>>({});

  const myClasses = useMemo(
    () => classes.filter((c) => c.teacherUid === userProfile?.uid),
    [classes, userProfile]
  );

  const loadTeacherData = useCallback(async () => {
    if (!userProfile) return;
    setLoading(true);
    try {
      const [stuSnap, tstSnap, subSnap, resSnap] = await Promise.all([
        getDocs(query(collection(db, 'students'), where('teacherUid', '==', userProfile.uid), limit(150))).catch(() => null),
        getDocs(query(collection(db, 'tests'), where('teacherUid', '==', userProfile.uid), limit(60))).catch(() => null),
        getDocs(query(collection(db, 'submissions'), where('teacherUid', '==', userProfile.uid), limit(150))).catch(() => null),
        getDocs(query(collection(db, 'results'), where('teacherUid', '==', userProfile.uid), limit(150))).catch(() => null),
      ]);

      if (stuSnap) {
        setStudents(stuSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StudentRecord, 'id'>) })));
      }
      if (tstSnap) {
        const list = tstSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ExamTest, 'id'>) }));
        setTests(list);
        if (!selectedTestId && list[0]) setSelectedTestId(list[0].id);
      }
      if (subSnap) {
        setSubmissions(subSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ExamSubmission, 'id'>) })));
      }
      if (resSnap) {
        setResults(resSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ExamResult, 'id'>) })));
      }
    } finally {
      setLoading(false);
    }
  }, [userProfile, selectedTestId]);

  useEffect(() => {
    void loadTeacherData();
  }, [loadTeacherData]);

  useEffect(() => {
    if (myClasses.length > 0 && !attClassId) setAttClassId(myClasses[0].id);
    if (myClasses.length > 0 && !testClassId) setTestClassId(myClasses[0].id);
  }, [myClasses, attClassId, testClassId]);

  // Load questions for selected test
  useEffect(() => {
    if (!selectedTestId) {
      setTestQuestions([]);
      return;
    }
    void getDocs(query(collection(db, 'tests', selectedTestId, 'questions'), limit(100))).then((snap) => {
      setTestQuestions(
        snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<ExamQuestion, 'id'>) }))
          .sort((a, b) => a.order - b.order)
      );
    });
  }, [selectedTestId]);

  const attClassStudents = useMemo(
    () => students.filter((s) => s.classId === attClassId),
    [students, attClassId]
  );

  // Load existing attendance for selected date & class
  useEffect(() => {
    if (!attClassId || !attDate || !userProfile) return;
    void getDocs(
      query(
        collection(db, 'attendance'),
        where('teacherUid', '==', userProfile.uid),
        where('classId', '==', attClassId),
        where('date', '==', attDate),
        limit(100)
      )
    )
      .then((snap) => {
        const nextMap: Record<string, 'present' | 'absent' | 'leave'> = {};
        const nextRem: Record<string, string> = {};
        snap.docs.forEach((d) => {
          const rec = d.data() as AttendanceRecord;
          nextMap[rec.studentId] = rec.status;
          if (rec.remarks) nextRem[rec.studentId] = rec.remarks;
        });
        setAttMap(nextMap);
        setAttRemarks(nextRem);
      })
      .catch(() => {});
  }, [attClassId, attDate, userProfile]);

  const handleSaveAttendance = async () => {
    if (!userProfile || !attClassId || attClassStudents.length === 0) return;
    const cls = myClasses.find((c) => c.id === attClassId);
    if (!cls) return;
    setSavingAtt(true);
    setStatusBanner('');
    try {
      const batch = writeBatch(db);
      attClassStudents.forEach((stu) => {
        const docId = `${attDate}_${attClassId}_${stu.id}`.replace(/[^a-zA-Z0-9_-]/g, '_');
        batch.set(doc(db, 'attendance', docId), {
          date: attDate,
          courseId: cls.courseId,
          classId: cls.id,
          teacherUid: userProfile.uid,
          studentId: stu.id,
          studentUid: stu.uid || '',
          studentName: stu.fullName,
          status: attMap[stu.id] || 'present',
          markedByUid: userProfile.uid,
          markedByName: userProfile.fullName,
          remarks: attRemarks[stu.id] || '',
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
      await recordAuditLog({
        actorUid: userProfile.uid,
        actorEmail: userProfile.email,
        actorRole: userProfile.role,
        action: 'MARK_ATTENDANCE',
        targetType: 'class',
        targetId: cls.id,
        details: `Marked attendance for ${attClassStudents.length} students on ${attDate}`,
      });
      setStatusBanner(`Attendance saved for ${cls.nameEn} (${attDate}).`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'attendance');
    } finally {
      setSavingAtt(false);
    }
  };

  const handleCreateTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile || !testClassId || !testTitleEn.trim()) return;
    const cls = myClasses.find((c) => c.id === testClassId);
    if (!cls) return;

    const testId = createSafeId('tst');
    try {
      await setDoc(doc(db, 'tests', testId), {
        titleEn: testTitleEn.trim(),
        titleUr: testTitleUr.trim() || testTitleEn.trim(),
        courseId: cls.courseId,
        classId: cls.id,
        teacherUid: userProfile.uid,
        teacherName: userProfile.fullName,
        durationMinutes: Number(testDuration),
        totalMarks: Number(testTotalMarks),
        startDate: testStartDate,
        endDate: testEndDate,
        status: 'draft',
        resultsPublished: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setTestTitleEn('');
      setTestTitleUr('');
      setSelectedTestId(testId);
      setStatusBanner('Online test created. Add MCQ and Written questions below, then publish.');
      await loadTeacherData();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `tests/${testId}`);
    }
  };

  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTestId || !qPromptEn.trim()) return;
    const qId = createSafeId('q');
    const nextOrder = testQuestions.length + 1;
    const payload: Record<string, unknown> = {
      order: nextOrder,
      type: qType,
      promptEn: qPromptEn.trim(),
      promptUr: qPromptUr.trim(),
      marks: Number(qMarks),
    };
    if (qType === 'mcq') {
      payload.options = [qOpt0, qOpt1, qOpt2, qOpt3].map((s) => s.trim()).filter(Boolean);
      payload.correctOptionIndex = Number(qCorrect);
    }
    try {
      await setDoc(doc(db, 'tests', selectedTestId, 'questions', qId), payload);
      setQPromptEn('');
      setQPromptUr('');
      setQOpt0('');
      setQOpt1('');
      setQOpt2('');
      setQOpt3('');
      const snap = await getDocs(query(collection(db, 'tests', selectedTestId, 'questions'), limit(100)));
      setTestQuestions(
        snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<ExamQuestion, 'id'>) }))
          .sort((a, b) => a.order - b.order)
      );
      setStatusBanner(`Question #${nextOrder} added.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `tests/${selectedTestId}/questions/${qId}`);
    }
  };

  const toggleTestStatus = async (test: ExamTest, nextStatus: 'draft' | 'published' | 'closed') => {
    try {
      await updateDoc(doc(db, 'tests', test.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      setStatusBanner(`Test "${test.titleEn}" marked as ${nextStatus}.`);
      await loadTeacherData();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `tests/${test.id}`);
    }
  };

  const openGrading = (sub: ExamSubmission) => {
    setGradingSub(sub);
    const initScores: Record<string, number> = {};
    const initFb: Record<string, string> = {};
    sub.answers.forEach((a) => {
      if (a.type === 'written') {
        initScores[a.questionId] = a.awardedMarks || 0;
        initFb[a.questionId] = a.feedback || '';
      }
    });
    setWrittenScores(initScores);
    setWrittenFeedback(initFb);
  };

  const handleSaveGrading = async (publishNow: boolean) => {
    if (!gradingSub || !userProfile) return;
    let writtenTotal = 0;
    const updatedAnswers = gradingSub.answers.map((a) => {
      if (a.type === 'written') {
        const pts = Math.min(a.maxMarks, Math.max(0, Number(writtenScores[a.questionId] || 0)));
        writtenTotal += pts;
        return {
          ...a,
          awardedMarks: pts,
          feedback: writtenFeedback[a.questionId] || '',
        };
      }
      return a;
    });

    const totalObtained = (gradingSub.mcqMarks || 0) + writtenTotal;
    const pct = gradingSub.totalMarks > 0 ? Math.round((totalObtained / gradingSub.totalMarks) * 100) : 0;
    const grade = computeGrade(pct);

    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'submissions', gradingSub.id), {
        answers: updatedAnswers,
        writtenMarks: writtenTotal,
        totalObtainedMarks: totalObtained,
        status: 'graded',
        gradedAt: serverTimestamp(),
        gradedByUid: userProfile.uid,
      });

      batch.set(doc(db, 'results', gradingSub.id), {
        testId: gradingSub.testId,
        testTitle: gradingSub.testTitle,
        courseId: gradingSub.courseId,
        classId: gradingSub.classId,
        studentUid: gradingSub.studentUid,
        studentName: gradingSub.studentName,
        mcqMarks: gradingSub.mcqMarks || 0,
        writtenMarks: writtenTotal,
        totalObtainedMarks: totalObtained,
        totalMarks: gradingSub.totalMarks,
        percentage: pct,
        grade,
        published: publishNow,
        publishedAt: publishNow ? serverTimestamp() : null,
        teacherUid: userProfile.uid,
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
      setGradingSub(null);
      setStatusBanner(
        publishNow
          ? `Submission graded and result published for ${gradingSub.studentName}.`
          : `Submission graded (saved unpublished) for ${gradingSub.studentName}.`
      );
      await loadTeacherData();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `submissions/${gradingSub.id}`);
    }
  };

  const handleToggleResultPublish = async (res: ExamResult) => {
    try {
      await updateDoc(doc(db, 'results', res.id), {
        published: !res.published,
        publishedAt: !res.published ? serverTimestamp() : null,
        updatedAt: serverTimestamp(),
      });
      await loadTeacherData();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `results/${res.id}`);
    }
  };

  const teacherAnnouncements = useMemo(
    () => announcements.filter((a) => a.active && (a.audience === 'all' || a.audience === 'teachers')),
    [announcements]
  );

  if (loading) {
    return <div className="p-8 text-sm text-[#5C564D] dark:text-[#A39E93]">{t('loading')}</div>;
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl glass-card">
        {[
          { id: 'classes', label: isUr ? 'میری کلاسز و طلبہ' : 'My Classes & Students', icon: GraduationCap },
          { id: 'attendance', label: isUr ? 'روزانہ حاضری' : 'Mark Attendance', icon: CalendarCheck },
          { id: 'exams', label: isUr ? 'آن لائن امتحانات' : 'Create & Manage Exams', icon: ClipboardList },
          { id: 'grading', label: isUr ? 'مارکنگ اور نتائج' : 'Grade & Publish Results', icon: FileEdit },
          { id: 'notices', label: isUr ? 'اعلانات' : 'Announcements', icon: Bell },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as typeof tab)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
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

      {statusBanner && (
        <div className="p-4 rounded-xl bg-emerald-500/12 border border-emerald-600/30 dark:border-emerald-500/30 text-sm text-emerald-800 dark:text-emerald-300 flex items-center gap-2.5">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{statusBanner}</span>
        </div>
      )}

      {tab === 'classes' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {myClasses.length === 0 ? (
              <div className="md:col-span-2 glass-card rounded-xl p-8 text-sm text-[#5C564D] dark:text-[#A39E93]">
                No classes are currently assigned to your teacher account ({userProfile?.email}). Ask the Super Admin or Admin to assign a class batch to you.
              </div>
            ) : (
              myClasses.map((cls) => {
                const count = students.filter((s) => s.classId === cls.id).length;
                return (
                  <div key={cls.id} className="glass-card rounded-xl p-6 space-y-2">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-mono-num text-[#8A5A08] dark:text-[#E5C158] font-semibold">{cls.batchCode}</span>
                      <span className="capitalize font-medium text-emerald-700 dark:text-emerald-400">{cls.status}</span>
                    </div>
                    <h3 className="font-display text-2xl font-semibold text-[#181613] dark:text-[#F5F3ED]">
                      {isUr ? cls.nameUr : cls.nameEn}
                    </h3>
                    <p className="text-xs text-[#5C564D] dark:text-[#A39E93]">{cls.courseTitle}</p>
                    <p className="text-xs text-[#3F3B34] dark:text-[#C8C3B8]">
                      {isUr ? cls.scheduleUr : cls.scheduleEn} ·{' '}
                      <span className="font-mono-num text-[#8A5A08] dark:text-[#E5C158] font-semibold">{count} Students</span>
                    </p>
                  </div>
                );
              })
            )}
          </div>

          {students.length > 0 && (
            <div className="glass-card rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-black/[0.08] dark:border-white/10">
                <h3 className="text-sm font-semibold text-[#181613] dark:text-[#F5F3ED]">Enrolled Students in My Classes</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs sm:text-sm">
                  <thead className="bg-[#F4EFE4] dark:bg-[#090A0D] text-[#5C564D] dark:text-[#A39E93] border-b border-black/[0.08] dark:border-white/10">
                    <tr>
                      <th className="text-start px-4 py-3 font-medium">App #</th>
                      <th className="text-start px-4 py-3 font-medium">Student Name</th>
                      <th className="text-start px-4 py-3 font-medium">Class</th>
                      <th className="text-start px-4 py-3 font-medium">Phone</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/[0.06] dark:divide-white/5">
                    {students.map((s) => (
                      <tr key={s.id}>
                        <td className="px-4 py-3 font-mono-num text-[#8A5A08] dark:text-[#E5C158] font-medium">{s.applicationNumber}</td>
                        <td className="px-4 py-3 text-[#181613] dark:text-[#F5F3ED]">{s.fullName}</td>
                        <td className="px-4 py-3 text-[#3F3B34] dark:text-[#C8C3B8]">{s.className || '—'}</td>
                        <td className="px-4 py-3 font-mono-num text-[#5C564D] dark:text-[#A39E93]">{s.phone}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'attendance' && (
        <div className="glass-card rounded-xl p-6 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4">
              <label className="block space-y-1 text-xs">
                <span className="text-[#5C564D] dark:text-[#A39E93]">Select Assigned Class</span>
                <select
                  value={attClassId}
                  onChange={(e) => setAttClassId(e.target.value)}
                  className="block px-3.5 py-2 rounded-lg input-modern text-sm"
                >
                  {myClasses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nameEn} ({c.batchCode})
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1 text-xs">
                <span className="text-[#5C564D] dark:text-[#A39E93]">Date</span>
                <input
                  type="date"
                  value={attDate}
                  onChange={(e) => setAttDate(e.target.value)}
                  className="block px-3.5 py-2 rounded-lg input-modern text-sm"
                />
              </label>
            </div>

            <button
              type="button"
              disabled={savingAtt || attClassStudents.length === 0}
              onClick={() => void handleSaveAttendance()}
              className="px-5 py-2.5 rounded-lg btn-gold text-xs font-semibold disabled:opacity-50"
            >
              {savingAtt ? t('loading') : 'Save Daily Attendance'}
            </button>
          </div>

          {attClassStudents.length === 0 ? (
            <p className="text-sm text-[#5C564D] dark:text-[#A39E93]">No students enrolled in this class yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm">
                <thead className="bg-[#F4EFE4] dark:bg-[#090A0D] text-[#5C564D] dark:text-[#A39E93] border-b border-black/[0.08] dark:border-white/10">
                  <tr>
                    <th className="text-start px-4 py-3">Student</th>
                    <th className="text-start px-4 py-3">Status</th>
                    <th className="text-start px-4 py-3">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.06] dark:divide-white/5">
                  {attClassStudents.map((stu) => {
                    const currentStatus = attMap[stu.id] || 'present';
                    return (
                      <tr key={stu.id}>
                        <td className="px-4 py-3">
                          <span className="text-[#181613] dark:text-[#F5F3ED] font-medium block">{stu.fullName}</span>
                          <span className="text-xs font-mono-num text-[#6E685E] dark:text-[#8E897E]">{stu.applicationNumber}</span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="inline-flex p-0.5 rounded-lg bg-[#F4EFE4] dark:bg-[#090A0D] border border-black/[0.08] dark:border-white/10 gap-1">
                            {(['present', 'absent', 'leave'] as const).map((st) => (
                              <button
                                key={st}
                                type="button"
                                onClick={() => setAttMap((p) => ({ ...p, [stu.id]: st }))}
                                className={`px-3 py-1.5 rounded-md text-xs font-semibold capitalize ${
                                  currentStatus === st
                                    ? st === 'present'
                                      ? 'bg-emerald-500 text-black'
                                      : st === 'absent'
                                        ? 'bg-red-500 text-white'
                                        : 'bg-amber-400 text-black'
                                    : 'text-[#5C564D] dark:text-[#A39E93] hover:text-[#181613] dark:hover:text-white'
                                }`}
                              >
                                {t(st)}
                              </button>
                            ))}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="text"
                            placeholder="Optional note"
                            value={attRemarks[stu.id] || ''}
                            onChange={(e) => setAttRemarks((p) => ({ ...p, [stu.id]: e.target.value }))}
                            className="w-full px-3 py-1.5 rounded-md input-modern text-xs"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'exams' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Create Test Form */}
          <form
            onSubmit={handleCreateTest}
            className="lg:col-span-5 glass-card rounded-xl p-6 space-y-4 h-fit"
          >
            <h3 className="font-display text-2xl font-semibold text-[#181613] dark:text-[#F5F3ED]">Create New Online Test</h3>
            <label className="block space-y-1 text-xs">
              <span className="text-[#3F3B34] dark:text-[#C8C3B8]">Class Batch *</span>
              <select
                required
                value={testClassId}
                onChange={(e) => setTestClassId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg input-modern text-sm"
              >
                {myClasses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nameEn} ({c.batchCode})
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1 text-xs">
              <span className="text-[#3F3B34] dark:text-[#C8C3B8]">Test Title (English) *</span>
              <input
                type="text"
                required
                value={testTitleEn}
                onChange={(e) => setTestTitleEn(e.target.value)}
                className="w-full px-3 py-2 rounded-lg input-modern text-sm"
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="text-[#3F3B34] dark:text-[#C8C3B8]">Test Title (Urdu)</span>
              <input
                type="text"
                dir="rtl"
                value={testTitleUr}
                onChange={(e) => setTestTitleUr(e.target.value)}
                className="w-full px-3 py-2 rounded-lg input-modern text-sm"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1 text-xs">
                <span className="text-[#3F3B34] dark:text-[#C8C3B8]">Duration (Minutes)</span>
                <input
                  type="number"
                  min={5}
                  max={300}
                  value={testDuration}
                  onChange={(e) => setTestDuration(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg input-modern text-sm font-mono-num"
                />
              </label>
              <label className="block space-y-1 text-xs">
                <span className="text-[#3F3B34] dark:text-[#C8C3B8]">Total Marks</span>
                <input
                  type="number"
                  min={1}
                  max={1000}
                  value={testTotalMarks}
                  onChange={(e) => setTestTotalMarks(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg input-modern text-sm font-mono-num"
                />
              </label>
              <label className="block space-y-1 text-xs">
                <span className="text-[#3F3B34] dark:text-[#C8C3B8]">Start Date</span>
                <input
                  type="date"
                  value={testStartDate}
                  onChange={(e) => setTestStartDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg input-modern text-xs"
                />
              </label>
              <label className="block space-y-1 text-xs">
                <span className="text-[#3F3B34] dark:text-[#C8C3B8]">End Date</span>
                <input
                  type="date"
                  value={testEndDate}
                  onChange={(e) => setTestEndDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg input-modern text-xs"
                />
              </label>
            </div>
            <button
              type="submit"
              disabled={myClasses.length === 0}
              className="w-full py-2.5 rounded-lg btn-gold text-sm font-semibold disabled:opacity-40"
            >
              Create Test
            </button>
          </form>

          {/* Question Builder & Published Tests */}
          <div className="lg:col-span-7 space-y-6">
            <div className="glass-card rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-display text-2xl font-semibold text-[#181613] dark:text-[#F5F3ED]">My Tests</h3>
                <select
                  value={selectedTestId}
                  onChange={(e) => setSelectedTestId(e.target.value)}
                  className="px-3 py-1.5 rounded-lg input-modern text-xs"
                >
                  <option value="">Select a Test to Edit Questions</option>
                  {tests.map((tst) => (
                    <option key={tst.id} value={tst.id}>
                      {tst.titleEn} ({tst.status})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                {tests.map((tst) => (
                  <div
                    key={tst.id}
                    className="p-3.5 rounded-lg bg-[#F4EFE4]/85 dark:bg-[#090A0D] border border-black/[0.08] dark:border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#181613] dark:text-[#F5F3ED]">{tst.titleEn}</p>
                      <p className="text-[#5C564D] dark:text-[#A39E93] font-mono-num">
                        {tst.durationMinutes} min · {tst.totalMarks} marks · Status: {tst.status}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {tst.status !== 'published' && (
                        <button
                          type="button"
                          onClick={() => void toggleTestStatus(tst, 'published')}
                          className="px-3 py-1.5 rounded-md bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 font-semibold hover:bg-emerald-500/30"
                        >
                          Publish Test
                        </button>
                      )}
                      {tst.status === 'published' && (
                        <button
                          type="button"
                          onClick={() => void toggleTestStatus(tst, 'closed')}
                          className="px-3 py-1.5 rounded-md bg-amber-500/20 text-amber-800 dark:text-amber-300 font-semibold"
                        >
                          Close
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {selectedTestId && (
              <div className="glass-card rounded-xl p-6 space-y-5">
                <h3 className="text-sm font-semibold text-[#8A5A08] dark:text-[#E5C158]">
                  Add MCQ or Written Question ({testQuestions.length} added)
                </h3>

                <form onSubmit={handleAddQuestion} className="space-y-3 text-xs">
                  <div className="grid grid-cols-2 gap-3">
                    <select
                      value={qType}
                      onChange={(e) => setQType(e.target.value as 'mcq' | 'written')}
                      className="px-3 py-2 rounded-lg input-modern"
                    >
                      <option value="mcq">Multiple Choice (MCQ)</option>
                      <option value="written">Written Question</option>
                    </select>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={qMarks}
                      onChange={(e) => setQMarks(Number(e.target.value))}
                      placeholder="Marks"
                      className="px-3 py-2 rounded-lg input-modern font-mono-num"
                    />
                  </div>

                  <input
                    type="text"
                    required
                    placeholder="Question Prompt (English) *"
                    value={qPromptEn}
                    onChange={(e) => setQPromptEn(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg input-modern"
                  />

                  <input
                    type="text"
                    dir="rtl"
                    placeholder="سوال (اردو - اختیاری)"
                    value={qPromptUr}
                    onChange={(e) => setQPromptUr(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg input-modern"
                  />

                  {qType === 'mcq' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        required
                        placeholder="Option A"
                        value={qOpt0}
                        onChange={(e) => setQOpt0(e.target.value)}
                        className="px-3 py-2 rounded-lg input-modern"
                      />
                      <input
                        type="text"
                        required
                        placeholder="Option B"
                        value={qOpt1}
                        onChange={(e) => setQOpt1(e.target.value)}
                        className="px-3 py-2 rounded-lg input-modern"
                      />
                      <input
                        type="text"
                        required
                        placeholder="Option C"
                        value={qOpt2}
                        onChange={(e) => setQOpt2(e.target.value)}
                        className="px-3 py-2 rounded-lg input-modern"
                      />
                      <input
                        type="text"
                        required
                        placeholder="Option D"
                        value={qOpt3}
                        onChange={(e) => setQOpt3(e.target.value)}
                        className="px-3 py-2 rounded-lg input-modern"
                      />
                      <label className="sm:col-span-2 flex items-center gap-3 text-[#3F3B34] dark:text-[#C8C3B8]">
                        <span>Correct Option:</span>
                        <select
                          value={qCorrect}
                          onChange={(e) => setQCorrect(Number(e.target.value))}
                          className="px-3 py-1.5 rounded-lg input-modern"
                        >
                          <option value={0}>Option A</option>
                          <option value={1}>Option B</option>
                          <option value={2}>Option C</option>
                          <option value={3}>Option D</option>
                        </select>
                      </label>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg btn-gold font-semibold"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Question</span>
                  </button>
                </form>

                {testQuestions.length > 0 && (
                  <div className="space-y-2 pt-3 border-t border-black/[0.08] dark:border-white/10">
                    {testQuestions.map((q) => (
                      <div key={q.id} className="p-3 rounded-lg bg-[#F4EFE4]/85 dark:bg-[#090A0D] border border-black/[0.08] dark:border-white/10 text-xs">
                        <div className="flex justify-between text-[#5C564D] dark:text-[#A39E93]">
                          <span>
                            Q{q.order} · {q.type.toUpperCase()}
                          </span>
                          <span className="font-mono-num text-[#8A5A08] dark:text-[#E5C158] font-semibold">{q.marks} Marks</span>
                        </div>
                        <p className="text-[#181613] dark:text-[#F5F3ED] mt-1">{q.promptEn}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'grading' && (
        <div className="space-y-6">
          {gradingSub && (
            <div className="glass-card-gold rounded-xl p-6 space-y-5">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="font-display text-2xl font-semibold text-[#181613] dark:text-[#F5F3ED]">
                    Grading: {gradingSub.studentName}
                  </h3>
                  <p className="text-xs text-[#5C564D] dark:text-[#A39E93]">
                    {gradingSub.testTitle} · Auto-checked MCQ Marks:{' '}
                    <span className="font-mono-num text-[#8A5A08] dark:text-[#E5C158] font-semibold">{gradingSub.mcqMarks}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setGradingSub(null)}
                  className="text-xs text-[#5C564D] dark:text-[#A39E93] hover:text-[#181613] dark:hover:text-white"
                >
                  Close
                </button>
              </div>

              <div className="space-y-3">
                {gradingSub.answers.map((ans, idx) => (
                  <div key={ans.questionId} className="p-4 rounded-lg bg-[#F4EFE4]/85 dark:bg-[#090A0D] border border-black/[0.08] dark:border-white/10 text-xs space-y-2">
                    <div className="flex justify-between text-[#5C564D] dark:text-[#A39E93]">
                      <span>
                        Q{idx + 1} ({ans.type.toUpperCase()})
                      </span>
                      <span className="font-mono-num">Max: {ans.maxMarks}</span>
                    </div>
                    <p className="text-sm text-[#181613] dark:text-[#F5F3ED]">{ans.promptEn}</p>
                    {ans.type === 'mcq' ? (
                      <p className="text-emerald-700 dark:text-emerald-400 font-mono-num font-semibold">
                        Auto-graded: {ans.awardedMarks} / {ans.maxMarks}
                      </p>
                    ) : (
                      <div className="space-y-2">
                        <div className="p-3 rounded bg-white dark:bg-[#0F1014] border border-black/[0.08] dark:border-white/10 text-[#3F3B34] dark:text-[#C8C3B8]">
                          {ans.writtenAnswer || '(No written answer submitted)'}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <input
                            type="number"
                            min={0}
                            max={ans.maxMarks}
                            value={writtenScores[ans.questionId] ?? 0}
                            onChange={(e) =>
                              setWrittenScores((p) => ({ ...p, [ans.questionId]: Number(e.target.value) }))
                            }
                            placeholder="Awarded Marks"
                            className="px-3 py-1.5 rounded input-modern font-mono-num"
                          />
                          <input
                            type="text"
                            value={writtenFeedback[ans.questionId] || ''}
                            onChange={(e) =>
                              setWrittenFeedback((p) => ({ ...p, [ans.questionId]: e.target.value }))
                            }
                            placeholder="Teacher feedback"
                            className="sm:col-span-2 px-3 py-1.5 rounded input-modern"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => void handleSaveGrading(false)}
                  className="px-4 py-2 rounded-lg border border-[#B58218]/45 dark:border-[#D4AF37]/40 text-xs font-semibold text-[#8A5A08] dark:text-[#E5C158] hover:bg-[#B58218]/10"
                >
                  Save Grading (Unpublished)
                </button>
                <button
                  type="button"
                  onClick={() => void handleSaveGrading(true)}
                  className="px-5 py-2 rounded-lg btn-gold text-xs font-semibold"
                >
                  Save & Publish Result to Student
                </button>
              </div>
            </div>
          )}

          <div className="glass-card rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-black/[0.08] dark:border-white/10">
              <h3 className="text-sm font-semibold text-[#181613] dark:text-[#F5F3ED]">Student Exam Submissions</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm">
                <thead className="bg-[#F4EFE4] dark:bg-[#090A0D] text-[#5C564D] dark:text-[#A39E93] border-b border-black/[0.08] dark:border-white/10">
                  <tr>
                    <th className="text-start px-4 py-3">Student</th>
                    <th className="text-start px-4 py-3">Test</th>
                    <th className="text-end px-4 py-3">MCQ</th>
                    <th className="text-end px-4 py-3">Total</th>
                    <th className="text-start px-4 py-3">Status</th>
                    <th className="text-end px-4 py-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.06] dark:divide-white/5">
                  {submissions.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-6 text-center text-[#6E685E] dark:text-[#8E897E]">
                        No student submissions yet.
                      </td>
                    </tr>
                  ) : (
                    submissions.map((sub) => (
                      <tr key={sub.id}>
                        <td className="px-4 py-3 text-[#181613] dark:text-[#F5F3ED]">{sub.studentName}</td>
                        <td className="px-4 py-3 text-[#3F3B34] dark:text-[#C8C3B8]">{sub.testTitle}</td>
                        <td className="px-4 py-3 text-end font-mono-num text-[#3F3B34] dark:text-[#C8C3B8]">{sub.mcqMarks}</td>
                        <td className="px-4 py-3 text-end font-mono-num text-[#8A5A08] dark:text-[#E5C158] font-semibold">
                          {sub.totalObtainedMarks}/{sub.totalMarks}
                        </td>
                        <td className="px-4 py-3 capitalize text-[#3F3B34] dark:text-[#C8C3B8]">{sub.status}</td>
                        <td className="px-4 py-3 text-end">
                          <button
                            type="button"
                            onClick={() => openGrading(sub)}
                            className="px-3 py-1 rounded bg-[#B58218]/15 dark:bg-[#D4AF37]/15 text-[#8A5A08] dark:text-[#E5C158] text-xs font-semibold hover:bg-[#B58218]/25 dark:hover:bg-[#D4AF37]/25"
                          >
                            Check & Grade
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="glass-card rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-black/[0.08] dark:border-white/10">
              <h3 className="text-sm font-semibold text-[#181613] dark:text-[#F5F3ED]">Results Publication Control</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm">
                <thead className="bg-[#F4EFE4] dark:bg-[#090A0D] text-[#5C564D] dark:text-[#A39E93] border-b border-black/[0.08] dark:border-white/10">
                  <tr>
                    <th className="text-start px-4 py-3">Student</th>
                    <th className="text-start px-4 py-3">Test</th>
                    <th className="text-end px-4 py-3">Score</th>
                    <th className="text-end px-4 py-3">Grade</th>
                    <th className="text-end px-4 py-3">Visibility</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.06] dark:divide-white/5">
                  {results.map((r) => (
                    <tr key={r.id}>
                      <td className="px-4 py-3 text-[#181613] dark:text-[#F5F3ED]">{r.studentName}</td>
                      <td className="px-4 py-3 text-[#3F3B34] dark:text-[#C8C3B8]">{r.testTitle}</td>
                      <td className="px-4 py-3 text-end font-mono-num text-[#3F3B34] dark:text-[#C8C3B8]">
                        {r.totalObtainedMarks}/{r.totalMarks} ({r.percentage}%)
                      </td>
                      <td className="px-4 py-3 text-end font-mono-num text-[#8A5A08] dark:text-[#E5C158] font-semibold">{r.grade}</td>
                      <td className="px-4 py-3 text-end">
                        <button
                          type="button"
                          onClick={() => void handleToggleResultPublish(r)}
                          className={`px-3 py-1 rounded text-xs font-semibold ${
                            r.published
                              ? 'bg-emerald-500/20 text-emerald-800 dark:text-emerald-300'
                              : 'bg-amber-500/20 text-amber-800 dark:text-amber-300'
                          }`}
                        >
                          {r.published ? 'Published (Click to Hide)' : 'Unpublished (Publish Now)'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'notices' && (
        <div className="space-y-3">
          <h2 className="font-display text-2xl font-semibold text-[#181613] dark:text-[#F5F3ED]">Faculty Announcements</h2>
          {teacherAnnouncements.map((ann) => (
            <div key={ann.id} className="glass-card rounded-xl p-5 space-y-1.5">
              <h3 className="text-base font-semibold text-[#181613] dark:text-[#F5F3ED]">
                {isUr ? ann.titleUr : ann.titleEn}
              </h3>
              <p className="text-sm text-[#3F3B34] dark:text-[#C8C3B8]">{isUr ? ann.bodyUr : ann.bodyEn}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
