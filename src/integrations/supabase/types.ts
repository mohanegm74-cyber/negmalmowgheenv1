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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      archive: {
        Row: {
          at: string
          data: Json
          dept_id: string | null
          id: string
          kind: string
          label: string
        }
        Insert: {
          at?: string
          data: Json
          dept_id?: string | null
          id: string
          kind: string
          label: string
        }
        Update: {
          at?: string
          data?: Json
          dept_id?: string | null
          id?: string
          kind?: string
          label?: string
        }
        Relationships: []
      }
      backups: {
        Row: {
          at: string
          auto: boolean
          data: string
          id: string
        }
        Insert: {
          at?: string
          auto?: boolean
          data: string
          id: string
        }
        Update: {
          at?: string
          auto?: boolean
          data?: string
          id?: string
        }
        Relationships: []
      }
      departments: {
        Row: {
          academic_year: string
          first_supervisor: string
          holidays: string[]
          id: string
          meeting_day: number
          meeting_freq: string
          name: string
          password: string
          saturday_work: boolean
        }
        Insert: {
          academic_year?: string
          first_supervisor?: string
          holidays?: string[]
          id: string
          meeting_day?: number
          meeting_freq?: string
          name: string
          password: string
          saturday_work?: boolean
        }
        Update: {
          academic_year?: string
          first_supervisor?: string
          holidays?: string[]
          id?: string
          meeting_day?: number
          meeting_freq?: string
          name?: string
          password?: string
          saturday_work?: boolean
        }
        Relationships: []
      }
      distributions: {
        Row: {
          created_at: string
          dept_id: string
          grid: Json
          id: string
          month: string
          sent: boolean
        }
        Insert: {
          created_at?: string
          dept_id: string
          grid?: Json
          id: string
          month?: string
          sent?: boolean
        }
        Update: {
          created_at?: string
          dept_id?: string
          grid?: Json
          id?: string
          month?: string
          sent?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "distributions_dept_id_fkey"
            columns: ["dept_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "distributions_dept_id_fkey"
            columns: ["dept_id"]
            isOneToOne: false
            referencedRelation: "public_directory"
            referencedColumns: ["id"]
          },
        ]
      }
      notices: {
        Row: {
          at: string
          dept_id: string
          id: string
          read: boolean
          text: string
        }
        Insert: {
          at?: string
          dept_id: string
          id: string
          read?: boolean
          text: string
        }
        Update: {
          at?: string
          dept_id?: string
          id?: string
          read?: boolean
          text?: string
        }
        Relationships: [
          {
            foreignKeyName: "notices_dept_id_fkey"
            columns: ["dept_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notices_dept_id_fkey"
            columns: ["dept_id"]
            isOneToOne: false
            referencedRelation: "public_directory"
            referencedColumns: ["id"]
          },
        ]
      }
      schools: {
        Row: {
          address: string
          dept_id: string
          id: string
          name: string
          phone: string
          type: string
        }
        Insert: {
          address?: string
          dept_id: string
          id: string
          name: string
          phone?: string
          type: string
        }
        Update: {
          address?: string
          dept_id?: string
          id?: string
          name?: string
          phone?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "schools_dept_id_fkey"
            columns: ["dept_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schools_dept_id_fkey"
            columns: ["dept_id"]
            isOneToOne: false
            referencedRelation: "public_directory"
            referencedColumns: ["id"]
          },
        ]
      }
      settings: {
        Row: {
          admin_name: string
          auto_backup: boolean
          copyright: string
          designer: string
          end_date: string
          followup_manager: string
          general_manager: string
          holidays: string[]
          id: boolean
          month: string
          start_date: string
        }
        Insert: {
          admin_name?: string
          auto_backup?: boolean
          copyright?: string
          designer?: string
          end_date?: string
          followup_manager?: string
          general_manager?: string
          holidays?: string[]
          id?: boolean
          month?: string
          start_date?: string
        }
        Update: {
          admin_name?: string
          auto_backup?: boolean
          copyright?: string
          designer?: string
          end_date?: string
          followup_manager?: string
          general_manager?: string
          holidays?: string[]
          id?: boolean
          month?: string
          start_date?: string
        }
        Relationships: []
      }
      supervisor_schools: {
        Row: {
          school_id: string
          supervisor_id: string
        }
        Insert: {
          school_id: string
          supervisor_id: string
        }
        Update: {
          school_id?: string
          supervisor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "supervisor_schools_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supervisor_schools_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "supervisors"
            referencedColumns: ["id"]
          },
        ]
      }
      supervisors: {
        Row: {
          code: string
          decision: string
          dept_id: string
          id: string
          job: string
          name: string
          national_id: string
          phone: string
          qual_date: string
          qualification: string
          work_days: number[]
        }
        Insert: {
          code?: string
          decision?: string
          dept_id: string
          id: string
          job?: string
          name: string
          national_id?: string
          phone?: string
          qual_date?: string
          qualification?: string
          work_days?: number[]
        }
        Update: {
          code?: string
          decision?: string
          dept_id?: string
          id?: string
          job?: string
          name?: string
          national_id?: string
          phone?: string
          qual_date?: string
          qualification?: string
          work_days?: number[]
        }
        Relationships: [
          {
            foreignKeyName: "supervisors_dept_id_fkey"
            columns: ["dept_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supervisors_dept_id_fkey"
            columns: ["dept_id"]
            isOneToOne: false
            referencedRelation: "public_directory"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      public_directory: {
        Row: {
          id: string | null
          name: string | null
        }
        Insert: {
          id?: string | null
          name?: string | null
        }
        Update: {
          id?: string | null
          name?: string | null
        }
        Relationships: []
      }
      public_login_settings: {
        Row: {
          admin_name: string | null
          copyright: string | null
          designer: string | null
          followup_manager: string | null
          general_manager: string | null
        }
        Insert: {
          admin_name?: string | null
          copyright?: string | null
          designer?: string | null
          followup_manager?: string | null
          general_manager?: string | null
        }
        Update: {
          admin_name?: string | null
          copyright?: string | null
          designer?: string | null
          followup_manager?: string | null
          general_manager?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      can_access_dept: { Args: { _dept_id: string }; Returns: boolean }
      current_department_id: { Args: never; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "dept"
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
    Enums: {
      app_role: ["admin", "dept"],
    },
  },
} as const
