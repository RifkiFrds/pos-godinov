"use client"

import { useState, useMemo } from "react"
import { SearchBar } from "./SearchBar"
import { CategoryFilter } from "./CategoryFilter"
import { ProductGrid } from "./ProductGrid"
import { CartPanel } from "./CartPanel"
import { StickyCartBar } from "./StickyCartBar"
import { CheckoutModal } from "./CheckoutModal"
import { useCartStore } from "@/store/useCartStore"
import type { Database } from "@/types/database.types"

type Product = Database["public"]["Tables"]["products"]["Row"]
type Category = Database["public"]["Tables"]["categories"]["Row"]

interface StoreInfo {
    storeName: string
    storeAddress: string
    storePhone: string
}

interface POSLayoutProps {
    products: Product[]
    categories: Category[]
    storeId: string
    userId: string
    userEmail: string
    storeInfo: StoreInfo
}

export function POSLayout({ products, categories, storeId, userId, userEmail, storeInfo }: POSLayoutProps) {
    const [search, setSearch] = useState("")
    const [activeCategoryId, setActiveCategoryId] = useState<string | null>(null)
    const [checkoutOpen, setCheckoutOpen] = useState(false)
    const addItem = useCartStore((s) => s.addItem)

    // Filter products
    const filtered = useMemo(() => {
        let result = products

        if (activeCategoryId) {
            result = result.filter((p) => p.category_id === activeCategoryId)
        }

        if (search.trim()) {
            const q = search.toLowerCase()
            result = result.filter(
                (p) =>
                    p.name.toLowerCase().includes(q) ||
                    p.sku.toLowerCase().includes(q)
            )
        }

        return result
    }, [products, activeCategoryId, search])

    return (
        <>
            <div className="flex h-[calc(100dvh-64px)] lg:h-dvh">
                {/* LEFT: Products */}
                <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
                    {/* Header */}
                    <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b border-border px-4 py-3 space-y-3">
                        <div className="flex items-center justify-between">
                            <h1 className="text-lg font-bold text-foreground lg:hidden">POS</h1>
                        </div>
                        <SearchBar value={search} onChange={setSearch} />
                        <CategoryFilter
                            categories={categories}
                            activeId={activeCategoryId}
                            onSelect={setActiveCategoryId}
                        />
                    </div>

                    {/* Product Grid */}
                    <div className="flex-1 overflow-y-auto p-4">
                        <ProductGrid products={filtered} onAdd={addItem} />
                    </div>
                </div>

                {/* RIGHT: Cart (desktop only) */}
                <div className="hidden lg:flex lg:flex-col lg:w-96 border-l border-border bg-card">
                    <CartPanel onCheckout={() => setCheckoutOpen(true)} />
                </div>
            </div>

            {/* Mobile sticky cart bar */}
            <StickyCartBar onCheckout={() => setCheckoutOpen(true)} />

            {/* Checkout Modal */}
            <CheckoutModal
                open={checkoutOpen}
                onOpenChange={setCheckoutOpen}
                storeInfo={storeInfo}
                cashierEmail={userEmail}
            />
        </>
    )
}
