"use server"

import { createSupabaseServerClient } from "@/lib/supabaseServer"
import type { Database } from "@/types/database.types"

type Product = Database["public"]["Tables"]["products"]["Row"]
type Category = Database["public"]["Tables"]["categories"]["Row"]

/**
 * Fetch products for a store.
 * Uses the authenticated server client — RLS policy ensures
 * only products belonging to the user's store are returned.
 */
export async function getProducts(
    storeId: string,
    categoryId?: string
): Promise<{ data: Product[]; error?: string }> {
    try {
        const supabase = await createSupabaseServerClient()

        let query = supabase
            .from("products")
            .select("*")
            .eq("store_id", storeId)
            .order("name")

        if (categoryId) {
            query = query.eq("category_id", categoryId)
        }

        const { data, error } = await query

        if (error) return { data: [], error: error.message }
        return { data: data ?? [] }
    } catch {
        return { data: [], error: "Gagal memuat produk." }
    }
}

/**
 * Fetch categories for a store.
 * Uses the authenticated server client — RLS handles scoping.
 */
export async function getCategories(
    storeId: string
): Promise<{ data: Category[]; error?: string }> {
    try {
        const supabase = await createSupabaseServerClient()

        const { data, error } = await supabase
            .from("categories")
            .select("*")
            .eq("store_id", storeId)
            .order("name")

        if (error) return { data: [], error: error.message }
        return { data: data ?? [] }
    } catch {
        return { data: [], error: "Gagal memuat kategori." }
    }
}

/**
 * Create a new product.
 * Uses server client — RLS with_check ensures store_id matches.
 */
export async function createProduct(
    product: Database["public"]["Tables"]["products"]["Insert"]
): Promise<{ success: boolean; data?: Product; error?: string }> {
    try {
        const supabase = await createSupabaseServerClient()

        const { data, error } = await supabase
            .from("products")
            .insert(product)
            .select()
            .single()

        if (error) return { success: false, error: error.message }
        return { success: true, data }
    } catch {
        return { success: false, error: "Gagal menambahkan produk." }
    }
}

/**
 * Update an existing product.
 * Uses server client — RLS ensures only own-store products can be updated.
 */
export async function updateProduct(
    id: string,
    updates: Database["public"]["Tables"]["products"]["Update"]
): Promise<{ success: boolean; error?: string }> {
    try {
        const supabase = await createSupabaseServerClient()

        const { error } = await supabase
            .from("products")
            .update(updates)
            .eq("id", id)

        if (error) return { success: false, error: error.message }
        return { success: true }
    } catch {
        return { success: false, error: "Gagal mengupdate produk." }
    }
}

/**
 * Delete a product.
 * Uses server client — RLS ensures only own-store products can be deleted.
 */
export async function deleteProduct(
    id: string
): Promise<{ success: boolean; error?: string }> {
    try {
        const supabase = await createSupabaseServerClient()

        const { error } = await supabase.from("products").delete().eq("id", id)

        if (error) return { success: false, error: error.message }
        return { success: true }
    } catch {
        return { success: false, error: "Gagal menghapus produk." }
    }
}
