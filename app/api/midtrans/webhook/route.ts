import { NextRequest, NextResponse } from "next/server"
import { verifySignature } from "@/lib/midtrans"
import { createSupabaseAdminClient } from "@/lib/supabaseServer"

/**
 * Midtrans payment notification webhook handler.
 * Called by Midtrans when a payment status changes.
 */
export async function POST(request: NextRequest) {
    try {
        const body = await request.json()

        const {
            order_id,
            status_code,
            gross_amount,
            signature_key,
            transaction_status,
            fraud_status,
        } = body

        // Verify signature
        if (signature_key) {
            const isValid = await verifySignature(order_id, status_code, gross_amount, signature_key)
            if (!isValid) {
                return NextResponse.json({ error: "Invalid signature" }, { status: 403 })
            }
        }

        // Only process successful payments
        const isSettled =
            transaction_status === "settlement" ||
            (transaction_status === "capture" && fraud_status === "accept")

        if (isSettled) {
            const supabase = createSupabaseAdminClient()

            // Update transaction as settled
            await supabase
                .from("transactions")
                .update({ payment_method: "qris" })
                .eq("id", body.transaction_id)
        }

        return NextResponse.json({ status: "ok" })
    } catch (error) {
        console.error("Webhook error:", error)
        return NextResponse.json({ error: "Internal server error" }, { status: 500 })
    }
}
