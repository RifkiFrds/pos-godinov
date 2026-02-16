"use server"

import { createSupabaseServerClient } from "@/lib/supabaseServer"
import { createSupabaseAdminClient } from "@/lib/supabaseServer"
import { redirect } from "next/navigation"
import { z } from "zod"

const SignUpSchema = z.object({
    email: z.email(),
    password: z.string().min(6, "Password minimal 6 karakter"),
    storeName: z.string().min(2, "Nama toko minimal 2 karakter"),
})

const SignInSchema = z.object({
    email: z.email(),
    password: z.string().min(1, "Password wajib diisi"),
})

const CreateCashierSchema = z.object({
    name: z.string().min(2, "Nama minimal 2 karakter"),
    email: z.email("Email tidak valid"),
    password: z.string().min(6, "Password minimal 6 karakter"),
    storeId: z.string().uuid(),
})

export type AuthResult = {
    success: boolean
    error?: string
    message?: string
}

/**
 * Register a new owner account.
 * Uses admin client to create auth user (no auto-session).
 * Creates store + profile with role 'owner'.
 * Does NOT create a session — user must login separately.
 */
export async function signUp(input: {
    email: string
    password: string
    storeName: string
}): Promise<AuthResult> {
    try {
        const validated = SignUpSchema.parse(input)
        const admin = createSupabaseAdminClient()

        // 1. Create auth user via admin API (no session created)
        const { data: authData, error: authError } = await admin.auth.admin.createUser({
            email: validated.email,
            password: validated.password,
            email_confirm: true, // Auto-confirm email
        })

        if (authError) {
            if (authError.message.includes("already been registered") || authError.message.includes("already exists")) {
                return { success: false, error: "Email sudah terdaftar. Silakan login." }
            }
            const errorMap: Record<string, string> = {
                "Password should be at least 6 characters": "Password minimal 6 karakter.",
            }
            return { success: false, error: errorMap[authError.message] ?? authError.message }
        }

        if (!authData.user) {
            return { success: false, error: "Gagal membuat akun." }
        }

        // 2. Create store
        const { data: store, error: storeError } = await admin
            .from("stores")
            .insert({ name: validated.storeName })
            .select("id")
            .single()

        if (storeError || !store) {
            return { success: false, error: "Gagal membuat toko: " + (storeError?.message ?? "Unknown") }
        }

        // 3. Create profile with role 'owner'
        const { error: profileError } = await admin.from("user_profiles").insert({
            id: authData.user.id,
            store_id: store.id,
            role: "owner",
        })

        if (profileError) {
            return { success: false, error: "Gagal membuat profil: " + profileError.message }
        }

        return {
            success: true,
            message: "Akun berhasil dibuat. Silakan login.",
        }
    } catch (err) {
        if (err instanceof z.ZodError) {
            return { success: false, error: err.issues[0]?.message ?? "Data tidak valid." }
        }
        const message = err instanceof Error ? err.message : "Terjadi kesalahan server."
        console.error("signUp error:", message)
        return { success: false, error: message }
    }
}

/**
 * Sign in with email and password.
 * Creates a session via cookie-based server client.
 */
export async function signIn(input: {
    email: string
    password: string
}): Promise<AuthResult> {
    try {
        const validated = SignInSchema.parse(input)
        const supabase = await createSupabaseServerClient()

        const { error } = await supabase.auth.signInWithPassword({
            email: validated.email,
            password: validated.password,
        })

        if (error) {
            const errorMap: Record<string, string> = {
                "Invalid login credentials": "Email atau password salah.",
                "Email not confirmed": "Email belum dikonfirmasi.",
            }
            return { success: false, error: errorMap[error.message] ?? error.message }
        }

        return { success: true }
    } catch (err) {
        if (err instanceof z.ZodError) {
            return { success: false, error: err.issues[0]?.message ?? "Data tidak valid." }
        }
        return { success: false, error: "Terjadi kesalahan server." }
    }
}

/**
 * Create a cashier account (owner only).
 * Creates auth user via admin API + profile with role 'cashier'.
 */
export async function createCashierAccount(input: {
    name: string
    email: string
    password: string
    storeId: string
}): Promise<AuthResult> {
    try {
        const validated = CreateCashierSchema.parse(input)

        // Verify caller is authenticated owner
        const supabase = await createSupabaseServerClient()
        const {
            data: { user },
        } = await supabase.auth.getUser()

        if (!user) return { success: false, error: "Tidak terautentikasi." }

        const admin = createSupabaseAdminClient()

        const { data: callerProfile } = await admin
            .from("user_profiles")
            .select("role")
            .eq("id", user.id)
            .eq("store_id", validated.storeId)
            .single()

        if (!callerProfile || callerProfile.role !== "owner") {
            return { success: false, error: "Hanya owner yang dapat membuat akun kasir." }
        }

        // Create auth user via admin API
        const { data: authData, error: authError } = await admin.auth.admin.createUser({
            email: validated.email,
            password: validated.password,
            email_confirm: true,
            user_metadata: { name: validated.name },
        })

        if (authError) {
            if (authError.message.includes("already been registered") || authError.message.includes("already exists")) {
                return { success: false, error: "Email sudah terdaftar." }
            }
            return { success: false, error: authError.message }
        }

        if (!authData.user) {
            return { success: false, error: "Gagal membuat akun kasir." }
        }

        // Create profile with role 'cashier'
        const { error: profileError } = await admin.from("user_profiles").insert({
            id: authData.user.id,
            store_id: validated.storeId,
            role: "cashier",
        })

        if (profileError) {
            // Cleanup: delete the auth user if profile creation fails
            await admin.auth.admin.deleteUser(authData.user.id)
            return { success: false, error: "Gagal membuat profil kasir: " + profileError.message }
        }

        return { success: true, message: "Akun kasir berhasil dibuat." }
    } catch (err) {
        if (err instanceof z.ZodError) {
            return { success: false, error: err.issues[0]?.message ?? "Data tidak valid." }
        }
        return { success: false, error: "Terjadi kesalahan server." }
    }
}

export async function signOut() {
    const supabase = await createSupabaseServerClient()
    await supabase.auth.signOut()
    redirect("/login")
}
