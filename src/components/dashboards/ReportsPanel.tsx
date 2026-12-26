import React, { useMemo } from 'react';
import { Download, Printer } from 'lucide-react';
import {
  AdmissionApplication,
  AttendanceRecord,
  Course,
  ExamResult,
  InstituteClass,
  StudentRecord,
} from '../../types/institute';

interface ReportsPanelProps {
  isUr: boolean;
  courses: Course[];
  classes: InstituteClass[];
  students: StudentRecord[];
  admissions: AdmissionApplication[];
  attendance: AttendanceRecord[];
  results: ExamResult[];
}

function escapeCsv(val: unknown): string {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export const ReportsPanel: React.FC<ReportsPanelProps> = ({
  isUr,
  courses,
  classes,
  students,
  admissions,
  attendance,
  results,
}) => {
  const pendingAdmissions = useMemo(
    () => admissions.filter((a) => a.status === 'pending'),
    [admissions]
  );

  const courseBreakdown = useMemo(
    () =>
      courses.map((c) => {
        const count = students.filter((s) => s.courseId === c.id).length;
        const appCount = admissions.filter((a) => a.courseId === c.id).length;
        const attRows = attendance.filter((att) => att.courseId === c.id);
        const presentCount = attRows.filter((att) => att.status === 'present').length;
        const attRate = attRows.length > 0 ? Math.round((presentCount / attRows.length) * 100) : 0;
        return {
          code: c.code,
          title: isUr ? c.titleUr : c.titleEn,
          studentsCount: count,
          admissionsCount: appCount,
          attendanceRate: attRate,
          attendanceSamples: attRows.length,
        };
      }),
    [courses, students, admissions, attendance, isUr]
  );

  const teacherActivity = useMemo(
    () =>
      classes.map((cl) => ({
        className: cl.nameEn,
        batchCode: cl.batchCode,
        teacherName: cl.teacherName || 'Unassigned',
        attendanceMarked: attendance.filter((a) => a.classId === cl.id).length,
        resultsRecorded: results.filter((r) => r.classId === cl.id).length,
      })),
    [classes, attendance, results]
  );

  const avgExamPercentage = useMemo(() => {
    if (results.length === 0) return 0;
    const sum = results.reduce((acc, r) => acc + (r.percentage || 0), 0);
    return Math.round(sum / results.length);
  }, [results]);

  const handleExportCsv = () => {
    const lines: string[] = [];
    lines.push('Section,Metric,Value,Extra');
    lines.push(`Summary,Total Registered Students,${students.length},`);
    lines.push(`Summary,Total Admissions,${admissions.length},Pending: ${pendingAdmissions.length}`);
    lines.push(`Summary,Total Attendance Records,${attendance.length},`);
    lines.push(`Summary,Average Exam Score,${avgExamPercentage}%,Results Count: ${results.length}`);
    lines.push('');
    lines.push('Course Code,Course Title,Enrolled Students,Applications,Attendance Rate (%)');
    courseBreakdown.forEach((row) => {
      lines.push(
        [
          escapeCsv(row.code),
          escapeCsv(row.title),
          row.studentsCount,
          row.admissionsCount,
          row.attendanceRate,
        ].join(',')
      );
    });
    lines.push('');
    lines.push('Student Name,Exam Title,Obtained Marks,Total Marks,Percentage,Grade,Published');
    results.forEach((r) => {
      lines.push(
        [
          escapeCsv(r.studentName),
          escapeCsv(r.testTitle),
          r.totalObtainedMarks,
          r.totalMarks,
          r.percentage,
          escapeCsv(r.grade),
          r.published ? 'Yes' : 'No',
        ].join(',')
      );
    });

    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ms-lassani-institute-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8 print-only-light">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#181613] dark:text-[#F5F3ED]">
            {isUr ? 'ادارہ جاتی رپورٹس اور تجزیہ' : 'Institute Reports & Analytics'}
          </h2>
          <p className="text-xs text-[#5C564D] dark:text-[#A39E93] mt-0.5">
            {isUr
              ? 'طلبہ، داخلوں، حاضری، امتحانی کارکردگی اور اساتذہ کی سرگرمی کی مکمل رپورٹ'
              : 'Comprehensive enrollment, admission, attendance, examination, and faculty reports'}
          </p>
        </div>

        <div className="flex items-center gap-2 no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-black/15 dark:border-white/20 bg-white dark:bg-transparent text-xs font-semibold text-[#181613] dark:text-[#F5F3ED] hover:border-[#B58218] dark:hover:border-[#D4AF37]"
          >
            <Printer className="w-4 h-4 text-[#8A5A08] dark:text-[#D4AF37]" />
            <span>{isUr ? 'پرنٹ کریں' : 'Print Report'}</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg btn-gold text-xs font-semibold"
          >
            <Download className="w-4 h-4" />
            <span>{isUr ? 'CSV برآمد کریں' : 'Export CSV'}</span>
          </button>
        </div>
      </div>

      {/* Top Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card rounded-xl p-5">
          <span className="text-xs text-[#5C564D] dark:text-[#A39E93] block">
            {isUr ? 'کل رجسٹرڈ طلبہ' : 'Total Registered Students'}
          </span>
          <span className="font-mono-num text-2xl font-bold text-[#8A5A08] dark:text-[#D4AF37] mt-1 block">
            {students.length}
          </span>
        </div>
        <div className="glass-card rounded-xl p-5">
          <span className="text-xs text-[#5C564D] dark:text-[#A39E93] block">
            {isUr ? 'نئی / زیرِ التوا درخواستیں' : 'New & Pending Admissions'}
          </span>
          <span className="font-mono-num text-2xl font-bold text-[#181613] dark:text-[#F5F3ED] mt-1 block">
            {admissions.length} / {pendingAdmissions.length}
          </span>
        </div>
        <div className="glass-card rounded-xl p-5">
          <span className="text-xs text-[#5C564D] dark:text-[#A39E93] block">
            {isUr ? 'کل حاضری اندراجات' : 'Attendance Entries Logged'}
          </span>
          <span className="font-mono-num text-2xl font-bold text-[#181613] dark:text-[#F5F3ED] mt-1 block">
            {attendance.length}
          </span>
        </div>
        <div className="glass-card rounded-xl p-5">
          <span className="text-xs text-[#5C564D] dark:text-[#A39E93] block">
            {isUr ? 'اوسط امتحانی کارکردگی' : 'Avg. Test Performance'}
          </span>
          <span className="font-mono-num text-2xl font-bold text-emerald-700 dark:text-emerald-400 mt-1 block">
            {avgExamPercentage}%
          </span>
        </div>
      </div>

      {/* Course-wise Report */}
      <div className="glass-card rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-black/[0.08] dark:border-white/10">
          <h3 className="text-sm font-semibold text-[#181613] dark:text-[#F5F3ED]">
            {isUr ? 'کورس کے لحاظ سے طلبہ اور حاضری کی رپورٹ' : 'Course-Wise Students, Admissions & Attendance'}
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs sm:text-sm">
            <thead className="bg-[#F4EFE4] dark:bg-[#090A0D] text-[#5C564D] dark:text-[#A39E93] border-b border-black/[0.08] dark:border-white/10">
              <tr>
                <th className="text-start px-4 py-3 font-medium">Code</th>
                <th className="text-start px-4 py-3 font-medium">Course</th>
                <th className="text-end px-4 py-3 font-medium">Enrolled</th>
                <th className="text-end px-4 py-3 font-medium">Applications</th>
                <th className="text-end px-4 py-3 font-medium">Attendance Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.06] dark:divide-white/5">
              {courseBreakdown.map((row) => (
                <tr key={row.code} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.02]">
                  <td className="px-4 py-3 font-mono-num text-[#8A5A08] dark:text-[#D4AF37]">
                    {row.code}
                  </td>
                  <td className="px-4 py-3 text-[#181613] dark:text-[#F5F3ED]">{row.title}</td>
                  <td className="px-4 py-3 text-end font-mono-num">{row.studentsCount}</td>
                  <td className="px-4 py-3 text-end font-mono-num">{row.admissionsCount}</td>
                  <td className="px-4 py-3 text-end font-mono-num">
                    {row.attendanceSamples > 0 ? `${row.attendanceRate}%` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Teacher Activity & Student Results */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-black/[0.08] dark:border-white/10">
            <h3 className="text-sm font-semibold text-[#181613] dark:text-[#F5F3ED]">
              {isUr ? 'اساتذہ کی سرگرمی کی رپورٹ' : 'Teacher Activity by Batch'}
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#F4EFE4] dark:bg-[#090A0D] text-[#5C564D] dark:text-[#A39E93] border-b border-black/[0.08] dark:border-white/10">
                <tr>
                  <th className="text-start px-4 py-2.5 font-medium">Batch</th>
                  <th className="text-start px-4 py-2.5 font-medium">Teacher</th>
                  <th className="text-end px-4 py-2.5 font-medium">Attendance</th>
                  <th className="text-end px-4 py-2.5 font-medium">Results</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.06] dark:divide-white/5">
                {teacherActivity.map((tRow) => (
                  <tr key={tRow.batchCode}>
                    <td className="px-4 py-2.5 font-mono-num text-[#8A5A08] dark:text-[#D4AF37]">
                      {tRow.batchCode}
                    </td>
                    <td className="px-4 py-2.5 text-[#181613] dark:text-[#F5F3ED]">
                      {tRow.teacherName}
                    </td>
                    <td className="px-4 py-2.5 text-end font-mono-num">{tRow.attendanceMarked}</td>
                    <td className="px-4 py-2.5 text-end font-mono-num">{tRow.resultsRecorded}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="glass-card rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-black/[0.08] dark:border-white/10">
            <h3 className="text-sm font-semibold text-[#181613] dark:text-[#F5F3ED]">
              {isUr ? 'حالیہ امتحانی نتائج' : 'Recent Student Results'}
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#F4EFE4] dark:bg-[#090A0D] text-[#5C564D] dark:text-[#A39E93] border-b border-black/[0.08] dark:border-white/10">
                <tr>
                  <th className="text-start px-4 py-2.5 font-medium">Student</th>
                  <th className="text-start px-4 py-2.5 font-medium">Test</th>
                  <th className="text-end px-4 py-2.5 font-medium">Score</th>
                  <th className="text-end px-4 py-2.5 font-medium">Grade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.06] dark:divide-white/5">
                {results.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-6 text-center text-[#6E685E] dark:text-[#8E897E]">
                      No exam results recorded yet.
                    </td>
                  </tr>
                ) : (
                  results.slice(0, 12).map((r) => (
                    <tr key={r.id}>
                      <td className="px-4 py-2.5 text-[#181613] dark:text-[#F5F3ED]">
                        {r.studentName}
                      </td>
                      <td className="px-4 py-2.5 text-[#4A453D] dark:text-[#C8C3B8]">
                        {r.testTitle}
                      </td>
                      <td className="px-4 py-2.5 text-end font-mono-num">
                        {r.totalObtainedMarks}/{r.totalMarks}
                      </td>
                      <td className="px-4 py-2.5 text-end font-mono-num text-[#8A5A08] dark:text-[#D4AF37]">
                        {r.grade}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
