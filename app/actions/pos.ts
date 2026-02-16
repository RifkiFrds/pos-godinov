"use server"

import { createSupabaseServerClient } from "@/lib/supabaseServer"
import { z } from "zod"

const TransactionItemSchema = z.object({
    product_id: z.string().uuid(),
    quantity: z.number().int().positive(),
})

const ProcessTransactionSchema = z.object({
    paid_amount: z.number().positive(),
    items: z.array(TransactionItemSchema).min(1),
})

export type TransactionResult = {
    success: boolean
    transaction_id?: string
    change_amount?: number
    total?: number
    error?: string
}

/**
 * Process a POS transaction.
 * Uses the authenticated server client so auth.uid() is available in the DB function.
 * The create_pos_transaction RPC handles stock validation, total calculation,
 * and transaction creation atomically.
 */
export async function processTransaction(
    input: z.infer<typeof ProcessTransactionSchema>
): Promise<TransactionResult> {
    try {
        const validated = ProcessTransactionSchema.parse(input)

        const supabase = await createSupabaseServerClient()

        // Validate session server-side
        const {
            data: { user },
            error: userError,
        } = await supabase.auth.getUser()

        if (userError || !user) {
            return { success: false, error: "Sesi habis. Silakan login ulang." }
        }

        // Call the atomic PL/pgSQL function using the user's session
        // auth.uid() will be populated since we're using the server client with JWT
        const { data, error } = await supabase.rpc("create_pos_transaction", {
            p_paid_amount: validated.paid_amount,
            p_items: validated.items.map((i) => ({
                product_id: i.product_id,
                quantity: i.quantity,
            })),
        })

        if (error) {
            // Map database errors to user-friendly Indonesian messages
            const errorMap: Record<string, string> = {
                unauthorized: "Sesi tidak valid. Silakan login ulang.",
                profile_not_found: "Profil pengguna tidak ditemukan.",
                empty_cart: "Keranjang kosong.",
                invalid_quantity: "Jumlah produk tidak valid.",
                product_not_found: "Produk tidak ditemukan atau sudah dihapus.",
                insufficient_stock: "Stok tidak mencukupi.",
                paid_amount_too_small: "Jumlah pembayaran kurang dari total.",
            }

            const message = errorMap[error.message] || `Gagal memproses transaksi: ${error.message}`
            return { success: false, error: message }
        }

        const result = data?.[0]
        if (!result) {
            return { success: false, error: "Tidak ada hasil dari transaksi." }
        }

        return {
            success: true,
            transaction_id: result.transaction_id,
            change_amount: result.change_amount,
            total: result.total,
        }
    } catch (err) {
        if (err instanceof z.ZodError) {
            return { success: false, error: "Data transaksi tidak valid." }
        }
        console.error("[pos] processTransaction error:", err)
        return { success: false, error: "Terjadi kesalahan server." }
    }
}
