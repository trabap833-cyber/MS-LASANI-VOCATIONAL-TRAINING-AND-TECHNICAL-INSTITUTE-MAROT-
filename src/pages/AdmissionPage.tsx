import React, { useEffect, useState } from 'react';
import { doc, getDoc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { CheckCircle2, Moon, Search, Sun, Upload } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import {
  createSafeId,
  db,
  generateApplicationNumber,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { AdmissionStatusLookup } from '../types/institute';

async function compressPhotoToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format.'));
      img.onload = () => {
        const maxDim = 220;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/jpeg', 0.72);
        resolve(compressed);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const AdmissionPage: React.FC = () => {
  const { lang, theme, toggleTheme, t, courses, preselectedCourseId, firebaseUser } = useApp();
  const isUr = lang === 'ur';

  const openCourses = courses.filter((c) => c.admissionOpen);
  const [fullName, setFullName] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState<'Male' | 'Female' | 'Other'>('Male');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [cnic, setCnic] = useState('');
  const [education, setEducation] = useState('Matriculation');
  const [courseId, setCourseId] = useState(preselectedCourseId || openCourses[0]?.id || courses[0]?.id || '');
  const [photoUrl, setPhotoUrl] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [submittedReceipt, setSubmittedReceipt] = useState<{
    applicationNumber: string;
    courseTitle: string;
    fullName: string;
  } | null>(null);

  const [lookupNumber, setLookupNumber] = useState('');
  const [lookupResult, setLookupResult] = useState<AdmissionStatusLookup | null>(null);
  const [lookupError, setLookupError] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);

  useEffect(() => {
    if (preselectedCourseId) setCourseId(preselectedCourseId);
  }, [preselectedCourseId]);

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setFormError('Please select a JPG, PNG, or WebP photograph.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFormError('Image size must be under 5MB.');
      return;
    }
    try {
      const dataUrl = await compressPhotoToDataUrl(file);
      setPhotoUrl(dataUrl);
      setFormError('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to process image.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!fullName.trim() || !fatherName.trim() || !dob || !phone.trim() || !address.trim() || !courseId) {
      setFormError(
        isUr
          ? 'براہ کرم تمام لازمی خانے پُر کریں۔'
          : 'Please complete all required fields before submitting.'
      );
      return;
    }

    const selectedCourse = courses.find((c) => c.id === courseId);
    if (!selectedCourse) {
      setFormError('Please select a valid course.');
      return;
    }

    setSubmitting(true);
    const appNumber = generateApplicationNumber();
    const admissionId = createSafeId('adm');

    try {
      const batch = writeBatch(db);
      const payload: Record<string, unknown> = {
        applicationNumber: appNumber,
        fullName: fullName.trim(),
        fatherName: fatherName.trim(),
        dob,
        gender,
        phone: phone.trim(),
        address: address.trim(),
        education: education.trim(),
        courseId: selectedCourse.id,
        courseTitle: selectedCourse.titleEn,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (email.trim()) payload.email = email.trim().toLowerCase();
      if (cnic.trim()) payload.cnic = cnic.trim();
      if (photoUrl) payload.photoUrl = photoUrl;
      if (firebaseUser?.uid) payload.applicantUid = firebaseUser.uid;

      batch.set(doc(db, 'admissions', admissionId), payload);
      batch.set(doc(db, 'admissionStatus', appNumber), {
        applicationNumber: appNumber,
        courseTitle: selectedCourse.titleEn,
        status: 'pending',
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
      setSubmittedReceipt({
        applicationNumber: appNumber,
        courseTitle: isUr ? selectedCourse.titleUr : selectedCourse.titleEn,
        fullName: fullName.trim(),
      });
      setLookupNumber(appNumber);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, `admissions/${admissionId}`);
      } catch (wrappedErr) {
        setFormError(
          wrappedErr instanceof Error
            ? 'Could not save application. Ensure the selected course is active in the catalog.'
            : 'Submission failed.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleTrackStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = lookupNumber.trim().toUpperCase();
    if (!clean) return;
    setLookupLoading(true);
    setLookupError('');
    setLookupResult(null);
    try {
      const snap = await getDoc(doc(db, 'admissionStatus', clean));
      if (!snap.exists()) {
        setLookupError(
          isUr
            ? 'اس درخواست نمبر کا کوئی ریکارڈ نہیں ملا۔'
            : 'No application found with that Application Number.'
        );
      } else {
        setLookupResult(snap.data() as AdmissionStatusLookup);
      }
    } catch {
      setLookupError('Unable to check status. Please verify the Application Number format.');
    } finally {
      setLookupLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-10">
      {/* Main Online Admission Form */}
      <div className="lg:col-span-8 space-y-6">
        <div className="space-y-2 pb-4 border-b border-black/[0.08] dark:border-white/[0.08]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#8A5A08] dark:text-[#F5DA81]">
              {isUr ? 'آن لائن داخلہ پورٹل' : 'Online Admission Registration'}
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
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#181613] dark:text-[#F6F4EE]">
            <span className="text-gold-gradient">{t('onlineAdmissionTitle')}</span>
          </h1>
          <p className="text-sm sm:text-base text-[#5C564D] dark:text-[#A8A399]">{t('onlineAdmissionSub')}</p>
        </div>

        {submittedReceipt ? (
          <div className="glass-card-gold rounded-2xl p-8 space-y-5">
            <div className="flex items-center gap-3 text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="w-7 h-7 shrink-0" />
              <h2 className="font-display text-2xl font-semibold text-[#181613] dark:text-[#F6F4EE]">
                {isUr ? 'آپ کی درخواست کامیابی سے موصول ہو گئی ہے' : 'Application Submitted Successfully'}
              </h2>
            </div>

            <div className="bg-[#FAF8F3] dark:bg-[#08090E] border border-black/10 dark:border-white/10 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-xs text-[#6E685E] dark:text-[#8E897E] block">
                  {isUr ? 'درخواست نمبر' : 'Unique Application Number'}
                </span>
                <span className="font-mono-num text-lg font-bold text-[#8A5A08] dark:text-[#E5C158]">
                  {submittedReceipt.applicationNumber}
                </span>
              </div>
              <div>
                <span className="text-xs text-[#6E685E] dark:text-[#8E897E] block">
                  {isUr ? 'اسٹیٹس' : 'Current Status'}
                </span>
                <span className="text-amber-700 dark:text-amber-300 font-semibold">
                  {isUr ? 'زیرِ غور (Pending)' : 'Pending Review'}
                </span>
              </div>
              <div>
                <span className="text-xs text-[#6E685E] dark:text-[#8E897E] block">{t('fullName')}</span>
                <span className="text-[#181613] dark:text-[#F6F4EE]">{submittedReceipt.fullName}</span>
              </div>
              <div>
                <span className="text-xs text-[#6E685E] dark:text-[#8E897E] block">{t('selectCourse')}</span>
                <span className="text-[#181613] dark:text-[#F6F4EE]">{submittedReceipt.courseTitle}</span>
              </div>
            </div>

            <p className="text-xs text-[#5C564D] dark:text-[#A39E93]">
              {isUr
                ? 'براہ کرم اپنا درخواست نمبر محفوظ رکھیں۔ منظوری کے بعد آپ اپنا ای میل استعمال کرتے ہوئے اسٹوڈنٹ پورٹل میں لاگ ان کر سکیں گے۔'
                : 'Save your Application Number to track approval and class assignment below. Once approved, sign in via the Student Portal using your submitted email.'}
            </p>

            <button
              type="button"
              onClick={() => {
                setSubmittedReceipt(null);
                setFullName('');
                setFatherName('');
                setPhone('');
                setAddress('');
                setCnic('');
                setPhotoUrl('');
              }}
              className="px-5 py-2.5 rounded-lg border border-[#B58218]/40 dark:border-[#D4AF37]/40 text-sm font-medium text-[#8A5A08] dark:text-[#E5C158] hover:bg-[#D4AF37]/10"
            >
              {isUr ? 'نئی درخواست جمع کروائیں' : 'Submit Another Application'}
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="glass-card rounded-2xl p-6 sm:p-8 space-y-5"
          >
            {formError && (
              <div className="p-3.5 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-700 dark:text-red-300">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <label className="block space-y-1.5 text-sm">
                <span className="text-[#3F3B34] dark:text-[#C8C3B8] font-medium">{t('fullName')} *</span>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg input-modern"
                />
              </label>

              <label className="block space-y-1.5 text-sm">
                <span className="text-[#3F3B34] dark:text-[#C8C3B8] font-medium">{t('fatherName')} *</span>
                <input
                  type="text"
                  required
                  value={fatherName}
                  onChange={(e) => setFatherName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg input-modern"
                />
              </label>

              <label className="block space-y-1.5 text-sm">
                <span className="text-[#3F3B34] dark:text-[#C8C3B8] font-medium">{t('dob')} *</span>
                <input
                  type="date"
                  required
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg input-modern"
                />
              </label>

              <label className="block space-y-1.5 text-sm">
                <span className="text-[#3F3B34] dark:text-[#C8C3B8] font-medium">{t('gender')} *</span>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as 'Male' | 'Female' | 'Other')}
                  className="w-full px-3.5 py-2.5 rounded-lg input-modern"
                >
                  <option value="Male">{t('male')}</option>
                  <option value="Female">{t('female')}</option>
                  <option value="Other">{t('other')}</option>
                </select>
              </label>

              <label className="block space-y-1.5 text-sm">
                <span className="text-[#3F3B34] dark:text-[#C8C3B8] font-medium">{t('phone')} *</span>
                <input
                  type="tel"
                  required
                  placeholder="03028908964"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg input-modern"
                />
              </label>

              <label className="block space-y-1.5 text-sm">
                <span className="text-[#3F3B34] dark:text-[#C8C3B8] font-medium">{t('email')}</span>
                <input
                  type="email"
                  placeholder="student@gmail.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg input-modern"
                />
              </label>

              <label className="block space-y-1.5 text-sm">
                <span className="text-[#3F3B34] dark:text-[#C8C3B8] font-medium">{t('cnic')}</span>
                <input
                  type="text"
                  placeholder="31101-1234567-1"
                  value={cnic}
                  onChange={(e) => setCnic(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg input-modern font-mono-num"
                />
              </label>

              <label className="block space-y-1.5 text-sm">
                <span className="text-[#3F3B34] dark:text-[#C8C3B8] font-medium">{t('education')} *</span>
                <select
                  value={education}
                  onChange={(e) => setEducation(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg input-modern"
                >
                  <option value="Primary">Primary</option>
                  <option value="Middle">Middle</option>
                  <option value="Matriculation">Matriculation</option>
                  <option value="Intermediate">Intermediate (FA / FSc / ICS)</option>
                  <option value="Graduate">Bachelor / Graduate</option>
                </select>
              </label>
            </div>

            <label className="block space-y-1.5 text-sm">
              <span className="text-[#3F3B34] dark:text-[#C8C3B8] font-medium">{t('selectCourse')} *</span>
              <select
                required
                value={courseId}
                onChange={(e) => setCourseId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg input-modern"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id} disabled={!c.admissionOpen}>
                    {isUr ? c.titleUr : c.titleEn} — {t('pkr')} {c.feeAmount.toLocaleString()}
                    {!c.admissionOpen ? ` (${t('admissionsClosed')})` : ''}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5 text-sm">
              <span className="text-[#3F3B34] dark:text-[#C8C3B8] font-medium">{t('address')} *</span>
              <textarea
                required
                rows={2}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg input-modern"
              />
            </label>

            <div className="space-y-2">
              <span className="block text-sm text-[#3F3B34] dark:text-[#C8C3B8] font-medium">
                {t('photoUpload')}
              </span>
              <div className="flex flex-wrap items-center gap-4">
                <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#B58218]/35 dark:border-[#D4AF37]/35 bg-[#FAF8F3] dark:bg-[#090A0D] text-xs font-medium text-[#8A5A08] dark:text-[#E5C158] cursor-pointer hover:bg-[#D4AF37]/10">
                  <Upload className="w-4 h-4" />
                  <span>{isUr ? 'تصویر منتخب کریں' : 'Choose Photograph'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoChange}
                    className="hidden"
                  />
                </label>
                {photoUrl && (
                  <img
                    src={photoUrl}
                    alt="Applicant preview"
                    className="w-12 h-12 rounded-lg object-cover border border-[#B58218]/40 dark:border-[#D4AF37]/40"
                  />
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto px-7 py-3 rounded-xl btn-gold text-sm font-semibold disabled:opacity-50 min-h-[46px]"
            >
              {submitting ? t('loading') : t('submitApplication')}
            </button>
          </form>
        )}
      </div>

      {/* Application Status Tracker Sidebar */}
      <aside className="lg:col-span-4 space-y-6">
        <div className="glass-card-gold rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[#181613] dark:text-[#F6F4EE]">
            {t('trackStatusTitle')}
          </h2>
          <p className="text-xs text-[#5C564D] dark:text-[#A8A399] leading-relaxed">
            {isUr
              ? 'اپنا درخواست نمبر درج کر کے داخلے کی منظوری اور کلاس الاٹمنٹ چیک کریں۔'
              : 'Enter your Application Number to verify approval status and assigned class.'}
          </p>

          <form onSubmit={handleTrackStatus} className="space-y-3">
            <input
              type="text"
              value={lookupNumber}
              onChange={(e) => setLookupNumber(e.target.value)}
              placeholder={t('applicationNumberPlaceholder')}
              className="w-full px-3.5 py-2.5 rounded-lg input-modern text-sm font-mono-num"
            />
            <button
              type="submit"
              disabled={lookupLoading}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-white dark:bg-[#141824] border border-[#B58218]/40 dark:border-[#E5C158]/40 text-sm font-semibold text-[#8A5A08] dark:text-[#F5DA81] hover:bg-[#D4AF37]/15 transition-colors"
            >
              <Search className="w-4 h-4" />
              <span>{lookupLoading ? t('loading') : t('trackStatusBtn')}</span>
            </button>
          </form>

          {lookupError && <p className="text-xs text-red-700 dark:text-red-400">{lookupError}</p>}

          {lookupResult && (
            <div className="p-4 rounded-xl bg-[#FAF8F3] dark:bg-[#090A0D] border border-black/10 dark:border-white/10 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#6E685E] dark:text-[#8E897E]">Application #</span>
                <span className="font-mono-num text-[#8A5A08] dark:text-[#E5C158]">
                  {lookupResult.applicationNumber}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6E685E] dark:text-[#8E897E]">Course</span>
                <span className="text-[#181613] dark:text-[#F5F3ED] text-end">
                  {lookupResult.courseTitle}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6E685E] dark:text-[#8E897E]">Status</span>
                <span
                  className={`font-semibold capitalize ${
                    lookupResult.status === 'approved'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : lookupResult.status === 'rejected'
                        ? 'text-red-700 dark:text-red-400'
                        : 'text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {lookupResult.status}
                </span>
              </div>
              {lookupResult.assignedClassName && (
                <div className="flex justify-between">
                  <span className="text-[#6E685E] dark:text-[#8E897E]">Assigned Class</span>
                  <span className="text-[#181613] dark:text-[#F5F3ED]">
                    {lookupResult.assignedClassName}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
