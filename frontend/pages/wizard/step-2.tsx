import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import WizardLayout from '@/components/WizardLayout';
import { useInvoiceStore, InvoiceItem } from '@/stores/useInvoiceStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { formatCurrency } from '@/lib/format';
import api from '@/lib/axios';
import toast from 'react-hot-toast';

interface MasterItem {
  id: number;
  code: string;
  name: string;
  price: number;
}

export default function Step2Page() {
  const router = useRouter();
  const { clientData, items, addItem, updateItem, removeItem, setCurrentStep } = useInvoiceStore();
  const { user } = useAuthStore();
  const [mounted, setMounted] = useState(false);

  // Search state
  const [searchCode, setSearchCode] = useState('');
  const [searchResults, setSearchResults] = useState<MasterItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);

  // New item state
  const [selectedItem, setSelectedItem] = useState<MasterItem | null>(null);
  const [quantity, setQuantity] = useState<number>(1);

  // Edit state
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editQuantity, setEditQuantity] = useState<number>(1);

  // AbortController ref for race condition handling
  const abortControllerRef = useRef<AbortController | null>(null);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted) {
      setCurrentStep(2);
      // Check if step 1 data exists
      if (!clientData.sender_name || !clientData.receiver_name) {
        toast.error('Silakan lengkapi data klien terlebih dahulu');
        router.push('/wizard/step-1');
      }
    }
  }, [mounted, clientData, setCurrentStep, router]);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Debounced search with AbortController for race condition prevention
  const searchItems = useCallback((code: string) => {
    // Clear previous timer
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    if (!code.trim()) {
      setSearchResults([]);
      setShowDropdown(false);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);

    // Start new debounce timer (500ms as required)
    debounceTimerRef.current = setTimeout(async () => {
      // Cancel any previous request (AbortController for race condition)
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      // Create new AbortController for this request
      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        const response = await api.get('/api/items', {
          params: { code },
          signal: controller.signal,
        });

        // Only update if this request wasn't aborted
        if (!controller.signal.aborted) {
          setSearchResults(response.data.data || []);
          setShowDropdown(true);
          setIsSearching(false);
        }
      } catch (error: any) {
        // Ignore abort errors (expected when user types fast)
        if (error.name !== 'CanceledError' && error.code !== 'ERR_CANCELED') {
          setIsSearching(false);
          toast.error('Gagal mencari barang');
        }
      }
    }, 500);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      if (abortControllerRef.current) abortControllerRef.current.abort();
    };
  }, []);

  const handleSearchChange = (value: string) => {
    setSearchCode(value);
    setSelectedItem(null);
    searchItems(value);
  };

  const handleSelectItem = (item: MasterItem) => {
    setSelectedItem(item);
    setSearchCode(item.code);
    setShowDropdown(false);
    setSearchResults([]);
  };

  const handleAddItem = () => {
    if (!selectedItem) {
      toast.error('Pilih barang terlebih dahulu');
      return;
    }
    if (quantity <= 0) {
      toast.error('Jumlah harus lebih dari 0');
      return;
    }

    // Check if item already exists
    const existingIndex = items.findIndex((it) => it.item_id === selectedItem.id);
    if (existingIndex >= 0) {
      toast.error('Barang sudah ada dalam daftar. Silakan edit jumlahnya.');
      return;
    }

    const newItem: InvoiceItem = {
      item_id: selectedItem.id,
      code: selectedItem.code,
      name: selectedItem.name,
      price: selectedItem.price,
      quantity,
      subtotal: selectedItem.price * quantity,
    };

    addItem(newItem);
    toast.success(`${selectedItem.name} berhasil ditambahkan`);

    // Reset form
    setSearchCode('');
    setSelectedItem(null);
    setQuantity(1);
  };

  const handleUpdateQuantity = (index: number) => {
    if (editQuantity <= 0) {
      toast.error('Jumlah harus lebih dari 0');
      return;
    }
    const item = items[index];
    updateItem(index, {
      ...item,
      quantity: editQuantity,
      subtotal: item.price * editQuantity,
    });
    setEditingIndex(null);
    toast.success('Jumlah barang diperbarui');
  };

  const handleRemoveItem = (index: number) => {
    removeItem(index);
    toast.success('Barang dihapus dari daftar');
  };

  const grandTotal = items.reduce((sum, item) => sum + item.subtotal, 0);
  const isKerani = user?.role === 'Kerani';

  const handlePrevious = () => {
    router.push('/wizard/step-1');
  };

  const handleNext = () => {
    if (items.length === 0) {
      toast.error('Minimal harus ada 1 barang');
      return;
    }
    setCurrentStep(3);
    router.push('/wizard/step-3');
  };

  if (!mounted) {
    return (
      <WizardLayout currentStep={2}>
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-dark-600 rounded w-1/3"></div>
          <div className="h-40 bg-dark-700 rounded"></div>
        </div>
      </WizardLayout>
    );
  }

  return (
    <>
      <Head>
        <title>Step 2: Data Barang - Invoice Generator</title>
      </Head>

      <WizardLayout currentStep={2}>
        {/* Add Item Card */}
        <div className="glass-card p-6 mb-6 animate-slide-up">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-white mb-2">Data Barang</h2>
            <p className="text-dark-200">Cari dan tambahkan barang ke daftar pengiriman</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            {/* Item Search */}
            <div className="md:col-span-5 relative" ref={dropdownRef}>
              <label className="block text-sm font-medium text-dark-100 mb-2">
                Kode Barang
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={searchCode}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  className="input-field pr-10"
                  placeholder="Ketik kode barang (cth: BRG-001)"
                />
                {isSearching && (
                  <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    <svg className="animate-spin w-5 h-5 text-primary-400" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
                    </svg>
                  </div>
                )}
              </div>

              {/* Search Dropdown */}
              {showDropdown && searchResults.length > 0 && (
                <div className="absolute z-20 w-full mt-2 bg-dark-700 border border-dark-400/50 rounded-xl shadow-2xl overflow-hidden">
                  {searchResults.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => handleSelectItem(item)}
                      className="w-full px-4 py-3 text-left hover:bg-dark-600 transition-colors border-b border-dark-400/20 last:border-b-0 flex items-center justify-between"
                    >
                      <div>
                        <span className="text-primary-400 font-mono text-sm">{item.code}</span>
                        <p className="text-white text-sm">{item.name}</p>
                      </div>
                      {!isKerani && (
                        <span className="text-accent-teal text-sm font-medium">
                          {formatCurrency(item.price)}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}

              {showDropdown && searchResults.length === 0 && !isSearching && searchCode.trim() && (
                <div className="absolute z-20 w-full mt-2 bg-dark-700 border border-dark-400/50 rounded-xl shadow-2xl p-4 text-center">
                  <p className="text-dark-200 text-sm">Barang tidak ditemukan</p>
                </div>
              )}
            </div>

            {/* Selected Item Display */}
            <div className="md:col-span-3">
              <label className="block text-sm font-medium text-dark-100 mb-2">
                Barang Terpilih
              </label>
              <div className="input-field bg-dark-700/50 text-sm truncate">
                {selectedItem ? (
                  <span className="text-white">{selectedItem.name}</span>
                ) : (
                  <span className="text-dark-300">Belum dipilih</span>
                )}
              </div>
            </div>

            {/* Quantity */}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-dark-100 mb-2">
                Jumlah
              </label>
              <input
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
                className="input-field text-center"
              />
            </div>

            {/* Add Button */}
            <div className="md:col-span-2">
              <button
                onClick={handleAddItem}
                disabled={!selectedItem}
                className="btn-success w-full flex items-center justify-center gap-2 py-3"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
                Tambah
              </button>
            </div>
          </div>
        </div>

        {/* Items Table */}
        <div className="glass-card overflow-hidden animate-slide-up" style={{ animationDelay: '0.1s' }}>
          <div className="p-6 border-b border-dark-400/30">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">
                Daftar Barang
                {items.length > 0 && (
                  <span className="ml-2 text-sm font-normal text-dark-200">
                    ({items.length} item)
                  </span>
                )}
              </h3>
              {!isKerani && items.length > 0 && (
                <div className="text-right">
                  <p className="text-xs text-dark-300 uppercase tracking-wider">Grand Total</p>
                  <p className="text-xl font-bold text-accent-teal">{formatCurrency(grandTotal)}</p>
                </div>
              )}
            </div>
          </div>

          {items.length === 0 ? (
            <div className="p-12 text-center">
              <svg className="w-16 h-16 text-dark-400 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
              <p className="text-dark-200 font-medium">Belum ada barang</p>
              <p className="text-dark-300 text-sm mt-1">Cari dan tambahkan barang di atas</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-dark-700/50">
                    <th className="px-6 py-3 text-left text-xs font-semibold text-dark-200 uppercase tracking-wider">No</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-dark-200 uppercase tracking-wider">Kode</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-dark-200 uppercase tracking-wider">Nama Barang</th>
                    {!isKerani && (
                      <th className="px-6 py-3 text-right text-xs font-semibold text-dark-200 uppercase tracking-wider">Harga</th>
                    )}
                    <th className="px-6 py-3 text-center text-xs font-semibold text-dark-200 uppercase tracking-wider">Jumlah</th>
                    {!isKerani && (
                      <th className="px-6 py-3 text-right text-xs font-semibold text-dark-200 uppercase tracking-wider">Subtotal</th>
                    )}
                    <th className="px-6 py-3 text-center text-xs font-semibold text-dark-200 uppercase tracking-wider">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-dark-400/20">
                  {items.map((item, index) => (
                    <tr key={`${item.item_id}-${index}`} className="hover:bg-dark-700/30 transition-colors">
                      <td className="px-6 py-4 text-sm text-dark-200">{index + 1}</td>
                      <td className="px-6 py-4">
                        <span className="text-primary-400 font-mono text-sm">{item.code}</span>
                      </td>
                      <td className="px-6 py-4 text-sm text-white">{item.name}</td>
                      {!isKerani && (
                        <td className="px-6 py-4 text-sm text-right text-dark-100">{formatCurrency(item.price)}</td>
                      )}
                      <td className="px-6 py-4 text-center">
                        {editingIndex === index ? (
                          <div className="flex items-center justify-center gap-2">
                            <input
                              type="number"
                              min="1"
                              value={editQuantity}
                              onChange={(e) => setEditQuantity(parseInt(e.target.value) || 1)}
                              className="w-20 px-2 py-1 bg-dark-800 border border-dark-400 rounded-lg text-white text-center text-sm"
                              autoFocus
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleUpdateQuantity(index);
                                if (e.key === 'Escape') setEditingIndex(null);
                              }}
                            />
                            <button
                              onClick={() => handleUpdateQuantity(index)}
                              className="p-1 text-accent-teal hover:bg-accent-teal/20 rounded"
                            >
                              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                              </svg>
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => {
                              setEditingIndex(index);
                              setEditQuantity(item.quantity);
                            }}
                            className="text-white hover:text-primary-400 transition-colors font-medium"
                          >
                            {item.quantity}
                          </button>
                        )}
                      </td>
                      {!isKerani && (
                        <td className="px-6 py-4 text-sm text-right font-medium text-accent-teal">
                          {formatCurrency(item.subtotal)}
                        </td>
                      )}
                      <td className="px-6 py-4 text-center">
                        <button
                          onClick={() => handleRemoveItem(index)}
                          className="p-2 text-red-400 hover:bg-red-500/20 rounded-lg transition-colors"
                          title="Hapus barang"
                        >
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Navigation */}
        <div className="flex justify-between mt-6">
          <button onClick={handlePrevious} className="btn-secondary flex items-center gap-2">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 17l-5-5m0 0l5-5m-5 5h12" />
            </svg>
            Sebelumnya
          </button>
          <button onClick={handleNext} className="btn-primary flex items-center gap-2">
            Selanjutnya
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
            </svg>
          </button>
        </div>
      </WizardLayout>
    </>
  );
}
