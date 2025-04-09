
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      appointments: {
        Row: {
          id: string
          patient_id: string
          appointment_date: string
          appointment_type: string
          doctor_name: string | null
          notes: string | null
          status: string
          created_at: string
          updated_at: string
          doctor_id: string | null
        }
        Insert: {
          id?: string
          patient_id: string
          appointment_date: string
          appointment_type: string
          doctor_name?: string | null
          notes?: string | null
          status?: string
          created_at?: string
          updated_at?: string
          doctor_id?: string | null
        }
        Update: {
          id?: string
          patient_id?: string
          appointment_date?: string
          appointment_type?: string
          doctor_name?: string | null
          notes?: string | null
          status?: string
          created_at?: string
          updated_at?: string
          doctor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "appointments_patient_id_fkey"
            columns: ["patient_id"]
            referencedRelation: "patients"
            referencedColumns: ["id"]
          }
        ]
      }
      patients: {
        Row: {
          id: string
          first_name: string
          last_name: string
          gender: string | null
          date_of_birth: string | null
          contact_number: string | null
          email: string | null
          address: string | null
          created_at: string
          updated_at: string
          patient_type: string | null
        }
        Insert: {
          id?: string
          first_name: string
          last_name: string
          gender?: string | null
          date_of_birth?: string | null
          contact_number?: string | null
          email?: string | null
          address?: string | null
          created_at?: string
          updated_at?: string
          patient_type?: string | null
        }
        Update: {
          id?: string
          first_name?: string
          last_name?: string
          gender?: string | null
          date_of_birth?: string | null
          contact_number?: string | null
          email?: string | null
          address?: string | null
          created_at?: string
          updated_at?: string
          patient_type?: string | null
        }
        Relationships: []
      }
      wards: {
        Row: {
          id: string
          name: string
          capacity: number
          description: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          capacity: number
          description?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          capacity?: number
          description?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      beds: {
        Row: {
          id: string
          bed_number: string
          ward_id: string
          status: string
          notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          bed_number: string
          ward_id: string
          status: string
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          bed_number?: string
          ward_id?: string
          status?: string
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "beds_ward_id_fkey"
            columns: ["ward_id"]
            referencedRelation: "wards"
            referencedColumns: ["id"]
          }
        ]
      }
      doctors: {
        Row: {
          id: string
          name: string
          specialization: string
          department: string
          experience: number | null
          qualification: string | null
          contact_number: string | null
          email: string | null
          available_days: string[] | null
          consultation_fee: number | null
          created_at: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          name: string
          specialization: string
          department: string
          experience?: number | null
          qualification?: string | null
          contact_number?: string | null
          email?: string | null
          available_days?: string[] | null
          consultation_fee?: number | null
          created_at?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          name?: string
          specialization?: string
          department?: string
          experience?: number | null
          qualification?: string | null
          contact_number?: string | null
          email?: string | null
          available_days?: string[] | null
          consultation_fee?: number | null
          created_at?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      inventory_items: {
        Row: {
          id: string
          item_name: string
          category: string
          quantity: number
          unit: string
          unit_cost: number | null
          reorder_level: number | null
          supplier: string | null
          location: string | null
          expiry_date: string | null
          status: string
          notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          item_name: string
          category: string
          quantity?: number
          unit: string
          unit_cost?: number | null
          reorder_level?: number | null
          supplier?: string | null
          location?: string | null
          expiry_date?: string | null
          status?: string
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          item_name?: string
          category?: string
          quantity?: number
          unit?: string
          unit_cost?: number | null
          reorder_level?: number | null
          supplier?: string | null
          location?: string | null
          expiry_date?: string | null
          status?: string
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      medications: {
        Row: {
          id: string
          name: string
          description: string | null
          dosage: string | null
          price: number | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          dosage?: string | null
          price?: number | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          dosage?: string | null
          price?: number | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      other_facilities: {
        Row: {
          id: string
          name: string
          type: string
          location: string | null
          capacity: number | null
          status: string
          description: string | null
          created_at: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          name: string
          type: string
          location?: string | null
          capacity?: number | null
          status?: string
          description?: string | null
          created_at?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          name?: string
          type?: string
          location?: string | null
          capacity?: number | null
          status?: string
          description?: string | null
          created_at?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      prescriptions: {
        Row: {
          id: string
          patient_id: string
          doctor_id: string | null
          prescription_date: string
          diagnosis: string | null
          notes: string | null
          status: string
          created_at: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          patient_id: string
          doctor_id?: string | null
          prescription_date?: string
          diagnosis?: string | null
          notes?: string | null
          status?: string
          created_at?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          patient_id?: string
          doctor_id?: string | null
          prescription_date?: string
          diagnosis?: string | null
          notes?: string | null
          status?: string
          created_at?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "prescriptions_patient_id_fkey"
            columns: ["patient_id"]
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prescriptions_doctor_id_fkey"
            columns: ["doctor_id"]
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          }
        ]
      }
      prescription_items: {
        Row: {
          id: string
          prescription_id: string
          medication_id: string | null
          medication_name: string
          dosage: string
          frequency: string
          duration: string | null
          quantity: number
          instructions: string | null
          created_at: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          prescription_id: string
          medication_id?: string | null
          medication_name: string
          dosage: string
          frequency: string
          duration?: string | null
          quantity: number
          instructions?: string | null
          created_at?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          prescription_id?: string
          medication_id?: string | null
          medication_name?: string
          dosage?: string
          frequency?: string
          duration?: string | null
          quantity?: number
          instructions?: string | null
          created_at?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "prescription_items_prescription_id_fkey"
            columns: ["prescription_id"]
            referencedRelation: "prescriptions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prescription_items_medication_id_fkey"
            columns: ["medication_id"]
            referencedRelation: "medications"
            referencedColumns: ["id"]
          }
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
