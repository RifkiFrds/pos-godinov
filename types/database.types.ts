export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      stores: {
        Row: {
          id: string
          name: string
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          created_at?: string
        }
        Relationships: []
      }
      user_profiles: {
        Row: {
          id: string
          store_id: string
          role: "owner" | "cashier"
          created_at: string
        }
        Insert: {
          id: string
          store_id: string
          role: "owner" | "cashier"
          created_at?: string
        }
        Update: {
          id?: string
          store_id?: string
          role?: "owner" | "cashier"
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_profiles_store_id_fkey"
            columns: ["store_id"]
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_settings: {
        Row: {
          id: string
          store_id: string
          store_name: string
          address: string
          phone: string
          logo_url: string | null
          updated_at: string
        }
        Insert: {
          id?: string
          store_id: string
          store_name?: string
          address?: string
          phone?: string
          logo_url?: string | null
          updated_at?: string
        }
        Update: {
          id?: string
          store_id?: string
          store_name?: string
          address?: string
          phone?: string
          logo_url?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_settings_store_id_fkey"
            columns: ["store_id"]
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          id: string
          store_id: string
          name: string
          created_at: string
        }
        Insert: {
          id?: string
          store_id: string
          name: string
          created_at?: string
        }
        Update: {
          id?: string
          store_id?: string
          name?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "categories_store_id_fkey"
            columns: ["store_id"]
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          id: string
          store_id: string
          category_id: string | null
          name: string
          sku: string
          price: number
          cost_price: number
          stock: number
          image_url: string | null
          created_at: string
        }
        Insert: {
          id?: string
          store_id: string
          category_id?: string | null
          name: string
          sku: string
          price: number
          cost_price: number
          stock: number
          image_url?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          store_id?: string
          category_id?: string | null
          name?: string
          sku?: string
          price?: number
          cost_price?: number
          stock?: number
          image_url?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_store_id_fkey"
            columns: ["store_id"]
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      transactions: {
        Row: {
          id: string
          store_id: string
          user_id: string
          total: number
          paid_amount: number
          change_amount: number
          payment_method: string
          created_at: string
        }
        Insert: {
          id?: string
          store_id: string
          user_id: string
          total: number
          paid_amount: number
          change_amount: number
          payment_method?: string
          created_at?: string
        }
        Update: {
          id?: string
          store_id?: string
          user_id?: string
          total?: number
          paid_amount?: number
          change_amount?: number
          payment_method?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "transactions_store_id_fkey"
            columns: ["store_id"]
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      transaction_items: {
        Row: {
          id: string
          transaction_id: string
          product_id: string
          quantity: number
          price: number
          cost_price: number
          subtotal: number
        }
        Insert: {
          id?: string
          transaction_id: string
          product_id: string
          quantity: number
          price: number
          cost_price: number
          subtotal: number
        }
        Update: {
          id?: string
          transaction_id?: string
          product_id?: string
          quantity?: number
          price?: number
          cost_price?: number
          subtotal?: number
        }
        Relationships: [
          {
            foreignKeyName: "transaction_items_transaction_id_fkey"
            columns: ["transaction_id"]
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transaction_items_product_id_fkey"
            columns: ["product_id"]
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      expenses: {
        Row: {
          id: string
          store_id: string
          title: string
          amount: number
          category: string
          created_at: string
        }
        Insert: {
          id?: string
          store_id: string
          title: string
          amount: number
          category: string
          created_at?: string
        }
        Update: {
          id?: string
          store_id?: string
          title?: string
          amount?: number
          category?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "expenses_store_id_fkey"
            columns: ["store_id"]
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: Record<never, never>
    Functions: {
      create_pos_transaction: {
        Args: {
          p_paid_amount: number
          p_items: Json
        }
        Returns: {
          transaction_id: string
          change_amount: number
          total: number
        }[]
      }
    }
    Enums: Record<never, never>
    CompositeTypes: Record<never, never>
  }
}
