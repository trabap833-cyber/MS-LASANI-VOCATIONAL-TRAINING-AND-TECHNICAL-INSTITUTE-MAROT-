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
} from 'firebase/firestore';
import { Bell, BookOpen, CalendarCheck, CheckCircle2, Clock, FileCheck2, User } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { createSafeId, db, handleFirestoreError, OperationType } from '../../lib/firebase';
import {
  AttendanceRecord,
  ExamQuestion,
  ExamResult,
  ExamSubmission,
  ExamTest,
  StudentRecord,
  SubmissionAnswer,
} from '../../types/institute';

export const StudentDashboard: React.FC = () => {
  const { lang, t, userProfile, courses, classes, announcements, refreshAuthProfile } = useApp();
  const isUr = lang === 'ur';

  const [tab, setTab] = useState<'overview' | 'attendance' | 'exams' | 'results' | 'profile'>('overview');
  const [studentRec, setStudentRec] = useState<StudentRecord | null>(null);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [tests, setTests] = useState<ExamTest[]>([]);
  const [submissions, setSubmissions] = useState<ExamSubmission[]>([]);
  const [results, setResults] = useState<ExamResult[]>([]);
  const [loading, setLoading] = useState(true);

  // Profile edit state
  const [phoneInput, setPhoneInput] = useState(userProfile?.phone || '');
  const [addressInput, setAddressInput] = useState(userProfile?.address || '');
  const [profileSaved, setProfileSaved] = useState('');

  // Active Exam Runner state
  const [activeTest, setActiveTest] = useState<ExamTest | null>(null);
  const [questions, setQuestions] = useState<ExamQuestion[]>([]);
  const [mcqAnswers, setMcqAnswers] = useState<Record<string, number>>({});
  const [writtenAnswers, setWrittenAnswers] = useState<Record<string, string>>({});
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [examSubmitting, setExamSubmitting] = useState(false);
  const [examMsg, setExamMsg] = useState('');

  const loadStudentData = useCallback(async () => {
    if (!userProfile) return;
    setLoading(true);
    try {
      const [stuSnap, attSnap, testsSnap, subSnap, resSnap] = await Promise.all([
        getDocs(query(collection(db, 'students'), where('uid', '==', userProfile.uid), limit(1))).catch(
          () => null
        ),
        getDocs(
          query(collection(db, 'attendance'), where('studentUid', '==', userProfile.uid), limit(120))
        ).catch(() => null),
        getDocs(query(collection(db, 'tests'), where('status', '==', 'published'), limit(50))).catch(
          () => null
        ),
        getDocs(
          query(collection(db, 'submissions'), where('studentUid', '==', userProfile.uid), limit(50))
        ).catch(() => null),
        getDocs(
          query(
            collection(db, 'results'),
            where('studentUid', '==', userProfile.uid),
            where('published', '==', true),
            limit(50)
          )
        ).catch(() => null),
      ]);

      const stu =
        stuSnap && !stuSnap.empty
          ? ({ id: stuSnap.docs[0].id, ...(stuSnap.docs[0].data() as Omit<StudentRecord, 'id'>) })
          : null;
      setStudentRec(stu);
      if (stu) {
        setPhoneInput(stu.phone || userProfile.phone || '');
        setAddressInput(stu.address || userProfile.address || '');
      }

      if (attSnap) {
        setAttendance(
          attSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AttendanceRecord, 'id'>) }))
        );
      }
      if (testsSnap) {
        const allPub = testsSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ExamTest, 'id'>),
        }));
        setTests(stu?.classId ? allPub.filter((tst) => tst.classId === stu.classId) : allPub);
      }
      if (subSnap) {
        setSubmissions(
          subSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ExamSubmission, 'id'>) }))
        );
      }
      if (resSnap) {
        setResults(resSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ExamResult, 'id'>) })));
      }
    } finally {
      setLoading(false);
    }
  }, [userProfile]);

  useEffect(() => {
    void loadStudentData();
  }, [loadStudentData]);

  const assignedCourse = useMemo(
    () => courses.find((c) => c.id === studentRec?.courseId),
    [courses, studentRec]
  );
  const assignedClass = useMemo(
    () => classes.find((cl) => cl.id === studentRec?.classId),
    [classes, studentRec]
  );

  const studentAnnouncements = useMemo(
    () =>
      announcements.filter(
        (a) => a.active && (a.audience === 'all' || a.audience === 'students')
      ),
    [announcements]
  );

  const attendanceSummary = useMemo(() => {
    const present = attendance.filter((a) => a.status === 'present').length;
    const absent = attendance.filter((a) => a.status === 'absent').length;
    const leave = attendance.filter((a) => a.status === 'leave').length;
    const rate = attendance.length > 0 ? Math.round((present / attendance.length) * 100) : 100;
    return { present, absent, leave, rate };
  }, [attendance]);

  const submitActiveExam = useCallback(async () => {
    if (!activeTest || !userProfile || examSubmitting || questions.length === 0) return;
    setExamSubmitting(true);
    try {
      let mcqMarks = 0;
      const answers: SubmissionAnswer[] = questions.map((q) => {
        if (q.type === 'mcq') {
          const chosen = mcqAnswers[q.id];
          const isCorrect = typeof chosen === 'number' && chosen === q.correctOptionIndex;
          const awarded = isCorrect ? q.marks : 0;
          mcqMarks += awarded;
          return {
            questionId: q.id,
            type: 'mcq',
            promptEn: q.promptEn,
            selectedOptionIndex: typeof chosen === 'number' ? chosen : -1,
            correctOptionIndex: q.correctOptionIndex ?? 0,
            awardedMarks: awarded,
            maxMarks: q.marks,
          };
        }
        return {
          questionId: q.id,
          type: 'written',
          promptEn: q.promptEn,
          writtenAnswer: writtenAnswers[q.id] || '',
          awardedMarks: 0,
          maxMarks: q.marks,
        };
      });

      const subId = createSafeId('sub');
      await setDoc(doc(db, 'submissions', subId), {
        testId: activeTest.id,
        testTitle: activeTest.titleEn,
        courseId: activeTest.courseId,
        classId: activeTest.classId,
        teacherUid: activeTest.teacherUid,
        studentUid: userProfile.uid,
        studentName: userProfile.fullName,
        answers,
        mcqMarks,
        writtenMarks: 0,
        totalObtainedMarks: mcqMarks,
        totalMarks: activeTest.totalMarks,
        status: 'submitted',
        submittedAt: serverTimestamp(),
      });

      setExamMsg(
        isUr
          ? `امتحان جمع ہو گیا۔ ایم سی کیوز نمبر: ${mcqMarks}۔ نتائج استاد کی تصدیق کے بعد شائع ہوں گے۔`
          : `Exam submitted successfully. Auto-checked MCQ score: ${mcqMarks}. Final results will appear once published by your teacher.`
      );
      setActiveTest(null);
      setQuestions([]);
      await loadStudentData();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'submissions');
    } finally {
      setExamSubmitting(false);
    }
  }, [activeTest, userProfile, examSubmitting, questions, mcqAnswers, writtenAnswers, isUr, loadStudentData]);

  // Live countdown timer
  useEffect(() => {
    if (!activeTest) return;
    if (secondsLeft <= 0) {
      void submitActiveExam();
      return;
    }
    const timer = setInterval(() => {
      setSecondsLeft((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [activeTest, secondsLeft, submitActiveExam]);

  const startExam = async (test: ExamTest) => {
    setExamMsg('');
    const qSnap = await getDocs(query(collection(db, 'tests', test.id, 'questions'), limit(100)));
    const loadedQuestions = qSnap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<ExamQuestion, 'id'>) }))
      .sort((a, b) => a.order - b.order);

    setQuestions(loadedQuestions);
    setMcqAnswers({});
    setWrittenAnswers({});
    setSecondsLeft(test.durationMinutes * 60);
    setActiveTest(test);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile) return;
    setProfileSaved('');
    try {
      await updateDoc(doc(db, 'users', userProfile.uid), {
        phone: phoneInput.trim(),
        address: addressInput.trim(),
        updatedAt: serverTimestamp(),
      });
      if (studentRec) {
        await updateDoc(doc(db, 'students', studentRec.id), {
          phone: phoneInput.trim(),
          address: addressInput.trim(),
          updatedAt: serverTimestamp(),
        });
      }
      await refreshAuthProfile();
      setProfileSaved(isUr ? 'پروفائل محفوظ ہو گیا۔' : 'Contact details updated successfully.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${userProfile.uid}`);
    }
  };

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (loading) {
    return <div className="p-8 text-sm text-[#5C564D] dark:text-[#A39E93]">{t('loading')}</div>;
  }

  return (
    <div className="space-y-8">
      {/* Sub-navigation tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl glass-card">
        {[
          { id: 'overview', label: isUr ? 'جائزہ و اعلانات' : 'Overview & Notices', icon: BookOpen },
          { id: 'attendance', label: isUr ? 'حاضری' : 'Attendance', icon: CalendarCheck },
          { id: 'exams', label: isUr ? 'آن لائن امتحانات' : 'Online Exams', icon: Clock },
          { id: 'results', label: isUr ? 'شائع شدہ نتائج' : 'Published Results', icon: FileCheck2 },
          { id: 'profile', label: isUr ? 'ذاتی پروفائل' : 'My Profile', icon: User },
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

      {examMsg && (
        <div className="p-4 rounded-xl bg-emerald-500/12 border border-emerald-600/30 dark:border-emerald-500/30 text-sm text-emerald-800 dark:text-emerald-300 flex items-center gap-2.5">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{examMsg}</span>
        </div>
      )}

      {activeTest ? (
        <div className="glass-card-gold rounded-xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-black/[0.08] dark:border-white/10">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#181613] dark:text-[#F5F3ED]">
                {isUr && activeTest.titleUr ? activeTest.titleUr : activeTest.titleEn}
              </h2>
              <p className="text-xs text-[#5C564D] dark:text-[#A39E93] mt-1">
                Total Marks: <span className="font-mono-num text-[#8A5A08] dark:text-[#E5C158]">{activeTest.totalMarks}</span> · Questions:{' '}
                <span className="font-mono-num">{questions.length}</span>
              </p>
            </div>
            <div className="px-4 py-2 rounded-lg bg-[#F5ECD4] dark:bg-[#16130B] border border-[#B58218]/40 dark:border-[#D4AF37]/40 text-sm font-mono-num font-bold text-[#8A5A08] dark:text-[#E5C158]">
              Time Left: {formatTime(secondsLeft)}
            </div>
          </div>

          {questions.length === 0 ? (
            <p className="text-sm text-[#5C564D] dark:text-[#A39E93]">No questions have been added to this test yet.</p>
          ) : (
            <div className="space-y-6">
              {questions.map((q, idx) => (
                <div key={q.id} className="bg-[#F4EFE4]/80 dark:bg-[#090A0D] border border-black/[0.08] dark:border-white/10 rounded-lg p-5 space-y-3">
                  <div className="flex items-center justify-between text-xs text-[#5C564D] dark:text-[#A39E93]">
                    <span>
                      Q{idx + 1} · {q.type === 'mcq' ? 'Multiple Choice' : 'Written Answer'}
                    </span>
                    <span className="font-mono-num text-[#8A5A08] dark:text-[#E5C158] font-semibold">{q.marks} Marks</span>
                  </div>
                  <p className="text-sm sm:text-base font-medium text-[#181613] dark:text-[#F5F3ED]">
                    {isUr && q.promptUr ? q.promptUr : q.promptEn}
                  </p>

                  {q.type === 'mcq' && q.options ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                      {q.options.map((opt, optIdx) => (
                        <label
                          key={optIdx}
                          className={`flex items-center gap-2.5 p-3 rounded-lg border text-sm cursor-pointer transition-colors ${
                            mcqAnswers[q.id] === optIdx
                              ? 'border-[#B58218] dark:border-[#D4AF37] bg-[#B58218]/12 dark:bg-[#D4AF37]/10 text-[#181613] dark:text-[#F5F3ED]'
                              : 'border-black/10 dark:border-white/10 bg-white/70 dark:bg-transparent text-[#3F3B34] dark:text-[#C8C3B8] hover:border-black/25 dark:hover:border-white/25'
                          }`}
                        >
                          <input
                            type="radio"
                            name={`q_${q.id}`}
                            checked={mcqAnswers[q.id] === optIdx}
                            onChange={() => setMcqAnswers((p) => ({ ...p, [q.id]: optIdx }))}
                            className="accent-[#B58218] dark:accent-[#D4AF37]"
                          />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <textarea
                      rows={4}
                      placeholder={isUr ? 'اپنا تحریری جواب یہاں لکھیں...' : 'Write your answer here...'}
                      value={writtenAnswers[q.id] || ''}
                      onChange={(e) => setWrittenAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
                      className="w-full px-3.5 py-2.5 rounded-lg input-modern text-sm"
                    />
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-black/[0.08] dark:border-white/10">
            <button
              type="button"
              onClick={() => setActiveTest(null)}
              className="px-4 py-2 rounded-lg border border-black/15 dark:border-white/15 text-xs text-[#3F3B34] dark:text-[#C8C3B8] hover:text-[#181613] dark:hover:text-[#F5F3ED]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={examSubmitting || questions.length === 0}
              onClick={() => void submitActiveExam()}
              className="px-6 py-2.5 rounded-lg btn-gold text-sm font-semibold disabled:opacity-50"
            >
              {examSubmitting ? t('loading') : 'Submit Final Answers'}
            </button>
          </div>
        </div>
      ) : null}

      {tab === 'overview' && !activeTest && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-6">
            <div className="glass-card rounded-xl p-6 space-y-4">
              <h2 className="font-display text-2xl font-semibold text-[#181613] dark:text-[#F5F3ED]">
                {isUr ? 'تفویض کردہ کورس اور کلاس' : 'Assigned Course & Class'}
              </h2>
              {studentRec ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-xs text-[#6E685E] dark:text-[#8E897E] block">Application #</span>
                    <span className="font-mono-num text-[#8A5A08] dark:text-[#E5C158] font-semibold">{studentRec.applicationNumber}</span>
                  </div>
                  <div>
                    <span className="text-xs text-[#6E685E] dark:text-[#8E897E] block">Enrolled Course</span>
                    <span className="text-[#181613] dark:text-[#F5F3ED] font-medium">
                      {assignedCourse ? (isUr ? assignedCourse.titleUr : assignedCourse.titleEn) : studentRec.courseTitle}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-[#6E685E] dark:text-[#8E897E] block">Assigned Class / Batch</span>
                    <span className="text-[#181613] dark:text-[#F5F3ED]">
                      {assignedClass ? `${assignedClass.nameEn} (${assignedClass.batchCode})` : studentRec.className || 'Pending Assignment'}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-[#6E685E] dark:text-[#8E897E] block">Assigned Teacher</span>
                    <span className="text-[#181613] dark:text-[#F5F3ED]">
                      {assignedClass?.teacherName || 'Assigned by Administration'}
                    </span>
                  </div>
                  {assignedClass && (
                    <div className="sm:col-span-2">
                      <span className="text-xs text-[#6E685E] dark:text-[#8E897E] block">Class Schedule</span>
                      <span className="text-[#3F3B34] dark:text-[#C8C3B8]">
                        {isUr ? assignedClass.scheduleUr : assignedClass.scheduleEn}
                      </span>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-sm text-[#5C564D] dark:text-[#A39E93]">
                  Your student enrollment record is being linked by administration. If you recently applied online, check your Application Number on the Admissions page.
                </p>
              )}
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="glass-card rounded-xl p-4">
                <span className="text-xs text-[#5C564D] dark:text-[#A39E93] block">Attendance Rate</span>
                <span className="font-mono-num text-2xl font-bold text-[#8A5A08] dark:text-[#E5C158] mt-1 block">
                  {attendanceSummary.rate}%
                </span>
              </div>
              <div className="glass-card rounded-xl p-4">
                <span className="text-xs text-[#5C564D] dark:text-[#A39E93] block">Available Exams</span>
                <span className="font-mono-num text-2xl font-bold text-[#181613] dark:text-[#F5F3ED] mt-1 block">
                  {tests.length}
                </span>
              </div>
              <div className="glass-card rounded-xl p-4">
                <span className="text-xs text-[#5C564D] dark:text-[#A39E93] block">Published Results</span>
                <span className="font-mono-num text-2xl font-bold text-emerald-700 dark:text-emerald-400 mt-1 block">
                  {results.length}
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 glass-card rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#8A5A08] dark:text-[#E5C158]" />
              <h2 className="font-display text-2xl font-semibold text-[#181613] dark:text-[#F5F3ED]">
                {isUr ? 'اعلانات' : 'Student Announcements'}
              </h2>
            </div>
            <div className="space-y-3">
              {studentAnnouncements.map((ann) => (
                <div key={ann.id} className="p-4 rounded-lg bg-[#F4EFE4]/85 dark:bg-[#090A0D] border border-black/[0.08] dark:border-white/10 space-y-1">
                  <h3 className="text-sm font-semibold text-[#181613] dark:text-[#F5F3ED]">
                    {isUr ? ann.titleUr : ann.titleEn}
                  </h3>
                  <p className="text-xs text-[#3F3B34] dark:text-[#C8C3B8] leading-relaxed">
                    {isUr ? ann.bodyUr : ann.bodyEn}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'attendance' && (
        <div className="glass-card rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-black/[0.08] dark:border-white/10 flex flex-wrap items-center justify-between gap-4">
            <h2 className="font-display text-2xl font-semibold text-[#181613] dark:text-[#F5F3ED]">
              {isUr ? 'میری حاضری کا ریکارڈ' : 'My Attendance History'}
            </h2>
            <div className="flex items-center gap-4 text-xs font-mono-num font-semibold">
              <span className="text-emerald-700 dark:text-emerald-400">Present: {attendanceSummary.present}</span>
              <span className="text-red-700 dark:text-red-400">Absent: {attendanceSummary.absent}</span>
              <span className="text-amber-700 dark:text-amber-300">Leave: {attendanceSummary.leave}</span>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm">
              <thead className="bg-[#F4EFE4] dark:bg-[#090A0D] text-[#5C564D] dark:text-[#A39E93] border-b border-black/[0.08] dark:border-white/10">
                <tr>
                  <th className="text-start px-5 py-3 font-medium">Date</th>
                  <th className="text-start px-5 py-3 font-medium">Status</th>
                  <th className="text-start px-5 py-3 font-medium">Marked By</th>
                  <th className="text-start px-5 py-3 font-medium">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.06] dark:divide-white/5">
                {attendance.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-8 text-center text-[#6E685E] dark:text-[#8E897E]">
                      No attendance records marked yet.
                    </td>
                  </tr>
                ) : (
                  attendance.map((att) => (
                    <tr key={att.id}>
                      <td className="px-5 py-3 font-mono-num text-[#181613] dark:text-[#F5F3ED]">{att.date}</td>
                      <td className="px-5 py-3 capitalize font-semibold">
                        <span
                          className={
                            att.status === 'present'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : att.status === 'absent'
                                ? 'text-red-700 dark:text-red-400'
                                : 'text-amber-700 dark:text-amber-300'
                          }
                        >
                          {att.status}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-[#3F3B34] dark:text-[#C8C3B8]">{att.markedByName}</td>
                      <td className="px-5 py-3 text-[#5C564D] dark:text-[#A39E93]">{att.remarks || '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'exams' && !activeTest && (
        <div className="space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[#181613] dark:text-[#F5F3ED]">
            {isUr ? 'دستیاب آن لائن امتحانات' : 'Upcoming & Available Online Tests'}
          </h2>
          {tests.length === 0 ? (
            <div className="glass-card rounded-xl p-8 text-center text-sm text-[#5C564D] dark:text-[#A39E93]">
              No published online exams are currently scheduled for your batch.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {tests.map((test) => {
                const existingSub = submissions.find((s) => s.testId === test.id);
                return (
                  <div
                    key={test.id}
                    className="glass-card rounded-xl p-6 space-y-4"
                  >
                    <div className="space-y-1">
                      <h3 className="text-lg font-semibold text-[#181613] dark:text-[#F5F3ED]">
                        {isUr && test.titleUr ? test.titleUr : test.titleEn}
                      </h3>
                      <p className="text-xs text-[#5C564D] dark:text-[#A39E93]">
                        Instructor: {test.teacherName} · Window: {test.startDate || 'Open'} to{' '}
                        {test.endDate || 'Open'}
                      </p>
                    </div>
                    <div className="flex items-center gap-6 text-xs font-mono-num text-[#3F3B34] dark:text-[#C8C3B8]">
                      <span>Duration: {test.durationMinutes} min</span>
                      <span>Total Marks: {test.totalMarks}</span>
                    </div>
                    {existingSub ? (
                      <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-600/30 dark:border-emerald-500/30 text-xs font-medium text-emerald-800 dark:text-emerald-300">
                        Submitted · Status: {existingSub.status}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void startExam(test)}
                        className="px-5 py-2.5 rounded-lg btn-gold text-xs font-semibold"
                      >
                        Start Online Test
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === 'results' && (
        <div className="glass-card rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-black/[0.08] dark:border-white/10">
            <h2 className="font-display text-2xl font-semibold text-[#181613] dark:text-[#F5F3ED]">
              {isUr ? 'شائع شدہ امتحانی نتائج' : 'My Published Exam Results'}
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm">
              <thead className="bg-[#F4EFE4] dark:bg-[#090A0D] text-[#5C564D] dark:text-[#A39E93] border-b border-black/[0.08] dark:border-white/10">
                <tr>
                  <th className="text-start px-5 py-3 font-medium">Exam</th>
                  <th className="text-end px-5 py-3 font-medium">MCQ</th>
                  <th className="text-end px-5 py-3 font-medium">Written</th>
                  <th className="text-end px-5 py-3 font-medium">Total Obtained</th>
                  <th className="text-end px-5 py-3 font-medium">Percentage</th>
                  <th className="text-end px-5 py-3 font-medium">Grade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.06] dark:divide-white/5">
                {results.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-8 text-center text-[#6E685E] dark:text-[#8E897E]">
                      No published results available yet. Unpublished evaluations remain hidden until released by your instructor.
                    </td>
                  </tr>
                ) : (
                  results.map((r) => (
                    <tr key={r.id}>
                      <td className="px-5 py-3 text-[#181613] dark:text-[#F5F3ED] font-medium">{r.testTitle}</td>
                      <td className="px-5 py-3 text-end font-mono-num text-[#3F3B34] dark:text-[#C8C3B8]">{r.mcqMarks}</td>
                      <td className="px-5 py-3 text-end font-mono-num text-[#3F3B34] dark:text-[#C8C3B8]">{r.writtenMarks}</td>
                      <td className="px-5 py-3 text-end font-mono-num text-[#8A5A08] dark:text-[#E5C158] font-semibold">
                        {r.totalObtainedMarks} / {r.totalMarks}
                      </td>
                      <td className="px-5 py-3 text-end font-mono-num text-[#181613] dark:text-[#F5F3ED]">{r.percentage}%</td>
                      <td className="px-5 py-3 text-end font-mono-num font-bold text-emerald-700 dark:text-emerald-400">
                        {r.grade}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'profile' && (
        <form
          onSubmit={handleSaveProfile}
          className="glass-card rounded-xl p-6 max-w-2xl space-y-5"
        >
          <h2 className="font-display text-2xl font-semibold text-[#181613] dark:text-[#F5F3ED]">
            {isUr ? 'ذاتی معلومات' : 'Student Profile'}
          </h2>
          {profileSaved && (
            <div className="p-3 rounded-lg bg-emerald-500/12 border border-emerald-600/30 dark:border-emerald-500/30 text-xs text-emerald-800 dark:text-emerald-300">
              {profileSaved}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-xs text-[#6E685E] dark:text-[#8E897E] block">Full Name</span>
              <span className="text-[#181613] dark:text-[#F5F3ED] font-medium">{userProfile?.fullName}</span>
            </div>
            <div>
              <span className="text-xs text-[#6E685E] dark:text-[#8E897E] block">Email</span>
              <span className="text-[#181613] dark:text-[#F5F3ED]">{userProfile?.email}</span>
            </div>
            <label className="block space-y-1">
              <span className="text-xs text-[#3F3B34] dark:text-[#C8C3B8]">{t('phone')}</span>
              <input
                type="tel"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg input-modern"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs text-[#3F3B34] dark:text-[#C8C3B8]">{t('address')}</span>
              <input
                type="text"
                value={addressInput}
                onChange={(e) => setAddressInput(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg input-modern"
              />
            </label>
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-lg btn-gold text-sm font-semibold"
          >
            {t('saveChanges')}
          </button>
        </form>
      )}
    </div>
  );
};
