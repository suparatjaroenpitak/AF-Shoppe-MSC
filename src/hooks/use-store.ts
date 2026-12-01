"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Locale, ProductCardDTO } from "@/types/product";
import type { PcSlot } from "@/features/pc-builder/compatibility";

export interface ToastItem {
  id: string;
  message: string;
  type: "success" | "info" | "error";
}

interface MscStoreState {
  locale: Locale;
  theme: "dark" | "light";
  compareIds: string[];
  wishlistIds: string[];
  shoppingListIds: string[];
  recentSearches: string[];
  pcBuildParts: Partial<Record<PcSlot, ProductCardDTO>>;
  pcBuildBudget: number;
  toasts: ToastItem[];

  setLocale: (locale: Locale) => void;
  toggleTheme: () => void;
  toggleCompare: (productId: string) => void;
  clearCompare: () => void;
  toggleWishlist: (productId: string) => void;
  toggleShoppingList: (productId: string) => void;
  addRecentSearch: (term: string) => void;
  setPcPart: (slot: PcSlot, product: ProductCardDTO | null) => void;
  setPcBuildBudget: (budget: number) => void;
  clearPcBuild: () => void;
  pushToast: (message: string, type?: ToastItem["type"]) => void;
  dismissToast: (id: string) => void;
}

export const useMscStore = create<MscStoreState>()(
  persist(
    (set, get) => ({
      locale: "th",
      theme: "dark",
      compareIds: [],
      wishlistIds: [],
      shoppingListIds: [],
      recentSearches: [],
      pcBuildParts: {},
      pcBuildBudget: 30000,
      toasts: [],

      setLocale: (locale) => set({ locale }),

      toggleTheme: () => {
        const next = get().theme === "dark" ? "light" : "dark";
        set({ theme: next });
        if (typeof document !== "undefined") {
          document.documentElement.classList.toggle("dark", next === "dark");
        }
      },

      toggleCompare: (productId) => {
        const current = get().compareIds;
        if (current.includes(productId)) {
          set({ compareIds: current.filter((id) => id !== productId) });
          get().pushToast("นำสินค้าออกจากรายการเปรียบเทียบแล้ว", "info");
          return;
        }
        if (current.length >= 4) {
          get().pushToast("เปรียบเทียบสินค้าได้สูงสุด 4 รายการพร้อมกัน", "error");
          return;
        }
        set({ compareIds: [...current, productId] });
        get().pushToast("เพิ่มสินค้าลงในรายการเปรียบเทียบแล้ว", "success");
      },

      clearCompare: () => set({ compareIds: [] }),

      toggleWishlist: (productId) => {
        const current = get().wishlistIds;
        if (current.includes(productId)) {
          set({ wishlistIds: current.filter((id) => id !== productId) });
          get().pushToast("นำออกจากรายการโปรดแล้ว", "info");
        } else {
          set({ wishlistIds: [...current, productId] });
          get().pushToast("เพิ่มลงในรายการโปรดแล้ว", "success");
        }
      },

      toggleShoppingList: (productId) => {
        const current = get().shoppingListIds;
        if (current.includes(productId)) {
          set({ shoppingListIds: current.filter((id) => id !== productId) });
          get().pushToast("นำออกจากรายการที่ต้องการซื้อแล้ว", "info");
        } else {
          set({ shoppingListIds: [...current, productId] });
          get().pushToast("เพิ่มลงในรายการที่ต้องการซื้อแล้ว", "success");
        }
      },

      addRecentSearch: (term) => {
        const cleaned = term.trim();
        if (!cleaned) return;
        const current = get().recentSearches.filter((t) => t.toLowerCase() !== cleaned.toLowerCase());
        set({ recentSearches: [cleaned, ...current].slice(0, 8) });
      },

      setPcPart: (slot, product) => {
        const next = { ...get().pcBuildParts };
        if (product) {
          next[slot] = product;
        } else {
          delete next[slot];
        }
        set({ pcBuildParts: next });
      },

      setPcBuildBudget: (budget) => set({ pcBuildBudget: budget }),

      clearPcBuild: () => set({ pcBuildParts: {} }),

      pushToast: (message, type = "info") => {
        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        set({ toasts: [...get().toasts, { id, message, type }] });
        setTimeout(() => {
          set({ toasts: get().toasts.filter((t) => t.id !== id) });
        }, 3500);
      },

      dismissToast: (id) => {
        set({ toasts: get().toasts.filter((t) => t.id !== id) });
      },
    }),
    {
      name: "msc-computer-store-v1",
      partialize: (state) => ({
        locale: state.locale,
        theme: state.theme,
        compareIds: state.compareIds,
        wishlistIds: state.wishlistIds,
        shoppingListIds: state.shoppingListIds,
        recentSearches: state.recentSearches,
        pcBuildParts: state.pcBuildParts,
        pcBuildBudget: state.pcBuildBudget,
      }),
    }
  )
);
