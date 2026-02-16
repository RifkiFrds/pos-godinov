"use server"

import { createQRISCharge, checkTransactionStatus } from "@/lib/midtrans"
import { createSupabaseAdminClient } from "@/lib/supabaseServer"

export type QRISResult = {
    success: boolean
    qrUrl?: string
    orderId?: string
    error?: string
}

export type QRISStatusResult = {
    status: "pending" | "settlement" | "expire" | "cancel" | "deny" | "unknown"
    orderId?: string
}

/**
 * Create a QRIS payment for a POS transaction.
 * Generates a QR code URL for the customer to scan.
 */
export async function createQRISPayment(input: {
    storeId: string
    userId: string
    items: Array<{ product_id: string; quantity: number }>
    total: number
}): Promise<QRISResult> {
    try {
        const orderId = `POS-${input.storeId.slice(0, 8)}-${Date.now()}`

        // Create Midtrans QRIS charge
        const charge = await createQRISCharge(orderId, input.total)

        if (charge.status_code !== "201") {
            return { success: false, error: `Midtrans error: ${charge.status_message}` }
        }

        // Get QR URL from actions
        const qrAction = charge.actions?.find((a) => a.name === "generate-qr-code")
        if (!qrAction) {
            return { success: false, error: "QR code tidak tersedia." }
        }

        // Store pending transaction in DB
        const supabase = createSupabaseAdminClient()
        await supabase.from("transactions").insert({
            id: charge.transaction_id,
            store_id: input.storeId,
            user_id: input.userId,
            total: input.total,
            paid_amount: input.total,
            change_amount: 0,
            payment_method: "qris",
        })

        return {
            success: true,
            qrUrl: qrAction.url,
            orderId,
        }
    } catch (err) {
        console.error("QRIS payment error:", err)
        return { success: false, error: "Gagal membuat pembayaran QRIS." }
    }
}

/**
 * Check the status of a QRIS payment by order ID.
 */
export async function checkQRISStatus(orderId: string): Promise<QRISStatusResult> {
    try {
        const status = await checkTransactionStatus(orderId)

        const statusMap: Record<string, QRISStatusResult["status"]> = {
            settlement: "settlement",
            capture: "settlement",
            pending: "pending",
            expire: "expire",
            cancel: "cancel",
            deny: "deny",
        }

        return {
            status: statusMap[status.transaction_status] ?? "unknown",
            orderId: status.order_id,
        }
    } catch {
        return { status: "unknown" }
    }
}
