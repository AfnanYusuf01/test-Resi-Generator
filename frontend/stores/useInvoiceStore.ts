import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface InvoiceItem {
  item_id: number;
  code: string;
  name: string;
  price: number;
  quantity: number;
  subtotal: number;
}

export interface ClientData {
  sender_name: string;
  sender_address: string;
  receiver_name: string;
}

interface InvoiceState {
  currentStep: number;
  clientData: ClientData;
  items: InvoiceItem[];

  // Actions
  setCurrentStep: (step: number) => void;
  setClientData: (data: ClientData) => void;
  addItem: (item: InvoiceItem) => void;
  updateItem: (index: number, item: InvoiceItem) => void;
  removeItem: (index: number) => void;
  clearItems: () => void;
  resetAll: () => void;
  getGrandTotal: () => number;
}

const initialClientData: ClientData = {
  sender_name: '',
  sender_address: '',
  receiver_name: '',
};

export const useInvoiceStore = create<InvoiceState>()(
  persist(
    (set, get) => ({
      currentStep: 1,
      clientData: { ...initialClientData },
      items: [],

      setCurrentStep: (step: number) => set({ currentStep: step }),

      setClientData: (data: ClientData) => set({ clientData: data }),

      addItem: (item: InvoiceItem) =>
        set((state) => ({
          items: [...state.items, item],
        })),

      updateItem: (index: number, item: InvoiceItem) =>
        set((state) => ({
          items: state.items.map((it, i) => (i === index ? item : it)),
        })),

      removeItem: (index: number) =>
        set((state) => ({
          items: state.items.filter((_, i) => i !== index),
        })),

      clearItems: () => set({ items: [] }),

      resetAll: () =>
        set({
          currentStep: 1,
          clientData: { ...initialClientData },
          items: [],
        }),

      getGrandTotal: () => {
        const state = get();
        return state.items.reduce((sum, item) => sum + item.subtotal, 0);
      },
    }),
    {
      name: 'invoice-storage',
      // Persist everything for multi-step form
    }
  )
);
