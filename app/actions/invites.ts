"use server"

import { createSupabaseServerClient, createSupabaseAdminClient } from "@/lib/supabaseServer"

export type InviteResult = {
    success: boolean
    error?: string
}

/**
 * Invite a cashier to a store by email.
 * If the user already exists in auth, link them directly.
 * If not, create an invitation record (simplified: just create the profile link).
 */
export async function inviteCashier(input: {
    email: string
    storeId: string
}): Promise<InviteResult> {
    try {
        const supabase = await createSupabaseServerClient()

        // Verify the current user is admin of this store
        const {
            data: { user },
        } = await supabase.auth.getUser()

        if (!user) return { success: false, error: "Tidak terautentikasi." }

        const admin = createSupabaseAdminClient()

        const { data: currentProfile } = await admin
            .from("user_profiles")
            .select("role")
            .eq("id", user.id)
            .eq("store_id", input.storeId)
            .single()

        if (!currentProfile || currentProfile.role !== "owner") {
            return { success: false, error: "Hanya owner yang dapat mengundang kasir." }
        }

        // Look up the invited user by email via Supabase Admin API
        const { data: userList } = await admin.auth.admin.listUsers()
        const invitedUser = userList?.users?.find((u) => u.email === input.email)

        if (!invitedUser) {
            return { success: false, error: "Pengguna dengan email ini belum terdaftar. Minta mereka untuk mendaftar terlebih dahulu." }
        }

        // Check if already linked
        const { data: existingProfile } = await admin
            .from("user_profiles")
            .select("id")
            .eq("id", invitedUser.id)
            .eq("store_id", input.storeId)
            .single()

        if (existingProfile) {
            return { success: false, error: "Pengguna sudah tergabung di toko ini." }
        }

        // Create cashier profile
        const { error: profileError } = await admin.from("user_profiles").insert({
            id: invitedUser.id,
            store_id: input.storeId,
            role: "cashier",
        })

        if (profileError) {
            return { success: false, error: "Gagal menambahkan kasir: " + profileError.message }
        }

        return { success: true }
    } catch {
        return { success: false, error: "Terjadi kesalahan server." }
    }
}

/**
 * Get team members of a store
 */
export async function getTeamMembers(storeId: string): Promise<{
    data: Array<{ id: string; email: string; role: "owner" | "cashier" }>
    error?: string
}> {
    try {
        const admin = createSupabaseAdminClient()

        const { data: profiles, error } = await admin
            .from("user_profiles")
            .select("id, role")
            .eq("store_id", storeId)

        if (error) return { data: [], error: error.message }

        // Get emails from auth
        const { data: userList } = await admin.auth.admin.listUsers()
        const userMap = new Map(
            userList?.users?.map((u) => [u.id, u.email ?? "No email"]) ?? []
        )

        const result = (profiles ?? []).map((p) => ({
            id: p.id,
            email: userMap.get(p.id) ?? "Unknown",
            role: p.role,
        }))

        return { data: result }
    } catch {
        return { data: [], error: "Gagal memuat anggota tim." }
    }
}

/**
 * Remove a team member from a store
 */
export async function removeTeamMember(input: {
    userId: string
    storeId: string
}): Promise<InviteResult> {
    try {
        const supabase = await createSupabaseServerClient()
        const {
            data: { user },
        } = await supabase.auth.getUser()

        if (!user) return { success: false, error: "Tidak terautentikasi." }

        const admin = createSupabaseAdminClient()

        // Verify current user is admin
        const { data: currentProfile } = await admin
            .from("user_profiles")
            .select("role")
            .eq("id", user.id)
            .eq("store_id", input.storeId)
            .single()

        if (!currentProfile || currentProfile.role !== "owner") {
            return { success: false, error: "Hanya owner yang dapat menghapus anggota." }
        }

        // Can't remove yourself
        if (input.userId === user.id) {
            return { success: false, error: "Tidak dapat menghapus diri sendiri." }
        }

        const { error } = await admin
            .from("user_profiles")
            .delete()
            .eq("id", input.userId)
            .eq("store_id", input.storeId)

        if (error) return { success: false, error: error.message }

        return { success: true }
    } catch {
        return { success: false, error: "Gagal menghapus anggota tim." }
    }
}
