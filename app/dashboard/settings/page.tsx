import { getSessionOrRedirect } from "@/lib/auth"
import { getTeamMembers } from "@/app/actions/invites"
import { getStoreSettings } from "@/app/actions/storeSettings"
import { getCategories } from "@/app/actions/products"
import { SettingsClient } from "@/components/settings/SettingsClient"

export default async function SettingsPage() {
    const session = await getSessionOrRedirect()

    const [{ data: teamMembers }, { data: storeSettingsData }, { data: categories }] =
        await Promise.all([
            getTeamMembers(session.store.id),
            getStoreSettings(session.store.id),
            getCategories(session.store.id),
        ])

    return (
        <SettingsClient
            storeName={session.store.name}
            storeId={session.store.id}
            userId={session.user.id}
            userRole={session.profile.role}
            userEmail={session.user.email}
            teamMembers={teamMembers}
            storeSettings={{
                store_name: storeSettingsData?.store_name ?? session.store.name,
                address: storeSettingsData?.address ?? "",
                phone: storeSettingsData?.phone ?? "",
                logo_url: storeSettingsData?.logo_url ?? null,
            }}
            categories={categories}
        />
    )
}
