"use client"

import { useState, useCallback, useTransition, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import { CheckCircle, Loader2, X, AlertCircle, Banknote, QrCode, Printer } from "lucide-react"
import {
    Dialog,
    DialogContent,
    DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { NumericKeypad } from "./NumericKeypad"
import { ReceiptModal, type ReceiptData } from "./ReceiptModal"
import { useCartStore } from "@/store/useCartStore"
import { processTransaction } from "@/app/actions/pos"
import { createQRISPayment, checkQRISStatus } from "@/app/actions/qris"
import { formatCurrency } from "@/lib/utils"

interface StoreInfo {
    storeName: string
    storeAddress: string
    storePhone: string
}

interface CheckoutModalProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    storeInfo: StoreInfo
    cashierEmail: string
}

type PaymentMethod = "cash" | "qris"
type CheckoutState = "input" | "processing" | "qris_waiting" | "success" | "error"

export function CheckoutModal({ open, onOpenChange, storeInfo, cashierEmail }: CheckoutModalProps) {
    const router = useRouter()
    const { items, getTotal, clearCart } = useCartStore()
    const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash")
    const [paidStr, setPaidStr] = useState("")
    const [state, setState] = useState<CheckoutState>("input")
    const [changeAmount, setChangeAmount] = useState(0)
    const [error, setError] = useState("")
    const [qrUrl, setQrUrl] = useState("")
    const [qrOrderId, setQrOrderId] = useState("")
    const [isPending, startTransition] = useTransition()
    const [receiptOpen, setReceiptOpen] = useState(false)
    const [receiptData, setReceiptData] = useState<ReceiptData | null>(null)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)

    const total = getTotal()
    const paidAmount = Number(paidStr) || 0
    const change = paidAmount - total

    // Cleanup QRIS polling on unmount
    useEffect(() => {
        return () => {
            if (pollRef.current) clearInterval(pollRef.current)
        }
    }, [])

    const handleInput = useCallback((value: string) => {
        setPaidStr((prev) => {
            const next = prev + value
            if (next.length > 12) return prev
            return next
        })
    }, [])

    const handleDelete = useCallback(() => {
        setPaidStr((prev) => prev.slice(0, -1))
    }, [])

    const handleClear = useCallback(() => {
        setPaidStr("")
    }, [])

    const handleQuickAmount = useCallback((amount: number) => {
        setPaidStr(String(amount))
    }, [])

    // Build receipt data from cart items at time of payment
    const buildReceiptData = (transactionId: string, total: number, paidAmount: number, changeAmount: number, method: string): ReceiptData => ({
        storeName: storeInfo.storeName,
        storeAddress: storeInfo.storeAddress,
        storePhone: storeInfo.storePhone,
        cashierEmail,
        transactionId,
        date: new Date().toISOString(),
        items: items.map((i) => ({
            name: i.product.name,
            quantity: i.quantity,
            price: i.product.price,
            subtotal: i.product.price * i.quantity,
        })),
        total,
        paidAmount,
        changeAmount,
        paymentMethod: method,
    })

    // Cash payment
    const handleCashSubmit = () => {
        if (paidAmount < total || items.length === 0 || isSubmitting) return

        setIsSubmitting(true)
        setState("processing")

        startTransition(async () => {
            const result = await processTransaction({
                paid_amount: paidAmount,
                items: items.map((i) => ({
                    product_id: i.product.id,
                    quantity: i.quantity,
                })),
            })

            if (result.success) {
                const receipt = buildReceiptData(
                    result.transaction_id ?? "",
                    result.total ?? total,
                    paidAmount,
                    result.change_amount ?? 0,
                    "Tunai"
                )
                setReceiptData(receipt)
                setChangeAmount(result.change_amount ?? 0)
                setState("success")
                clearCart()
                router.refresh()
            } else {
                setError(result.error ?? "Terjadi kesalahan")
                setState("error")
            }
            setIsSubmitting(false)
        })
    }

    // QRIS payment
    const handleQRISSubmit = () => {
        if (items.length === 0 || isSubmitting) return

        setIsSubmitting(true)
        setState("processing")

        startTransition(async () => {
            const result = await createQRISPayment({
                storeId: "", // Will be resolved from session server-side
                userId: "",
                items: items.map((i) => ({
                    product_id: i.product.id,
                    quantity: i.quantity,
                })),
                total,
            })

            if (result.success && result.qrUrl) {
                setQrUrl(result.qrUrl)
                setQrOrderId(result.orderId ?? "")
                setState("qris_waiting")

                // Start polling for payment status
                pollRef.current = setInterval(async () => {
                    const status = await checkQRISStatus(result.orderId ?? "")
                    if (status.status === "settlement") {
                        if (pollRef.current) clearInterval(pollRef.current)
                        const receipt = buildReceiptData(
                            result.orderId ?? "",
                            total,
                            total,
                            0,
                            "QRIS"
                        )
                        setReceiptData(receipt)
                        setChangeAmount(0)
                        setState("success")
                        clearCart()
                        router.refresh()
                    } else if (status.status === "expire" || status.status === "cancel" || status.status === "deny") {
                        if (pollRef.current) clearInterval(pollRef.current)
                        setError("Pembayaran QRIS gagal atau expired.")
                        setState("error")
                    }
                }, 3000)
            } else {
                setError(result.error ?? "Gagal membuat QRIS")
                setState("error")
            }
            setIsSubmitting(false)
        })
    }

    const handleSubmit = () => {
        if (paymentMethod === "cash") {
            handleCashSubmit()
        } else {
            handleQRISSubmit()
        }
    }

    const handleClose = () => {
        if (state === "processing") return
        if (pollRef.current) clearInterval(pollRef.current)
        onOpenChange(false)
        setTimeout(() => {
            setPaidStr("")
            setState("input")
            setChangeAmount(0)
            setError("")
            setQrUrl("")
            setQrOrderId("")
            setPaymentMethod("cash")
            setIsSubmitting(false)
        }, 300)
    }

    const handleOpenReceipt = () => {
        setReceiptOpen(true)
    }

    // Quick amount suggestions
    const suggestions = [total, Math.ceil(total / 10000) * 10000, Math.ceil(total / 50000) * 50000, Math.ceil(total / 100000) * 100000]
        .filter((v, i, arr) => v > 0 && arr.indexOf(v) === i)
        .slice(0, 4)

    return (
        <>
            <Dialog open={open} onOpenChange={handleClose}>
                <DialogContent className="fixed left-1/2 top-1/2 z-50 w-[95vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl p-6 text-center">
                    <DialogTitle className="sr-only">Checkout</DialogTitle>

                    <AnimatePresence mode="wait">
                        {state === "input" && (
                            <motion.div
                                key="input"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                className="space-y-4"
                            >
                                {/* Total */}
                                <div className="text-center pt-2">
                                    <p className="text-sm text-muted-foreground mb-1">Total Pembayaran</p>
                                    <p className="text-3xl font-extrabold text-foreground tracking-tight">
                                        {formatCurrency(total)}
                                    </p>
                                </div>

                                <Separator />

                                {/* Payment Method Tabs */}
                                <div className="flex gap-2 p-1 rounded-xl bg-muted">
                                    <button
                                        onClick={() => setPaymentMethod("cash")}
                                        className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-all ${paymentMethod === "cash"
                                            ? "bg-card text-foreground shadow-sm"
                                            : "text-muted-foreground hover:text-foreground"
                                            }`}
                                    >
                                        <Banknote className="w-4 h-4" />
                                        Tunai
                                    </button>
                                    <button
                                        onClick={() => setPaymentMethod("qris")}
                                        className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-all ${paymentMethod === "qris"
                                            ? "bg-card text-foreground shadow-sm"
                                            : "text-muted-foreground hover:text-foreground"
                                            }`}
                                    >
                                        <QrCode className="w-4 h-4" />
                                        QRIS
                                    </button>
                                </div>

                                {paymentMethod === "cash" ? (
                                    <>
                                        {/* Paid Amount Display */}
                                        <div className="text-center">
                                            <p className="text-xs text-muted-foreground mb-1">Jumlah Dibayar</p>
                                            <p className="text-4xl font-extrabold text-primary tracking-tight min-h-[48px]">
                                                {paidStr ? formatCurrency(paidAmount) : "Rp0"}
                                            </p>
                                        </div>

                                        {/* Change preview */}
                                        {paidAmount > 0 && (
                                            <div className="text-center">
                                                <p className="text-xs text-muted-foreground">Kembalian</p>
                                                <p className={`text-lg font-bold ${change >= 0 ? "text-success" : "text-destructive"}`}>
                                                    {change >= 0 ? formatCurrency(change) : `-${formatCurrency(Math.abs(change))}`}
                                                </p>
                                            </div>
                                        )}

                                        {/* Quick amounts */}
                                        <div className="flex gap-2 overflow-x-auto pb-1">
                                            {suggestions.map((amt) => (
                                                <button
                                                    key={amt}
                                                    onClick={() => handleQuickAmount(amt)}
                                                    className="shrink-0 px-3 py-1.5 rounded-lg bg-muted text-xs font-medium text-foreground hover:bg-primary/10 transition-colors"
                                                >
                                                    {formatCurrency(amt)}
                                                </button>
                                            ))}
                                        </div>

                                        {/* Keypad */}
                                        <NumericKeypad
                                            onInput={handleInput}
                                            onDelete={handleDelete}
                                            onClear={handleClear}
                                        />

                                        {/* Submit */}
                                        <Button
                                            size="xl"
                                            className="w-full"
                                            onClick={handleSubmit}
                                            disabled={paidAmount < total || items.length === 0 || isPending || isSubmitting}
                                        >
                                            {isPending ? (
                                                <Loader2 className="w-5 h-5 animate-spin" />
                                            ) : (
                                                "Bayar Tunai"
                                            )}
                                        </Button>
                                    </>
                                ) : (
                                    <>
                                        {/* QRIS info */}
                                        <div className="text-center py-4 space-y-3">
                                            <div className="mx-auto w-24 h-24 rounded-2xl bg-muted flex items-center justify-center">
                                                <QrCode className="w-12 h-12 text-muted-foreground" />
                                            </div>
                                            <p className="text-sm text-muted-foreground">
                                                QR code akan dibuat setelah Anda menekan tombol bayar
                                            </p>
                                        </div>

                                        {/* Submit QRIS */}
                                        <Button
                                            size="xl"
                                            className="w-full"
                                            onClick={handleSubmit}
                                            disabled={items.length === 0 || isPending || isSubmitting}
                                        >
                                            {isPending ? (
                                                <Loader2 className="w-5 h-5 animate-spin" />
                                            ) : (
                                                "Buat QRIS"
                                            )}
                                        </Button>
                                    </>
                                )}
                            </motion.div>
                        )}

                        {state === "processing" && (
                            <motion.div
                                key="processing"
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0 }}
                                className="flex flex-col items-center justify-center py-16"
                            >
                                <Loader2 className="w-12 h-12 text-primary animate-spin mb-4" />
                                <p className="text-sm font-medium text-muted-foreground">Memproses transaksi...</p>
                            </motion.div>
                        )}

                        {state === "qris_waiting" && (
                            <motion.div
                                key="qris_waiting"
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0 }}
                                className="flex flex-col items-center justify-center py-6 space-y-4"
                            >
                                {/* QR Code */}
                                <div className="text-center">
                                    <p className="text-sm font-medium text-foreground mb-3">Scan QR code untuk membayar</p>
                                    {qrUrl ? (
                                        <img
                                            src={qrUrl}
                                            alt="QRIS QR Code"
                                            className="w-56 h-56 mx-auto rounded-xl border border-border"
                                        />
                                    ) : (
                                        <div className="w-56 h-56 mx-auto rounded-xl bg-muted flex items-center justify-center">
                                            <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
                                        </div>
                                    )}
                                </div>
                                <div className="text-center">
                                    <p className="text-2xl font-extrabold text-primary">{formatCurrency(total)}</p>
                                    <p className="text-xs text-muted-foreground mt-1">Order: {qrOrderId}</p>
                                </div>
                                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                    <Loader2 className="w-3 h-3 animate-spin" />
                                    Menunggu pembayaran...
                                </div>
                                <Button size="sm" variant="ghost" onClick={handleClose}>
                                    Batalkan
                                </Button>
                            </motion.div>
                        )}

                        {state === "success" && (
                            <motion.div
                                key="success"
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0 }}
                                className="flex flex-col items-center justify-center py-8 space-y-4"
                            >
                                <motion.div
                                    initial={{ scale: 0 }}
                                    animate={{ scale: 1 }}
                                    transition={{ type: "spring", stiffness: 200, damping: 10, delay: 0.1 }}
                                >
                                    <CheckCircle className="w-20 h-20 text-success" />
                                </motion.div>
                                <div className="text-center">
                                    <p className="text-lg font-bold text-foreground">Pembayaran Berhasil!</p>
                                    {changeAmount > 0 && (
                                        <>
                                            <p className="text-sm text-muted-foreground mt-1">Kembalian</p>
                                            <p className="text-3xl font-extrabold text-success mt-1">
                                                {formatCurrency(changeAmount)}
                                            </p>
                                        </>
                                    )}
                                    {paymentMethod === "qris" && (
                                        <p className="text-sm text-muted-foreground mt-2">Dibayar via QRIS</p>
                                    )}
                                </div>
                                <div className="flex gap-2 mt-4">
                                    <Button size="lg" variant="outline" onClick={handleClose}>
                                        <X className="w-4 h-4 mr-2" />
                                        Tutup
                                    </Button>
                                    <Button size="lg" onClick={handleOpenReceipt}>
                                        <Printer className="w-4 h-4 mr-2" />
                                        Cetak Struk
                                    </Button>
                                </div>
                            </motion.div>
                        )}

                        {state === "error" && (
                            <motion.div
                                key="error"
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0 }}
                                className="flex flex-col items-center justify-center py-8 space-y-4"
                            >
                                <AlertCircle className="w-16 h-16 text-destructive" />
                                <div className="text-center">
                                    <p className="text-lg font-bold text-foreground">Gagal</p>
                                    <p className="text-sm text-muted-foreground mt-1">{error}</p>
                                </div>
                                <div className="flex gap-2">
                                    <Button
                                        size="lg"
                                        variant="outline"
                                        onClick={() => setState("input")}
                                    >
                                        Coba Lagi
                                    </Button>
                                    <Button size="lg" variant="ghost" onClick={handleClose}>
                                        Tutup
                                    </Button>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </DialogContent>
            </Dialog>

            {/* Receipt Modal */}
            <ReceiptModal
                open={receiptOpen}
                onOpenChange={setReceiptOpen}
                data={receiptData}
            />
        </>
    )
}
