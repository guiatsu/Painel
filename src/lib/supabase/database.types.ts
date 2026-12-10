export type Database = {
  public: {
    Tables: {
      service_lots: {
        Row: {
          id: number;
          owner_id: string;
          name: string;
          target_cents: number;
          grouping_mode: "automatic" | "manual";
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: never;
          owner_id?: string;
          name?: string;
          target_cents?: number;
          grouping_mode?: "automatic" | "manual";
          is_active?: boolean;
          created_at?: never;
        };
        Update: {
          id?: never;
          owner_id?: never;
          name?: string;
          target_cents?: number;
          grouping_mode?: "automatic" | "manual";
          is_active?: boolean;
          created_at?: never;
        };
        Relationships: [];
      };
      service_slips: {
        Row: {
          id: number;
          lot_id: number;
          owner_id: string;
          sequence: number;
          amount_cents: number;
          service_date: string | null;
          description: string | null;
          manual_group_id: number | null;
          created_at: string;
        };
        Insert: {
          id?: never;
          lot_id: number;
          owner_id?: string;
          sequence: number;
          amount_cents: number;
          service_date?: string | null;
          description?: string | null;
          manual_group_id?: number | null;
          created_at?: never;
        };
        Update: {
          id?: never;
          lot_id?: never;
          owner_id?: never;
          sequence?: never;
          amount_cents?: number;
          service_date?: string | null;
          description?: string | null;
          manual_group_id?: number | null;
          created_at?: never;
        };
        Relationships: [
          {
            foreignKeyName: "service_slips_lot_owner_fk";
            columns: ["lot_id", "owner_id"];
            isOneToOne: false;
            referencedRelation: "service_lots";
            referencedColumns: ["id", "owner_id"];
          },
        ];
      };
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
