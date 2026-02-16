"use server"

import { createSupabaseServerClient } from "@/lib/supabaseServer"
import { z } from "zod"
import type { Database } from "@/types/database.types"

type Category = Database["public"]["Tables"]["categories"]["Row"]

const CategoryNameSchema = z.string().min(1, "Nama kategori wajib diisi").max(50, "Nama kategori terlalu panjang")

/**
 * Create a new category for a store.
 * Uses server client — RLS with_check ensures store_id matches.
 */
export async function createCategory(
    storeId: string,
    name: string
): Promise<{ success: boolean; data?: Category; error?: string }> {
    try {
        const validatedName = CategoryNameSchema.parse(name)

        const supabase = await createSupabaseServerClient()

        const {
            data: { user },
        } = await supabase.auth.getUser()

        if (!user) {
            return { success: false, error: "Sesi habis. Silakan login ulang." }
        }

        const { data, error } = await supabase
            .from("categories")
            .insert({ store_id: storeId, name: validatedName })
            .select()
            .single()

        if (error) return { success: false, error: error.message }
        return { success: true, data }
    } catch (err) {
        if (err instanceof z.ZodError) {
            return { success: false, error: err.issues[0]?.message ?? "Data tidak valid." }
        }
        return { success: false, error: "Gagal menambahkan kategori." }
    }
}

/**
 * Update a category name.
 */
export async function updateCategory(
    id: string,
    name: string
): Promise<{ success: boolean; error?: string }> {
    try {
        const validatedName = CategoryNameSchema.parse(name)

        const supabase = await createSupabaseServerClient()

        const {
            data: { user },
        } = await supabase.auth.getUser()

        if (!user) {
            return { success: false, error: "Sesi habis. Silakan login ulang." }
        }

        const { error } = await supabase
            .from("categories")
            .update({ name: validatedName })
            .eq("id", id)

        if (error) return { success: false, error: error.message }
        return { success: true }
    } catch (err) {
        if (err instanceof z.ZodError) {
            return { success: false, error: err.issues[0]?.message ?? "Data tidak valid." }
        }
        return { success: false, error: "Gagal mengupdate kategori." }
    }
}

/**
 * Delete a category.
 * Products with this category_id will have it set to null (ON DELETE SET NULL).
 */
export async function deleteCategory(
    id: string
): Promise<{ success: boolean; error?: string }> {
    try {
        const supabase = await createSupabaseServerClient()

        const {
            data: { user },
        } = await supabase.auth.getUser()

        if (!user) {
            return { success: false, error: "Sesi habis. Silakan login ulang." }
        }

        const { error } = await supabase
            .from("categories")
            .delete()
            .eq("id", id)

        if (error) return { success: false, error: error.message }
        return { success: true }
    } catch (err) {
        console.error("[categories] deleteCategory error:", err)
        return { success: false, error: "Gagal menghapus kategori." }
    }
}
