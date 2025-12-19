import { createBrowserClient } from '@supabase/ssr'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

// Auto-generated types from Supabase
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
      generations: {
        Row: {
          created_at: string | null
          duration_ms: number | null
          id: string
          model_used: string | null
          project_id: string | null
          prompt: string
          response_code: Json | null
          tokens_used: number | null
        }
        Insert: {
          created_at?: string | null
          duration_ms?: number | null
          id?: string
          model_used?: string | null
          project_id?: string | null
          prompt: string
          response_code?: Json | null
          tokens_used?: number | null
        }
        Update: {
          created_at?: string | null
          duration_ms?: number | null
          id?: string
          model_used?: string | null
          project_id?: string | null
          prompt?: string
          response_code?: Json | null
          tokens_used?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "generations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string | null
          credits: number | null
          credits_monthly: number | null
          credits_daily: number | null
          credits_rollover: number | null
          email: string
          full_name: string | null
          id: string
          subscription_tier: string | null
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string | null
          credits?: number | null
          credits_monthly?: number | null
          credits_daily?: number | null
          credits_rollover?: number | null
          email: string
          full_name?: string | null
          id: string
          subscription_tier?: string | null
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string | null
          credits?: number | null
          credits_monthly?: number | null
          credits_daily?: number | null
          credits_rollover?: number | null
          email?: string
          full_name?: string | null
          id?: string
          subscription_tier?: string | null
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
        }
        Relationships: []
      }
      credit_transactions: {
        Row: {
          id: string
          user_id: string
          amount: number
          transaction_type: string
          balance_after: number
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          amount: number
          transaction_type: string
          balance_after: number
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          amount?: number
          transaction_type?: string
          balance_after?: number
          created_at?: string
        }
        Relationships: []
      }
      projects: {
        Row: {
          created_at: string | null
          description: string | null
          generated_code: Json | null
          github_repo: string | null
          id: string
          initial_prompt: string | null
          name: string
          preview_url: string | null
          production_url: string | null
          status: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          generated_code?: Json | null
          github_repo?: string | null
          id?: string
          initial_prompt?: string | null
          name: string
          preview_url?: string | null
          production_url?: string | null
          status?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          description?: string | null
          generated_code?: Json | null
          github_repo?: string | null
          id?: string
          initial_prompt?: string | null
          name?: string
          preview_url?: string | null
          production_url?: string | null
          status?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      templates: {
        Row: {
          base_code: Json | null
          category: string
          created_at: string | null
          description: string | null
          id: string
          is_premium: boolean | null
          name: string
          preview_image: string | null
          usage_count: number | null
        }
        Insert: {
          base_code?: Json | null
          category: string
          created_at?: string | null
          description?: string | null
          id?: string
          is_premium?: boolean | null
          name: string
          preview_image?: string | null
          usage_count?: number | null
        }
        Update: {
          base_code?: Json | null
          category?: string
          created_at?: string | null
          description?: string | null
          id?: string
          is_premium?: boolean | null
          name?: string
          preview_image?: string | null
          usage_count?: number | null
        }
        Relationships: []
      }
      user_github_connections: {
        Row: {
          id: string
          user_id: string
          access_token: string
          github_user_id: string
          github_username: string
          github_email: string | null
          github_avatar_url: string | null
          scopes: string[]
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          access_token: string
          github_user_id: string
          github_username: string
          github_email?: string | null
          github_avatar_url?: string | null
          scopes?: string[]
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          access_token?: string
          github_user_id?: string
          github_username?: string
          github_email?: string | null
          github_avatar_url?: string | null
          scopes?: string[]
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      github_repositories: {
        Row: {
          id: string
          project_id: string
          user_id: string
          github_repo_id: number
          github_repo_name: string
          github_repo_full_name: string
          github_repo_url: string
          is_private: boolean
          last_push_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          project_id: string
          user_id: string
          github_repo_id: number
          github_repo_name: string
          github_repo_full_name: string
          github_repo_url: string
          is_private?: boolean
          last_push_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          project_id?: string
          user_id?: string
          github_repo_id?: number
          github_repo_name?: string
          github_repo_full_name?: string
          github_repo_url?: string
          is_private?: boolean
          last_push_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "github_repositories_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "github_repositories_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      user_vercel_connections: {
        Row: {
          id: string
          user_id: string
          access_token: string
          token_type: string | null
          vercel_user_id: string | null
          vercel_team_id: string | null
          installation_id: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          access_token: string
          token_type?: string | null
          vercel_user_id?: string | null
          vercel_team_id?: string | null
          installation_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          access_token?: string
          token_type?: string | null
          vercel_user_id?: string | null
          vercel_team_id?: string | null
          installation_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      vercel_deployments: {
        Row: {
          id: string
          project_id: string
          user_id: string
          vercel_project_id: string | null
          vercel_project_name: string | null
          vercel_deployment_id: string | null
          vercel_deployment_url: string | null
          vercel_production_url: string | null
          status: string | null
          error_message: string | null
          build_logs: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          project_id: string
          user_id: string
          vercel_project_id?: string | null
          vercel_project_name?: string | null
          vercel_deployment_id?: string | null
          vercel_deployment_url?: string | null
          vercel_production_url?: string | null
          status?: string | null
          error_message?: string | null
          build_logs?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          project_id?: string
          user_id?: string
          vercel_project_id?: string | null
          vercel_project_name?: string | null
          vercel_deployment_id?: string | null
          vercel_deployment_url?: string | null
          vercel_production_url?: string | null
          status?: string | null
          error_message?: string | null
          build_logs?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "vercel_deployments_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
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

// Singleton pattern - only create ONE client instance to avoid
// "Multiple GoTrueClient instances detected" warning
let browserClient: ReturnType<typeof createBrowserClient<Database>> | null = null

// Browser client for client-side auth (singleton pattern)
export const createSupabaseBrowser = () => {
  // Return existing client if already created
  if (browserClient) {
    console.log('[Supabase] Reusing existing browser client')
    return browserClient
  }

  console.log('[Supabase] Creating new browser client')
  browserClient = createBrowserClient<Database>(supabaseUrl, supabaseKey)
  return browserClient
}

// Legacy export removed to prevent multiple client instances
// Use createSupabaseBrowser() instead