"use client"

import { useState, useTransition, useRef } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
    Plus,
    Search,
    Package,
    Pencil,
    Trash2,
    Loader2,
    X,
    Upload,
    ImageIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog"
import { Separator } from "@/components/ui/separator"
import { formatCurrency } from "@/lib/utils"
import { createProduct, updateProduct, deleteProduct } from "@/app/actions/products"
import { uploadProductImage } from "@/app/actions/upload"
import type { Database } from "@/types/database.types"

type Product = Database["public"]["Tables"]["products"]["Row"]
type Category = Database["public"]["Tables"]["categories"]["Row"]

interface ProductsClientProps {
    initialProducts: Product[]
    categories: Category[]
    storeId: string
}

export function ProductsClient({ initialProducts, categories, storeId }: ProductsClientProps) {
    const [products, setProducts] = useState(initialProducts)
    const [search, setSearch] = useState("")
    const [dialogOpen, setDialogOpen] = useState(false)
    const [editingProduct, setEditingProduct] = useState<Product | null>(null)
    const [isPending, startTransition] = useTransition()

    // Form state
    const [formName, setFormName] = useState("")
    const [formSku, setFormSku] = useState("")
    const [formPrice, setFormPrice] = useState("")
    const [formCostPrice, setFormCostPrice] = useState("")
    const [formStock, setFormStock] = useState("")
    const [formCategoryId, setFormCategoryId] = useState("")
    const [formImageUrl, setFormImageUrl] = useState("")
    const [imagePreview, setImagePreview] = useState<string | null>(null)
    const [isUploading, setIsUploading] = useState(false)
    const fileInputRef = useRef<HTMLInputElement>(null)

    const filtered = products.filter((p) =>
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.sku.toLowerCase().includes(search.toLowerCase())
    )

    const openCreate = () => {
        setEditingProduct(null)
        setFormName("")
        setFormSku("")
        setFormPrice("")
        setFormCostPrice("")
        setFormStock("")
        setFormCategoryId("")
        setFormImageUrl("")
        setImagePreview(null)
        setDialogOpen(true)
    }

    const openEdit = (product: Product) => {
        setEditingProduct(product)
        setFormName(product.name)
        setFormSku(product.sku)
        setFormPrice(String(product.price))
        setFormCostPrice(String(product.cost_price))
        setFormStock(String(product.stock))
        setFormCategoryId(product.category_id ?? "")
        setFormImageUrl(product.image_url ?? "")
        setImagePreview(product.image_url ?? null)
        setDialogOpen(true)
    }

    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return

        // Preview
        const reader = new FileReader()
        reader.onload = (ev) => setImagePreview(ev.target?.result as string)
        reader.readAsDataURL(file)

        // Upload
        setIsUploading(true)
        const formData = new FormData()
        formData.append("file", file)

        const result = await uploadProductImage(formData)
        if (result.success && result.url) {
            setFormImageUrl(result.url)
        } else {
            setImagePreview(formImageUrl || null)
        }
        setIsUploading(false)
    }

    const handleSubmit = () => {
        startTransition(async () => {
            if (editingProduct) {
                const result = await updateProduct(editingProduct.id, {
                    name: formName,
                    sku: formSku,
                    price: Number(formPrice),
                    cost_price: Number(formCostPrice),
                    stock: Number(formStock),
                    category_id: formCategoryId || null,
                    image_url: formImageUrl || null,
                })
                if (result.success) {
                    setProducts((prev) =>
                        prev.map((p) =>
                            p.id === editingProduct.id
                                ? {
                                    ...p,
                                    name: formName,
                                    sku: formSku,
                                    price: Number(formPrice),
                                    cost_price: Number(formCostPrice),
                                    stock: Number(formStock),
                                    category_id: formCategoryId || null,
                                    image_url: formImageUrl || null,
                                }
                                : p
                        )
                    )
                    setDialogOpen(false)
                }
            } else {
                const result = await createProduct({
                    store_id: storeId,
                    name: formName,
                    sku: formSku,
                    price: Number(formPrice),
                    cost_price: Number(formCostPrice),
                    stock: Number(formStock),
                    category_id: formCategoryId || null,
                    image_url: formImageUrl || null,
                })
                if (result.success && result.data) {
                    setProducts((prev) => [result.data!, ...prev])
                    setDialogOpen(false)
                } else if (result.success) {
                    // Fallback if data not returned
                    const tempProduct: Product = {
                        id: crypto.randomUUID(),
                        store_id: storeId,
                        name: formName,
                        sku: formSku,
                        price: Number(formPrice),
                        cost_price: Number(formCostPrice),
                        stock: Number(formStock),
                        category_id: formCategoryId || null,
                        image_url: formImageUrl || null,
                        created_at: new Date().toISOString(),
                    }
                    setProducts((prev) => [tempProduct, ...prev])
                    setDialogOpen(false)
                }
            }
        })
    }

    const handleDelete = (id: string) => {
        startTransition(async () => {
            const result = await deleteProduct(id)
            if (result.success) {
                setProducts((prev) => prev.filter((p) => p.id !== id))
            }
        })
    }

    return (
        <div className="p-4 lg:p-6 space-y-4">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-xl font-bold text-foreground">Produk</h1>
                    <p className="text-sm text-muted-foreground">{products.length} produk terdaftar</p>
                </div>
                <Button onClick={openCreate}>
                    <Plus className="w-4 h-4 mr-1.5" />
                    Tambah
                </Button>
            </div>

            {/* Search */}
            <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                    placeholder="Cari produk atau SKU..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-9"
                />
            </div>

            {/* Product List */}
            <div className="space-y-2">
                <AnimatePresence>
                    {filtered.map((product) => (
                        <motion.div
                            key={product.id}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -8 }}
                        >
                            <Card className="p-4">
                                <div className="flex items-center gap-3">
                                    {/* Product Image/Icon */}
                                    {product.image_url ? (
                                        <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0">
                                            <img
                                                src={product.image_url}
                                                alt={product.name}
                                                className="w-full h-full object-cover"
                                            />
                                        </div>
                                    ) : (
                                        <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary/5 shrink-0">
                                            <Package className="w-5 h-5 text-primary" />
                                        </div>
                                    )}
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-semibold text-foreground truncate">{product.name}</p>
                                        <p className="text-xs text-muted-foreground">SKU: {product.sku}</p>
                                    </div>
                                    <div className="text-right shrink-0">
                                        <p className="text-sm font-bold text-foreground">{formatCurrency(product.price)}</p>
                                        <Badge
                                            variant={product.stock <= 0 ? "destructive" : product.stock <= 5 ? "secondary" : "success"}
                                            className="text-[10px]"
                                        >
                                            Stok: {product.stock}
                                        </Badge>
                                    </div>
                                    <div className="flex gap-1 shrink-0">
                                        <Button variant="ghost" size="icon" className="w-8 h-8" onClick={() => openEdit(product)}>
                                            <Pencil className="w-3.5 h-3.5" />
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="w-8 h-8 text-destructive hover:text-destructive"
                                            onClick={() => handleDelete(product.id)}
                                            disabled={isPending}
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </Button>
                                    </div>
                                </div>
                            </Card>
                        </motion.div>
                    ))}
                </AnimatePresence>

                {filtered.length === 0 && (
                    <div className="text-center py-12">
                        <Package className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                        <p className="text-sm text-muted-foreground">Tidak ada produk ditemukan</p>
                    </div>
                )}
            </div>

            {/* Dialog */}
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>
                            {editingProduct ? "Edit Produk" : "Tambah Produk Baru"}
                        </DialogTitle>
                    </DialogHeader>
                    <div className="space-y-3 py-2">
                        {/* Image Upload */}
                        <div>
                            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
                                Gambar Produk
                            </label>
                            <div
                                onClick={() => fileInputRef.current?.click()}
                                className="relative cursor-pointer group w-full aspect-[3/2] rounded-lg border-2 border-dashed border-border hover:border-primary/40 transition-colors overflow-hidden bg-muted/30 flex items-center justify-center"
                            >
                                {imagePreview ? (
                                    <>
                                        <img
                                            src={imagePreview}
                                            alt="Preview"
                                            className="w-full h-full object-cover"
                                        />
                                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                            <Upload className="w-6 h-6 text-white" />
                                        </div>
                                    </>
                                ) : (
                                    <div className="flex flex-col items-center gap-1.5 text-muted-foreground">
                                        {isUploading ? (
                                            <Loader2 className="w-6 h-6 animate-spin" />
                                        ) : (
                                            <>
                                                <ImageIcon className="w-8 h-8" />
                                                <span className="text-xs">Klik untuk upload</span>
                                            </>
                                        )}
                                    </div>
                                )}
                            </div>
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                className="hidden"
                                onChange={handleImageUpload}
                            />
                            {formImageUrl && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setFormImageUrl("")
                                        setImagePreview(null)
                                    }}
                                    className="text-xs text-destructive mt-1 hover:underline"
                                >
                                    Hapus gambar
                                </button>
                            )}
                        </div>

                        <div>
                            <label className="text-xs font-medium text-muted-foreground mb-1 block">Nama Produk</label>
                            <Input value={formName} onChange={(e) => setFormName(e.target.value)} placeholder="Nama produk" />
                        </div>
                        <div>
                            <label className="text-xs font-medium text-muted-foreground mb-1 block">SKU</label>
                            <Input value={formSku} onChange={(e) => setFormSku(e.target.value)} placeholder="SKU-001" />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="text-xs font-medium text-muted-foreground mb-1 block">Harga Jual</label>
                                <Input type="number" value={formPrice} onChange={(e) => setFormPrice(e.target.value)} placeholder="0" />
                            </div>
                            <div>
                                <label className="text-xs font-medium text-muted-foreground mb-1 block">Harga Modal</label>
                                <Input type="number" value={formCostPrice} onChange={(e) => setFormCostPrice(e.target.value)} placeholder="0" />
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="text-xs font-medium text-muted-foreground mb-1 block">Stok</label>
                                <Input type="number" value={formStock} onChange={(e) => setFormStock(e.target.value)} placeholder="0" />
                            </div>
                            <div>
                                <label className="text-xs font-medium text-muted-foreground mb-1 block">Kategori</label>
                                <select
                                    value={formCategoryId}
                                    onChange={(e) => setFormCategoryId(e.target.value)}
                                    className="flex h-10 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm"
                                >
                                    <option value="">Tanpa Kategori</option>
                                    {categories.map((cat) => (
                                        <option key={cat.id} value={cat.id}>{cat.name}</option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setDialogOpen(false)}>
                            <X className="w-4 h-4 mr-1" /> Batal
                        </Button>
                        <Button onClick={handleSubmit} disabled={isPending || !formName || !formSku || isUploading}>
                            {isPending ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : null}
                            {editingProduct ? "Simpan" : "Tambah"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
