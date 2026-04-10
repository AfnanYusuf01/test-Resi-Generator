import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';
import { useAuthStore } from '@/stores/useAuthStore';

interface WizardLayoutProps {
  children: React.ReactNode;
  currentStep: number;
}

const steps = [
  { number: 1, title: 'Data Klien', description: 'Informasi pengirim & penerima' },
  { number: 2, title: 'Data Barang', description: 'Daftar barang pengiriman' },
  { number: 3, title: 'Review & Cetak', description: 'Konfirmasi dan submit' },
];

export default function WizardLayout({ children, currentStep }: WizardLayoutProps) {
  const router = useRouter();
  const { user, isAuthenticated, logout, hydrate } = useAuthStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    hydrate();
    setMounted(true);
  }, [hydrate]);

  useEffect(() => {
    if (mounted && !isAuthenticated) {
      router.push('/login');
    }
  }, [mounted, isAuthenticated, router]);

  if (!mounted || !isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse">
          <div className="w-12 h-12 rounded-full bg-primary-500/30 mx-auto mb-4"></div>
          <p className="text-dark-200 text-sm">Memuat...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-dark-900">
      {/* Header */}
      <header className="border-b border-dark-400/30 bg-dark-800/50 backdrop-blur-lg sticky top-0 z-50 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center">
                <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <div>
                <h1 className="text-lg font-bold text-white">Invoice Generator</h1>
                <p className="text-xs text-dark-200">Fleet & Logistics</p>
              </div>
            </div>

            {/* User Info */}
            <div className="flex items-center gap-4">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-medium text-white">{user?.username}</p>
                <span className={`text-xs px-2 py-0.5 rounded-full ${
                  user?.role === 'Admin' 
                    ? 'bg-primary-500/20 text-primary-300' 
                    : 'bg-accent-teal/20 text-accent-teal'
                }`}>
                  {user?.role}
                </span>
              </div>
              <button
                onClick={() => {
                  logout();
                  router.push('/login');
                }}
                className="p-2 rounded-lg hover:bg-dark-600 transition-colors text-dark-200 hover:text-white"
                title="Logout"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Step Indicator */}
      <div className="bg-dark-800/30 border-b border-dark-400/20 no-print">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            {steps.map((step, index) => (
              <div key={step.number} className="flex items-center flex-1">
                <div className="flex items-center gap-3">
                  <div
                    className={
                      currentStep > step.number
                        ? 'step-badge-completed'
                        : currentStep === step.number
                          ? 'step-badge-active'
                          : 'step-badge-inactive'
                    }
                  >
                    {currentStep > step.number ? (
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                      </svg>
                    ) : (
                      step.number
                    )}
                  </div>
                  <div className="hidden sm:block">
                    <p className={`text-sm font-medium ${
                      currentStep >= step.number ? 'text-white' : 'text-dark-200'
                    }`}>
                      {step.title}
                    </p>
                    <p className="text-xs text-dark-300">{step.description}</p>
                  </div>
                </div>
                {index < steps.length - 1 && (
                  <div className="flex-1 mx-4">
                    <div className={`h-0.5 rounded-full transition-all duration-500 ${
                      currentStep > step.number
                        ? 'bg-gradient-to-r from-emerald-500 to-emerald-400'
                        : 'bg-dark-500'
                    }`}></div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="animate-fade-in">
          {children}
        </div>
      </main>
    </div>
  );
}
