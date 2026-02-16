"use server"

import { createSupabaseAdminClient } from "@/lib/supabaseServer"
import type { Database } from "@/types/database.types"

type Expense = Database["public"]["Tables"]["expenses"]["Row"]

export async function getExpenses(
    storeId: string
): Promise<{ data: Expense[]; error?: string }> {
    try {
        const supabase = createSupabaseAdminClient()

        const { data, error } = await supabase
            .from("expenses")
            .select("*")
            .eq("store_id", storeId)
            .order("created_at", { ascending: false })

        if (error) return { data: [], error: error.message }
        return { data: data ?? [] }
    } catch {
        return { data: [], error: "Gagal memuat pengeluaran." }
    }
}

export async function createExpense(
    expense: Database["public"]["Tables"]["expenses"]["Insert"]
): Promise<{ success: boolean; error?: string }> {
    try {
        const supabase = createSupabaseAdminClient()

        const { error } = await supabase.from("expenses").insert(expense)

        if (error) return { success: false, error: error.message }
        return { success: true }
    } catch {
        return { success: false, error: "Gagal menambahkan pengeluaran." }
    }
}

export async function deleteExpense(
    id: string
): Promise<{ success: boolean; error?: string }> {
    try {
        const supabase = createSupabaseAdminClient()

        const { error } = await supabase.from("expenses").delete().eq("id", id)

        if (error) return { success: false, error: error.message }
        return { success: true }
    } catch {
        return { success: false, error: "Gagal menghapus pengeluaran." }
    }
}
