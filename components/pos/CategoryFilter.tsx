"use client"

import { cn } from "@/lib/utils"
import type { Database } from "@/types/database.types"

type Category = Database["public"]["Tables"]["categories"]["Row"]

interface CategoryFilterProps {
    categories: Category[]
    activeId: string | null
    onSelect: (id: string | null) => void
}

export function CategoryFilter({ categories, activeId, onSelect }: CategoryFilterProps) {
    return (
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide -mx-1 px-1">
            <button
                onClick={() => onSelect(null)}
                className={cn(
                    "shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-all duration-150",
                    activeId === null
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "bg-card text-muted-foreground border border-border hover:bg-muted"
                )}
            >
                Semua
            </button>
            {categories.map((cat) => (
                <button
                    key={cat.id}
                    onClick={() => onSelect(cat.id === activeId ? null : cat.id)}
                    className={cn(
                        "shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-all duration-150",
                        cat.id === activeId
                            ? "bg-primary text-primary-foreground shadow-sm"
                            : "bg-card text-muted-foreground border border-border hover:bg-muted"
                    )}
                >
                    {cat.name}
                </button>
            ))}
        </div>
    )
}
