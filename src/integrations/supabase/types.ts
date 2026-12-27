export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      sakinah_entitlements: {
        Row: {
          expires_at: string
          granted_at: string
          invitation_id: string
          order_id: string
          owner_id: string
          package_id: string
          revoked_at: string | null
        }
        ComputedFields: never
        Insert: {
          expires_at: string
          granted_at: string
          invitation_id: string
          order_id: string
          owner_id: string
          package_id: string
          revoked_at?: string | null
        }
        Update: {
          expires_at?: string
          granted_at?: string
          invitation_id?: string
          order_id?: string
          owner_id?: string
          package_id?: string
          revoked_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sakinah_entitlements_invitation_id_fkey"
            columns: ["invitation_id"]
            isOneToOne: false
            referencedRelation: "sakinah_invitations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sakinah_entitlements_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "sakinah_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sakinah_entitlements_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "sakinah_packages"
            referencedColumns: ["id"]
          },
        ]
      }
      sakinah_invitations: {
        Row: {
          created_at: string
          id: string
          owner_id: string
          published_at: string | null
          published_data: Json | null
          slug: string
          wedding_data: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          owner_id: string
          published_at?: string | null
          published_data?: Json | null
          slug: string
          wedding_data?: NonNullable<Json>
        }
        Update: {
          created_at?: string
          id?: string
          owner_id?: string
          published_at?: string | null
          published_data?: Json | null
          slug?: string
          wedding_data?: NonNullable<Json>
        }
        Relationships: []
      }
      sakinah_orders: {
        Row: {
          amount_idr: number
          catalog_version: number
          checkout_url: string | null
          created_at: string
          currency: string
          id: string
          invitation_id: string
          owner_id: string
          package_id: string
          paid_at: string | null
          provider: string
          provider_expires_at: string | null
          provider_order_id: string | null
          provider_total_idr: number | null
          status: string
          unique_code: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_idr: number
          catalog_version: number
          checkout_url?: string | null
          created_at?: string
          currency?: string
          id?: string
          invitation_id: string
          owner_id: string
          package_id: string
          paid_at?: string | null
          provider?: string
          provider_expires_at?: string | null
          provider_order_id?: string | null
          provider_total_idr?: number | null
          status?: string
          unique_code?: number | null
          updated_at?: string
        }
        Update: {
          amount_idr?: number
          catalog_version?: number
          checkout_url?: string | null
          created_at?: string
          currency?: string
          id?: string
          invitation_id?: string
          owner_id?: string
          package_id?: string
          paid_at?: string | null
          provider?: string
          provider_expires_at?: string | null
          provider_order_id?: string | null
          provider_total_idr?: number | null
          status?: string
          unique_code?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sakinah_orders_invitation_id_fkey"
            columns: ["invitation_id"]
            isOneToOne: false
            referencedRelation: "sakinah_invitations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sakinah_orders_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "sakinah_packages"
            referencedColumns: ["id"]
          },
        ]
      }
      sakinah_packages: {
        Row: {
          amount_idr: number
          currency: string
          id: string
          version: number
        }
        ComputedFields: never
        Insert: {
          amount_idr: number
          currency?: string
          id: string
          version?: number
        }
        Update: {
          amount_idr?: number
          currency?: string
          id?: string
          version?: number
        }
        Relationships: []
      }
      sakinah_payment_events: {
        Row: {
          delivery_id: string
          event_type: string
          id: string
          order_id: string
          payload_hash: string
          provider: string
          received_at: string
        }
        ComputedFields: never
        Insert: {
          delivery_id: string
          event_type: string
          id?: string
          order_id: string
          payload_hash: string
          provider?: string
          received_at?: string
        }
        Update: {
          delivery_id?: string
          event_type?: string
          id?: string
          order_id?: string
          payload_hash?: string
          provider?: string
          received_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sakinah_payment_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "sakinah_orders"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      sakinah_attach_transaction: {
        Args: {
          p_code: number
          p_expires: string
          p_order: string
          p_total: number
          p_transaction: string
          p_url: string
        }
        Returns: boolean
      }
      sakinah_create_order: {
        Args: { p_invitation: string; p_owner: string; p_package: string }
        Returns: {
          amount_idr: number
          catalog_version: number
          checkout_url: string | null
          created_at: string
          currency: string
          id: string
          invitation_id: string
          owner_id: string
          package_id: string
          paid_at: string | null
          provider: string
          provider_expires_at: string | null
          provider_order_id: string | null
          provider_total_idr: number | null
          status: string
          unique_code: number | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "sakinah_orders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      sakinah_published_invitation: { Args: { p_slug: string }; Returns: Json }
      sakinah_reconcile_payment: {
        Args: {
          p_base: number
          p_code: number
          p_delivery: string
          p_event: string
          p_hash: string
          p_order: string
          p_total: number
          p_transaction: string
        }
        Returns: string
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
