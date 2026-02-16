"use client"

import { Delete } from "lucide-react"
import { cn } from "@/lib/utils"

interface NumericKeypadProps {
    onInput: (value: string) => void
    onDelete: () => void
    onClear: () => void
}

const keys = [
    ["1", "2", "3"],
    ["4", "5", "6"],
    ["7", "8", "9"],
    ["C", "0", "⌫"],
] as const

export function NumericKeypad({ onInput, onDelete, onClear }: NumericKeypadProps) {
    const handleKey = (key: string) => {
        if (key === "⌫") {
            onDelete()
        } else if (key === "C") {
            onClear()
        } else {
            onInput(key)
        }
    }

    return (
        <div className="grid grid-cols-3 gap-2">
            {keys.flat().map((key) => (
                <button
                    key={key}
                    type="button"
                    onClick={() => handleKey(key)}
                    className={cn(
                        "flex items-center justify-center h-14 rounded-xl text-lg font-semibold transition-all duration-100 active:scale-95",
                        key === "C"
                            ? "bg-destructive/10 text-destructive hover:bg-destructive/20"
                            : key === "⌫"
                                ? "bg-muted text-muted-foreground hover:bg-muted-foreground/10"
                                : "bg-card border border-border text-foreground hover:bg-muted shadow-sm"
                    )}
                >
                    {key === "⌫" ? <Delete className="w-5 h-5" /> : key}
                </button>
            ))}
        </div>
    )
}
