"use client"

import { useState, useTransition } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
    Plus,
    Wallet,
    Trash2,
    Loader2,
    X,
    Calendar,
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
import { formatCurrency } from "@/lib/utils"
import { createExpense, deleteExpense } from "@/app/actions/expenses"
import type { Database } from "@/types/database.types"

type Expense = Database["public"]["Tables"]["expenses"]["Row"]

const EXPENSE_CATEGORIES = [
    "Operasional",
    "Gaji",
    "Sewa",
    "Bahan Baku",
    "Utilitas",
    "Marketing",
    "Lainnya",
] as const

interface ExpensesClientProps {
    initialExpenses: Expense[]
    storeId: string
}

export function ExpensesClient({ initialExpenses, storeId }: ExpensesClientProps) {
    const [expenses, setExpenses] = useState(initialExpenses)
    const [dialogOpen, setDialogOpen] = useState(false)
    const [isPending, startTransition] = useTransition()

    // Form
    const [formTitle, setFormTitle] = useState("")
    const [formAmount, setFormAmount] = useState("")
    const [formCategory, setFormCategory] = useState<string>(EXPENSE_CATEGORIES[0])

    const totalExpense = expenses.reduce((sum, e) => sum + Number(e.amount), 0)

    const handleSubmit = () => {
        startTransition(async () => {
            const result = await createExpense({
                store_id: storeId,
                title: formTitle,
                amount: Number(formAmount),
                category: formCategory,
            })
            if (result.success) {
                const temp: Expense = {
                    id: crypto.randomUUID(),
                    store_id: storeId,
                    title: formTitle,
                    amount: Number(formAmount),
                    category: formCategory,
                    created_at: new Date().toISOString(),
                }
                setExpenses((prev) => [temp, ...prev])
                setDialogOpen(false)
                setFormTitle("")
                setFormAmount("")
                setFormCategory(EXPENSE_CATEGORIES[0])
            }
        })
    }

    const handleDelete = (id: string) => {
        startTransition(async () => {
            const result = await deleteExpense(id)
            if (result.success) {
                setExpenses((prev) => prev.filter((e) => e.id !== id))
            }
        })
    }

    return (
        <div className="p-4 lg:p-6 space-y-4">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-xl font-bold text-foreground">Pengeluaran</h1>
                    <p className="text-sm text-muted-foreground">
                        Total: <span className="font-semibold text-foreground">{formatCurrency(totalExpense)}</span>
                    </p>
                </div>
                <Button onClick={() => setDialogOpen(true)}>
                    <Plus className="w-4 h-4 mr-1.5" />
                    Tambah
                </Button>
            </div>

            {/* Expense List */}
            <div className="space-y-2">
                <AnimatePresence>
                    {expenses.map((expense) => (
                        <motion.div
                            key={expense.id}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -8 }}
                        >
                            <Card className="p-4">
                                <div className="flex items-center gap-3">
                                    <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-destructive/5 shrink-0">
                                        <Wallet className="w-5 h-5 text-destructive" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-semibold text-foreground truncate">{expense.title}</p>
                                        <div className="flex items-center gap-2 mt-0.5">
                                            <Badge variant="secondary" className="text-[10px]">{expense.category}</Badge>
                                            <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                                                <Calendar className="w-3 h-3" />
                                                {new Date(expense.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                                            </span>
                                        </div>
                                    </div>
                                    <p className="text-sm font-bold text-destructive shrink-0">
                                        -{formatCurrency(expense.amount)}
                                    </p>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="w-8 h-8 text-destructive hover:text-destructive shrink-0"
                                        onClick={() => handleDelete(expense.id)}
                                        disabled={isPending}
                                    >
                                        <Trash2 className="w-3.5 h-3.5" />
                                    </Button>
                                </div>
                            </Card>
                        </motion.div>
                    ))}
                </AnimatePresence>

                {expenses.length === 0 && (
                    <div className="text-center py-12">
                        <Wallet className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                        <p className="text-sm text-muted-foreground">Belum ada pengeluaran</p>
                    </div>
                )}
            </div>

            {/* Dialog */}
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Tambah Pengeluaran</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-3 py-2">
                        <div>
                            <label className="text-xs font-medium text-muted-foreground mb-1 block">Judul</label>
                            <Input value={formTitle} onChange={(e) => setFormTitle(e.target.value)} placeholder="Contoh: Beli plastik" />
                        </div>
                        <div>
                            <label className="text-xs font-medium text-muted-foreground mb-1 block">Jumlah (Rp)</label>
                            <Input type="number" value={formAmount} onChange={(e) => setFormAmount(e.target.value)} placeholder="0" />
                        </div>
                        <div>
                            <label className="text-xs font-medium text-muted-foreground mb-1 block">Kategori</label>
                            <select
                                value={formCategory}
                                onChange={(e) => setFormCategory(e.target.value)}
                                className="flex h-10 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm"
                            >
                                {EXPENSE_CATEGORIES.map((cat) => (
                                    <option key={cat} value={cat}>{cat}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setDialogOpen(false)}>
                            <X className="w-4 h-4 mr-1" /> Batal
                        </Button>
                        <Button onClick={handleSubmit} disabled={isPending || !formTitle || !formAmount}>
                            {isPending ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : null}
                            Tambah
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
