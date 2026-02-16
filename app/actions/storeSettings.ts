"use server"

import { createSupabaseServerClient, createSupabaseAdminClient } from "@/lib/supabaseServer"
import { z } from "zod"
import type { Database } from "@/types/database.types"

type StoreSettings = Database["public"]["Tables"]["store_settings"]["Row"]

const StoreSettingsSchema = z.object({
    store_name: z.string().min(1, "Nama toko wajib diisi"),
    address: z.string().default(""),
    phone: z.string().default(""),
    logo_url: z.string().nullable().default(null),
})

/**
 * Get store settings for a given store.
 * Uses admin client to bypass RLS for read (called from server components).
 */
export async function getStoreSettings(
    storeId: string
): Promise<{ data: StoreSettings | null; error?: string }> {
    try {
        const admin = createSupabaseAdminClient()

        const { data, error } = await admin
            .from("store_settings")
            .select("*")
            .eq("store_id", storeId)
            .single()

        if (error && error.code !== "PGRST116") {
            // PGRST116 = no rows found (not an error, just no settings yet)
            return { data: null, error: error.message }
        }

        return { data: data ?? null }
    } catch {
        return { data: null, error: "Gagal memuat pengaturan toko." }
    }
}

/**
 * Create or update store settings.
 * Validates session, then uses admin client for the upsert.
 */
export async function updateStoreSettings(
    storeId: string,
    input: z.infer<typeof StoreSettingsSchema>
): Promise<{ success: boolean; error?: string }> {
    try {
        const validated = StoreSettingsSchema.parse(input)

        // Validate session
        const supabase = await createSupabaseServerClient()
        const {
            data: { user },
        } = await supabase.auth.getUser()

        if (!user) {
            return { success: false, error: "Sesi habis. Silakan login ulang." }
        }

        const admin = createSupabaseAdminClient()

        // Verify user belongs to this store and is admin
        const { data: profile } = await admin
            .from("user_profiles")
            .select("role")
            .eq("id", user.id)
            .eq("store_id", storeId)
            .single()

        if (!profile || profile.role !== "owner") {
            return { success: false, error: "Anda tidak memiliki akses untuk mengubah pengaturan." }
        }

        // Upsert store settings
        const { error } = await admin
            .from("store_settings")
            .upsert(
                {
                    store_id: storeId,
                    store_name: validated.store_name,
                    address: validated.address,
                    phone: validated.phone,
                    logo_url: validated.logo_url,
                    updated_at: new Date().toISOString(),
                },
                { onConflict: "store_id" }
            )

        if (error) return { success: false, error: error.message }
        return { success: true }
    } catch (err) {
        if (err instanceof z.ZodError) {
            return { success: false, error: err.issues[0]?.message ?? "Data tidak valid." }
        }
        return { success: false, error: "Gagal menyimpan pengaturan toko." }
    }
}
