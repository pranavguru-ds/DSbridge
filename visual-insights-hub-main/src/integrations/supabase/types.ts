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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      custom_fields: {
        Row: {
          created_at: string
          currency_options: Json
          display_in_table: boolean
          field_key: string
          field_label: string
          field_type: string
          id: string
          is_enabled: boolean
          options: Json
          sort_order: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          currency_options?: Json
          display_in_table?: boolean
          field_key: string
          field_label: string
          field_type: string
          id?: string
          is_enabled?: boolean
          options?: Json
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          currency_options?: Json
          display_in_table?: boolean
          field_key?: string
          field_label?: string
          field_type?: string
          id?: string
          is_enabled?: boolean
          options?: Json
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      db_script_types: {
        Row: {
          created_at: string
          id: string
          is_enabled: boolean
          script_type: string
          sort_order: number
          source_db_tech: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_enabled?: boolean
          script_type: string
          sort_order?: number
          source_db_tech: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_enabled?: boolean
          script_type?: string
          sort_order?: number
          source_db_tech?: string
          updated_at?: string
        }
        Relationships: []
      }
      delivery_projects: {
        Row: {
          amount: number | null
          closed_won_date: string
          contact_name: string | null
          created_at: string
          currency_type: Database["public"]["Enums"]["currency_type"]
          deal_name: string
          id: string
          opportunity_id: string
          partner: string
          project_manager_id: string | null
          status: string
          updated_at: string
        }
        Insert: {
          amount?: number | null
          closed_won_date?: string
          contact_name?: string | null
          created_at?: string
          currency_type?: Database["public"]["Enums"]["currency_type"]
          deal_name: string
          id?: string
          opportunity_id: string
          partner: string
          project_manager_id?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number | null
          closed_won_date?: string
          contact_name?: string | null
          created_at?: string
          currency_type?: Database["public"]["Enums"]["currency_type"]
          deal_name?: string
          id?: string
          opportunity_id?: string
          partner?: string
          project_manager_id?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      delivery_scripts: {
        Row: {
          approved_by: string | null
          approved_count: number
          approved_date: string | null
          created_at: string
          delivered_count: number
          delivery_project_id: string
          id: string
          invoiced_count: number
          planned_count: number
          remarks: string | null
          script_type: string
          updated_at: string
        }
        Insert: {
          approved_by?: string | null
          approved_count?: number
          approved_date?: string | null
          created_at?: string
          delivered_count?: number
          delivery_project_id: string
          id?: string
          invoiced_count?: number
          planned_count?: number
          remarks?: string | null
          script_type: string
          updated_at?: string
        }
        Update: {
          approved_by?: string | null
          approved_count?: number
          approved_date?: string | null
          created_at?: string
          delivered_count?: number
          delivery_project_id?: string
          id?: string
          invoiced_count?: number
          planned_count?: number
          remarks?: string | null
          script_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "delivery_scripts_delivery_project_id_fkey"
            columns: ["delivery_project_id"]
            isOneToOne: false
            referencedRelation: "delivery_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      dropdown_options: {
        Row: {
          created_at: string
          field_type: Database["public"]["Enums"]["dropdown_field_type"]
          id: string
          is_enabled: boolean
          label: string
          sort_order: number
          updated_at: string
          value: string
        }
        Insert: {
          created_at?: string
          field_type: Database["public"]["Enums"]["dropdown_field_type"]
          id?: string
          is_enabled?: boolean
          label: string
          sort_order?: number
          updated_at?: string
          value: string
        }
        Update: {
          created_at?: string
          field_type?: Database["public"]["Enums"]["dropdown_field_type"]
          id?: string
          is_enabled?: boolean
          label?: string
          sort_order?: number
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      etl_script_types: {
        Row: {
          created_at: string
          etl_tech: string
          id: string
          is_enabled: boolean
          script_type: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          etl_tech: string
          id?: string
          is_enabled?: boolean
          script_type: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          etl_tech?: string
          id?: string
          is_enabled?: boolean
          script_type?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      invoice_settings: {
        Row: {
          created_at: string
          id: string
          setting_key: string
          setting_value: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          setting_key: string
          setting_value?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          setting_key?: string
          setting_value?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      invoices: {
        Row: {
          bank_account_name: string | null
          bank_account_number: string | null
          bank_address: string | null
          bank_name: string | null
          bank_routing_number: string | null
          bank_swift_code: string | null
          bill_to_address: string | null
          created_at: string
          created_by: string | null
          currency_type: Database["public"]["Enums"]["currency_type"]
          due_date: string
          id: string
          invoice_date: string
          invoice_no: string
          line_items: Json
          notes: string | null
          opportunity_id: string | null
          opportunity_name: string
          ship_to_address: string | null
          status: Database["public"]["Enums"]["invoice_status"]
          subtotal: number
          terms: string | null
          total: number
          updated_at: string
        }
        Insert: {
          bank_account_name?: string | null
          bank_account_number?: string | null
          bank_address?: string | null
          bank_name?: string | null
          bank_routing_number?: string | null
          bank_swift_code?: string | null
          bill_to_address?: string | null
          created_at?: string
          created_by?: string | null
          currency_type?: Database["public"]["Enums"]["currency_type"]
          due_date: string
          id?: string
          invoice_date?: string
          invoice_no: string
          line_items?: Json
          notes?: string | null
          opportunity_id?: string | null
          opportunity_name: string
          ship_to_address?: string | null
          status?: Database["public"]["Enums"]["invoice_status"]
          subtotal?: number
          terms?: string | null
          total?: number
          updated_at?: string
        }
        Update: {
          bank_account_name?: string | null
          bank_account_number?: string | null
          bank_address?: string | null
          bank_name?: string | null
          bank_routing_number?: string | null
          bank_swift_code?: string | null
          bill_to_address?: string | null
          created_at?: string
          created_by?: string | null
          currency_type?: Database["public"]["Enums"]["currency_type"]
          due_date?: string
          id?: string
          invoice_date?: string
          invoice_no?: string
          line_items?: Json
          notes?: string | null
          opportunity_id?: string | null
          opportunity_name?: string
          ship_to_address?: string | null
          status?: Database["public"]["Enums"]["invoice_status"]
          subtotal?: number
          terms?: string | null
          total?: number
          updated_at?: string
        }
        Relationships: []
      }
      opportunities: {
        Row: {
          amount: number | null
          closing_date: string | null
          comments: string | null
          contact_name: string
          created_at: string
          created_by: string | null
          currency_type: Database["public"]["Enums"]["currency_type"]
          custom_fields_data: Json
          deal_name: string
          deal_type: string
          id: string
          opening_date: string
          partner: string
          partner_relations_email: string | null
          platform: string
          product_type: string
          source_db_scripts: Json | null
          source_db_tech: string | null
          source_etl_scripts: Json | null
          source_etl_tech: string | null
          stage: string
          target_db_scripts: Json | null
          target_db_tech: string | null
          target_etl_scripts: Json | null
          target_etl_tech: string | null
          total_script_count: number | null
          updated_at: string
        }
        Insert: {
          amount?: number | null
          closing_date?: string | null
          comments?: string | null
          contact_name: string
          created_at?: string
          created_by?: string | null
          currency_type?: Database["public"]["Enums"]["currency_type"]
          custom_fields_data?: Json
          deal_name: string
          deal_type?: string
          id?: string
          opening_date?: string
          partner: string
          partner_relations_email?: string | null
          platform: string
          product_type: string
          source_db_scripts?: Json | null
          source_db_tech?: string | null
          source_etl_scripts?: Json | null
          source_etl_tech?: string | null
          stage?: string
          target_db_scripts?: Json | null
          target_db_tech?: string | null
          target_etl_scripts?: Json | null
          target_etl_tech?: string | null
          total_script_count?: number | null
          updated_at?: string
        }
        Update: {
          amount?: number | null
          closing_date?: string | null
          comments?: string | null
          contact_name?: string
          created_at?: string
          created_by?: string | null
          currency_type?: Database["public"]["Enums"]["currency_type"]
          custom_fields_data?: Json
          deal_name?: string
          deal_type?: string
          id?: string
          opening_date?: string
          partner?: string
          partner_relations_email?: string | null
          platform?: string
          product_type?: string
          source_db_scripts?: Json | null
          source_db_tech?: string | null
          source_etl_scripts?: Json | null
          source_etl_tech?: string | null
          stage?: string
          target_db_scripts?: Json | null
          target_db_tech?: string | null
          target_etl_scripts?: Json | null
          target_etl_tech?: string | null
          total_script_count?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      page_access: {
        Row: {
          created_at: string
          has_access: boolean
          id: string
          page_name: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          has_access?: boolean
          id?: string
          page_name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          has_access?: boolean
          id?: string
          page_name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          deleted_at: string | null
          email: string
          full_name: string | null
          id: string
          is_enabled: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          deleted_at?: string | null
          email: string
          full_name?: string | null
          id?: string
          is_enabled?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          email?: string
          full_name?: string | null
          id?: string
          is_enabled?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      proposals: {
        Row: {
          avg_per_object_effort: number
          created_at: string
          created_by: string | null
          customer: string
          fte_required: number
          grand_total: number
          id: string
          is_latest: boolean
          opportunity_id: string
          partner: string
          person_days: number
          person_months: number
          pricing_config: Json
          project_months: number
          scope: string | null
          scope_date: string
          scope_items: Json
          technology_summaries: Json
          total_license_cost: number
          total_manual_effort_hours: number
          total_object_count: number
          total_per_object_cost: number
          total_professional_service_cost: number
          updated_at: string
          version_number: number
        }
        Insert: {
          avg_per_object_effort?: number
          created_at?: string
          created_by?: string | null
          customer: string
          fte_required?: number
          grand_total?: number
          id?: string
          is_latest?: boolean
          opportunity_id: string
          partner: string
          person_days?: number
          person_months?: number
          pricing_config?: Json
          project_months?: number
          scope?: string | null
          scope_date?: string
          scope_items?: Json
          technology_summaries?: Json
          total_license_cost?: number
          total_manual_effort_hours?: number
          total_object_count?: number
          total_per_object_cost?: number
          total_professional_service_cost?: number
          updated_at?: string
          version_number?: number
        }
        Update: {
          avg_per_object_effort?: number
          created_at?: string
          created_by?: string | null
          customer?: string
          fte_required?: number
          grand_total?: number
          id?: string
          is_latest?: boolean
          opportunity_id?: string
          partner?: string
          person_days?: number
          person_months?: number
          pricing_config?: Json
          project_months?: number
          scope?: string | null
          scope_date?: string
          scope_items?: Json
          technology_summaries?: Json
          total_license_cost?: number
          total_manual_effort_hours?: number
          total_object_count?: number
          total_per_object_cost?: number
          total_professional_service_cost?: number
          updated_at?: string
          version_number?: number
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_page_access: {
        Args: { _page_name: string; _user_id: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      initialize_page_access_for_user: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: undefined
      }
      is_user_enabled: { Args: { _user_id: string }; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "user" | "sales" | "project_manager"
      currency_type:
        | "USD"
        | "EUR"
        | "GBP"
        | "INR"
        | "AUD"
        | "CAD"
        | "JPY"
        | "CNY"
      dropdown_field_type:
        | "partner"
        | "product_type"
        | "platform"
        | "source_db_tech"
        | "target_db_tech"
        | "source_etl_tech"
        | "target_etl_tech"
        | "stage"
        | "deal_type"
      invoice_status: "draft" | "sent" | "paid" | "overdue"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user", "sales", "project_manager"],
      currency_type: ["USD", "EUR", "GBP", "INR", "AUD", "CAD", "JPY", "CNY"],
      dropdown_field_type: [
        "partner",
        "product_type",
        "platform",
        "source_db_tech",
        "target_db_tech",
        "source_etl_tech",
        "target_etl_tech",
        "stage",
        "deal_type",
      ],
      invoice_status: ["draft", "sent", "paid", "overdue"],
    },
  },
} as const
