"use client"

import { Minus, Plus, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { formatCurrency } from "@/lib/utils"
import type { CartItem as CartItemType } from "@/store/useCartStore"

interface CartItemProps {
    item: CartItemType
    onUpdateQuantity: (productId: string, quantity: number) => void
    onRemove: (productId: string) => void
}

export function CartItem({ item, onUpdateQuantity, onRemove }: CartItemProps) {
    const { product, quantity } = item

    return (
        <div className="flex items-center gap-3 py-3 border-b border-border last:border-0">
            {/* Info */}
            <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">
                    {product.name}
                </p>
                <p className="text-xs text-muted-foreground">
                    {formatCurrency(product.price)} × {quantity}
                </p>
            </div>

            {/* Subtotal */}
            <p className="text-sm font-semibold text-foreground whitespace-nowrap">
                {formatCurrency(product.price * quantity)}
            </p>

            {/* Controls */}
            <div className="flex items-center gap-1">
                <Button
                    variant="outline"
                    size="icon"
                    className="w-7 h-7"
                    onClick={() => onUpdateQuantity(product.id, quantity - 1)}
                >
                    <Minus className="w-3 h-3" />
                </Button>
                <span className="w-7 text-center text-sm font-medium">{quantity}</span>
                <Button
                    variant="outline"
                    size="icon"
                    className="w-7 h-7"
                    onClick={() => onUpdateQuantity(product.id, quantity + 1)}
                    disabled={quantity >= product.stock}
                >
                    <Plus className="w-3 h-3" />
                </Button>
                <Button
                    variant="ghost"
                    size="icon"
                    className="w-7 h-7 text-destructive hover:text-destructive"
                    onClick={() => onRemove(product.id)}
                >
                    <Trash2 className="w-3.5 h-3.5" />
                </Button>
            </div>
        </div>
    )
}
