import { getProducts, getCategories } from "@/app/actions/products"
import { getStoreSettings } from "@/app/actions/storeSettings"
import { POSLayout } from "@/components/pos/POSLayout"
import { getSessionOrRedirect } from "@/lib/auth"

export default async function POSPage() {
    const session = await getSessionOrRedirect()

    const [productsResult, categoriesResult, storeSettingsResult] = await Promise.all([
        getProducts(session.store.id),
        getCategories(session.store.id),
        getStoreSettings(session.store.id),
    ])

    return (
        <POSLayout
            products={productsResult.data}
            categories={categoriesResult.data}
            storeId={session.store.id}
            userId={session.user.id}
            userEmail={session.user.email}
            storeInfo={{
                storeName: storeSettingsResult.data?.store_name ?? session.store.name,
                storeAddress: storeSettingsResult.data?.address ?? "",
                storePhone: storeSettingsResult.data?.phone ?? "",
            }}
        />
    )
}
