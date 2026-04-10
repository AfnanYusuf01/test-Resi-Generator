import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import { useMutation } from '@tanstack/react-query';
import WizardLayout from '@/components/WizardLayout';
import { useInvoiceStore } from '@/stores/useInvoiceStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { formatCurrency, formatDate } from '@/lib/format';
import api from '@/lib/axios';
import toast from 'react-hot-toast';

interface InvoiceResponse {
  id: number;
  invoice_number: string;
  sender_name: string;
  sender_address: string;
  receiver_name: string;
  grand_total: number;
  created_by: string;
  created_at: string;
  details: Array<{
    id: number;
    item_id: number;
    quantity: number;
    price: number;
    subtotal: number;
    item: {
      id: number;
      code: string;
      name: string;
      price: number;
    };
  }>;
}

export default function Step3Page() {
  const router = useRouter();
  const { clientData, items, setCurrentStep, resetAll } = useInvoiceStore();
  const { user } = useAuthStore();
  const [mounted, setMounted] = useState(false);
  const [submittedInvoice, setSubmittedInvoice] = useState<InvoiceResponse | null>(null);
  const printRef = useRef<HTMLDivElement>(null);

  const isKerani = user?.role === 'Kerani';
  const grandTotal = items.reduce((sum, item) => sum + item.subtotal, 0);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted) {
      setCurrentStep(3);
      if (!clientData.sender_name || items.length === 0) {
        toast.error('Data belum lengkap');
        router.push('/wizard/step-1');
      }
    }
  }, [mounted, clientData, items, setCurrentStep, router]);

  const submitMutation = useMutation({
    mutationFn: async () => {
      // Build payload with role-based transformation
      // Kerani: strip price and subtotal from items, and don't send grand_total
      // Admin: send everything
      const payload = {
        sender_name: clientData.sender_name,
        sender_address: clientData.sender_address,
        receiver_name: clientData.receiver_name,
        items: items.map((item) => ({
          item_id: item.item_id,
          code: item.code,
          quantity: item.quantity,
          // Role-based payload transformation
          ...(isKerani
            ? {} // Kerani: strip price and subtotal
            : { price: item.price, subtotal: item.subtotal }),
        })),
        // If Admin, include grand_total
        ...(!isKerani ? { grand_total: grandTotal } : {}),
      };

      const response = await api.post('/api/invoices', payload);
      return response.data;
    },
    onSuccess: (data) => {
      if (data.success) {
        setSubmittedInvoice(data.data);
        toast.success('Invoice berhasil dibuat!');
      } else {
        toast.error(data.message || 'Gagal membuat invoice');
      }
    },
    onError: (error: any) => {
      const message = error.response?.data?.message || 'Terjadi kesalahan saat submit invoice';
      toast.error(message);
    },
  });

  const handleSubmit = () => {
    submitMutation.mutate();
  };

  const handlePrint = () => {
    window.print();
  };

  const handleNewInvoice = () => {
    resetAll();
    router.push('/wizard/step-1');
  };

  if (!mounted) {
    return (
      <WizardLayout currentStep={3}>
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-dark-600 rounded w-1/3"></div>
          <div className="h-60 bg-dark-700 rounded"></div>
        </div>
      </WizardLayout>
    );
  }

  // After successful submission - show result
  if (submittedInvoice) {
    const inv = submittedInvoice;
    return (
      <>
        <Head>
          <title>Invoice #{inv.invoice_number} - Invoice Generator</title>
        </Head>

        <WizardLayout currentStep={3}>
          {/* Success Banner (screen only) */}
          <div className="glass-card p-6 mb-6 border-emerald-500/30 no-print">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-emerald-500/20 flex items-center justify-center flex-shrink-0">
                <svg className="w-6 h-6 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">Invoice Berhasil Dibuat!</h2>
                <p className="text-dark-200">Nomor Invoice: <span className="text-primary-400 font-mono">{inv.invoice_number}</span></p>
              </div>
            </div>
          </div>

          {/* Print Layout - visible during print */}
          <div ref={printRef}>
            {/* Print-only Letterhead */}
            <div className="print-only mb-8">
              <div style={{ borderBottom: '3px solid #4263eb', paddingBottom: '16px', marginBottom: '24px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <h1 style={{ fontSize: '28px', fontWeight: 'bold', color: '#1a1b1e', marginBottom: '4px' }}>
                      PT. FLEET LOGISTICS INDONESIA
                    </h1>
                    <p style={{ fontSize: '12px', color: '#5c5f66' }}>
                      Jl. Sudirman No. 123, Jakarta Selatan 12190
                    </p>
                    <p style={{ fontSize: '12px', color: '#5c5f66' }}>
                      Telp: (021) 555-0123 | Email: info@fleetlogistics.co.id
                    </p>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <h2 style={{ fontSize: '24px', fontWeight: 'bold', color: '#4263eb' }}>INVOICE</h2>
                    <p style={{ fontSize: '14px', color: '#1a1b1e', fontFamily: 'monospace' }}>
                      {inv.invoice_number}
                    </p>
                    <p style={{ fontSize: '12px', color: '#5c5f66' }}>
                      {formatDate(inv.created_at)}
                    </p>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '24px' }}>
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: '11px', color: '#5c5f66', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '4px' }}>
                    Pengirim
                  </p>
                  <p style={{ fontSize: '14px', fontWeight: '600', color: '#1a1b1e' }}>{inv.sender_name}</p>
                  <p style={{ fontSize: '12px', color: '#5c5f66' }}>{inv.sender_address}</p>
                </div>
                <div style={{ flex: 1, textAlign: 'right' }}>
                  <p style={{ fontSize: '11px', color: '#5c5f66', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '4px' }}>
                    Penerima
                  </p>
                  <p style={{ fontSize: '14px', fontWeight: '600', color: '#1a1b1e' }}>{inv.receiver_name}</p>
                </div>
              </div>
            </div>

            {/* Invoice Details Card (screen view) */}
            <div className="glass-card overflow-hidden no-print">
              <div className="p-6 border-b border-dark-400/30">
                <h3 className="text-lg font-semibold text-white">Detail Invoice</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4">
                  <div>
                    <p className="text-xs text-dark-300 uppercase tracking-wider">Pengirim</p>
                    <p className="text-white font-medium">{inv.sender_name}</p>
                    <p className="text-dark-200 text-sm">{inv.sender_address}</p>
                  </div>
                  <div>
                    <p className="text-xs text-dark-300 uppercase tracking-wider">Penerima</p>
                    <p className="text-white font-medium">{inv.receiver_name}</p>
                  </div>
                  <div>
                    <p className="text-xs text-dark-300 uppercase tracking-wider">Tanggal</p>
                    <p className="text-white font-medium">{formatDate(inv.created_at)}</p>
                    <p className="text-xs text-dark-300">Dibuat oleh: {inv.created_by}</p>
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-dark-700/50">
                      <th className="px-6 py-3 text-left text-xs font-semibold text-dark-200 uppercase">No</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-dark-200 uppercase">Kode</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-dark-200 uppercase">Nama Barang</th>
                      <th className="px-6 py-3 text-right text-xs font-semibold text-dark-200 uppercase">Harga</th>
                      <th className="px-6 py-3 text-center text-xs font-semibold text-dark-200 uppercase">Qty</th>
                      <th className="px-6 py-3 text-right text-xs font-semibold text-dark-200 uppercase">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-dark-400/20">
                    {inv.details.map((detail, idx) => (
                      <tr key={detail.id} className="hover:bg-dark-700/30">
                        <td className="px-6 py-3 text-sm text-dark-200">{idx + 1}</td>
                        <td className="px-6 py-3 text-primary-400 font-mono text-sm">{detail.item.code}</td>
                        <td className="px-6 py-3 text-sm text-white">{detail.item.name}</td>
                        <td className="px-6 py-3 text-sm text-right text-dark-100">{formatCurrency(detail.price)}</td>
                        <td className="px-6 py-3 text-sm text-center text-white">{detail.quantity}</td>
                        <td className="px-6 py-3 text-sm text-right font-medium text-accent-teal">{formatCurrency(detail.subtotal)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-dark-700/30 border-t-2 border-primary-500/30">
                      <td colSpan={5} className="px-6 py-4 text-right text-sm font-semibold text-white uppercase">
                        Grand Total
                      </td>
                      <td className="px-6 py-4 text-right text-lg font-bold text-accent-teal">
                        {formatCurrency(inv.grand_total)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

            {/* Print-only Table */}
            <div className="print-only">
              <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '24px' }}>
                <thead>
                  <tr style={{ backgroundColor: '#f1f3f5' }}>
                    <th style={{ padding: '10px', textAlign: 'left', fontSize: '12px', borderBottom: '2px solid #dee2e6' }}>No</th>
                    <th style={{ padding: '10px', textAlign: 'left', fontSize: '12px', borderBottom: '2px solid #dee2e6' }}>Kode</th>
                    <th style={{ padding: '10px', textAlign: 'left', fontSize: '12px', borderBottom: '2px solid #dee2e6' }}>Nama Barang</th>
                    <th style={{ padding: '10px', textAlign: 'right', fontSize: '12px', borderBottom: '2px solid #dee2e6' }}>Harga</th>
                    <th style={{ padding: '10px', textAlign: 'center', fontSize: '12px', borderBottom: '2px solid #dee2e6' }}>Qty</th>
                    <th style={{ padding: '10px', textAlign: 'right', fontSize: '12px', borderBottom: '2px solid #dee2e6' }}>Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {inv.details.map((detail, idx) => (
                    <tr key={detail.id} style={{ borderBottom: '1px solid #e9ecef' }}>
                      <td style={{ padding: '8px 10px', fontSize: '12px' }}>{idx + 1}</td>
                      <td style={{ padding: '8px 10px', fontSize: '12px', fontFamily: 'monospace' }}>{detail.item.code}</td>
                      <td style={{ padding: '8px 10px', fontSize: '12px' }}>{detail.item.name}</td>
                      <td style={{ padding: '8px 10px', fontSize: '12px', textAlign: 'right' }}>{formatCurrency(detail.price)}</td>
                      <td style={{ padding: '8px 10px', fontSize: '12px', textAlign: 'center' }}>{detail.quantity}</td>
                      <td style={{ padding: '8px 10px', fontSize: '12px', textAlign: 'right', fontWeight: '600' }}>{formatCurrency(detail.subtotal)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={5} style={{ padding: '12px 10px', textAlign: 'right', fontSize: '14px', fontWeight: 'bold', borderTop: '2px solid #1a1b1e' }}>
                      Grand Total
                    </td>
                    <td style={{ padding: '12px 10px', textAlign: 'right', fontSize: '16px', fontWeight: 'bold', borderTop: '2px solid #1a1b1e', color: '#4263eb' }}>
                      {formatCurrency(inv.grand_total)}
                    </td>
                  </tr>
                </tfoot>
              </table>

              {/* Print-only Footer */}
              <div style={{ marginTop: '48px', display: 'flex', justifyContent: 'space-between' }}>
                <div style={{ textAlign: 'center' }}>
                  <p style={{ fontSize: '12px', color: '#5c5f66', marginBottom: '60px' }}>Pengirim,</p>
                  <div style={{ borderTop: '1px solid #1a1b1e', paddingTop: '4px', width: '200px' }}>
                    <p style={{ fontSize: '12px', fontWeight: '600' }}>{inv.sender_name}</p>
                  </div>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <p style={{ fontSize: '12px', color: '#5c5f66', marginBottom: '60px' }}>Penerima,</p>
                  <div style={{ borderTop: '1px solid #1a1b1e', paddingTop: '4px', width: '200px' }}>
                    <p style={{ fontSize: '12px', fontWeight: '600' }}>{inv.receiver_name}</p>
                  </div>
                </div>
              </div>

              <div style={{ marginTop: '32px', textAlign: 'center', fontSize: '10px', color: '#adb5bd' }}>
                <p>Dokumen ini dicetak secara otomatis oleh sistem Invoice Generator - Fleet & Logistics</p>
                <p>Tanggal cetak: {new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
              </div>
            </div>
          </div>

          {/* Action Buttons (screen only) */}
          <div className="flex justify-between mt-6 no-print">
            <button onClick={handleNewInvoice} className="btn-secondary flex items-center gap-2">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              Buat Invoice Baru
            </button>
            <button onClick={handlePrint} className="btn-primary flex items-center gap-2">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
              </svg>
              Cetak Invoice
            </button>
          </div>
        </WizardLayout>
      </>
    );
  }

  // Pre-submit: Review mode
  return (
    <>
      <Head>
        <title>Step 3: Review & Submit - Invoice Generator</title>
      </Head>

      <WizardLayout currentStep={3}>
        <div className="glass-card p-6 mb-6 animate-slide-up">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-white mb-2">Review & Submit</h2>
            <p className="text-dark-200">Periksa kembali data sebelum mengirim invoice</p>
            {isKerani && (
              <div className="mt-3 p-3 rounded-lg bg-amber-500/10 border border-amber-500/30">
                <p className="text-amber-300 text-sm flex items-center gap-2">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Anda login sebagai Kerani. Data harga dan total tidak akan dikirim ke server.
                </p>
              </div>
            )}
          </div>

          {/* Client Data Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8">
            <div className="p-4 rounded-xl bg-dark-800/50 border border-dark-400/20">
              <div className="flex items-center gap-2 text-primary-400 mb-3">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                <p className="text-xs font-semibold uppercase tracking-wider">Pengirim</p>
              </div>
              <p className="text-white font-medium">{clientData.sender_name}</p>
              <p className="text-dark-200 text-sm mt-1">{clientData.sender_address}</p>
            </div>
            <div className="p-4 rounded-xl bg-dark-800/50 border border-dark-400/20">
              <div className="flex items-center gap-2 text-accent-teal mb-3">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <p className="text-xs font-semibold uppercase tracking-wider">Penerima</p>
              </div>
              <p className="text-white font-medium">{clientData.receiver_name}</p>
            </div>
          </div>

          {/* Items Summary */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-dark-700/50 rounded-t-xl">
                  <th className="px-6 py-3 text-left text-xs font-semibold text-dark-200 uppercase">No</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-dark-200 uppercase">Kode</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-dark-200 uppercase">Nama Barang</th>
                  {!isKerani && (
                    <th className="px-6 py-3 text-right text-xs font-semibold text-dark-200 uppercase">Harga</th>
                  )}
                  <th className="px-6 py-3 text-center text-xs font-semibold text-dark-200 uppercase">Qty</th>
                  {!isKerani && (
                    <th className="px-6 py-3 text-right text-xs font-semibold text-dark-200 uppercase">Subtotal</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-dark-400/20">
                {items.map((item, idx) => (
                  <tr key={`${item.item_id}-${idx}`} className="hover:bg-dark-700/30">
                    <td className="px-6 py-3 text-sm text-dark-200">{idx + 1}</td>
                    <td className="px-6 py-3 text-primary-400 font-mono text-sm">{item.code}</td>
                    <td className="px-6 py-3 text-sm text-white">{item.name}</td>
                    {!isKerani && (
                      <td className="px-6 py-3 text-sm text-right text-dark-100">{formatCurrency(item.price)}</td>
                    )}
                    <td className="px-6 py-3 text-sm text-center text-white">{item.quantity}</td>
                    {!isKerani && (
                      <td className="px-6 py-3 text-sm text-right font-medium text-accent-teal">{formatCurrency(item.subtotal)}</td>
                    )}
                  </tr>
                ))}
              </tbody>
              {!isKerani && (
                <tfoot>
                  <tr className="bg-dark-700/30 border-t-2 border-primary-500/30">
                    <td colSpan={5} className="px-6 py-4 text-right text-sm font-semibold text-white uppercase">
                      Grand Total
                    </td>
                    <td className="px-6 py-4 text-right text-lg font-bold text-accent-teal">
                      {formatCurrency(grandTotal)}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>

        {/* Navigation */}
        <div className="flex justify-between">
          <button
            onClick={() => router.push('/wizard/step-2')}
            className="btn-secondary flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 17l-5-5m0 0l5-5m-5 5h12" />
            </svg>
            Sebelumnya
          </button>
          <button
            onClick={handleSubmit}
            disabled={submitMutation.isPending}
            className="btn-primary flex items-center gap-2"
          >
            {submitMutation.isPending ? (
              <>
                <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Memproses...
              </>
            ) : (
              <>
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Submit Invoice
              </>
            )}
          </button>
        </div>
      </WizardLayout>
    </>
  );
}
