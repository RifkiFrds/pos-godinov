"use server"

import { createSupabaseServerClient } from "@/lib/supabaseServer"
import { createSupabaseAdminClient } from "@/lib/supabaseServer"

export type StoreInfo = {
    id: string
    name: string
    role: "owner" | "cashier"
}

/**
 * Get all stores the current user belongs to
 */
export async function getMyStores(): Promise<{ data: StoreInfo[]; error?: string }> {
    try {
        const supabase = await createSupabaseServerClient()

        const {
            data: { user },
        } = await supabase.auth.getUser()

        if (!user) return { data: [], error: "Tidak terautentikasi." }

        const admin = createSupabaseAdminClient()

        const { data: profiles, error } = await admin
            .from("user_profiles")
            .select("store_id, role")
            .eq("id", user.id)

        if (error) return { data: [], error: error.message }

        if (!profiles || profiles.length === 0) return { data: [] }

        const storeIds = profiles.map((p) => p.store_id)
        const { data: stores } = await admin
            .from("stores")
            .select("id, name")
            .in("id", storeIds)

        const result: StoreInfo[] = (stores ?? []).map((store) => {
            const profile = profiles.find((p) => p.store_id === store.id)
            return {
                id: store.id,
                name: store.name,
                role: profile?.role ?? "cashier",
            }
        })

        return { data: result }
    } catch {
        return { data: [], error: "Gagal memuat daftar toko." }
    }
}

/**
 * Create a new store and link current user as admin
 */
export async function createStore(name: string): Promise<{ success: boolean; storeId?: string; error?: string }> {
    try {
        const supabase = await createSupabaseServerClient()

        const {
            data: { user },
        } = await supabase.auth.getUser()

        if (!user) return { success: false, error: "Tidak terautentikasi." }

        const admin = createSupabaseAdminClient()

        const { data: store, error: storeError } = await admin
            .from("stores")
            .insert({ name })
            .select("id")
            .single()

        if (storeError || !store) {
            return { success: false, error: "Gagal membuat toko: " + (storeError?.message ?? "Unknown") }
        }

        const { error: profileError } = await admin.from("user_profiles").insert({
            id: user.id,
            store_id: store.id,
            role: "owner",
        })

        if (profileError) {
            return { success: false, error: "Gagal membuat profil toko: " + profileError.message }
        }

        return { success: true, storeId: store.id }
    } catch {
        return { success: false, error: "Terjadi kesalahan server." }
    }
}

/**
 * Switch the active store by updating the user_profile.
 * The current_store_id() SQL function reads from user_profiles,
 * so we need to ensure only ONE profile row per user (or handle multi-profile per user).
 *
 * For MVP: we update the existing profile's store_id.
 * For production: consider a separate `active_store` column or cookie.
 *
 * NOTE: This is a simplified approach. For multi-store, you'd want
 * a dedicated `active_store_id` field or use cookies.
 */
export async function switchStore(storeId: string): Promise<{ success: boolean; error?: string }> {
    try {
        const supabase = await createSupabaseServerClient()

        const {
            data: { user },
        } = await supabase.auth.getUser()

        if (!user) return { success: false, error: "Tidak terautentikasi." }

        const admin = createSupabaseAdminClient()

        // Verify user has access to this store
        const { data: profile } = await admin
            .from("user_profiles")
            .select("id")
            .eq("id", user.id)
            .eq("store_id", storeId)
            .single()

        if (!profile) {
            return { success: false, error: "Anda tidak memiliki akses ke toko ini." }
        }

        // For the current schema, we update the primary profile row
        // This works because current_store_id() reads the profile's store_id
        const { error } = await admin
            .from("user_profiles")
            .update({ store_id: storeId })
            .eq("id", user.id)

        if (error) return { success: false, error: error.message }

        return { success: true }
    } catch {
        return { success: false, error: "Gagal mengganti toko." }
    }
}
