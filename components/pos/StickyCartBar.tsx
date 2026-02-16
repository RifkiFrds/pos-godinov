"use client"

import { motion, AnimatePresence } from "framer-motion"
import { ShoppingCart } from "lucide-react"
import { useCartStore } from "@/store/useCartStore"
import { formatCurrency } from "@/lib/utils"

interface StickyCartBarProps {
    onCheckout: () => void
}

export function StickyCartBar({ onCheckout }: StickyCartBarProps) {
    const { items, getTotal, getItemCount } = useCartStore()

    const total = getTotal()
    const itemCount = getItemCount()

    return (
        <AnimatePresence>
            {items.length > 0 && (
                <motion.div
                    initial={{ y: 100, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: 100, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    className="fixed bottom-16 inset-x-0 z-30 lg:hidden px-4 pb-2"
                >
                    <button
                        onClick={onCheckout}
                        className="flex items-center justify-between w-full p-4 rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/25 active:scale-[0.98] transition-transform"
                    >
                        <div className="flex items-center gap-3">
                            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-white/20">
                                <ShoppingCart className="w-5 h-5" />
                            </div>
                            <div className="text-left">
                                <p className="text-sm font-semibold">{itemCount} item</p>
                                <p className="text-xs opacity-80">Tap untuk checkout</p>
                            </div>
                        </div>
                        <p className="text-lg font-bold">{formatCurrency(total)}</p>
                    </button>
                </motion.div>
            )}
        </AnimatePresence>
    )
}
