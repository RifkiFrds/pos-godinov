"use client"

import { motion } from "framer-motion"
import { Package, AlertTriangle } from "lucide-react"
import { formatCurrency } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import type { Database } from "@/types/database.types"

type Product = Database["public"]["Tables"]["products"]["Row"]

interface ProductCardProps {
    product: Product
    onAdd: (product: Product) => void
}

export function ProductCard({ product, onAdd }: ProductCardProps) {
    const isOutOfStock = product.stock <= 0
    const isLowStock = product.stock > 0 && product.stock <= 5

    return (
        <motion.button
            whileTap={{ scale: 0.95 }}
            transition={{ type: "spring", stiffness: 400, damping: 17 }}
            onClick={() => !isOutOfStock && onAdd(product)}
            disabled={isOutOfStock}
            className="flex flex-col items-start gap-0 rounded-xl bg-card border border-border shadow-sm hover:shadow-md hover:border-primary/20 transition-all duration-200 text-left disabled:opacity-50 disabled:cursor-not-allowed w-full overflow-hidden"
        >
            {/* Product Image */}
            {product.image_url ? (
                <div className="w-full aspect-square overflow-hidden">
                    <img
                        src={product.image_url}
                        alt={product.name}
                        className="w-full h-full object-cover"
                    />
                </div>
            ) : (
                <div className="w-full aspect-square bg-muted/50 flex items-center justify-center">
                    <Package className="w-10 h-10 text-muted-foreground/30" />
                </div>
            )}

            {/* Content */}
            <div className="flex flex-col gap-1.5 p-3 w-full flex-1">
                {/* Name */}
                <p className="text-sm font-semibold text-foreground leading-tight line-clamp-2">
                    {product.name}
                </p>

                {/* Price */}
                <p className="text-base font-bold text-primary">
                    {formatCurrency(product.price)}
                </p>

                {/* Stock */}
                <div className="mt-auto">
                    {isOutOfStock ? (
                        <Badge variant="destructive" className="text-[10px] gap-1">
                            <AlertTriangle className="w-3 h-3" />
                            Habis
                        </Badge>
                    ) : isLowStock ? (
                        <Badge variant="secondary" className="text-[10px] text-amber-600">
                            Sisa {product.stock}
                        </Badge>
                    ) : (
                        <Badge variant="secondary" className="text-[10px]">
                            Stok {product.stock}
                        </Badge>
                    )}
                </div>
            </div>
        </motion.button>
    )
}
