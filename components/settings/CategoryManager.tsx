"use client"

import { useState, useTransition } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
    Tag,
    Plus,
    Pencil,
    Trash2,
    Check,
    X,
    Loader2,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { createCategory, updateCategory, deleteCategory } from "@/app/actions/categories"
import type { Database } from "@/types/database.types"

type Category = Database["public"]["Tables"]["categories"]["Row"]

interface CategoryManagerProps {
    storeId: string
    initialCategories: Category[]
}

export function CategoryManager({ storeId, initialCategories }: CategoryManagerProps) {
    const [categories, setCategories] = useState(initialCategories)
    const [newName, setNewName] = useState("")
    const [editingId, setEditingId] = useState<string | null>(null)
    const [editingName, setEditingName] = useState("")
    const [isPending, startTransition] = useTransition()

    const handleAdd = (e: React.FormEvent) => {
        e.preventDefault()
        if (!newName.trim()) return

        startTransition(async () => {
            const result = await createCategory(storeId, newName.trim())
            if (result.success && result.data) {
                setCategories((prev) => [...prev, result.data!].sort((a, b) => a.name.localeCompare(b.name)))
                setNewName("")
            }
        })
    }

    const handleEdit = (cat: Category) => {
        setEditingId(cat.id)
        setEditingName(cat.name)
    }

    const handleSaveEdit = () => {
        if (!editingId || !editingName.trim()) return

        startTransition(async () => {
            const result = await updateCategory(editingId!, editingName.trim())
            if (result.success) {
                setCategories((prev) =>
                    prev
                        .map((c) => (c.id === editingId ? { ...c, name: editingName.trim() } : c))
                        .sort((a, b) => a.name.localeCompare(b.name))
                )
                setEditingId(null)
                setEditingName("")
            }
        })
    }

    const handleDelete = (id: string) => {
        startTransition(async () => {
            const result = await deleteCategory(id)
            if (result.success) {
                setCategories((prev) => prev.filter((c) => c.id !== id))
            }
        })
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                    <Tag className="w-5 h-5" />
                    Kategori ({categories.length})
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
                {/* Category List */}
                <div className="space-y-1.5">
                    <AnimatePresence>
                        {categories.map((cat) => (
                            <motion.div
                                key={cat.id}
                                layout
                                initial={{ opacity: 0, y: -4 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                                className="flex items-center gap-2 py-1.5"
                            >
                                {editingId === cat.id ? (
                                    <>
                                        <Input
                                            value={editingName}
                                            onChange={(e) => setEditingName(e.target.value)}
                                            className="flex-1 h-8 text-sm"
                                            autoFocus
                                            onKeyDown={(e) => {
                                                if (e.key === "Enter") handleSaveEdit()
                                                if (e.key === "Escape") setEditingId(null)
                                            }}
                                        />
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            className="h-8 w-8 p-0 text-success"
                                            onClick={handleSaveEdit}
                                            disabled={isPending}
                                        >
                                            <Check className="w-3.5 h-3.5" />
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            className="h-8 w-8 p-0"
                                            onClick={() => setEditingId(null)}
                                        >
                                            <X className="w-3.5 h-3.5" />
                                        </Button>
                                    </>
                                ) : (
                                    <>
                                        <div className="flex items-center justify-center w-7 h-7 rounded-md bg-primary/5 shrink-0">
                                            <Tag className="w-3.5 h-3.5 text-primary" />
                                        </div>
                                        <span className="flex-1 text-sm font-medium truncate">
                                            {cat.name}
                                        </span>
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            className="h-7 w-7 p-0"
                                            onClick={() => handleEdit(cat)}
                                            disabled={isPending}
                                        >
                                            <Pencil className="w-3 h-3" />
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            className="h-7 w-7 p-0 text-destructive hover:text-destructive"
                                            onClick={() => handleDelete(cat.id)}
                                            disabled={isPending}
                                        >
                                            <Trash2 className="w-3 h-3" />
                                        </Button>
                                    </>
                                )}
                            </motion.div>
                        ))}
                    </AnimatePresence>

                    {categories.length === 0 && (
                        <p className="text-xs text-muted-foreground text-center py-4">
                            Belum ada kategori. Tambahkan di bawah.
                        </p>
                    )}
                </div>

                {/* Add Category Form */}
                <form onSubmit={handleAdd} className="flex gap-2">
                    <Input
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        placeholder="Nama kategori baru"
                        className="flex-1"
                    />
                    <Button type="submit" size="sm" disabled={isPending || !newName.trim()}>
                        {isPending ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                            <Plus className="w-4 h-4" />
                        )}
                    </Button>
                </form>
            </CardContent>
        </Card>
    )
}
