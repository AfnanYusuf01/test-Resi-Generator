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
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">Invoice Berhasil Dibuat!</h2>
                <p className="text-slate-600 dark:text-dark-200">Nomor Invoice: <span className="text-primary-600 dark:text-primary-400 font-mono font-bold">{inv.invoice_number}</span></p>
              </div>
            </div>
          </div>

          {/* Print Layout - visible during print */}
          {/* Print Layout - visible during print */}
          <div ref={printRef}>
            {/* Invoice Details Card (screen view) */}
            <div className="glass-card overflow-hidden no-print">
              <div className="p-6 border-b border-slate-200 dark:border-dark-400/30">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Detail Invoice</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-dark-300 uppercase tracking-wider font-bold">Pengirim</p>
                    <p className="text-slate-900 dark:text-white font-semibold">{inv.sender_name}</p>
                    <p className="text-slate-600 dark:text-dark-200 text-sm">{inv.sender_address}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 dark:text-dark-300 uppercase tracking-wider font-bold">Penerima</p>
                    <p className="text-slate-900 dark:text-white font-semibold">{inv.receiver_name}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 dark:text-dark-300 uppercase tracking-wider font-bold">Tanggal</p>
                    <p className="text-slate-900 dark:text-white font-semibold">{formatDate(inv.created_at)}</p>
                    <p className="text-xs text-slate-500 dark:text-dark-300">Dibuat oleh: {inv.created_by}</p>
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-dark-700/50">
                      <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 dark:text-dark-200 uppercase">No</th>
                      <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 dark:text-dark-200 uppercase">Kode</th>
                      <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 dark:text-dark-200 uppercase">Nama Barang</th>
                      {!isKerani && (
                        <th className="px-6 py-3 text-right text-xs font-bold text-slate-500 dark:text-dark-200 uppercase">Harga</th>
                      )}
                      <th className="px-6 py-3 text-center text-xs font-bold text-slate-500 dark:text-dark-200 uppercase">Qty</th>
                      {!isKerani && (
                        <th className="px-6 py-3 text-right text-xs font-bold text-slate-500 dark:text-dark-200 uppercase">Subtotal</th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-dark-400/20">
                    {inv.details.map((detail, idx) => (
                      <tr key={detail.id} className="hover:bg-slate-50/50 dark:hover:bg-dark-700/30 transition-colors">
                        <td className="px-6 py-3 text-sm text-slate-600 dark:text-dark-200">{idx + 1}</td>
                        <td className="px-6 py-3 text-primary-600 dark:text-primary-400 font-mono text-sm font-semibold">{detail.item.code}</td>
                        <td className="px-6 py-3 text-sm text-slate-900 dark:text-white font-medium">{detail.item.name}</td>
                        {!isKerani && (
                          <td className="px-6 py-3 text-sm text-right text-slate-700 dark:text-dark-100">{formatCurrency(detail.price)}</td>
                        )}
                        <td className="px-6 py-3 text-sm text-center text-slate-900 dark:text-white font-semibold">{detail.quantity}</td>
                        {!isKerani && (
                          <td className="px-6 py-3 text-sm text-right font-bold text-emerald-600 dark:text-accent-teal">{formatCurrency(detail.subtotal)}</td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                  {!isKerani && (
                    <tfoot>
                      <tr className="bg-slate-50 dark:bg-dark-700/30 border-t-2 border-primary-500/30">
                        <td colSpan={5} className="px-6 py-4 text-right text-sm font-bold text-slate-900 dark:text-white uppercase">
                          Grand Total
                        </td>
                        <td className="px-6 py-4 text-right text-lg font-black text-emerald-600 dark:text-accent-teal">
                          {formatCurrency(inv.grand_total)}
                        </td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            </div>

            {/* Final A4 Formal Print Section */}
            <div className="print-only p-10 bg-white text-black min-h-screen font-serif">
              <div className="flex justify-between items-start border-b-4 border-slate-900 pb-6 mb-8">
                <div>
                  <h1 className="text-3xl font-black tracking-tighter text-slate-900">PT. FLEET LOGISTICS INDONESIA</h1>
                  <p className="text-sm mt-1">International Shipping &amp; Cargo Services</p>
                  <p className="text-xs text-slate-600 mt-2">Jl. Sudirman No. 123, Jakarta Selatan 12190</p>
                  <p className="text-xs text-slate-600">Telp: (021) 555-0123 | Email: support@fleetify.id</p>
                </div>
                <div className="text-right">
                  <h2 className="text-4xl font-black text-slate-900 leading-none">INVOICE</h2>
                  <div className="mt-4 space-y-1">
                    <p className="text-sm font-bold">No: <span className="font-mono">{inv.invoice_number}</span></p>
                    <p className="text-xs bg-slate-100 p-1 inline-block border border-slate-300">Tanggal: {formatDate(inv.created_at)}</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-10 mb-10">
                <div className="p-4 border border-slate-200 rounded-lg">
                  <p className="text-[10px] uppercase font-black text-slate-500 mb-2 border-b border-slate-100 pb-1">PENGIRIM (FROM)</p>
                  <p className="text-sm font-bold uppercase">{inv.sender_name}</p>
                  <p className="text-xs text-slate-700 mt-1 leading-relaxed">{inv.sender_address}</p>
                </div>
                <div className="p-4 border border-slate-200 rounded-lg">
                  <p className="text-[10px] uppercase font-black text-slate-500 mb-2 border-b border-slate-100 pb-1">PENERIMA (TO)</p>
                  <p className="text-sm font-bold uppercase">{inv.receiver_name}</p>
                </div>
              </div>

              <div className="mb-10">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="bg-slate-900 text-white">
                      <th className="border border-slate-900 px-3 py-2 text-left text-[10px] font-bold uppercase w-10">No</th>
                      <th className="border border-slate-900 px-3 py-2 text-left text-[10px] font-bold uppercase">Kode</th>
                      <th className="border border-slate-900 px-3 py-2 text-left text-[10px] font-bold uppercase">Deskripsi Barang</th>
                      <th className="border border-slate-900 px-3 py-2 text-center text-[10px] font-bold uppercase w-16">Qty</th>
                      <th className="border border-slate-900 px-3 py-2 text-right text-[10px] font-bold uppercase">Harga Satuan</th>
                      <th className="border border-slate-900 px-3 py-2 text-right text-[10px] font-bold uppercase">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {inv.details.map((detail, idx) => (
                      <tr key={idx} className="border-b border-slate-200">
                        <td className="border border-slate-300 px-3 py-2 text-xs text-center">{idx + 1}</td>
                        <td className="border border-slate-300 px-3 py-2 text-xs font-mono">{detail.item.code}</td>
                        <td className="border border-slate-300 px-3 py-2 text-xs font-bold">{detail.item.name}</td>
                        <td className="border border-slate-300 px-3 py-2 text-xs text-center">{detail.quantity}</td>
                        <td className="border border-slate-300 px-3 py-2 text-xs text-right">{formatCurrency(detail.price)}</td>
                        <td className="border border-slate-300 px-3 py-2 text-xs text-right font-bold">{formatCurrency(detail.subtotal)}</td>
                      </tr>
                    ))}
                    {[...Array(Math.max(0, 5 - inv.details.length))].map((_, i) => (
                      <tr key={`empty-${i}`} className="border-b border-slate-100">
                        <td className="border border-slate-200 px-3 py-2">&nbsp;</td>
                        <td className="border border-slate-200 px-3 py-2">&nbsp;</td>
                        <td className="border border-slate-200 px-3 py-2">&nbsp;</td>
                        <td className="border border-slate-200 px-3 py-2">&nbsp;</td>
                        <td className="border border-slate-200 px-3 py-2">&nbsp;</td>
                        <td className="border border-slate-200 px-3 py-2">&nbsp;</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-100 border-t-2 border-slate-900">
                      <td colSpan={5} className="border border-slate-300 px-3 py-3 text-right text-sm font-black uppercase">Grand Total</td>
                      <td className="border border-slate-300 px-3 py-3 text-right text-sm font-black">{formatCurrency(inv.grand_total)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              <div className="grid grid-cols-2 gap-10">
                <div className="text-[9px] text-slate-500 italic space-y-1">
                  <p>* Dokumen ini sah dan diproses secara otomatis oleh sistem.</p>
                  <p>* Harap simpan invoice ini sebagai bukti pengiriman yang valid.</p>
                  <p>* Kerusakan barang akibat kelalaian pengemasan bukan tanggung jawab kami.</p>
                </div>
                <div className="grid grid-cols-2 gap-4 text-center">
                  <div className="flex flex-col items-center">
                    <p className="text-[10px] font-bold mb-10">DITERIMA OLEH,</p>
                    <div className="w-full border-b border-black"></div>
                    <p className="text-[10px] mt-1 font-bold lowercase italic">{inv.receiver_name}</p>
                  </div>
                  <div className="flex flex-col items-center">
                    <p className="text-[10px] font-bold mb-10">PETUGAS LOGISTIK,</p>
                    <div className="w-full border-b border-black"></div>
                    <p className="text-[10px] mt-1 font-bold italic uppercase">{inv.created_by}</p>
                  </div>
                </div>
              </div>

              <div className="fixed bottom-10 left-10 right-10 text-center border-t border-slate-100 pt-2">
                <p className="text-[8px] text-slate-400">Printed via Fleetify Invoice Generator - {new Date().toLocaleString()}</p>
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
        <div className="glass-card p-6 mb-6 animate-slide-up shadow-sm">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Review & Submit</h2>
            <p className="text-slate-600 dark:text-dark-200 font-medium">Periksa kembali data sebelum mengirim invoice</p>
            {isKerani && (
              <div className="mt-3 p-3 rounded-xl bg-orange-50 dark:bg-amber-500/10 border border-orange-200 dark:border-amber-500/30">
                <p className="text-orange-700 dark:text-amber-300 text-sm flex items-center gap-2 font-medium">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Mode Kerani Aktif: Data harga tidak akan dikirim ke server.
                </p>
              </div>
            )}
          </div>

          {/* Client Data Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8">
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-dark-800/50 border border-slate-200 dark:border-dark-400/20">
              <div className="flex items-center gap-2 text-primary-600 dark:text-primary-400 mb-3">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                <p className="text-xs font-bold uppercase tracking-wider">Pengirim</p>
              </div>
              <p className="text-slate-900 dark:text-white font-bold">{clientData.sender_name}</p>
              <p className="text-slate-600 dark:text-dark-200 text-sm mt-1">{clientData.sender_address}</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-dark-800/50 border border-slate-200 dark:border-dark-400/20">
              <div className="flex items-center gap-2 text-emerald-600 dark:text-accent-teal mb-3">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <p className="text-xs font-bold uppercase tracking-wider">Penerima</p>
              </div>
              <p className="text-slate-900 dark:text-white font-bold">{clientData.receiver_name}</p>
            </div>
          </div>

          {/* Items Summary */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-slate-50 dark:bg-dark-700/50 rounded-t-xl">
                  <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 dark:text-dark-200 uppercase">No</th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 dark:text-dark-200 uppercase">Kode</th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 dark:text-dark-200 uppercase">Nama Barang</th>
                  {!isKerani && (
                    <th className="px-6 py-3 text-right text-xs font-bold text-slate-500 dark:text-dark-200 uppercase">Harga</th>
                  )}
                  <th className="px-6 py-3 text-center text-xs font-bold text-slate-500 dark:text-dark-200 uppercase">Qty</th>
                  {!isKerani && (
                    <th className="px-6 py-3 text-right text-xs font-bold text-slate-500 dark:text-dark-200 uppercase">Subtotal</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-dark-400/20">
                {items.map((item, idx) => (
                  <tr key={`${item.item_id}-${idx}`} className="hover:bg-slate-50 dark:hover:bg-dark-700/30 transition-colors">
                    <td className="px-6 py-3 text-sm text-slate-600 dark:text-dark-200">{idx + 1}</td>
                    <td className="px-6 py-3 text-primary-600 dark:text-primary-400 font-mono text-sm font-bold">{item.code}</td>
                    <td className="px-6 py-3 text-sm text-slate-900 dark:text-white font-bold">{item.name}</td>
                    {!isKerani && (
                      <td className="px-6 py-3 text-sm text-right text-slate-700 dark:text-dark-100">{formatCurrency(item.price)}</td>
                    )}
                    <td className="px-6 py-3 text-sm text-center text-slate-900 dark:text-white font-bold">{item.quantity}</td>
                    {!isKerani && (
                      <td className="px-6 py-3 text-sm text-right font-black text-emerald-600 dark:text-accent-teal">{formatCurrency(item.subtotal)}</td>
                    )}
                  </tr>
                ))}
              </tbody>
              {!isKerani && (
                <tfoot>
                  <tr className="bg-slate-50 dark:bg-dark-700/30 border-t-2 border-primary-500/30">
                    <td colSpan={5} className="px-6 py-4 text-right text-sm font-bold text-slate-900 dark:text-white uppercase">
                      Grand Total
                    </td>
                    <td className="px-6 py-4 text-right text-lg font-black text-emerald-600 dark:text-accent-teal">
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
