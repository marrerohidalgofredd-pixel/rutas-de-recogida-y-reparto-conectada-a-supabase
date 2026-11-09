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
      distancias: {
        Row: {
          km: number
          minutos: number
          zona_a: string
          zona_b: string
        }
        Insert: {
          km: number
          minutos: number
          zona_a: string
          zona_b: string
        }
        Update: {
          km?: number
          minutos?: number
          zona_a?: string
          zona_b?: string
        }
        Relationships: [
          {
            foreignKeyName: "distancias_zona_a_fkey"
            columns: ["zona_a"]
            isOneToOne: false
            referencedRelation: "zonas"
            referencedColumns: ["nombre"]
          },
          {
            foreignKeyName: "distancias_zona_b_fkey"
            columns: ["zona_b"]
            isOneToOne: false
            referencedRelation: "zonas"
            referencedColumns: ["nombre"]
          },
        ]
      }
      fechas: {
        Row: {
          estado: string
          fecha: string
          id: string
          lugares_restantes: number
          salida_id: string
        }
        Insert: {
          estado?: string
          fecha: string
          id?: string
          lugares_restantes: number
          salida_id: string
        }
        Update: {
          estado?: string
          fecha?: string
          id?: string
          lugares_restantes?: number
          salida_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fechas_salida_id_fkey"
            columns: ["salida_id"]
            isOneToOne: false
            referencedRelation: "salidas"
            referencedColumns: ["id"]
          },
        ]
      }
      hojas_ruta: {
        Row: {
          cerrada: boolean
          chofer_id: string | null
          conductor_guia: boolean
          created_at: string
          fecha_id: string
          guia_ids: string[]
          hora_salida_base: string
          id: string
          km_total: number
          minutos_volante: number
          paradas_ordenadas: Json
          vehiculo_id: string
        }
        Insert: {
          cerrada?: boolean
          chofer_id?: string | null
          conductor_guia?: boolean
          created_at?: string
          fecha_id: string
          guia_ids?: string[]
          hora_salida_base: string
          id?: string
          km_total?: number
          minutos_volante?: number
          paradas_ordenadas?: Json
          vehiculo_id: string
        }
        Update: {
          cerrada?: boolean
          chofer_id?: string | null
          conductor_guia?: boolean
          created_at?: string
          fecha_id?: string
          guia_ids?: string[]
          hora_salida_base?: string
          id?: string
          km_total?: number
          minutos_volante?: number
          paradas_ordenadas?: Json
          vehiculo_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hojas_ruta_chofer_id_fkey"
            columns: ["chofer_id"]
            isOneToOne: false
            referencedRelation: "personal"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hojas_ruta_fecha_id_fkey"
            columns: ["fecha_id"]
            isOneToOne: false
            referencedRelation: "fechas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hojas_ruta_vehiculo_id_fkey"
            columns: ["vehiculo_id"]
            isOneToOne: false
            referencedRelation: "vehiculos"
            referencedColumns: ["id"]
          },
        ]
      }
      operaciones: {
        Row: {
          clave: string
          created_at: string
          resultado: Json
        }
        Insert: {
          clave: string
          created_at?: string
          resultado: Json
        }
        Update: {
          clave?: string
          created_at?: string
          resultado?: Json
        }
        Relationships: []
      }
      paquetes: {
        Row: {
          cantidad: number
          costo: number
          fecha_id: string | null
          id: string
          kg_unitario: number
          punto_entrega: string
          tipo: string
        }
        Insert: {
          cantidad?: number
          costo?: number
          fecha_id?: string | null
          id?: string
          kg_unitario: number
          punto_entrega: string
          tipo: string
        }
        Update: {
          cantidad?: number
          costo?: number
          fecha_id?: string | null
          id?: string
          kg_unitario?: number
          punto_entrega?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "paquetes_fecha_id_fkey"
            columns: ["fecha_id"]
            isOneToOne: false
            referencedRelation: "fechas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "paquetes_punto_entrega_fkey"
            columns: ["punto_entrega"]
            isOneToOne: false
            referencedRelation: "zonas"
            referencedColumns: ["nombre"]
          },
        ]
      }
      personal: {
        Row: {
          conduce: boolean
          id: string
          nivel: string
          nombre: string
          tipo: string
          user_id: string | null
        }
        Insert: {
          conduce?: boolean
          id?: string
          nivel?: string
          nombre: string
          tipo: string
          user_id?: string | null
        }
        Update: {
          conduce?: boolean
          id?: string
          nivel?: string
          nombre?: string
          tipo?: string
          user_id?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          id: string
          nombre: string
        }
        Insert: {
          created_at?: string
          id: string
          nombre?: string
        }
        Update: {
          created_at?: string
          id?: string
          nombre?: string
        }
        Relationships: []
      }
      reservas: {
        Row: {
          caminante_id: string | null
          created_at: string
          estado: string
          fecha_id: string
          id: string
          lugares: number
          nombre_caminante: string
          retiene_hasta: string | null
          saldo_favor: number
          sena: number
          telefono: string
          zona_recogida: string
        }
        Insert: {
          caminante_id?: string | null
          created_at?: string
          estado?: string
          fecha_id: string
          id?: string
          lugares: number
          nombre_caminante?: string
          retiene_hasta?: string | null
          saldo_favor?: number
          sena?: number
          telefono?: string
          zona_recogida: string
        }
        Update: {
          caminante_id?: string | null
          created_at?: string
          estado?: string
          fecha_id?: string
          id?: string
          lugares?: number
          nombre_caminante?: string
          retiene_hasta?: string | null
          saldo_favor?: number
          sena?: number
          telefono?: string
          zona_recogida?: string
        }
        Relationships: [
          {
            foreignKeyName: "reservas_fecha_id_fkey"
            columns: ["fecha_id"]
            isOneToOne: false
            referencedRelation: "fechas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservas_zona_recogida_fkey"
            columns: ["zona_recogida"]
            isOneToOne: false
            referencedRelation: "zonas"
            referencedColumns: ["nombre"]
          },
        ]
      }
      salidas: {
        Row: {
          cupo: number
          descripcion: string
          dias: string[]
          duracion_dias: number
          duracion_horas: number
          exige_4x4: boolean
          hora_inicio: string
          id: string
          minimo: number
          nivel: string
          nombre: string
          precio: number
          punto_inicio: string
          umbral_pocos_cupos: number
        }
        Insert: {
          cupo: number
          descripcion?: string
          dias?: string[]
          duracion_dias?: number
          duracion_horas?: number
          exige_4x4?: boolean
          hora_inicio: string
          id?: string
          minimo: number
          nivel: string
          nombre: string
          precio: number
          punto_inicio: string
          umbral_pocos_cupos?: number
        }
        Update: {
          cupo?: number
          descripcion?: string
          dias?: string[]
          duracion_dias?: number
          duracion_horas?: number
          exige_4x4?: boolean
          hora_inicio?: string
          id?: string
          minimo?: number
          nivel?: string
          nombre?: string
          precio?: number
          punto_inicio?: string
          umbral_pocos_cupos?: number
        }
        Relationships: [
          {
            foreignKeyName: "salidas_punto_inicio_fkey"
            columns: ["punto_inicio"]
            isOneToOne: false
            referencedRelation: "zonas"
            referencedColumns: ["nombre"]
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
      vehiculos: {
        Row: {
          asientos: number
          carga_max: number
          costo_km: number
          es_4x4: boolean
          id: string
          km_ultimo_service: number
          nombre: string
          service_fecha: string | null
        }
        Insert: {
          asientos: number
          carga_max: number
          costo_km: number
          es_4x4?: boolean
          id?: string
          km_ultimo_service?: number
          nombre: string
          service_fecha?: string | null
        }
        Update: {
          asientos?: number
          carga_max?: number
          costo_km?: number
          es_4x4?: boolean
          id?: string
          km_ultimo_service?: number
          nombre?: string
          service_fecha?: string | null
        }
        Relationships: []
      }
      zonas: {
        Row: {
          nombre: string
          ripio: boolean
        }
        Insert: {
          nombre: string
          ripio?: boolean
        }
        Update: {
          nombre?: string
          ripio?: boolean
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      _op_guardar: { Args: { p_clave: string; p_res: Json }; Returns: Json }
      _op_previa: { Args: { p_clave: string }; Returns: Json }
      cancelar_reserva: {
        Args: { p_clave: string; p_reserva: string }
        Returns: Json
      }
      crear_reserva: {
        Args: {
          p_clave: string
          p_fecha: string
          p_lugares: number
          p_nombre: string
          p_telefono: string
          p_zona: string
        }
        Returns: Json
      }
      es_coord: { Args: never; Returns: boolean }
      es_staff: { Args: never; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      marcar_parada: {
        Args: { p_estado: string; p_hoja: string; p_reserva: string }
        Returns: Json
      }
      mi_personal_id: { Args: never; Returns: string }
      publicar_rutas: {
        Args: { p_clave: string; p_fecha: string; p_hojas: Json }
        Returns: Json
      }
      refrescar_estados: { Args: never; Returns: undefined }
      registrar_cierre: {
        Args: { p_clave: string; p_fecha: string }
        Returns: Json
      }
      registrar_sena: {
        Args: { p_clave: string; p_monto: number; p_reserva: string }
        Returns: Json
      }
      suspender_fecha: {
        Args: { p_clave: string; p_fecha: string }
        Returns: Json
      }
      ve_fecha: { Args: { _fecha: string }; Returns: boolean }
    }
    Enums: {
      app_role: "caminante" | "chofer" | "guia" | "coordinacion"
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
      app_role: ["caminante", "chofer", "guia", "coordinacion"],
    },
  },
} as const
