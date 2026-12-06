'use client';

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Cart } from '@/lib/smartQrApi';

interface SmartCartState {
    cart: Cart | null;
    setCart: (cart: Cart) => void;
    patchCart: (patch: Partial<Cart>) => void;
    clear: () => void;
}

/** What the customer is about to buy. Kept for the browser tab only; prices always come from the server. */
export const useSmartCartStore = create<SmartCartState>()(
    persist(
        (set) => ({
            cart: null,
            setCart: (cart) => set({ cart }),
            patchCart: (patch) => set((s) => (s.cart ? { cart: { ...s.cart, ...patch } } : s)),
            clear: () => set({ cart: null }),
        }),
        { name: 'mochingo-smart-cart', storage: createJSONStorage(() => sessionStorage) }
    )
);
