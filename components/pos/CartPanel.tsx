"use client"

import { ShoppingCart, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { CartItem } from "./CartItem"
import { useCartStore } from "@/store/useCartStore"
import { formatCurrency } from "@/lib/utils"

interface CartPanelProps {
    onCheckout: () => void
}

export function CartPanel({ onCheckout }: CartPanelProps) {
    const { items, removeItem, updateQuantity, clearCart, getTotal, getItemCount } =
        useCartStore()

    const total = getTotal()
    const itemCount = getItemCount()

    if (items.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center h-full py-16 text-center">
                <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-muted mb-4">
                    <ShoppingCart className="w-8 h-8 text-muted-foreground" />
                </div>
                <p className="text-sm font-medium text-muted-foreground">Keranjang kosong</p>
                <p className="text-xs text-muted-foreground mt-1">Tap produk untuk menambahkan</p>
            </div>
        )
    }

    return (
        <div className="flex flex-col h-full">
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3">
                <h2 className="text-base font-semibold text-foreground">
                    Keranjang ({itemCount})
                </h2>
                <Button
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:text-destructive text-xs"
                    onClick={clearCart}
                >
                    <Trash2 className="w-3.5 h-3.5 mr-1" />
                    Hapus
                </Button>
            </div>

            <Separator />

            {/* Items */}
            <ScrollArea className="flex-1 px-4">
                <div className="py-2">
                    {items.map((item) => (
                        <CartItem
                            key={item.product.id}
                            item={item}
                            onUpdateQuantity={updateQuantity}
                            onRemove={removeItem}
                        />
                    ))}
                </div>
            </ScrollArea>

            <Separator />

            {/* Total + CTA */}
            <div className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Total</span>
                    <span className="text-xl font-bold text-foreground">
                        {formatCurrency(total)}
                    </span>
                </div>
                <Button
                    size="xl"
                    className="w-full"
                    onClick={onCheckout}
                >
                    Bayar
                </Button>
            </div>
        </div>
    )
}
