import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"

// Routes only accessible to owners
const ownerOnlyRoutes = [
    "/dashboard/products",
    "/dashboard/expenses",
    "/dashboard/reports",
    "/dashboard/settings",
]

export async function proxy(request: NextRequest) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

    if (!url || !anonKey) {
        return NextResponse.next()
    }

    let response = NextResponse.next({
        request: { headers: request.headers },
    })

    const supabase = createServerClient(url, anonKey, {
        cookies: {
            getAll() {
                return request.cookies.getAll()
            },
            setAll(cookiesToSet) {
                for (const { name, value } of cookiesToSet) {
                    request.cookies.set(name, value)
                }
                response = NextResponse.next({
                    request: { headers: request.headers },
                })
                for (const { name, value, options } of cookiesToSet) {
                    response.cookies.set(name, value, options)
                }
            },
        },
    })

    const {
        data: { user },
    } = await supabase.auth.getUser()

    const { pathname } = request.nextUrl

    // Protected routes — redirect to login if not authenticated
    if (pathname.startsWith("/dashboard") && !user) {
        return NextResponse.redirect(new URL("/login", request.url))
    }

    // Auth pages — redirect to dashboard if already authenticated
    if (pathname === "/login" && user) {
        return NextResponse.redirect(new URL("/dashboard/pos", request.url))
    }

    // Root — redirect based on auth state
    if (pathname === "/") {
        if (user) {
            return NextResponse.redirect(new URL("/dashboard/pos", request.url))
        } else {
            return NextResponse.redirect(new URL("/login", request.url))
        }
    }

    // Role-based route protection for dashboard routes
    if (user && ownerOnlyRoutes.some((route) => pathname.startsWith(route))) {
        // Fetch user role from user_profiles
        const { data: profile } = await supabase
            .from("user_profiles")
            .select("role")
            .eq("id", user.id)
            .single()

        if (profile && profile.role === "cashier") {
            // Cashier trying to access owner-only route → redirect to POS
            return NextResponse.redirect(new URL("/dashboard/pos", request.url))
        }
    }

    return response
}

export const config = {
    matcher: [
        "/((?!_next/static|_next/image|favicon.ico|manifest.json|icons|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
    ],
}
