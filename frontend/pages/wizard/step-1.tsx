import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import WizardLayout from '@/components/WizardLayout';
import { useInvoiceStore } from '@/stores/useInvoiceStore';
import toast from 'react-hot-toast';

export default function Step1Page() {
  const router = useRouter();
  const { clientData, setClientData, setCurrentStep } = useInvoiceStore();
  const [mounted, setMounted] = useState(false);

  // Local form state synced from zustand on mount
  const [senderName, setSenderName] = useState('');
  const [senderAddress, setSenderAddress] = useState('');
  const [receiverName, setReceiverName] = useState('');

  useEffect(() => {
    setMounted(true);
  }, []);

  // Hydrate local state from zustand after mount (avoids hydration mismatch)
  useEffect(() => {
    if (mounted) {
      setSenderName(clientData.sender_name);
      setSenderAddress(clientData.sender_address);
      setReceiverName(clientData.receiver_name);
      setCurrentStep(1);
    }
  }, [mounted, clientData, setCurrentStep]);

  const handleNext = () => {
    if (!senderName.trim()) {
      toast.error('Nama Pengirim wajib diisi');
      return;
    }
    if (!senderAddress.trim()) {
      toast.error('Alamat Pengirim wajib diisi');
      return;
    }
    if (!receiverName.trim()) {
      toast.error('Nama Penerima wajib diisi');
      return;
    }

    setClientData({
      sender_name: senderName.trim(),
      sender_address: senderAddress.trim(),
      receiver_name: receiverName.trim(),
    });
    setCurrentStep(2);
    router.push('/wizard/step-2');
  };

  if (!mounted) {
    return (
      <WizardLayout currentStep={1}>
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-slate-200 dark:bg-dark-600 rounded w-1/3"></div>
          <div className="h-12 bg-slate-100 dark:bg-dark-700 rounded"></div>
          <div className="h-12 bg-slate-100 dark:bg-dark-700 rounded"></div>
          <div className="h-12 bg-slate-100 dark:bg-dark-700 rounded"></div>
        </div>
      </WizardLayout>
    );
  }

  return (
    <>
      <Head>
        <title>Step 1: Data Klien - Invoice Generator</title>
      </Head>

      <WizardLayout currentStep={1}>
        <div className="glass-card p-5 animate-slide-up shadow-sm">
          <div className="mb-4">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Data Klien</h2>
            <p className="text-slate-600 dark:text-dark-200 font-medium">Masukkan informasi pengirim dan penerima barang</p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleNext();
            }}
            className="space-y-6"
          >
            {/* Pengirim Section */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-primary-600 dark:text-primary-400 mb-2">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                <h3 className="text-xs font-bold uppercase tracking-wider">Informasi Pengirim</h3>
              </div>

              <div>
                <label htmlFor="sender_name" className="block text-sm font-bold text-slate-700 dark:text-dark-100 mb-2">
                  Nama Pengirim <span className="text-red-500">*</span>
                </label>
                <input
                  id="sender_name"
                  type="text"
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  className="input-field"
                  placeholder="Masukkan nama pengirim"
                  autoFocus
                />
              </div>

              <div>
                <label htmlFor="sender_address" className="block text-sm font-bold text-slate-700 dark:text-dark-100 mb-2">
                  Alamat Pengirim <span className="text-red-500">*</span>
                </label>
                <textarea
                  id="sender_address"
                  value={senderAddress}
                  onChange={(e) => setSenderAddress(e.target.value)}
                  className="input-field resize-none"
                  rows={3}
                  placeholder="Masukkan alamat lengkap pengirim"
                />
              </div>
            </div>

            {/* Penerima Section */}
            <div className="border-t border-slate-200 dark:border-dark-400/30 pt-6 space-y-4">
              <div className="flex items-center gap-2 text-emerald-600 dark:text-accent-teal mb-2">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                <h3 className="text-xs font-bold uppercase tracking-wider">Informasi Penerima</h3>
              </div>

              <div>
                <label htmlFor="receiver_name" className="block text-sm font-bold text-slate-700 dark:text-dark-100 mb-2">
                  Nama Penerima <span className="text-red-500">*</span>
                </label>
                <input
                  id="receiver_name"
                  type="text"
                  value={receiverName}
                  onChange={(e) => setReceiverName(e.target.value)}
                  className="input-field"
                  placeholder="Masukkan nama penerima"
                />
              </div>
            </div>

            {/* Actions */}
            <div className="flex justify-end pt-4">
              <button type="submit" className="btn-primary flex items-center gap-2">
                Selanjutnya
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
              </button>
            </div>
          </form>
        </div>
      </WizardLayout>
    </>
  );
}
