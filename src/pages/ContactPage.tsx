import React, { useState } from 'react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { CheckCircle2, Globe, Mail, MapPin, Moon, Phone, Sun } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { CampusMap } from '../components/CampusMap';
import { createSafeId, db, handleFirestoreError, OperationType } from '../lib/firebase';

export const ContactPage: React.FC = () => {
  const { lang, theme, toggleTheme, t, siteSettings } = useApp();
  const isUr = lang === 'ur';

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState('');

  const sanitizeUrl = (url: string) => {
    if (!url) return '';
    try {
      const parsed = new URL(url);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : '';
    } catch {
      return '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    if (!name.trim() || !phone.trim() || !subject.trim() || message.trim().length < 5) {
      setErr('Please enter your name, phone, subject, and message (at least 5 characters).');
      return;
    }

    setSending(true);
    const id = createSafeId('msg');
    try {
      await setDoc(doc(db, 'contactMessages', id), {
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim(),
        subject: subject.trim(),
        message: message.trim(),
        status: 'new',
        createdAt: serverTimestamp(),
      });
      setSent(true);
      setName('');
      setPhone('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.CREATE, `contactMessages/${id}`);
      } catch {
        setErr('Unable to send message right now. Please try again.');
      }
    } finally {
      setSending(false);
    }
  };

  const fbUrl = sanitizeUrl(siteSettings.facebookUrl);
  const ytUrl = sanitizeUrl(siteSettings.youtubeUrl);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-12">
      <div className="space-y-2 max-w-2xl pb-4 border-b border-black/[0.08] dark:border-white/[0.08]">
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#8A5A08] dark:text-[#F5DA81]">
            {isUr ? 'کیمپس و رابطہ' : 'Campus Location & Inquiries'}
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
          <span className="text-gold-gradient">{t('contactHeading')}</span>
        </h1>
        <p className="text-sm sm:text-base text-[#5C564D] dark:text-[#A8A399]">
          {isUr ? siteSettings.instituteNameUr : siteSettings.instituteNameEn}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Campus Details & Interactive Google Map */}
        <div className="lg:col-span-6 space-y-6">
          <div className="glass-card-gold rounded-2xl p-6 space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-[#9A6B12] dark:text-[#E5C158] shrink-0 mt-0.5" />
              <div>
                <span className="text-xs text-[#6E685E] dark:text-[#8E897E] block">
                  {isUr ? 'پتہ' : 'Campus Address'}
                </span>
                <span className="text-[#181613] dark:text-[#F5F3ED] font-medium">
                  {isUr ? siteSettings.addressUr : siteSettings.addressEn}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Phone className="w-5 h-5 text-[#9A6B12] dark:text-[#E5C158] shrink-0 mt-0.5" />
              <div>
                <span className="text-xs text-[#6E685E] dark:text-[#8E897E] block">{t('phone')}</span>
                <span className="text-[#181613] dark:text-[#F5F3ED] font-mono-num">
                  {siteSettings.phone}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Mail className="w-5 h-5 text-[#9A6B12] dark:text-[#E5C158] shrink-0 mt-0.5" />
              <div>
                <span className="text-xs text-[#6E685E] dark:text-[#8E897E] block">{t('email')}</span>
                <span className="text-[#181613] dark:text-[#F5F3ED]">{siteSettings.email}</span>
              </div>
            </div>

            {(fbUrl || ytUrl) && (
              <div className="pt-3 border-t border-black/10 dark:border-white/10 flex items-center gap-4">
                <Globe className="w-4 h-4 text-[#9A6B12] dark:text-[#E5C158]" />
                {fbUrl && (
                  <a
                    href={fbUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-medium text-[#8A5A08] dark:text-[#E5C158] hover:underline"
                  >
                    Facebook
                  </a>
                )}
                {ytUrl && (
                  <a
                    href={ytUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-medium text-[#8A5A08] dark:text-[#E5C158] hover:underline"
                  >
                    YouTube
                  </a>
                )}
              </div>
            )}
          </div>

          <CampusMap
            lat={siteSettings.mapLat}
            lng={siteSettings.mapLng}
            instituteName={isUr ? siteSettings.instituteNameUr : siteSettings.instituteNameEn}
            address={isUr ? siteSettings.addressUr : siteSettings.addressEn}
          />
        </div>

        {/* Contact Form */}
        <div className="lg:col-span-6">
          <div className="glass-card rounded-2xl p-6 sm:p-8 space-y-5">
            <h2 className="font-display text-2xl font-semibold text-[#181613] dark:text-[#F6F4EE]">
              {isUr ? 'ہم سے رابطہ کریں' : 'Send an Inquiry'}
            </h2>

            {sent && (
              <div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-sm text-emerald-700 dark:text-emerald-300 flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <span>
                  {isUr
                    ? 'آپ کا پیغام موصول ہو گیا ہے۔ انتظامیہ جلد رابطہ کرے گی۔'
                    : 'Your message has been saved. Our administration office will respond shortly.'}
                </span>
              </div>
            )}

            {err && (
              <div className="p-3.5 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-700 dark:text-red-300">
                {err}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5 text-sm">
                  <span className="text-[#3F3B34] dark:text-[#C8C3B8] font-medium">{isUr ? 'نام' : 'Your Name'} *</span>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg input-modern"
                  />
                </label>
                <label className="block space-y-1.5 text-sm">
                  <span className="text-[#3F3B34] dark:text-[#C8C3B8] font-medium">{t('phone')} *</span>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg input-modern"
                  />
                </label>
              </div>

              <label className="block space-y-1.5 text-sm">
                <span className="text-[#3F3B34] dark:text-[#C8C3B8] font-medium">{isUr ? 'ای میل' : 'Email (Optional)'}</span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg input-modern"
                />
              </label>

              <label className="block space-y-1.5 text-sm">
                <span className="text-[#3F3B34] dark:text-[#C8C3B8] font-medium">{isUr ? 'موضوع' : 'Subject'} *</span>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg input-modern"
                />
              </label>

              <label className="block space-y-1.5 text-sm">
                <span className="text-[#3F3B34] dark:text-[#C8C3B8] font-medium">{isUr ? 'پیغام' : 'Message'} *</span>
                <textarea
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg input-modern"
                />
              </label>

              <button
                type="submit"
                disabled={sending}
                className="px-6 py-3 rounded-xl btn-gold text-sm font-semibold disabled:opacity-50 min-h-[46px]"
              >
                {sending ? t('loading') : t('sendMessage')}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
