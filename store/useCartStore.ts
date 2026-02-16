"use client"

import { create } from "zustand"
import type { Database } from "@/types/database.types"

type Product = Database["public"]["Tables"]["products"]["Row"]

export interface CartItem {
    product: Product
    quantity: number
}

interface CartState {
    items: CartItem[]
    addItem: (product: Product) => void
    removeItem: (productId: string) => void
    updateQuantity: (productId: string, quantity: number) => void
    clearCart: () => void
    getTotal: () => number
    getItemCount: () => number
}

export const useCartStore = create<CartState>((set, get) => ({
    items: [],

    addItem: (product) =>
        set((state) => {
            const existing = state.items.find((i) => i.product.id === product.id)
            if (existing) {
                // Don't exceed stock
                if (existing.quantity >= product.stock) return state
                return {
                    items: state.items.map((i) =>
                        i.product.id === product.id
                            ? { ...i, quantity: i.quantity + 1 }
                            : i
                    ),
                }
            }
            if (product.stock <= 0) return state
            return { items: [...state.items, { product, quantity: 1 }] }
        }),

    removeItem: (productId) =>
        set((state) => ({
            items: state.items.filter((i) => i.product.id !== productId),
        })),

    updateQuantity: (productId, quantity) =>
        set((state) => {
            if (quantity <= 0) {
                return { items: state.items.filter((i) => i.product.id !== productId) }
            }
            return {
                items: state.items.map((i) =>
                    i.product.id === productId
                        ? { ...i, quantity: Math.min(quantity, i.product.stock) }
                        : i
                ),
            }
        }),

    clearCart: () => set({ items: [] }),

    getTotal: () => {
        const { items } = get()
        return items.reduce((sum, i) => sum + i.product.price * i.quantity, 0)
    },

    getItemCount: () => {
        const { items } = get()
        return items.reduce((sum, i) => sum + i.quantity, 0)
    },
}))
