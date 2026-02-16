import { createSupabaseServerClient, createSupabaseAdminClient } from "@/lib/supabaseServer"
import { redirect } from "next/navigation"

export type SessionData = {
    user: {
        id: string
        email: string
    }
    profile: {
        store_id: string
        role: "owner" | "cashier"
    }
    store: {
        id: string
        name: string
    }
}

/**
 * Get current session or redirect to login.
 * Uses the authenticated server client for auth check,
 * then admin client for profile/store lookup (bypasses RLS).
 */
export async function getSessionOrRedirect(): Promise<SessionData> {
    const supabase = await createSupabaseServerClient()

    const {
        data: { user },
        error: userError,
    } = await supabase.auth.getUser()

    if (userError || !user) {
        console.log("[auth] No user found, redirecting to /login")
        redirect("/login")
    }

    console.log("[auth] User found:", user.id, user.email)

    const admin = createSupabaseAdminClient()

    // Get user profile (contains store_id + role)
    const { data: profile, error: profileError } = await admin
        .from("user_profiles")
        .select("store_id, role")
        .eq("id", user.id)
        .single()

    console.log("[auth] Profile query result:", { profile, error: profileError?.message })

    if (!profile) {
        // User has auth account but no profile — likely from a failed signUp.
        // Instead of signing out, redirect to register to complete setup.
        console.error("[auth] No profile for user", user.id, "— redirecting to /register")
        redirect("/register")
    }

    // Get store info
    const { data: store, error: storeError } = await admin
        .from("stores")
        .select("id, name")
        .eq("id", profile.store_id)
        .single()

    console.log("[auth] Store query result:", { store, error: storeError?.message })

    if (!store) {
        console.error("[auth] No store for profile", profile.store_id)
        redirect("/register")
    }

    return {
        user: {
            id: user.id,
            email: user.email ?? "",
        },
        profile: {
            store_id: profile.store_id,
            role: profile.role,
        },
        store: {
            id: store.id,
            name: store.name,
        },
    }
}
