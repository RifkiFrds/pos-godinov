import { getProducts, getCategories } from "@/app/actions/products"
import { ProductsClient } from "@/components/products/ProductsClient"
import { getSessionOrRedirect } from "@/lib/auth"

export default async function ProductsPage() {
    const session = await getSessionOrRedirect()

    const [productsResult, categoriesResult] = await Promise.all([
        getProducts(session.store.id),
        getCategories(session.store.id),
    ])

    return (
        <ProductsClient
            initialProducts={productsResult.data}
            categories={categoriesResult.data}
            storeId={session.store.id}
        />
    )
}
