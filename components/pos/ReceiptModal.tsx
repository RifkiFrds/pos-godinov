"use client"

import { useRef } from "react"
import {
    Dialog,
    DialogContent,
    DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Printer, X } from "lucide-react"
import { formatCurrency } from "@/lib/utils"

export interface ReceiptItem {
    name: string
    quantity: number
    price: number
    subtotal: number
}

export interface ReceiptData {
    storeName: string
    storeAddress: string
    storePhone: string
    cashierEmail: string
    transactionId: string
    date: string
    items: ReceiptItem[]
    total: number
    paidAmount: number
    changeAmount: number
    paymentMethod: string
}

interface ReceiptModalProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    data: ReceiptData | null
}

export function ReceiptModal({ open, onOpenChange, data }: ReceiptModalProps) {
    const receiptRef = useRef<HTMLDivElement>(null)

    if (!data) return null

    const handlePrint = () => {
        const content = receiptRef.current
        if (!content) return

        const printWindow = window.open("", "_blank", "width=400,height=600")
        if (!printWindow) return

        printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="utf-8" />
                <title>Struk - ${data.transactionId.slice(0, 8)}</title>
                <style>
                    @page { margin: 0; size: 58mm auto; }
                    * { margin: 0; padding: 0; box-sizing: border-box; }
                    body {
                        font-family: 'Courier New', monospace;
                        font-size: 11px;
                        line-height: 1.4;
                        width: 58mm;
                        padding: 4mm;
                        color: #000;
                    }
                    .center { text-align: center; }
                    .bold { font-weight: bold; }
                    .divider {
                        border-top: 1px dashed #000;
                        margin: 4px 0;
                    }
                    .row {
                        display: flex;
                        justify-content: space-between;
                    }
                    .item-name {
                        font-weight: 600;
                    }
                    .item-detail {
                        display: flex;
                        justify-content: space-between;
                        padding-left: 8px;
                        color: #333;
                    }
                    .total-row {
                        display: flex;
                        justify-content: space-between;
                        font-weight: bold;
                        font-size: 13px;
                    }
                    .mt-1 { margin-top: 4px; }
                    .mt-2 { margin-top: 8px; }
                    .text-sm { font-size: 10px; }
                </style>
            </head>
            <body>
                ${content.innerHTML}
            </body>
            </html>
        `)
        printWindow.document.close()
        printWindow.focus()
        setTimeout(() => {
            printWindow.print()
            printWindow.close()
        }, 250)
    }

    const formattedDate = new Date(data.date).toLocaleString("id-ID", {
        dateStyle: "medium",
        timeStyle: "short",
    })

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="fixed left-1/2 top-1/2 z-50 w-[95vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl p-6 text-center">
                <DialogTitle className="sr-only">Struk Pembayaran</DialogTitle>

                {/* Receipt Preview */}
                <div className="max-h-[70vh] overflow-y-auto p-4">
                    <div
                        ref={receiptRef}
                        className="font-mono text-xs leading-relaxed text-foreground"
                    >
                        {/* Store Header */}
                        <div className="center text-center">
                            <p className="bold font-bold text-sm">{data.storeName || "Toko Anda"}</p>
                            {data.storeAddress && (
                                <p className="text-muted-foreground text-[10px]">{data.storeAddress}</p>
                            )}
                            {data.storePhone && (
                                <p className="text-muted-foreground text-[10px]">{data.storePhone}</p>
                            )}
                        </div>

                        <div className="divider border-t border-dashed border-border my-2" />

                        {/* Transaction Info */}
                        <div className="space-y-0.5">
                            <div className="row flex justify-between">
                                <span className="text-muted-foreground">Tanggal</span>
                                <span>{formattedDate}</span>
                            </div>
                            <div className="row flex justify-between">
                                <span className="text-muted-foreground">Kasir</span>
                                <span className="truncate ml-2 max-w-[120px] text-right">
                                    {data.cashierEmail.split("@")[0]}
                                </span>
                            </div>
                            <div className="row flex justify-between">
                                <span className="text-muted-foreground">No</span>
                                <span className="font-mono text-[10px]">
                                    {data.transactionId.slice(0, 8).toUpperCase()}
                                </span>
                            </div>
                        </div>

                        <div className="divider border-t border-dashed border-border my-2" />

                        {/* Items */}
                        <div className="space-y-1.5">
                            {data.items.map((item, idx) => (
                                <div key={idx}>
                                    <p className="item-name font-semibold">{item.name}</p>
                                    <div className="item-detail flex justify-between pl-2 text-muted-foreground">
                                        <span>
                                            {item.quantity} x {formatCurrency(item.price)}
                                        </span>
                                        <span className="text-foreground">
                                            {formatCurrency(item.subtotal)}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="divider border-t border-dashed border-border my-2" />

                        {/* Totals */}
                        <div className="space-y-0.5">
                            <div className="total-row flex justify-between font-bold text-sm">
                                <span>TOTAL</span>
                                <span>{formatCurrency(data.total)}</span>
                            </div>
                            <div className="row flex justify-between">
                                <span className="text-muted-foreground">Bayar ({data.paymentMethod})</span>
                                <span>{formatCurrency(data.paidAmount)}</span>
                            </div>
                            {data.changeAmount > 0 && (
                                <div className="row flex justify-between font-semibold">
                                    <span>Kembalian</span>
                                    <span>{formatCurrency(data.changeAmount)}</span>
                                </div>
                            )}
                        </div>

                        <div className="divider border-t border-dashed border-border my-2" />

                        {/* Footer */}
                        <div className="center text-center mt-2">
                            <p className="text-[10px] text-muted-foreground">Terima kasih atas kunjungan Anda</p>
                            <p className="text-[10px] text-muted-foreground">Barang yang sudah dibeli</p>
                            <p className="text-[10px] text-muted-foreground">tidak dapat ditukar/dikembalikan</p>
                        </div>
                    </div>
                </div>

                {/* Actions */}
                <div className="flex gap-2 p-4 border-t border-border bg-card">
                    <Button
                        variant="outline"
                        className="flex-1"
                        onClick={() => onOpenChange(false)}
                    >
                        <X className="w-4 h-4 mr-1.5" />
                        Tutup
                    </Button>
                    <Button className="flex-1" onClick={handlePrint}>
                        <Printer className="w-4 h-4 mr-1.5" />
                        Cetak Struk
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    )
}
