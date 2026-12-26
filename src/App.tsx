/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useEffect, useState } from 'react';
import { AppProvider, useApp } from './contexts/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { AdmissionPage } from './pages/AdmissionPage';
import { AuthPortalPage } from './pages/AuthPortalPage';
import { ContactPage } from './pages/ContactPage';
import { CoursesPage } from './pages/CoursesPage';
import { DashboardPage } from './pages/DashboardPage';
import { HomePage } from './pages/HomePage';

function QuotaExceededBanner() {
  const [quotaMessage, setQuotaMessage] = useState<string | null>(null);

  useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail;
      setQuotaMessage(
        detail ||
          'Map display limit reached. Please add your Google Maps API key with billing enabled to use map features.'
      );
    };
    window.addEventListener('gmp-quota-exceeded', handler);
    return () => window.removeEventListener('gmp-quota-exceeded', handler);
  }, []);

  if (!quotaMessage) return null;

  return (
    <div
      role="alert"
      className="sticky top-0 z-50 flex items-center justify-between gap-4 bg-red-600 px-4 py-3 text-sm font-medium text-white shadow-md no-print"
    >
      <span>{quotaMessage}</span>
      <button
        type="button"
        onClick={() => setQuotaMessage(null)}
        aria-label="Dismiss alert"
        className="shrink-0 rounded px-2 py-0.5 text-white/90 hover:bg-red-700 hover:text-white"
      >
        x
      </button>
    </div>
  );
}

const AppShell: React.FC = () => {
  const { page } = useApp();

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F3] dark:bg-[#06070B] text-[#181613] dark:text-[#F6F4EE] relative selection:bg-[#D4AF37]/30 selection:text-[#181613] dark:selection:text-[#F6F4EE] transition-colors duration-200">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(ellipse_75%_45%_at_50%_-10%,rgba(212,175,55,0.14),transparent_70%)] dark:bg-[radial-gradient(ellipse_75%_45%_at_50%_-10%,rgba(229,193,88,0.11),transparent_70%),radial-gradient(circle_at_85%_20%,rgba(59,130,246,0.05),transparent_45%)]"
      />
      <QuotaExceededBanner />
      <Navbar />
      <main className="flex-1">
        {page === 'home' && <HomePage />}
        {page === 'courses' && <CoursesPage />}
        {page === 'admissions' && <AdmissionPage />}
        {page === 'contact' && <ContactPage />}
        {page === 'portal' && <AuthPortalPage />}
        {page === 'dashboard' && <DashboardPage />}
      </main>
      <Footer />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </ErrorBoundary>
  );
}
