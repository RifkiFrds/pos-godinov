"use client"

import { ProductCard } from "./ProductCard"
import type { Database } from "@/types/database.types"
import { Package } from "lucide-react"

type Product = Database["public"]["Tables"]["products"]["Row"]

interface ProductGridProps {
    products: Product[]
    onAdd: (product: Product) => void
}

export function ProductGrid({ products, onAdd }: ProductGridProps) {
    if (products.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-muted mb-4">
                    <Package className="w-8 h-8 text-muted-foreground" />
                </div>
                <p className="text-sm font-medium text-muted-foreground">Tidak ada produk ditemukan</p>
                <p className="text-xs text-muted-foreground mt-1">Coba ubah filter atau kata kunci</p>
            </div>
        )
    }

    return (
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
            {products.map((product) => (
                <ProductCard key={product.id} product={product} onAdd={onAdd} />
            ))}
        </div>
    )
}
