import { getExpenses } from "@/app/actions/expenses"
import { ExpensesClient } from "@/components/expenses/ExpensesClient"
import { getSessionOrRedirect } from "@/lib/auth"

export default async function ExpensesPage() {
    const session = await getSessionOrRedirect()
    const { data } = await getExpenses(session.store.id)

    return (
        <ExpensesClient
            initialExpenses={data}
            storeId={session.store.id}
        />
    )
}
