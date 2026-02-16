import { Sidebar } from "@/components/layout/Sidebar"
import { MobileNav } from "@/components/layout/MobileNav"
import { getSessionOrRedirect } from "@/lib/auth"

export default async function DashboardLayout({
    children,
}: {
    children: React.ReactNode
}) {
    const session = await getSessionOrRedirect()

    return (
        <div className="min-h-dvh bg-background">
            <Sidebar
                storeName={session.store.name}
                userEmail={session.user.email}
                userRole={session.profile.role}
            />
            <main className="lg:pl-64 pb-20 lg:pb-0">
                {children}
            </main>
            <MobileNav userRole={session.profile.role} />
        </div>
    )
}
