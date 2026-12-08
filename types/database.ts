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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      acquisition_links: {
        Row: {
          active: boolean
          assigned_to_id: string | null
          campaign_name: string | null
          channel: string
          created_at: string
          created_by: string | null
          disabled_at: string | null
          event_name: string | null
          form_version_id: string | null
          id: string
          name: string
          organization_id: string
          referring_employee_id: string | null
          submission_count: number
          token: string
          updated_at: string
          visit_count: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          assigned_to_id?: string | null
          campaign_name?: string | null
          channel: string
          created_at?: string
          created_by?: string | null
          disabled_at?: string | null
          event_name?: string | null
          form_version_id?: string | null
          id?: string
          name: string
          organization_id: string
          referring_employee_id?: string | null
          submission_count?: number
          token: string
          updated_at?: string
          visit_count?: number
        }
        Update: {
          active?: boolean
          assigned_to_id?: string | null
          campaign_name?: string | null
          channel?: string
          created_at?: string
          created_by?: string | null
          disabled_at?: string | null
          event_name?: string | null
          form_version_id?: string | null
          id?: string
          name?: string
          organization_id?: string
          referring_employee_id?: string | null
          submission_count?: number
          token?: string
          updated_at?: string
          visit_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "acquisition_links_assigned_to_id_organization_id_fkey"
            columns: ["assigned_to_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "acquisition_links_form_version_id_organization_id_fkey"
            columns: ["form_version_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "engagement_form_versions"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "acquisition_links_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "acquisition_links_referring_employee_id_organization_id_fkey"
            columns: ["referring_employee_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id", "organization_id"]
          },
        ]
      }
      activities: {
        Row: {
          body: string | null
          client_id: string | null
          created_at: string
          created_by: string | null
          details: NonNullable<Json>
          id: string
          kind: string
          lead_id: string | null
          occurred_at: string
          opportunity_id: string | null
          organization_id: string
          quote_id: string | null
          subject: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          details?: NonNullable<Json>
          id?: string
          kind: string
          lead_id?: string | null
          occurred_at?: string
          opportunity_id?: string | null
          organization_id: string
          quote_id?: string | null
          subject: string
        }
        Update: {
          body?: string | null
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          details?: NonNullable<Json>
          id?: string
          kind?: string
          lead_id?: string | null
          occurred_at?: string
          opportunity_id?: string | null
          organization_id?: string
          quote_id?: string | null
          subject?: string
        }
        Relationships: [
          {
            foreignKeyName: "activities_client_id_organization_id_fkey"
            columns: ["client_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "activities_lead_id_organization_id_fkey"
            columns: ["lead_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "activities_opportunity_id_organization_id_fkey"
            columns: ["opportunity_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "sales_opportunities"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "activities_organization_id_created_by_fkey"
            columns: ["organization_id", "created_by"]
            isOneToOne: false
            referencedRelation: "memberships"
            referencedColumns: ["organization_id", "user_id"]
          },
          {
            foreignKeyName: "activities_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_quote_id_organization_id_fkey"
            columns: ["quote_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id", "organization_id"]
          },
        ]
      }
      approval_decisions: {
        Row: {
          action: string
          actor_id: string | null
          approval_id: string
          assignee_id: string | null
          comment: string | null
          created_at: string
          id: string
          organization_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          approval_id: string
          assignee_id?: string | null
          comment?: string | null
          created_at?: string
          id?: string
          organization_id: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          approval_id?: string
          assignee_id?: string | null
          comment?: string | null
          created_at?: string
          id?: string
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "approval_decisions_approval_id_organization_id_fkey"
            columns: ["approval_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "approvals"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "approval_decisions_organization_id_assignee_id_fkey"
            columns: ["organization_id", "assignee_id"]
            isOneToOne: false
            referencedRelation: "memberships"
            referencedColumns: ["organization_id", "user_id"]
          },
          {
            foreignKeyName: "approval_decisions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      approvals: {
        Row: {
          approver_id: string | null
          created_at: string
          decided_at: string | null
          description: string | null
          due_date: string | null
          framework_id: string | null
          gate_id: string | null
          id: string
          organization_id: string
          priority: string
          project_id: string | null
          requested_by: string | null
          status: string
          submitted_at: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approver_id?: string | null
          created_at?: string
          decided_at?: string | null
          description?: string | null
          due_date?: string | null
          framework_id?: string | null
          gate_id?: string | null
          id?: string
          organization_id: string
          priority?: string
          project_id?: string | null
          requested_by?: string | null
          status?: string
          submitted_at?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          approver_id?: string | null
          created_at?: string
          decided_at?: string | null
          description?: string | null
          due_date?: string | null
          framework_id?: string | null
          gate_id?: string | null
          id?: string
          organization_id?: string
          priority?: string
          project_id?: string | null
          requested_by?: string | null
          status?: string
          submitted_at?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "approvals_framework_id_organization_id_fkey"
            columns: ["framework_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "frameworks"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "approvals_gate_id_organization_id_fkey"
            columns: ["gate_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "governance_gates"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "approvals_organization_id_approver_id_fkey"
            columns: ["organization_id", "approver_id"]
            isOneToOne: false
            referencedRelation: "memberships"
            referencedColumns: ["organization_id", "user_id"]
          },
          {
            foreignKeyName: "approvals_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approvals_project_id_organization_id_fkey"
            columns: ["project_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id", "organization_id"]
          },
        ]
      }
      audit_events: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          id: string
          new_value: Json | null
          old_value: Json | null
          organization_id: string | null
          resource: string
          resource_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          id?: string
          new_value?: Json | null
          old_value?: Json | null
          organization_id?: string | null
          resource: string
          resource_id?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          id?: string
          new_value?: Json | null
          old_value?: Json | null
          organization_id?: string | null
          resource?: string
          resource_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_events_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      automation_rules: {
        Row: {
          action_config: NonNullable<Json>
          action_type: string
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          integration_connection_id: string | null
          last_run_at: string | null
          name: string
          organization_id: string
          run_count: number
          status: string
          trigger_config: NonNullable<Json>
          trigger_type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          action_config?: NonNullable<Json>
          action_type?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          integration_connection_id?: string | null
          last_run_at?: string | null
          name: string
          organization_id: string
          run_count?: number
          status?: string
          trigger_config?: NonNullable<Json>
          trigger_type?: string
          updated_at?: string
        }
        Update: {
          action_config?: NonNullable<Json>
          action_type?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          integration_connection_id?: string | null
          last_run_at?: string | null
          name?: string
          organization_id?: string
          run_count?: number
          status?: string
          trigger_config?: NonNullable<Json>
          trigger_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "automation_rules_integration_connection_id_organization_id_fkey"
            columns: ["integration_connection_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "integration_connections"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "automation_rules_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      automation_runs: {
        Row: {
          completed_at: string | null
          created_at: string
          error_message: string | null
          id: string
          input: NonNullable<Json>
          integration_event_id: number | null
          organization_id: string
          output: Json | null
          rule_id: string
          started_at: string | null
          status: string
          trigger_type: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          error_message?: string | null
          id?: string
          input?: NonNullable<Json>
          integration_event_id?: number | null
          organization_id: string
          output?: Json | null
          rule_id: string
          started_at?: string | null
          status?: string
          trigger_type: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          error_message?: string | null
          id?: string
          input?: NonNullable<Json>
          integration_event_id?: number | null
          organization_id?: string
          output?: Json | null
          rule_id?: string
          started_at?: string | null
          status?: string
          trigger_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "automation_runs_integration_event_id_fkey"
            columns: ["integration_event_id"]
            isOneToOne: false
            referencedRelation: "integration_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automation_runs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automation_runs_rule_id_organization_id_fkey"
            columns: ["rule_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "automation_rules"
            referencedColumns: ["id", "organization_id"]
          },
        ]
      }
      automation_schedules: {
        Row: {
          created_at: string
          enabled: boolean
          id: string
          interval_minutes: number
          last_enqueued_at: string | null
          next_run_at: string
          organization_id: string
          rule_id: string
          timezone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enabled?: boolean
          id?: string
          interval_minutes: number
          last_enqueued_at?: string | null
          next_run_at: string
          organization_id: string
          rule_id: string
          timezone?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          enabled?: boolean
          id?: string
          interval_minutes?: number
          last_enqueued_at?: string | null
          next_run_at?: string
          organization_id?: string
          rule_id?: string
          timezone?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "automation_schedules_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automation_schedules_rule_id_organization_id_fkey"
            columns: ["rule_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "automation_rules"
            referencedColumns: ["id", "organization_id"]
          },
        ]
      }
      background_jobs: {
        Row: {
          attempts: number
          created_at: string
          id: number
          idempotency_key: string
          job_type: string
          last_error: string | null
          locked_at: string | null
          locked_by: string | null
          max_attempts: number
          organization_id: string
          payload: NonNullable<Json>
          priority: number
          rule_id: string
          run_at: string
          run_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          created_at?: string
          id?: never
          idempotency_key: string
          job_type?: string
          last_error?: string | null
          locked_at?: string | null
          locked_by?: string | null
          max_attempts?: number
          organization_id: string
          payload?: NonNullable<Json>
          priority?: number
          rule_id: string
          run_at?: string
          run_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          attempts?: number
          created_at?: string
          id?: never
          idempotency_key?: string
          job_type?: string
          last_error?: string | null
          locked_at?: string | null
          locked_by?: string | null
          max_attempts?: number
          organization_id?: string
          payload?: NonNullable<Json>
          priority?: number
          rule_id?: string
          run_at?: string
          run_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "background_jobs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "background_jobs_rule_id_organization_id_fkey"
            columns: ["rule_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "automation_rules"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "background_jobs_run_id_organization_id_fkey"
            columns: ["run_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "automation_runs"
            referencedColumns: ["id", "organization_id"]
          },
        ]
      }
      billing_notice_emails: {
        Row: {
          attempts: number
          body: string
          created_at: string
          id: string
          organization_id: string
          quote_id: string | null
          sent_at: string | null
          subject: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          body: string
          created_at?: string
          id?: string
          organization_id: string
          quote_id?: string | null
          sent_at?: string | null
          subject: string
          user_id: string
        }
        Update: {
          attempts?: number
          body?: string
          created_at?: string
          id?: string
          organization_id?: string
          quote_id?: string | null
          sent_at?: string | null
          subject?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "billing_notice_emails_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      billing_plan_items: {
        Row: {
          approval_reminded_at: string | null
          approved_at: string | null
          approved_by: string | null
          attention_code: string | null
          attention_detail: string | null
          attention_notified_at: string | null
          bill_on: string
          cancelled_reason: string | null
          created_at: string
          id: string
          kind: string
          month_number: number
          organization_id: string
          plan_id: string
          quote_id: string
          reminders_pause_reason: string | null
          reminders_paused_at: string | null
          reminders_paused_by: string | null
          send_attempts: number
          send_lease_until: string | null
          status: string
          system_issued_at: string | null
        }
        ComputedFields: never
        Insert: {
          approval_reminded_at?: string | null
          approved_at?: string | null
          approved_by?: string | null
          attention_code?: string | null
          attention_detail?: string | null
          attention_notified_at?: string | null
          bill_on: string
          cancelled_reason?: string | null
          created_at?: string
          id?: string
          kind: string
          month_number: number
          organization_id: string
          plan_id: string
          quote_id: string
          reminders_pause_reason?: string | null
          reminders_paused_at?: string | null
          reminders_paused_by?: string | null
          send_attempts?: number
          send_lease_until?: string | null
          status?: string
          system_issued_at?: string | null
        }
        Update: {
          approval_reminded_at?: string | null
          approved_at?: string | null
          approved_by?: string | null
          attention_code?: string | null
          attention_detail?: string | null
          attention_notified_at?: string | null
          bill_on?: string
          cancelled_reason?: string | null
          created_at?: string
          id?: string
          kind?: string
          month_number?: number
          organization_id?: string
          plan_id?: string
          quote_id?: string
          reminders_pause_reason?: string | null
          reminders_paused_at?: string | null
          reminders_paused_by?: string | null
          send_attempts?: number
          send_lease_until?: string | null
          status?: string
          system_issued_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "billing_plan_items_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_plan_items_plan_id_organization_id_fkey"
            columns: ["plan_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "billing_plans"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "billing_plan_items_plan_id_quote_id_fkey"
            columns: ["plan_id", "quote_id"]
            isOneToOne: false
            referencedRelation: "billing_plans"
            referencedColumns: ["id", "quote_id"]
          },
          {
            foreignKeyName: "billing_plan_items_quote_id_organization_id_fkey"
            columns: ["quote_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id", "organization_id"]
          },
        ]
      }
      billing_plans: {
        Row: {
          client_id: string | null
          created_at: string
          id: string
          organization_id: string
          quote_id: string
          readiness_override_at: string | null
          readiness_override_by: string | null
          readiness_override_reason: string | null
          start_date: string | null
          status: string
          status_reason: string | null
          term_months: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          created_at?: string
          id?: string
          organization_id: string
          quote_id: string
          readiness_override_at?: string | null
          readiness_override_by?: string | null
          readiness_override_reason?: string | null
          start_date?: string | null
          status?: string
          status_reason?: string | null
          term_months?: number | null
          updated_at?: string
        }
        Update: {
          client_id?: string | null
          created_at?: string
          id?: string
          organization_id?: string
          quote_id?: string
          readiness_override_at?: string | null
          readiness_override_by?: string | null
          readiness_override_reason?: string | null
          start_date?: string | null
          status?: string
          status_reason?: string | null
          term_months?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "billing_plans_client_id_organization_id_fkey"
            columns: ["client_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "billing_plans_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_plans_quote_id_organization_id_fkey"
            columns: ["quote_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id", "organization_id"]
          },
        ]
      }
      billing_reminders: {
        Row: {
          attempts: number
          balance_at_send: number | null
          claimed_until: string | null
          created_at: string
          id: string
          invoice_id: string
          organization_id: string
          pdf_sha256: string | null
          sent_at: string | null
          sequence: number
          subject: string | null
          to_address: string | null
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          balance_at_send?: number | null
          claimed_until?: string | null
          created_at?: string
          id?: string
          invoice_id: string
          organization_id: string
          pdf_sha256?: string | null
          sent_at?: string | null
          sequence: number
          subject?: string | null
          to_address?: string | null
        }
        Update: {
          attempts?: number
          balance_at_send?: number | null
          claimed_until?: string | null
          created_at?: string
          id?: string
          invoice_id?: string
          organization_id?: string
          pdf_sha256?: string | null
          sent_at?: string | null
          sequence?: number
          subject?: string | null
          to_address?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "billing_reminders_invoice_fkey"
            columns: ["invoice_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "billing_reminders_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      calendar_events: {
        Row: {
          agenda: NonNullable<Json>
          all_day: boolean
          archived_at: string | null
          attendees: NonNullable<Json>
          client_id: string | null
          created_at: string
          created_by: string | null
          description: string | null
          end_at: string
          event_type: string
          id: string
          location: string | null
          onboarding_id: string | null
          organization_id: string
          owner_id: string | null
          project_id: string | null
          reminder_minutes: number | null
          start_at: string
          status: string
          teams_event_id: string | null
          teams_join_url: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agenda?: NonNullable<Json>
          all_day?: boolean
          archived_at?: string | null
          attendees?: NonNullable<Json>
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          end_at: string
          event_type?: string
          id?: string
          location?: string | null
          onboarding_id?: string | null
          organization_id: string
          owner_id?: string | null
          project_id?: string | null
          reminder_minutes?: number | null
          start_at: string
          status?: string
          teams_event_id?: string | null
          teams_join_url?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          agenda?: NonNullable<Json>
          all_day?: boolean
          archived_at?: string | null
          attendees?: NonNullable<Json>
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          end_at?: string
          event_type?: string
          id?: string
          location?: string | null
          onboarding_id?: string | null
          organization_id?: string
          owner_id?: string | null
          project_id?: string | null
          reminder_minutes?: number | null
          start_at?: string
          status?: string
          teams_event_id?: string | null
          teams_join_url?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "calendar_events_client_id_organization_id_fkey"
            columns: ["client_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "calendar_events_onboarding_id_organization_id_fkey"
            columns: ["onboarding_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "client_onboardings"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "calendar_events_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calendar_events_owner_id_organization_id_fkey"
            columns: ["owner_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "calendar_events_project_id_organization_id_fkey"
            columns: ["project_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id", "organization_id"]
          },
        ]
      }
      client_agreements: {
        Row: {
          archived_at: string | null
          client_id: string
          contract_value: number | null
          created_at: string
          currency: string
          document_id: string | null
          ends_on: string | null
          id: string
          kind: string
          name: string
          notes: string | null
          organization_id: string
          starts_on: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          client_id: string
          contract_value?: number | null
          created_at?: string
          currency?: string
          document_id?: string | null
          ends_on?: string | null
          id?: string
          kind?: string
          name: string
          notes?: string | null
          organization_id: string
          starts_on?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          client_id?: string
          contract_value?: number | null
          created_at?: string
          currency?: string
          document_id?: string | null
          ends_on?: string | null
          id?: string
          kind?: string
          name?: string
          notes?: string | null
          organization_id?: string
          starts_on?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_agreements_client_id_organization_id_fkey"
            columns: ["client_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "client_agreements_document_id_organization_id_fkey"
            columns: ["document_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "client_agreements_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      client_api_keys: {
        Row: {
          created_at: string
          id: string
          key_hash: string
          last_used_at: string | null
          name: string
          organization_id: string
          revoked_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          key_hash: string
          last_used_at?: string | null
          name: string
          organization_id: string
          revoked_at?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          key_hash?: string
          last_used_at?: string | null
          name?: string
          organization_id?: string
          revoked_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "client_api_keys_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      client_asset_collections: {
        Row: {
          archived_at: string | null
          client_id: string
          created_at: string
          created_by: string | null
          id: string
          name: string
          organization_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          client_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
          organization_id: string
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          client_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_asset_collections_client_id_organization_id_fkey"
            columns: ["client_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "client_asset_collections_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      client_asset_links: {
        Row: {
          archived_at: string | null
          asset_category: string | null
          client_id: string
          collection_id: string | null
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          name: string
          organization_id: string
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          asset_category?: string | null
          client_id: string
          collection_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name: string
          organization_id: string
          updated_at?: string
          url: string
        }
        Update: {
          archived_at?: string | null
          asset_category?: string | null
          client_id?: string
          collection_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name?: string
          organization_id?: string
          updated_at?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_asset_links_client_id_organization_id_fkey"
            columns: ["client_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "client_asset_links_collection_id_organization_id_fkey"
            columns: ["collection_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "client_asset_collections"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "client_asset_links_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      client_commercial_terms: {
        Row: {
          billing_cycle: string | null
          client_id: string
          engagement_model: string | null
          id: string
          implementation_fee: number | null
          monthly_retainer: number | null
          organization_id: string
          payment_terms: string | null
          updated_at: string
          vat_treatment: string | null
        }
        ComputedFields: never
        Insert: {
          billing_cycle?: string | null
          client_id: string
          engagement_model?: string | null
          id?: string
          implementation_fee?: number | null
          monthly_retainer?: number | null
          organization_id: string
          payment_terms?: string | null
          updated_at?: string
          vat_treatment?: string | null
        }
        Update: {
          billing_cycle?: string | null
          client_id?: string
          engagement_model?: string | null
          id?: string
          implementation_fee?: number | null
          monthly_retainer?: number | null
          organization_id?: string
          payment_terms?: string | null
          updated_at?: string
          vat_treatment?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "client_commercial_terms_client_id_organization_id_fkey"
            columns: ["client_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "client_commercial_terms_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      client_domains: {
        Row: {
          archived_at: string | null
          auto_renew: boolean
          client_id: string
          created_at: string
          domain: string
          expires_on: string | null
          id: string
          notes: string | null
          organization_id: string
          owner_id: string | null
          purpose: string
          registrar: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          auto_renew?: boolean
          client_id: string
          created_at?: string
          domain: string
          expires_on?: string | null
          id?: string
          notes?: string | null
          organization_id: string
          owner_id?: string | null
          purpose?: string
          registrar?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          auto_renew?: boolean
          client_id?: string
          created_at?: string
          domain?: string
          expires_on?: string | null
          id?: string
          notes?: string | null
          organization_id?: string
          owner_id?: string | null
          purpose?: string
          registrar?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_domains_client_id_organization_id_fkey"
            columns: ["client_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "client_domains_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      client_identifiers: {
        Row: {
          client_id: string
          id: string
          kind: string
          label: string
          organization_id: string
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          id?: string
          kind: string
          label?: string
          organization_id: string
          updated_at?: string
          value: string
        }
        Update: {
          client_id?: string
          id?: string
          kind?: string
          label?: string
          organization_id?: string
          updated_at?: string
          value?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_identifiers_client_id_organization_id_fkey"
            columns: ["client_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "client_identifiers_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      client_infrastructure: {
        Row: {
          client_id: string
          dashboard_url: string | null
          dns_notes: string | null
          dns_provider: string | null
          email_provider: string | null
          hosting_provider: string | null
          hosting_region: string | null
          id: string
          mx_records: string | null
          organization_id: string
          ssl_expires_on: string | null
          ssl_status: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          dashboard_url?: string | null
          dns_notes?: string | null
          dns_provider?: string | null
          email_provider?: string | null
          hosting_provider?: string | null
          hosting_region?: string | null
          id?: string
          mx_records?: string | null
          organization_id: string
          ssl_expires_on?: string | null
          ssl_status?: string | null
          updated_at?: string
        }
        Update: {
          client_id?: string
          dashboard_url?: string | null
          dns_notes?: string | null
          dns_provider?: string | null
          email_provider?: string | null
          hosting_provider?: string | null
          hosting_region?: string | null
          id?: string
          mx_records?: string | null
          organization_id?: string
          ssl_expires_on?: string | null
          ssl_status?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_infrastructure_client_id_organization_id_fkey"
            columns: ["client_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "client_infrastructure_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      client_onboardings: {
        Row: {
          archived_at: string | null
          client_id: string | null
          client_name: string
          created_at: string
          health: string
          id: string
          notes: string | null
          onboarding_type: string
          organization_id: string
          owner_id: string | null
          priority: string
          progress_percent: number
          quote_id: string | null
          required_documents: number
          stage: string
          start_date: string | null
          status: string
          target_go_live: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          client_id?: string | null
          client_name: string
          created_at?: string
          health?: string
          id?: string
          notes?: string | null
          onboarding_type?: string
          organization_id: string
          owner_id?: string | null
          priority?: string
          progress_percent?: number
          quote_id?: string | null
          required_documents?: number
          stage?: string
          start_date?: string | null
          status?: string
          target_go_live?: string | null
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          client_id?: string | null
          client_name?: string
          created_at?: string
          health?: string
          id?: string
          notes?: string | null
          onboarding_type?: string
          organization_id?: string
          owner_id?: string | null
          priority?: string
          progress_percent?: number
          quote_id?: string | null
          required_documents?: number
          stage?: string
          start_date?: string | null
          status?: string
          target_go_live?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_onboardings_client_id_organization_id_fkey"
            columns: ["client_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "client_onboardings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_onboardings_owner_id_organization_id_fkey"
            columns: ["owner_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "client_onboardings_quote_id_organization_id_fkey"
            columns: ["quote_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id", "organization_id"]
          },
        ]
      }
      clients: {
        Row: {
          address_line1: string | null
          address_line2: string | null
          archived_at: string | null
          billing_email: string | null
          city: string | null
          contact_email: string | null
          contact_name: string | null
          contact_phone: string | null
          country: string | null
          created_at: string
          engagement_type: string | null
          health: string
          id: string
          industry: string | null
          key_priorities: string | null
          name: string
          next_review_on: string | null
          notes: string | null
          organization_id: string
          owner_id: string | null
          postal_code: string | null
          relationship_summary: string | null
          service: string | null
          status: string
          strategic_notes: string | null
          updated_at: string
          vat_number: string | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          address_line1?: string | null
          address_line2?: string | null
          archived_at?: string | null
          billing_email?: string | null
          city?: string | null
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          country?: string | null
          created_at?: string
          engagement_type?: string | null
          health?: string
          id?: string
          industry?: string | null
          key_priorities?: string | null
          name: string
          next_review_on?: string | null
          notes?: string | null
          organization_id: string
          owner_id?: string | null
          postal_code?: string | null
          relationship_summary?: string | null
          service?: string | null
          status?: string
          strategic_notes?: string | null
          updated_at?: string
          vat_number?: string | null
          website?: string | null
        }
        Update: {
          address_line1?: string | null
          address_line2?: string | null
          archived_at?: string | null
          billing_email?: string | null
          city?: string | null
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          country?: string | null
          created_at?: string
          engagement_type?: string | null
          health?: string
          id?: string
          industry?: string | null
          key_priorities?: string | null
          name?: string
          next_review_on?: string | null
          notes?: string | null
          organization_id?: string
          owner_id?: string | null
          postal_code?: string | null
          relationship_summary?: string | null
          service?: string | null
          status?: string
          strategic_notes?: string | null
          updated_at?: string
          vat_number?: string | null
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "clients_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      compliance_records: {
        Row: {
          archived_at: string | null
          category: string
          client_id: string
          created_at: string
          document_id: string | null
          expires_on: string | null
          id: string
          issued_on: string | null
          name: string
          notes: string | null
          organization_id: string
          owner_id: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          category?: string
          client_id: string
          created_at?: string
          document_id?: string | null
          expires_on?: string | null
          id?: string
          issued_on?: string | null
          name: string
          notes?: string | null
          organization_id: string
          owner_id?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          category?: string
          client_id?: string
          created_at?: string
          document_id?: string | null
          expires_on?: string | null
          id?: string
          issued_on?: string | null
          name?: string
          notes?: string | null
          organization_id?: string
          owner_id?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "compliance_records_client_id_organization_id_fkey"
            columns: ["client_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "compliance_records_document_id_organization_id_fkey"
            columns: ["document_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "compliance_records_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      contacts: {
        Row: {
          archived_at: string | null
          client_id: string | null
          created_at: string
          email: string | null
          full_name: string
          id: string
          is_primary: boolean
          job_title: string | null
          lead_id: string | null
          notes: string | null
          organization_id: string
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          client_id?: string | null
          created_at?: string
          email?: string | null
          full_name: string
          id?: string
          is_primary?: boolean
          job_title?: string | null
          lead_id?: string | null
          notes?: string | null
          organization_id: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          client_id?: string | null
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
          is_primary?: boolean
          job_title?: string | null
          lead_id?: string | null
          notes?: string | null
          organization_id?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "contacts_client_id_organization_id_fkey"
            columns: ["client_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "contacts_lead_id_organization_id_fkey"
            columns: ["lead_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "contacts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      data_import_jobs: {
        Row: {
          collection: string
          created_at: string
          created_by: string
          errors: NonNullable<Json>
          file_name: string
          file_type: string
          id: string
          imported_count: number
          organization_id: string
          row_count: number
          skipped_count: number
          status: string
        }
        ComputedFields: never
        Insert: {
          collection: string
          created_at?: string
          created_by?: string
          errors?: NonNullable<Json>
          file_name: string
          file_type: string
          id?: string
          imported_count: number
          organization_id: string
          row_count: number
          skipped_count: number
          status: string
        }
        Update: {
          collection?: string
          created_at?: string
          created_by?: string
          errors?: NonNullable<Json>
          file_name?: string
          file_type?: string
          id?: string
          imported_count?: number
          organization_id?: string
          row_count?: number
          skipped_count?: number
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "data_import_jobs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      delivery_item_phase_history: {
        Row: {
          changed_at: string
          changed_by: string | null
          delivery_item_id: string
          from_phase_id: string | null
          id: string
          organization_id: string
          to_phase_id: string | null
        }
        ComputedFields: never
        Insert: {
          changed_at?: string
          changed_by?: string | null
          delivery_item_id: string
          from_phase_id?: string | null
          id?: string
          organization_id: string
          to_phase_id?: string | null
        }
        Update: {
          changed_at?: string
          changed_by?: string | null
          delivery_item_id?: string
          from_phase_id?: string | null
          id?: string
          organization_id?: string
          to_phase_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "delivery_item_phase_history_delivery_item_id_fkey"
            columns: ["delivery_item_id"]
            isOneToOne: false
            referencedRelation: "delivery_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "delivery_item_phase_history_from_phase_id_fkey"
            columns: ["from_phase_id"]
            isOneToOne: false
            referencedRelation: "framework_phases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "delivery_item_phase_history_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "delivery_item_phase_history_to_phase_id_fkey"
            columns: ["to_phase_id"]
            isOneToOne: false
            referencedRelation: "framework_phases"
            referencedColumns: ["id"]
          },
        ]
      }
      delivery_items: {
        Row: {
          archived_at: string | null
          created_at: string
          current_phase_id: string | null
          description: string | null
          external_reference: string | null
          external_url: string | null
          framework_id: string
          health: string
          id: string
          level: number
          name: string
          organization_id: string
          owner_id: string | null
          parent_id: string | null
          parent_level: number | null
          project_id: string
          source_system: string | null
          start_date: string | null
          status: string
          target_date: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          created_at?: string
          current_phase_id?: string | null
          description?: string | null
          external_reference?: string | null
          external_url?: string | null
          framework_id: string
          health?: string
          id?: string
          level: number
          name: string
          organization_id: string
          owner_id?: string | null
          parent_id?: string | null
          parent_level?: never
          project_id: string
          source_system?: string | null
          start_date?: string | null
          status?: string
          target_date?: string | null
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          current_phase_id?: string | null
          description?: string | null
          external_reference?: string | null
          external_url?: string | null
          framework_id?: string
          health?: string
          id?: string
          level?: number
          name?: string
          organization_id?: string
          owner_id?: string | null
          parent_id?: string | null
          parent_level?: never
          project_id?: string
          source_system?: string | null
          start_date?: string | null
          status?: string
          target_date?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "delivery_items_organization_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "delivery_items_owner_fkey"
            columns: ["organization_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "memberships"
            referencedColumns: ["organization_id", "user_id"]
          },
          {
            foreignKeyName: "delivery_items_parent_fkey"
            columns: ["parent_id", "parent_level", "project_id"]
            isOneToOne: false
            referencedRelation: "delivery_items"
            referencedColumns: ["id", "level", "project_id"]
          },
          {
            foreignKeyName: "delivery_items_phase_fkey"
            columns: ["framework_id", "current_phase_id"]
            isOneToOne: false
            referencedRelation: "framework_phases"
            referencedColumns: ["framework_id", "id"]
          },
          {
            foreignKeyName: "delivery_items_project_fkey"
            columns: ["project_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "delivery_items_project_framework_fkey"
            columns: ["project_id", "framework_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id", "framework_id"]
          },
        ]
      }
      document_counters: {
        Row: {
          kind: string
          last_number: number
          organization_id: string
          year: number
        }
        ComputedFields: never
        Insert: {
          kind: string
          last_number?: number
          organization_id: string
          year: number
        }
        Update: {
          kind?: string
          last_number?: number
          organization_id?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "document_counters_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      document_emails: {
        Row: {
          body: string
          id: string
          invoice_id: string | null
          organization_id: string
          pdf_bytes: number
          pdf_sha256: string
          quote_id: string | null
          sent_at: string
          sent_by: string | null
          subject: string
          to_address: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          id?: string
          invoice_id?: string | null
          organization_id: string
          pdf_bytes: number
          pdf_sha256: string
          quote_id?: string | null
          sent_at?: string
          sent_by?: string | null
          subject: string
          to_address: string
        }
        Update: {
          body?: string
          id?: string
          invoice_id?: string | null
          organization_id?: string
          pdf_bytes?: number
          pdf_sha256?: string
          quote_id?: string | null
          sent_at?: string
          sent_by?: string | null
          subject?: string
          to_address?: string
        }
        Relationships: [
          {
            foreignKeyName: "document_emails_invoice_fkey"
            columns: ["invoice_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "document_emails_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_emails_quote_fkey"
            columns: ["quote_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "document_emails_sent_by_fkey"
            columns: ["organization_id", "sent_by"]
            isOneToOne: false
            referencedRelation: "memberships"
            referencedColumns: ["organization_id", "user_id"]
          },
        ]
      }
      documents: {
        Row: {
          archived_at: string | null
          asset_category: string | null
          classification: string
          collection_id: string | null
          confidentiality: string
          created_at: string
          description: string | null
          display_name: string
          file_size: number
          id: string
          linked_path: string | null
          linked_record_id: string | null
          linked_record_type: string | null
          mime_type: string
          organization_id: string
          scan_detail: string | null
          scan_status: string
          scanned_at: string | null
          storage_bucket: string
          storage_path: string
          updated_at: string
          uploaded_by: string | null
          version: number
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          asset_category?: string | null
          classification?: string
          collection_id?: string | null
          confidentiality?: string
          created_at?: string
          description?: string | null
          display_name: string
          file_size: number
          id?: string
          linked_path?: string | null
          linked_record_id?: string | null
          linked_record_type?: string | null
          mime_type: string
          organization_id: string
          scan_detail?: string | null
          scan_status?: string
          scanned_at?: string | null
          storage_bucket?: string
          storage_path: string
          updated_at?: string
          uploaded_by?: string | null
          version?: number
        }
        Update: {
          archived_at?: string | null
          asset_category?: string | null
          classification?: string
          collection_id?: string | null
          confidentiality?: string
          created_at?: string
          description?: string | null
          display_name?: string
          file_size?: number
          id?: string
          linked_path?: string | null
          linked_record_id?: string | null
          linked_record_type?: string | null
          mime_type?: string
          organization_id?: string
          scan_detail?: string | null
          scan_status?: string
          scanned_at?: string | null
          storage_bucket?: string
          storage_path?: string
          updated_at?: string
          uploaded_by?: string | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "documents_collection_fkey"
            columns: ["collection_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "client_asset_collections"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "documents_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      engagement_form_versions: {
        Row: {
          config: NonNullable<Json>
          created_at: string
          created_by: string | null
          id: string
          organization_id: string
          published_at: string | null
          status: string
          updated_at: string
          version: string
        }
        ComputedFields: never
        Insert: {
          config: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          id?: string
          organization_id: string
          published_at?: string | null
          status?: string
          updated_at?: string
          version: string
        }
        Update: {
          config?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          id?: string
          organization_id?: string
          published_at?: string | null
          status?: string
          updated_at?: string
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: "engagement_form_versions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      expenses: {
        Row: {
          amount: number
          approved_at: string | null
          approved_by: string | null
          archived_at: string | null
          category: string
          client_id: string | null
          created_at: string
          currency: string
          description: string
          expense_date: string
          id: string
          notes: string | null
          organization_id: string
          project_id: string | null
          receipt_reference: string | null
          status: string
          submitted_at: string | null
          submitted_by: string | null
          updated_at: string
          vendor_id: string | null
          vendor_name: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          approved_at?: string | null
          approved_by?: string | null
          archived_at?: string | null
          category?: string
          client_id?: string | null
          created_at?: string
          currency?: string
          description: string
          expense_date: string
          id?: string
          notes?: string | null
          organization_id: string
          project_id?: string | null
          receipt_reference?: string | null
          status?: string
          submitted_at?: string | null
          submitted_by?: string | null
          updated_at?: string
          vendor_id?: string | null
          vendor_name?: string | null
        }
        Update: {
          amount?: number
          approved_at?: string | null
          approved_by?: string | null
          archived_at?: string | null
          category?: string
          client_id?: string | null
          created_at?: string
          currency?: string
          description?: string
          expense_date?: string
          id?: string
          notes?: string | null
          organization_id?: string
          project_id?: string | null
          receipt_reference?: string | null
          status?: string
          submitted_at?: string | null
          submitted_by?: string | null
          updated_at?: string
          vendor_id?: string | null
          vendor_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "expenses_approved_by_organization_id_fkey"
            columns: ["approved_by", "organization_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "expenses_client_id_organization_id_fkey"
            columns: ["client_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "expenses_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_project_id_organization_id_fkey"
            columns: ["project_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "expenses_submitted_by_organization_id_fkey"
            columns: ["submitted_by", "organization_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "expenses_vendor_id_organization_id_fkey"
            columns: ["vendor_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "vendors"
            referencedColumns: ["id", "organization_id"]
          },
        ]
      }
      financial_forecasts: {
        Row: {
          actual_value: number
          archived_at: string | null
          assumptions: string | null
          confidence_percent: number
          created_at: string
          currency: string
          forecast_type: string
          id: string
          name: string
          organization_id: string
          owner_id: string | null
          period_end: string | null
          period_label: string
          period_start: string | null
          projected_value: number
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actual_value?: number
          archived_at?: string | null
          assumptions?: string | null
          confidence_percent?: number
          created_at?: string
          currency?: string
          forecast_type?: string
          id?: string
          name: string
          organization_id: string
          owner_id?: string | null
          period_end?: string | null
          period_label: string
          period_start?: string | null
          projected_value?: number
          status?: string
          updated_at?: string
        }
        Update: {
          actual_value?: number
          archived_at?: string | null
          assumptions?: string | null
          confidence_percent?: number
          created_at?: string
          currency?: string
          forecast_type?: string
          id?: string
          name?: string
          organization_id?: string
          owner_id?: string | null
          period_end?: string | null
          period_label?: string
          period_start?: string | null
          projected_value?: number
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "financial_forecasts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_forecasts_owner_id_organization_id_fkey"
            columns: ["owner_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id", "organization_id"]
          },
        ]
      }
      framework_phases: {
        Row: {
          archived_at: string | null
          framework_id: string
          id: string
          name: string
          organization_id: string
          position: number
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          framework_id: string
          id?: string
          name: string
          organization_id: string
          position: number
        }
        Update: {
          archived_at?: string | null
          framework_id?: string
          id?: string
          name?: string
          organization_id?: string
          position?: number
        }
        Relationships: [
          {
            foreignKeyName: "framework_phases_framework_fkey"
            columns: ["framework_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "frameworks"
            referencedColumns: ["id", "organization_id"]
          },
        ]
      }
      framework_versions: {
        Row: {
          changed_by: string | null
          created_at: string
          framework_id: string
          id: string
          organization_id: string
          snapshot: NonNullable<Json>
          version: string | null
        }
        ComputedFields: never
        Insert: {
          changed_by?: string | null
          created_at?: string
          framework_id: string
          id?: string
          organization_id: string
          snapshot: NonNullable<Json>
          version?: string | null
        }
        Update: {
          changed_by?: string | null
          created_at?: string
          framework_id?: string
          id?: string
          organization_id?: string
          snapshot?: NonNullable<Json>
          version?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "framework_versions_framework_id_organization_id_fkey"
            columns: ["framework_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "frameworks"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "framework_versions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      frameworks: {
        Row: {
          archived_at: string | null
          created_at: string
          id: string
          level_1_label: string | null
          level_2_label: string | null
          name: string
          organization_id: string
          type: string | null
          updated_at: string
          version: string | null
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          created_at?: string
          id?: string
          level_1_label?: string | null
          level_2_label?: string | null
          name: string
          organization_id: string
          type?: string | null
          updated_at?: string
          version?: string | null
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          id?: string
          level_1_label?: string | null
          level_2_label?: string | null
          name?: string
          organization_id?: string
          type?: string | null
          updated_at?: string
          version?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "frameworks_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      governance_artefacts: {
        Row: {
          approval_id: string | null
          created_at: string
          external_url: string | null
          framework_id: string | null
          gate_id: string | null
          id: string
          name: string
          notes: string | null
          organization_id: string
          project_id: string | null
          storage_path: string | null
          updated_at: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          approval_id?: string | null
          created_at?: string
          external_url?: string | null
          framework_id?: string | null
          gate_id?: string | null
          id?: string
          name: string
          notes?: string | null
          organization_id: string
          project_id?: string | null
          storage_path?: string | null
          updated_at?: string
          uploaded_by?: string | null
        }
        Update: {
          approval_id?: string | null
          created_at?: string
          external_url?: string | null
          framework_id?: string | null
          gate_id?: string | null
          id?: string
          name?: string
          notes?: string | null
          organization_id?: string
          project_id?: string | null
          storage_path?: string | null
          updated_at?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "governance_artefacts_approval_id_organization_id_fkey"
            columns: ["approval_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "approvals"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "governance_artefacts_framework_id_organization_id_fkey"
            columns: ["framework_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "frameworks"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "governance_artefacts_gate_id_organization_id_fkey"
            columns: ["gate_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "governance_gates"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "governance_artefacts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "governance_artefacts_project_id_organization_id_fkey"
            columns: ["project_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id", "organization_id"]
          },
        ]
      }
      governance_gates: {
        Row: {
          approval_required: boolean
          created_at: string
          description: string | null
          evidence_required: boolean
          framework_id: string
          id: string
          name: string
          organization_id: string
          phase_id: string
          position: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approval_required?: boolean
          created_at?: string
          description?: string | null
          evidence_required?: boolean
          framework_id: string
          id?: string
          name: string
          organization_id: string
          phase_id: string
          position?: number
          updated_at?: string
        }
        Update: {
          approval_required?: boolean
          created_at?: string
          description?: string | null
          evidence_required?: boolean
          framework_id?: string
          id?: string
          name?: string
          organization_id?: string
          phase_id?: string
          position?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "governance_gates_framework_id_organization_id_fkey"
            columns: ["framework_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "frameworks"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "governance_gates_framework_id_phase_id_fkey"
            columns: ["framework_id", "phase_id"]
            isOneToOne: false
            referencedRelation: "framework_phases"
            referencedColumns: ["framework_id", "id"]
          },
          {
            foreignKeyName: "governance_gates_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      integration_connections: {
        Row: {
          created_at: string
          created_by: string | null
          event_key: string
          id: string
          last_error: string | null
          last_event_at: string | null
          name: string
          organization_id: string
          provider: string
          secret_hint: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          event_key?: string
          id?: string
          last_error?: string | null
          last_event_at?: string | null
          name: string
          organization_id: string
          provider?: string
          secret_hint?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          event_key?: string
          id?: string
          last_error?: string | null
          last_event_at?: string | null
          name?: string
          organization_id?: string
          provider?: string
          secret_hint?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "integration_connections_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      integration_events: {
        Row: {
          connection_id: string
          event_key: string
          external_id: string | null
          id: number
          organization_id: string
          payload: NonNullable<Json>
          received_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          connection_id: string
          event_key: string
          external_id?: string | null
          id?: never
          organization_id: string
          payload: NonNullable<Json>
          received_at?: string
          status?: string
        }
        Update: {
          connection_id?: string
          event_key?: string
          external_id?: string | null
          id?: never
          organization_id?: string
          payload?: NonNullable<Json>
          received_at?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "integration_events_connection_id_organization_id_fkey"
            columns: ["connection_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "integration_connections"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "integration_events_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      invitations: {
        Row: {
          accepted_at: string | null
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_by: string | null
          organization_id: string
          role_id: string
          status: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          created_at?: string
          email: string
          expires_at: string
          id?: string
          invited_by?: string | null
          organization_id: string
          role_id: string
          status?: string
          token_hash: string
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string | null
          organization_id?: string
          role_id?: string
          status?: string
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "invitations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      invoice_lines: {
        Row: {
          created_at: string
          description: string | null
          id: string
          invoice_id: string
          line_amount: number | null
          organization_id: string
          position: number
          quantity: number
          title: string
          unit_price: number
          updated_at: string
          vat_code: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          invoice_id: string
          line_amount?: never
          organization_id: string
          position?: number
          quantity: number
          title: string
          unit_price: number
          updated_at?: string
          vat_code?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          invoice_id?: string
          line_amount?: never
          organization_id?: string
          position?: number
          quantity?: number
          title?: string
          unit_price?: number
          updated_at?: string
          vat_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "invoice_lines_invoice_id_organization_id_fkey"
            columns: ["invoice_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id", "organization_id"]
          },
        ]
      }
      invoice_offerings: {
        Row: {
          created_at: string
          id: string
          invoice_id: string
          offering_key: string
          offering_kind: string
          organization_id: string
          position: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          invoice_id: string
          offering_key: string
          offering_kind: string
          organization_id: string
          position: number
        }
        Update: {
          created_at?: string
          id?: string
          invoice_id?: string
          offering_key?: string
          offering_kind?: string
          organization_id?: string
          position?: number
        }
        Relationships: [
          {
            foreignKeyName: "invoice_offerings_invoice_id_organization_id_fkey"
            columns: ["invoice_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "invoice_offerings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          archived_at: string | null
          balance_amount: number
          bill_to: Json | null
          billing_plan_item_id: string | null
          client_id: string | null
          client_name: string
          client_ref: string | null
          contact_name: string | null
          created_at: string
          currency: string
          due_date: string | null
          id: string
          invoice_number: string
          issue_date: string | null
          issuer: Json | null
          notes: string | null
          opportunity_id: string | null
          organization_id: string
          owner_id: string | null
          paid_at: string | null
          payment_terms: string | null
          project_description: string | null
          project_id: string | null
          project_name: string | null
          project_ref: string | null
          quote_id: string | null
          service_inclusions: string | null
          status: string
          subtotal: number
          tax_amount: number
          terms_edited: boolean
          terms_sources: Json | null
          total_amount: number
          updated_at: string
          vat_rate: number
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          balance_amount?: number
          bill_to?: Json | null
          billing_plan_item_id?: string | null
          client_id?: string | null
          client_name: string
          client_ref?: string | null
          contact_name?: string | null
          created_at?: string
          currency?: string
          due_date?: string | null
          id?: string
          invoice_number: string
          issue_date?: string | null
          issuer?: Json | null
          notes?: string | null
          opportunity_id?: string | null
          organization_id: string
          owner_id?: string | null
          paid_at?: string | null
          payment_terms?: string | null
          project_description?: string | null
          project_id?: string | null
          project_name?: string | null
          project_ref?: string | null
          quote_id?: string | null
          service_inclusions?: string | null
          status?: string
          subtotal?: number
          tax_amount?: number
          terms_edited?: boolean
          terms_sources?: Json | null
          total_amount?: number
          updated_at?: string
          vat_rate?: number
        }
        Update: {
          archived_at?: string | null
          balance_amount?: number
          bill_to?: Json | null
          billing_plan_item_id?: string | null
          client_id?: string | null
          client_name?: string
          client_ref?: string | null
          contact_name?: string | null
          created_at?: string
          currency?: string
          due_date?: string | null
          id?: string
          invoice_number?: string
          issue_date?: string | null
          issuer?: Json | null
          notes?: string | null
          opportunity_id?: string | null
          organization_id?: string
          owner_id?: string | null
          paid_at?: string | null
          payment_terms?: string | null
          project_description?: string | null
          project_id?: string | null
          project_name?: string | null
          project_ref?: string | null
          quote_id?: string | null
          service_inclusions?: string | null
          status?: string
          subtotal?: number
          tax_amount?: number
          terms_edited?: boolean
          terms_sources?: Json | null
          total_amount?: number
          updated_at?: string
          vat_rate?: number
        }
        Relationships: [
          {
            foreignKeyName: "invoices_billing_plan_item_id_organization_id_fkey"
            columns: ["billing_plan_item_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "billing_plan_items"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "invoices_client_id_organization_id_fkey"
            columns: ["client_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "invoices_opportunity_id_organization_id_fkey"
            columns: ["opportunity_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "sales_opportunities"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "invoices_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_owner_id_organization_id_fkey"
            columns: ["owner_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "invoices_project_id_organization_id_fkey"
            columns: ["project_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "invoices_quote_id_organization_id_fkey"
            columns: ["quote_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id", "organization_id"]
          },
        ]
      }
      knowledge_articles: {
        Row: {
          category: string
          content: string
          created_at: string
          created_by: string | null
          id: string
          organization_id: string
          published_at: string | null
          slug: string
          status: string
          summary: string | null
          tags: string[]
          title: string
          updated_at: string
          updated_by: string | null
          version: number
          visibility: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          content: string
          created_at?: string
          created_by?: string | null
          id?: string
          organization_id: string
          published_at?: string | null
          slug: string
          status?: string
          summary?: string | null
          tags?: string[]
          title: string
          updated_at?: string
          updated_by?: string | null
          version?: number
          visibility?: string
        }
        Update: {
          category?: string
          content?: string
          created_at?: string
          created_by?: string | null
          id?: string
          organization_id?: string
          published_at?: string | null
          slug?: string
          status?: string
          summary?: string | null
          tags?: string[]
          title?: string
          updated_at?: string
          updated_by?: string | null
          version?: number
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_articles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      leads: {
        Row: {
          archived_at: string | null
          areas_of_interest: string[] | null
          business_impact: string[] | null
          buying_stage: string | null
          company_name: string
          contact_email: string | null
          contact_name: string
          contact_phone: string | null
          contact_role: string | null
          converted_at: string | null
          converted_client_id: string | null
          converted_opportunity_id: string | null
          created_at: string
          currency: string
          engagement_type: string | null
          estimated_value: number
          id: string
          impact_severity: string | null
          industry: string | null
          last_activity_at: string | null
          manual_review_required: boolean | null
          notes: string | null
          organization_id: string
          organization_size: string | null
          owner_id: string | null
          primary_challenge: string | null
          qualification_outcome: string | null
          qualification_score: number | null
          qualification_signals: Json | null
          review_override: string | null
          source: string
          status: string
          updated_at: string
          urgency: string | null
          website_submission_key: string | null
          website_submitted_at: string | null
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          areas_of_interest?: string[] | null
          business_impact?: string[] | null
          buying_stage?: string | null
          company_name: string
          contact_email?: string | null
          contact_name: string
          contact_phone?: string | null
          contact_role?: string | null
          converted_at?: string | null
          converted_client_id?: string | null
          converted_opportunity_id?: string | null
          created_at?: string
          currency?: string
          engagement_type?: string | null
          estimated_value?: number
          id?: string
          impact_severity?: string | null
          industry?: string | null
          last_activity_at?: string | null
          manual_review_required?: boolean | null
          notes?: string | null
          organization_id: string
          organization_size?: string | null
          owner_id?: string | null
          primary_challenge?: string | null
          qualification_outcome?: string | null
          qualification_score?: number | null
          qualification_signals?: Json | null
          review_override?: string | null
          source?: string
          status?: string
          updated_at?: string
          urgency?: string | null
          website_submission_key?: string | null
          website_submitted_at?: string | null
        }
        Update: {
          archived_at?: string | null
          areas_of_interest?: string[] | null
          business_impact?: string[] | null
          buying_stage?: string | null
          company_name?: string
          contact_email?: string | null
          contact_name?: string
          contact_phone?: string | null
          contact_role?: string | null
          converted_at?: string | null
          converted_client_id?: string | null
          converted_opportunity_id?: string | null
          created_at?: string
          currency?: string
          engagement_type?: string | null
          estimated_value?: number
          id?: string
          impact_severity?: string | null
          industry?: string | null
          last_activity_at?: string | null
          manual_review_required?: boolean | null
          notes?: string | null
          organization_id?: string
          organization_size?: string | null
          owner_id?: string | null
          primary_challenge?: string | null
          qualification_outcome?: string | null
          qualification_score?: number | null
          qualification_signals?: Json | null
          review_override?: string | null
          source?: string
          status?: string
          updated_at?: string
          urgency?: string | null
          website_submission_key?: string | null
          website_submitted_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "leads_converted_client_id_organization_id_fkey"
            columns: ["converted_client_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "leads_converted_opportunity_id_organization_id_fkey"
            columns: ["converted_opportunity_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "sales_opportunities"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "leads_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_owner_id_organization_id_fkey"
            columns: ["owner_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id", "organization_id"]
          },
        ]
      }
      market_operations: {
        Row: {
          created_at: string
          district: string | null
          id: string
          latitude: number
          location_accuracy: string
          longitude: number
          market_organization_id: string
          match_key: string
          name: string
          operating_status: string | null
          operation_type: string | null
          organization_id: string
          other_commodities: string[]
          primary_commodity: string | null
          province: string
          source: string
          source_ref: string | null
          updated_at: string
          verified_on: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          district?: string | null
          id?: string
          latitude: number
          location_accuracy?: string
          longitude: number
          market_organization_id: string
          match_key: string
          name: string
          operating_status?: string | null
          operation_type?: string | null
          organization_id: string
          other_commodities?: string[]
          primary_commodity?: string | null
          province: string
          source: string
          source_ref?: string | null
          updated_at?: string
          verified_on?: string | null
        }
        Update: {
          created_at?: string
          district?: string | null
          id?: string
          latitude?: number
          location_accuracy?: string
          longitude?: number
          market_organization_id?: string
          match_key?: string
          name?: string
          operating_status?: string | null
          operation_type?: string | null
          organization_id?: string
          other_commodities?: string[]
          primary_commodity?: string | null
          province?: string
          source?: string
          source_ref?: string | null
          updated_at?: string
          verified_on?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "market_operations_market_organization_id_fkey"
            columns: ["market_organization_id"]
            isOneToOne: false
            referencedRelation: "market_organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "market_operations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      market_organizations: {
        Row: {
          client_id: string | null
          commodities: string[]
          created_at: string
          id: string
          industry: string
          lead_id: string | null
          match_key: string
          organization_id: string
          organization_type: string | null
          parent_name: string | null
          registered_name: string
          registration_number: string | null
          source: string
          source_ref: string | null
          trading_name: string | null
          updated_at: string
          verified_on: string | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          commodities?: string[]
          created_at?: string
          id?: string
          industry?: string
          lead_id?: string | null
          match_key: string
          organization_id: string
          organization_type?: string | null
          parent_name?: string | null
          registered_name: string
          registration_number?: string | null
          source: string
          source_ref?: string | null
          trading_name?: string | null
          updated_at?: string
          verified_on?: string | null
          website?: string | null
        }
        Update: {
          client_id?: string | null
          commodities?: string[]
          created_at?: string
          id?: string
          industry?: string
          lead_id?: string | null
          match_key?: string
          organization_id?: string
          organization_type?: string | null
          parent_name?: string | null
          registered_name?: string
          registration_number?: string | null
          source?: string
          source_ref?: string | null
          trading_name?: string | null
          updated_at?: string
          verified_on?: string | null
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "market_organizations_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "market_organizations_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "market_organizations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      memberships: {
        Row: {
          created_at: string
          id: string
          organization_id: string
          role_id: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          organization_id: string
          role_id: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          organization_id?: string
          role_id?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "memberships_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string | null
          category: string
          created_at: string
          dedupe_key: string | null
          href: string | null
          id: string
          organization_id: string
          read_at: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          category?: string
          created_at?: string
          dedupe_key?: string | null
          href?: string | null
          id?: string
          organization_id: string
          read_at?: string | null
          title: string
          user_id?: string
        }
        Update: {
          body?: string | null
          category?: string
          created_at?: string
          dedupe_key?: string | null
          href?: string | null
          id?: string
          organization_id?: string
          read_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_settings: {
        Row: {
          address_line1: string | null
          address_line2: string | null
          bank_account_name: string | null
          bank_account_number: string | null
          bank_account_type: string | null
          bank_branch_code: string | null
          bank_name: string | null
          billing_auto_send_enabled: boolean
          billing_auto_send_enabled_at: string | null
          billing_plans_enabled: boolean
          billing_plans_enabled_at: string | null
          billing_reminders_enabled: boolean
          billing_reminders_enabled_at: string | null
          city: string | null
          country: string | null
          created_at: string
          default_payment_days: number
          default_payment_terms: string | null
          default_quote_terms: string | null
          default_quote_valid_days: number
          document_prefix: string | null
          email: string | null
          header_image_path: string | null
          hive_feed_requires_accepted_quote: boolean
          id: string
          invoice_closing_text: string | null
          legal_name: string | null
          logo_path: string | null
          organization_id: string
          phone: string | null
          postal_code: string | null
          quote_closing_text: string | null
          quote_portal_enabled: boolean
          tagline: string | null
          updated_at: string
          vat_number: string | null
          vat_rate: number
          website: string | null
        }
        ComputedFields: never
        Insert: {
          address_line1?: string | null
          address_line2?: string | null
          bank_account_name?: string | null
          bank_account_number?: string | null
          bank_account_type?: string | null
          bank_branch_code?: string | null
          bank_name?: string | null
          billing_auto_send_enabled?: boolean
          billing_auto_send_enabled_at?: string | null
          billing_plans_enabled?: boolean
          billing_plans_enabled_at?: string | null
          billing_reminders_enabled?: boolean
          billing_reminders_enabled_at?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          default_payment_days?: number
          default_payment_terms?: string | null
          default_quote_terms?: string | null
          default_quote_valid_days?: number
          document_prefix?: string | null
          email?: string | null
          header_image_path?: string | null
          hive_feed_requires_accepted_quote?: boolean
          id?: string
          invoice_closing_text?: string | null
          legal_name?: string | null
          logo_path?: string | null
          organization_id: string
          phone?: string | null
          postal_code?: string | null
          quote_closing_text?: string | null
          quote_portal_enabled?: boolean
          tagline?: string | null
          updated_at?: string
          vat_number?: string | null
          vat_rate?: number
          website?: string | null
        }
        Update: {
          address_line1?: string | null
          address_line2?: string | null
          bank_account_name?: string | null
          bank_account_number?: string | null
          bank_account_type?: string | null
          bank_branch_code?: string | null
          bank_name?: string | null
          billing_auto_send_enabled?: boolean
          billing_auto_send_enabled_at?: string | null
          billing_plans_enabled?: boolean
          billing_plans_enabled_at?: string | null
          billing_reminders_enabled?: boolean
          billing_reminders_enabled_at?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          default_payment_days?: number
          default_payment_terms?: string | null
          default_quote_terms?: string | null
          default_quote_valid_days?: number
          document_prefix?: string | null
          email?: string | null
          header_image_path?: string | null
          hive_feed_requires_accepted_quote?: boolean
          id?: string
          invoice_closing_text?: string | null
          legal_name?: string | null
          logo_path?: string | null
          organization_id?: string
          phone?: string | null
          postal_code?: string | null
          quote_closing_text?: string | null
          quote_portal_enabled?: boolean
          tagline?: string | null
          updated_at?: string
          vat_number?: string | null
          vat_rate?: number
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "organization_settings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          created_at: string
          email_domain: string | null
          id: string
          name: string
          partner_level: string | null
          slug: string
          status: string
          tier: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email_domain?: string | null
          id?: string
          name: string
          partner_level?: string | null
          slug: string
          status?: string
          tier?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email_domain?: string | null
          id?: string
          name?: string
          partner_level?: string | null
          slug?: string
          status?: string
          tier?: string
          updated_at?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount: number
          id: string
          invoice_id: string
          method: string
          organization_id: string
          received_on: string
          recorded_at: string
          recorded_by: string | null
          reference: string | null
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          id?: string
          invoice_id: string
          method: string
          organization_id: string
          received_on: string
          recorded_at?: string
          recorded_by?: string | null
          reference?: string | null
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          amount?: number
          id?: string
          invoice_id?: string
          method?: string
          organization_id?: string
          received_on?: string
          recorded_at?: string
          recorded_by?: string | null
          reference?: string | null
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_invoice_fkey"
            columns: ["invoice_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "payments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_recorded_by_fkey"
            columns: ["organization_id", "recorded_by"]
            isOneToOne: false
            referencedRelation: "memberships"
            referencedColumns: ["organization_id", "user_id"]
          },
          {
            foreignKeyName: "payments_voided_by_fkey"
            columns: ["organization_id", "voided_by"]
            isOneToOne: false
            referencedRelation: "memberships"
            referencedColumns: ["organization_id", "user_id"]
          },
        ]
      }
      pending_access: {
        Row: {
          created_at: string
          created_by: string | null
          email: string
          organization_id: string
          role_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          email: string
          organization_id: string
          role_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          email?: string
          organization_id?: string
          role_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pending_access_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_subscriptions: {
        Row: {
          amount: number
          billing_cycle: string
          billing_email: string | null
          created_at: string
          created_by: string | null
          currency: string
          id: string
          notes: string | null
          organization_id: string
          plan_key: string
          renews_on: string | null
          seat_limit: number
          starts_on: string | null
          status: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          amount?: number
          billing_cycle?: string
          billing_email?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          id?: string
          notes?: string | null
          organization_id: string
          plan_key: string
          renews_on?: string | null
          seat_limit?: number
          starts_on?: string | null
          status?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          amount?: number
          billing_cycle?: string
          billing_email?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          id?: string
          notes?: string | null
          organization_id?: string
          plan_key?: string
          renews_on?: string | null
          seat_limit?: number
          starts_on?: string | null
          status?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "platform_subscriptions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      portfolios: {
        Row: {
          archived_at: string | null
          business_unit: string | null
          code: string
          created_at: string
          description: string | null
          id: string
          name: string
          organization_id: string
          owner_id: string | null
          sponsor_id: string | null
          start_date: string | null
          status: string
          strategic_objective: string | null
          target_end_date: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          business_unit?: string | null
          code: string
          created_at?: string
          description?: string | null
          id?: string
          name: string
          organization_id: string
          owner_id?: string | null
          sponsor_id?: string | null
          start_date?: string | null
          status?: string
          strategic_objective?: string | null
          target_end_date?: string | null
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          business_unit?: string | null
          code?: string
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          organization_id?: string
          owner_id?: string | null
          sponsor_id?: string | null
          start_date?: string | null
          status?: string
          strategic_objective?: string | null
          target_end_date?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "portfolios_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portfolios_organization_id_owner_id_fkey"
            columns: ["organization_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "memberships"
            referencedColumns: ["organization_id", "user_id"]
          },
          {
            foreignKeyName: "portfolios_organization_id_sponsor_id_fkey"
            columns: ["organization_id", "sponsor_id"]
            isOneToOne: false
            referencedRelation: "memberships"
            referencedColumns: ["organization_id", "user_id"]
          },
        ]
      }
      programmes: {
        Row: {
          archived_at: string | null
          code: string
          created_at: string
          description: string | null
          health: string
          id: string
          name: string
          organization_id: string
          owner_id: string | null
          portfolio_id: string
          sponsor_id: string | null
          start_date: string | null
          status: string
          target_end_date: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          code: string
          created_at?: string
          description?: string | null
          health?: string
          id?: string
          name: string
          organization_id: string
          owner_id?: string | null
          portfolio_id: string
          sponsor_id?: string | null
          start_date?: string | null
          status?: string
          target_end_date?: string | null
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          code?: string
          created_at?: string
          description?: string | null
          health?: string
          id?: string
          name?: string
          organization_id?: string
          owner_id?: string | null
          portfolio_id?: string
          sponsor_id?: string | null
          start_date?: string | null
          status?: string
          target_end_date?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "programmes_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "programmes_organization_id_owner_id_fkey"
            columns: ["organization_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "memberships"
            referencedColumns: ["organization_id", "user_id"]
          },
          {
            foreignKeyName: "programmes_organization_id_sponsor_id_fkey"
            columns: ["organization_id", "sponsor_id"]
            isOneToOne: false
            referencedRelation: "memberships"
            referencedColumns: ["organization_id", "user_id"]
          },
          {
            foreignKeyName: "programmes_portfolio_id_organization_id_fkey"
            columns: ["portfolio_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "portfolios"
            referencedColumns: ["id", "organization_id"]
          },
        ]
      }
      project_assignments: {
        Row: {
          allocation_percent: number
          created_at: string
          delivery_role: string
          end_date: string | null
          id: string
          notes: string | null
          organization_id: string
          project_id: string
          start_date: string
          status: string
          team_member_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          allocation_percent?: number
          created_at?: string
          delivery_role: string
          end_date?: string | null
          id?: string
          notes?: string | null
          organization_id: string
          project_id: string
          start_date: string
          status?: string
          team_member_id: string
          updated_at?: string
        }
        Update: {
          allocation_percent?: number
          created_at?: string
          delivery_role?: string
          end_date?: string | null
          id?: string
          notes?: string | null
          organization_id?: string
          project_id?: string
          start_date?: string
          status?: string
          team_member_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_assignments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_assignments_project_id_organization_id_fkey"
            columns: ["project_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "project_assignments_team_member_id_organization_id_fkey"
            columns: ["team_member_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id", "organization_id"]
          },
        ]
      }
      project_decisions: {
        Row: {
          created_at: string
          decided_at: string
          decided_by: string | null
          decision: string
          id: string
          organization_id: string
          project_id: string
          rationale: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decided_at?: string
          decided_by?: string | null
          decision: string
          id?: string
          organization_id: string
          project_id: string
          rationale?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          decided_at?: string
          decided_by?: string | null
          decision?: string
          id?: string
          organization_id?: string
          project_id?: string
          rationale?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_decisions_organization_id_decided_by_fkey"
            columns: ["organization_id", "decided_by"]
            isOneToOne: false
            referencedRelation: "memberships"
            referencedColumns: ["organization_id", "user_id"]
          },
          {
            foreignKeyName: "project_decisions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_decisions_project_id_organization_id_fkey"
            columns: ["project_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id", "organization_id"]
          },
        ]
      }
      project_dependencies: {
        Row: {
          created_at: string
          criticality: string
          dependency_owner_id: string | null
          dependent_project_id: string
          id: string
          notes: string | null
          organization_id: string
          prerequisite_framework_id: string
          prerequisite_project_id: string
          relationship_type: string
          required_by_date: string | null
          required_phase_id: string | null
          required_status: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          criticality?: string
          dependency_owner_id?: string | null
          dependent_project_id: string
          id?: string
          notes?: string | null
          organization_id: string
          prerequisite_framework_id: string
          prerequisite_project_id: string
          relationship_type?: string
          required_by_date?: string | null
          required_phase_id?: string | null
          required_status?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          criticality?: string
          dependency_owner_id?: string | null
          dependent_project_id?: string
          id?: string
          notes?: string | null
          organization_id?: string
          prerequisite_framework_id?: string
          prerequisite_project_id?: string
          relationship_type?: string
          required_by_date?: string | null
          required_phase_id?: string | null
          required_status?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_dependencies_dependent_fkey"
            columns: ["dependent_project_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "project_dependencies_organization_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_dependencies_owner_fkey"
            columns: ["organization_id", "dependency_owner_id"]
            isOneToOne: false
            referencedRelation: "memberships"
            referencedColumns: ["organization_id", "user_id"]
          },
          {
            foreignKeyName: "project_dependencies_phase_fkey"
            columns: ["prerequisite_framework_id", "required_phase_id"]
            isOneToOne: false
            referencedRelation: "framework_phases"
            referencedColumns: ["framework_id", "id"]
          },
          {
            foreignKeyName: "project_dependencies_prerequisite_fkey"
            columns: ["prerequisite_project_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "project_dependencies_prerequisite_framework_fkey"
            columns: ["prerequisite_project_id", "prerequisite_framework_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id", "framework_id"]
          },
        ]
      }
      project_risks: {
        Row: {
          created_at: string
          description: string | null
          id: string
          impact: string
          mitigation: string | null
          organization_id: string
          owner_id: string | null
          probability: string
          project_id: string
          status: string
          target_date: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          impact?: string
          mitigation?: string | null
          organization_id: string
          owner_id?: string | null
          probability?: string
          project_id: string
          status?: string
          target_date?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          impact?: string
          mitigation?: string | null
          organization_id?: string
          owner_id?: string | null
          probability?: string
          project_id?: string
          status?: string
          target_date?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_risks_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_risks_organization_id_owner_id_fkey"
            columns: ["organization_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "memberships"
            referencedColumns: ["organization_id", "user_id"]
          },
          {
            foreignKeyName: "project_risks_project_id_organization_id_fkey"
            columns: ["project_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id", "organization_id"]
          },
        ]
      }
      projects: {
        Row: {
          archived_at: string | null
          client_id: string | null
          created_at: string
          due_date: string | null
          framework_id: string
          health: string
          id: string
          name: string
          next_gate: string | null
          notes: string | null
          organization_id: string
          owner_id: string | null
          phase_id: string | null
          portfolio_id: string | null
          programme_id: string | null
          progress: number
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          client_id?: string | null
          created_at?: string
          due_date?: string | null
          framework_id: string
          health?: string
          id?: string
          name: string
          next_gate?: string | null
          notes?: string | null
          organization_id: string
          owner_id?: string | null
          phase_id?: string | null
          portfolio_id?: string | null
          programme_id?: string | null
          progress?: number
          status?: string
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          client_id?: string | null
          created_at?: string
          due_date?: string | null
          framework_id?: string
          health?: string
          id?: string
          name?: string
          next_gate?: string | null
          notes?: string | null
          organization_id?: string
          owner_id?: string | null
          phase_id?: string | null
          portfolio_id?: string | null
          programme_id?: string | null
          progress?: number
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_client_fkey"
            columns: ["client_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "projects_framework_fkey"
            columns: ["framework_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "frameworks"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "projects_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_owner_fkey"
            columns: ["organization_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "memberships"
            referencedColumns: ["organization_id", "user_id"]
          },
          {
            foreignKeyName: "projects_phase_fkey"
            columns: ["framework_id", "phase_id"]
            isOneToOne: false
            referencedRelation: "framework_phases"
            referencedColumns: ["framework_id", "id"]
          },
          {
            foreignKeyName: "projects_portfolio_fkey"
            columns: ["portfolio_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "portfolios"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "projects_programme_fkey"
            columns: ["programme_id", "portfolio_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "programmes"
            referencedColumns: ["id", "portfolio_id", "organization_id"]
          },
        ]
      }
      prospect_engagements: {
        Row: {
          acquisition_channel: string
          acquisition_link_id: string | null
          additional_information: string | null
          campaign_name: string | null
          country: string | null
          email: string
          event_name: string | null
          expected_timeline: string
          form_version: string
          form_version_id: string
          full_name: string
          id: string
          industry: string
          job_title: string | null
          lead_id: string
          marketing_consent: boolean
          marketing_consent_at: string | null
          matched_client_id: string | null
          matched_contact_id: string | null
          organisation_name: string
          organization_id: string
          phone: string | null
          preferred_contact: string
          primary_objective: string
          primary_service: string
          privacy_acknowledged_at: string
          privacy_notice_version: string
          referring_employee_id: string | null
          retention_review_at: string
          selected_services: string[]
          source_name: string | null
          submission_key: string
          submitted_at: string
          utm_parameters: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          acquisition_channel: string
          acquisition_link_id?: string | null
          additional_information?: string | null
          campaign_name?: string | null
          country?: string | null
          email: string
          event_name?: string | null
          expected_timeline: string
          form_version: string
          form_version_id: string
          full_name: string
          id?: string
          industry: string
          job_title?: string | null
          lead_id: string
          marketing_consent?: boolean
          marketing_consent_at?: string | null
          matched_client_id?: string | null
          matched_contact_id?: string | null
          organisation_name: string
          organization_id: string
          phone?: string | null
          preferred_contact: string
          primary_objective: string
          primary_service: string
          privacy_acknowledged_at: string
          privacy_notice_version: string
          referring_employee_id?: string | null
          retention_review_at?: string
          selected_services: string[]
          source_name?: string | null
          submission_key: string
          submitted_at?: string
          utm_parameters?: NonNullable<Json>
        }
        Update: {
          acquisition_channel?: string
          acquisition_link_id?: string | null
          additional_information?: string | null
          campaign_name?: string | null
          country?: string | null
          email?: string
          event_name?: string | null
          expected_timeline?: string
          form_version?: string
          form_version_id?: string
          full_name?: string
          id?: string
          industry?: string
          job_title?: string | null
          lead_id?: string
          marketing_consent?: boolean
          marketing_consent_at?: string | null
          matched_client_id?: string | null
          matched_contact_id?: string | null
          organisation_name?: string
          organization_id?: string
          phone?: string | null
          preferred_contact?: string
          primary_objective?: string
          primary_service?: string
          privacy_acknowledged_at?: string
          privacy_notice_version?: string
          referring_employee_id?: string | null
          retention_review_at?: string
          selected_services?: string[]
          source_name?: string | null
          submission_key?: string
          submitted_at?: string
          utm_parameters?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "prospect_engagements_acquisition_link_id_organization_id_fkey"
            columns: ["acquisition_link_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "acquisition_links"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "prospect_engagements_form_version_id_organization_id_fkey"
            columns: ["form_version_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "engagement_form_versions"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "prospect_engagements_lead_id_organization_id_fkey"
            columns: ["lead_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "prospect_engagements_matched_client_id_organization_id_fkey"
            columns: ["matched_client_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "prospect_engagements_matched_contact_id_organization_id_fkey"
            columns: ["matched_contact_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "prospect_engagements_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prospect_engagements_referring_employee_id_organization_id_fkey"
            columns: ["referring_employee_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id", "organization_id"]
          },
        ]
      }
      quote_access_codes: {
        Row: {
          attempts: number
          code_hash: string
          code_salt: string
          consumed_at: string | null
          created_at: string
          expires_at: string
          id: string
          link_id: string
          organization_id: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          code_hash: string
          code_salt: string
          consumed_at?: string | null
          created_at?: string
          expires_at: string
          id?: string
          link_id: string
          organization_id: string
        }
        Update: {
          attempts?: number
          code_hash?: string
          code_salt?: string
          consumed_at?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          link_id?: string
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quote_access_codes_link_id_fkey"
            columns: ["link_id"]
            isOneToOne: false
            referencedRelation: "quote_access_links"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quote_access_codes_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      quote_access_links: {
        Row: {
          created_at: string
          created_by: string | null
          expires_at: string
          first_viewed_at: string | null
          id: string
          last_viewed_at: string | null
          organization_id: string
          quote_id: string
          recipient_email: string
          recipient_name: string | null
          revoked_at: string | null
          revoked_reason: string | null
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          expires_at: string
          first_viewed_at?: string | null
          id?: string
          last_viewed_at?: string | null
          organization_id: string
          quote_id: string
          recipient_email: string
          recipient_name?: string | null
          revoked_at?: string | null
          revoked_reason?: string | null
          token_hash: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          expires_at?: string
          first_viewed_at?: string | null
          id?: string
          last_viewed_at?: string | null
          organization_id?: string
          quote_id?: string
          recipient_email?: string
          recipient_name?: string | null
          revoked_at?: string | null
          revoked_reason?: string | null
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "quote_access_links_created_by_fkey"
            columns: ["organization_id", "created_by"]
            isOneToOne: false
            referencedRelation: "memberships"
            referencedColumns: ["organization_id", "user_id"]
          },
          {
            foreignKeyName: "quote_access_links_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quote_access_links_quote_fkey"
            columns: ["quote_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id", "organization_id"]
          },
        ]
      }
      quote_lines: {
        Row: {
          charge_kind: string | null
          created_at: string
          description: string | null
          id: string
          line_amount: number | null
          organization_id: string
          position: number
          quantity: number
          quote_id: string
          title: string
          unit_price: number
          updated_at: string
          vat_code: string
        }
        ComputedFields: never
        Insert: {
          charge_kind?: string | null
          created_at?: string
          description?: string | null
          id?: string
          line_amount?: never
          organization_id: string
          position?: number
          quantity: number
          quote_id: string
          title: string
          unit_price: number
          updated_at?: string
          vat_code?: string
        }
        Update: {
          charge_kind?: string | null
          created_at?: string
          description?: string | null
          id?: string
          line_amount?: never
          organization_id?: string
          position?: number
          quantity?: number
          quote_id?: string
          title?: string
          unit_price?: number
          updated_at?: string
          vat_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "quote_lines_quote_id_organization_id_fkey"
            columns: ["quote_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id", "organization_id"]
          },
        ]
      }
      quote_offerings: {
        Row: {
          created_at: string
          id: string
          offering_key: string
          offering_kind: string
          organization_id: string
          position: number
          quote_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          offering_key: string
          offering_kind: string
          organization_id: string
          position: number
          quote_id: string
        }
        Update: {
          created_at?: string
          id?: string
          offering_key?: string
          offering_kind?: string
          organization_id?: string
          position?: number
          quote_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quote_offerings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quote_offerings_quote_id_organization_id_fkey"
            columns: ["quote_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id", "organization_id"]
          },
        ]
      }
      quote_responses: {
        Row: {
          code_verified_at: string
          consent_given: boolean
          consent_text: string
          decided_at: string
          decision: string
          decline_comments: string | null
          decline_reason: string | null
          id: string
          ip_address: string | null
          link_id: string
          organization_id: string
          quote_id: string
          quote_number: string
          quote_version: number
          signatory_name: string
          signatory_organisation: string
          signatory_position: string
          snapshot_hash: string
          terms_sources: Json | null
          user_agent: string | null
          verified_email: string
        }
        ComputedFields: never
        Insert: {
          code_verified_at: string
          consent_given: boolean
          consent_text: string
          decided_at?: string
          decision: string
          decline_comments?: string | null
          decline_reason?: string | null
          id?: string
          ip_address?: string | null
          link_id: string
          organization_id: string
          quote_id: string
          quote_number: string
          quote_version: number
          signatory_name: string
          signatory_organisation: string
          signatory_position: string
          snapshot_hash: string
          terms_sources?: Json | null
          user_agent?: string | null
          verified_email: string
        }
        Update: {
          code_verified_at?: string
          consent_given?: boolean
          consent_text?: string
          decided_at?: string
          decision?: string
          decline_comments?: string | null
          decline_reason?: string | null
          id?: string
          ip_address?: string | null
          link_id?: string
          organization_id?: string
          quote_id?: string
          quote_number?: string
          quote_version?: number
          signatory_name?: string
          signatory_organisation?: string
          signatory_position?: string
          snapshot_hash?: string
          terms_sources?: Json | null
          user_agent?: string | null
          verified_email?: string
        }
        Relationships: [
          {
            foreignKeyName: "quote_responses_link_id_fkey"
            columns: ["link_id"]
            isOneToOne: true
            referencedRelation: "quote_access_links"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quote_responses_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quote_responses_quote_id_organization_id_fkey"
            columns: ["quote_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id", "organization_id"]
          },
        ]
      }
      quotes: {
        Row: {
          accepted_at: string | null
          archived_at: string | null
          bill_to: Json | null
          client_id: string | null
          client_name: string
          client_ref: string | null
          contact_name: string | null
          created_at: string
          currency: string
          id: string
          issue_date: string | null
          issuer: Json | null
          lead_id: string | null
          notes: string | null
          opportunity_id: string | null
          organization_id: string
          owner_id: string | null
          project_description: string | null
          project_name: string | null
          project_ref: string | null
          quote_number: string
          sent_at: string | null
          service_inclusions: string | null
          start_date: string | null
          status: string
          subtotal: number
          supersedes_quote_id: string | null
          tax_amount: number
          term_months: number | null
          terms: string | null
          terms_edited: boolean
          terms_sources: Json | null
          total_amount: number
          updated_at: string
          valid_until: string | null
          vat_rate: number
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          archived_at?: string | null
          bill_to?: Json | null
          client_id?: string | null
          client_name: string
          client_ref?: string | null
          contact_name?: string | null
          created_at?: string
          currency?: string
          id?: string
          issue_date?: string | null
          issuer?: Json | null
          lead_id?: string | null
          notes?: string | null
          opportunity_id?: string | null
          organization_id: string
          owner_id?: string | null
          project_description?: string | null
          project_name?: string | null
          project_ref?: string | null
          quote_number: string
          sent_at?: string | null
          service_inclusions?: string | null
          start_date?: string | null
          status?: string
          subtotal?: number
          supersedes_quote_id?: string | null
          tax_amount?: number
          term_months?: number | null
          terms?: string | null
          terms_edited?: boolean
          terms_sources?: Json | null
          total_amount?: number
          updated_at?: string
          valid_until?: string | null
          vat_rate?: number
        }
        Update: {
          accepted_at?: string | null
          archived_at?: string | null
          bill_to?: Json | null
          client_id?: string | null
          client_name?: string
          client_ref?: string | null
          contact_name?: string | null
          created_at?: string
          currency?: string
          id?: string
          issue_date?: string | null
          issuer?: Json | null
          lead_id?: string | null
          notes?: string | null
          opportunity_id?: string | null
          organization_id?: string
          owner_id?: string | null
          project_description?: string | null
          project_name?: string | null
          project_ref?: string | null
          quote_number?: string
          sent_at?: string | null
          service_inclusions?: string | null
          start_date?: string | null
          status?: string
          subtotal?: number
          supersedes_quote_id?: string | null
          tax_amount?: number
          term_months?: number | null
          terms?: string | null
          terms_edited?: boolean
          terms_sources?: Json | null
          total_amount?: number
          updated_at?: string
          valid_until?: string | null
          vat_rate?: number
        }
        Relationships: [
          {
            foreignKeyName: "quotes_client_id_organization_id_fkey"
            columns: ["client_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "quotes_lead_id_organization_id_fkey"
            columns: ["lead_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "quotes_opportunity_id_organization_id_fkey"
            columns: ["opportunity_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "sales_opportunities"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "quotes_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_owner_id_organization_id_fkey"
            columns: ["owner_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "quotes_supersedes_quote_fkey"
            columns: ["supersedes_quote_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id", "organization_id"]
          },
        ]
      }
      record_change_events: {
        Row: {
          actor_id: string | null
          changed_at: string
          id: number
          operation: string
          organization_id: string
          record_id: string
          resource: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          changed_at?: string
          id?: never
          operation: string
          organization_id: string
          record_id: string
          resource: string
        }
        Update: {
          actor_id?: string | null
          changed_at?: string
          id?: never
          operation?: string
          organization_id?: string
          record_id?: string
          resource?: string
        }
        Relationships: [
          {
            foreignKeyName: "record_change_events_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      record_index: {
        Row: {
          href: string
          organization_id: string
          record_id: string
          resource: string
          search_vector: unknown
          subtitle: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          href: string
          organization_id: string
          record_id: string
          resource: string
          search_vector?: never
          subtitle?: string
          title: string
          updated_at?: string
        }
        Update: {
          href?: string
          organization_id?: string
          record_id?: string
          resource?: string
          search_vector?: never
          subtitle?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "record_index_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      requirement_delivery_items: {
        Row: {
          created_at: string
          delivery_item_id: string
          id: string
          organization_id: string
          project_id: string
          requirement_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          delivery_item_id: string
          id?: string
          organization_id: string
          project_id: string
          requirement_id: string
        }
        Update: {
          created_at?: string
          delivery_item_id?: string
          id?: string
          organization_id?: string
          project_id?: string
          requirement_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "requirement_delivery_items_delivery_item_fkey"
            columns: ["delivery_item_id", "project_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "delivery_items"
            referencedColumns: ["id", "project_id", "organization_id"]
          },
          {
            foreignKeyName: "requirement_delivery_items_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "requirement_delivery_items_requirement_fkey"
            columns: ["requirement_id", "project_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "requirements"
            referencedColumns: ["id", "project_id", "organization_id"]
          },
        ]
      }
      requirement_evidence: {
        Row: {
          created_at: string
          evidence_id: string
          id: string
          organization_id: string
          project_id: string
          requirement_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          evidence_id: string
          id?: string
          organization_id: string
          project_id: string
          requirement_id: string
        }
        Update: {
          created_at?: string
          evidence_id?: string
          id?: string
          organization_id?: string
          project_id?: string
          requirement_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "requirement_evidence_evidence_fkey"
            columns: ["evidence_id", "project_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "governance_artefacts"
            referencedColumns: ["id", "project_id", "organization_id"]
          },
          {
            foreignKeyName: "requirement_evidence_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "requirement_evidence_requirement_fkey"
            columns: ["requirement_id", "project_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "requirements"
            referencedColumns: ["id", "project_id", "organization_id"]
          },
        ]
      }
      requirements: {
        Row: {
          created_at: string
          description: string | null
          id: string
          organization_id: string
          owner_id: string | null
          priority: string
          project_id: string
          status: string
          target_date: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          organization_id: string
          owner_id?: string | null
          priority?: string
          project_id: string
          status?: string
          target_date?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          organization_id?: string
          owner_id?: string | null
          priority?: string
          project_id?: string
          status?: string
          target_date?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "requirements_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "requirements_owner_fkey"
            columns: ["organization_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "memberships"
            referencedColumns: ["organization_id", "user_id"]
          },
          {
            foreignKeyName: "requirements_project_fkey"
            columns: ["project_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id", "organization_id"]
          },
        ]
      }
      rights_audit: {
        Row: {
          actor_id: string | null
          actor_name: string
          changes: NonNullable<Json>
          created_at: string
          id: string
          kind: string
          organization_id: string
          subject_email: string | null
          subject_name: string
          subject_user_id: string | null
          summary: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          actor_name: string
          changes?: NonNullable<Json>
          created_at?: string
          id?: string
          kind: string
          organization_id: string
          subject_email?: string | null
          subject_name: string
          subject_user_id?: string | null
          summary: string
        }
        Update: {
          actor_id?: string | null
          actor_name?: string
          changes?: NonNullable<Json>
          created_at?: string
          id?: string
          kind?: string
          organization_id?: string
          subject_email?: string | null
          subject_name?: string
          subject_user_id?: string | null
          summary?: string
        }
        Relationships: [
          {
            foreignKeyName: "rights_audit_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      sales_opportunities: {
        Row: {
          archived_at: string | null
          client_id: string | null
          client_name: string
          created_at: string
          currency: string
          expected_close: string | null
          expected_value: number
          id: string
          lead_id: string | null
          lost_reason: string | null
          name: string
          next_step: string | null
          notes: string | null
          organization_id: string
          owner_id: string | null
          probability_percent: number
          stage: string
          updated_at: string
          won_at: string | null
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          client_id?: string | null
          client_name: string
          created_at?: string
          currency?: string
          expected_close?: string | null
          expected_value?: number
          id?: string
          lead_id?: string | null
          lost_reason?: string | null
          name: string
          next_step?: string | null
          notes?: string | null
          organization_id: string
          owner_id?: string | null
          probability_percent?: number
          stage?: string
          updated_at?: string
          won_at?: string | null
        }
        Update: {
          archived_at?: string | null
          client_id?: string | null
          client_name?: string
          created_at?: string
          currency?: string
          expected_close?: string | null
          expected_value?: number
          id?: string
          lead_id?: string | null
          lost_reason?: string | null
          name?: string
          next_step?: string | null
          notes?: string | null
          organization_id?: string
          owner_id?: string | null
          probability_percent?: number
          stage?: string
          updated_at?: string
          won_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sales_opportunities_client_id_organization_id_fkey"
            columns: ["client_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "sales_opportunities_lead_id_organization_id_fkey"
            columns: ["lead_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "sales_opportunities_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_opportunities_owner_id_organization_id_fkey"
            columns: ["owner_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id", "organization_id"]
          },
        ]
      }
      subscription_events: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          id: number
          new_value: Json | null
          old_value: Json | null
          organization_id: string
          subscription_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          id?: never
          new_value?: Json | null
          old_value?: Json | null
          organization_id: string
          subscription_id: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          id?: never
          new_value?: Json | null
          old_value?: Json | null
          organization_id?: string
          subscription_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscription_events_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscription_events_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "platform_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      support_cases: {
        Row: {
          assignee_name: string | null
          case_number: number
          category: string
          created_at: string
          created_by: string | null
          id: string
          internal_notes: string | null
          organization_id: string
          priority: string
          resolution: string | null
          sla_due_at: string | null
          status: string
          subject: string
          support_ticket_id: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          assignee_name?: string | null
          case_number?: number
          category?: string
          created_at?: string
          created_by?: string | null
          id?: string
          internal_notes?: string | null
          organization_id: string
          priority?: string
          resolution?: string | null
          sla_due_at?: string | null
          status?: string
          subject: string
          support_ticket_id?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          assignee_name?: string | null
          case_number?: number
          category?: string
          created_at?: string
          created_by?: string | null
          id?: string
          internal_notes?: string | null
          organization_id?: string
          priority?: string
          resolution?: string | null
          sla_due_at?: string | null
          status?: string
          subject?: string
          support_ticket_id?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "support_cases_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_cases_support_ticket_id_organization_id_fkey"
            columns: ["support_ticket_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "support_tickets"
            referencedColumns: ["id", "organization_id"]
          },
        ]
      }
      support_tickets: {
        Row: {
          category: string
          created_at: string
          description: string
          id: string
          organization_id: string
          priority: string
          resolution: string | null
          status: string
          subject: string
          submitted_by: string
          ticket_number: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          description: string
          id?: string
          organization_id: string
          priority?: string
          resolution?: string | null
          status?: string
          subject: string
          submitted_by?: string
          ticket_number?: number
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string
          id?: string
          organization_id?: string
          priority?: string
          resolution?: string | null
          status?: string
          subject?: string
          submitted_by?: string
          ticket_number?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_tickets_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          archived_at: string | null
          assignee_id: string | null
          client_id: string | null
          completed_at: string | null
          created_at: string
          created_by: string | null
          description: string | null
          due_at: string | null
          id: string
          lead_id: string | null
          onboarding_id: string | null
          opportunity_id: string | null
          organization_id: string
          priority: string
          project_id: string | null
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          assignee_id?: string | null
          client_id?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_at?: string | null
          id?: string
          lead_id?: string | null
          onboarding_id?: string | null
          opportunity_id?: string | null
          organization_id: string
          priority?: string
          project_id?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          assignee_id?: string | null
          client_id?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_at?: string | null
          id?: string
          lead_id?: string | null
          onboarding_id?: string | null
          opportunity_id?: string | null
          organization_id?: string
          priority?: string
          project_id?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_assignee_id_organization_id_fkey"
            columns: ["assignee_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "tasks_client_id_organization_id_fkey"
            columns: ["client_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "tasks_lead_id_organization_id_fkey"
            columns: ["lead_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "tasks_onboarding_id_organization_id_fkey"
            columns: ["onboarding_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "client_onboardings"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "tasks_opportunity_id_organization_id_fkey"
            columns: ["opportunity_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "sales_opportunities"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "tasks_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_project_id_organization_id_fkey"
            columns: ["project_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id", "organization_id"]
          },
        ]
      }
      team_hidden_addresses: {
        Row: {
          created_at: string
          created_by: string | null
          email: string
          organization_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          email: string
          organization_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          email?: string
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_hidden_addresses_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      team_members: {
        Row: {
          access_role: string
          archived_at: string | null
          availability: string
          availability_note: string | null
          capacity_percent: number
          created_at: string
          delivery_role: string | null
          department: string | null
          email: string
          full_name: string
          id: string
          job_title: string | null
          joined_on: string | null
          manager_id: string | null
          organization_id: string
          status: string
          team_name: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          access_role?: string
          archived_at?: string | null
          availability?: string
          availability_note?: string | null
          capacity_percent?: number
          created_at?: string
          delivery_role?: string | null
          department?: string | null
          email: string
          full_name: string
          id?: string
          job_title?: string | null
          joined_on?: string | null
          manager_id?: string | null
          organization_id: string
          status?: string
          team_name?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          access_role?: string
          archived_at?: string | null
          availability?: string
          availability_note?: string | null
          capacity_percent?: number
          created_at?: string
          delivery_role?: string | null
          department?: string | null
          email?: string
          full_name?: string
          id?: string
          job_title?: string | null
          joined_on?: string | null
          manager_id?: string | null
          organization_id?: string
          status?: string
          team_name?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "team_members_manager_id_organization_id_fkey"
            columns: ["manager_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "team_members_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_members_organization_id_user_id_fkey"
            columns: ["organization_id", "user_id"]
            isOneToOne: false
            referencedRelation: "memberships"
            referencedColumns: ["organization_id", "user_id"]
          },
        ]
      }
      tenant_configurations: {
        Row: {
          approval_escalation_hours: number
          created_at: string
          data_region: string
          default_currency: string
          evidence_required: boolean
          operating_model: string
          organization_id: string
          project_visibility: string
          retention_days: number
          strategic_objectives: string[]
          timezone: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          approval_escalation_hours?: number
          created_at?: string
          data_region?: string
          default_currency?: string
          evidence_required?: boolean
          operating_model?: string
          organization_id: string
          project_visibility?: string
          retention_days?: number
          strategic_objectives?: string[]
          timezone?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          approval_escalation_hours?: number
          created_at?: string
          data_region?: string
          default_currency?: string
          evidence_required?: boolean
          operating_model?: string
          organization_id?: string
          project_visibility?: string
          retention_days?: number
          strategic_objectives?: string[]
          timezone?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tenant_configurations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      terms_template_versions: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          archived_at: string | null
          body: string
          change_note: string | null
          created_at: string
          created_by: string | null
          effective_from: string | null
          id: string
          inclusions: string
          organization_id: string
          status: string
          template_id: string
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          archived_at?: string | null
          body?: string
          change_note?: string | null
          created_at?: string
          created_by?: string | null
          effective_from?: string | null
          id?: string
          inclusions?: string
          organization_id: string
          status: string
          template_id: string
          updated_at?: string
          version: number
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          archived_at?: string | null
          body?: string
          change_note?: string | null
          created_at?: string
          created_by?: string | null
          effective_from?: string | null
          id?: string
          inclusions?: string
          organization_id?: string
          status?: string
          template_id?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "terms_versions_template_fkey"
            columns: ["template_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "terms_templates"
            referencedColumns: ["id", "organization_id"]
          },
        ]
      }
      terms_templates: {
        Row: {
          applies_to: string
          created_at: string
          id: string
          organization_id: string
          target_key: string | null
          target_kind: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          applies_to: string
          created_at?: string
          id?: string
          organization_id: string
          target_key?: string | null
          target_kind: string
          title: string
          updated_at?: string
        }
        Update: {
          applies_to?: string
          created_at?: string
          id?: string
          organization_id?: string
          target_key?: string | null
          target_kind?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "terms_templates_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      user_rights: {
        Row: {
          email: string | null
          id: string
          organization_id: string
          overrides: NonNullable<Json>
          restrictions: NonNullable<Json>
          scopes: NonNullable<Json>
          updated_at: string
          updated_by: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          email?: string | null
          id?: string
          organization_id: string
          overrides?: NonNullable<Json>
          restrictions?: NonNullable<Json>
          scopes?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
          user_id?: string | null
        }
        Update: {
          email?: string | null
          id?: string
          organization_id?: string
          overrides?: NonNullable<Json>
          restrictions?: NonNullable<Json>
          scopes?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "user_rights_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      vendors: {
        Row: {
          archived_at: string | null
          compliance_status: string
          contact_email: string | null
          contract_end: string | null
          contract_start: string | null
          contract_value: number | null
          created_at: string
          data_sensitivity: string
          id: string
          name: string
          notes: string | null
          organization_id: string
          owner_id: string | null
          phone: string | null
          primary_contact: string | null
          region: string | null
          renewal_notice_days: number | null
          risk_level: string
          service_category: string | null
          sla_percent: number | null
          status: string
          updated_at: string
          vendor_type: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          compliance_status?: string
          contact_email?: string | null
          contract_end?: string | null
          contract_start?: string | null
          contract_value?: number | null
          created_at?: string
          data_sensitivity?: string
          id?: string
          name: string
          notes?: string | null
          organization_id: string
          owner_id?: string | null
          phone?: string | null
          primary_contact?: string | null
          region?: string | null
          renewal_notice_days?: number | null
          risk_level?: string
          service_category?: string | null
          sla_percent?: number | null
          status?: string
          updated_at?: string
          vendor_type?: string
        }
        Update: {
          archived_at?: string | null
          compliance_status?: string
          contact_email?: string | null
          contract_end?: string | null
          contract_start?: string | null
          contract_value?: number | null
          created_at?: string
          data_sensitivity?: string
          id?: string
          name?: string
          notes?: string | null
          organization_id?: string
          owner_id?: string | null
          phone?: string | null
          primary_contact?: string | null
          region?: string | null
          renewal_notice_days?: number | null
          risk_level?: string
          service_category?: string | null
          sla_percent?: number | null
          status?: string
          updated_at?: string
          vendor_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "vendors_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendors_owner_id_organization_id_fkey"
            columns: ["owner_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id", "organization_id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_invitation: { Args: { raw_token: string }; Returns: string }
      activity_actor: { Args: { p_organization_id: string }; Returns: string }
      approve_first_invoice: { Args: { p_item_id: string }; Returns: Json }
      approve_terms_version: { Args: { p_version: string }; Returns: undefined }
      archive_terms_version: { Args: { p_version: string }; Returns: undefined }
      billing_due_items: {
        Args: { p_limit: number }
        Returns: {
          item_id: string
          step: string
        }[]
      }
      billing_invoice_readiness: {
        Args: { p_invoice_id: string }
        Returns: string[]
      }
      billing_mark_notice_email: {
        Args: { p_id: string; p_sent: boolean }
        Returns: undefined
      }
      billing_nightly: { Args: Record<PropertyKey, never>; Returns: Json }
      billing_pending_notice_emails: {
        Args: { p_limit: number }
        Returns: {
          body: string
          id: string
          quote_id: string
          subject: string
          to_address: string
        }[]
      }
      billing_plan_set_state: {
        Args: { p_action: string; p_plan_id: string; p_reason: string }
        Returns: undefined
      }
      billing_readiness: { Args: { p_quote_id: string }; Returns: Json }
      billing_record_send: {
        Args: {
          p_body: string
          p_bytes: number
          p_item_id: string
          p_sha256: string
          p_subject: string
          p_to: string
        }
        Returns: string
      }
      billing_record_send_failure: {
        Args: { p_code: string; p_item_id: string }
        Returns: Json
      }
      billing_reminder_candidates: {
        Args: { p_limit: number; p_on?: string }
        Returns: {
          invoice_id: string
          sequence: number
        }[]
      }
      billing_reminder_claim: {
        Args: { p_invoice_id: string; p_on?: string }
        Returns: Json
      }
      billing_reminder_record: {
        Args: {
          p_bytes: number
          p_invoice_id: string
          p_sequence: number
          p_sha256: string
          p_subject: string
          p_to: string
        }
        Returns: string
      }
      billing_reminder_release: {
        Args: {
          p_count_attempt?: boolean
          p_invoice_id: string
          p_sequence: number
        }
        Returns: undefined
      }
      billing_reminders_set_paused: {
        Args: { p_invoice_id: string; p_paused: boolean; p_reason: string }
        Returns: undefined
      }
      billing_run_item: {
        Args: { p_email_cap: number; p_item_id: string }
        Returns: Json
      }
      billing_send_context: { Args: { p_item_id: string }; Returns: Json }
      billing_set_readiness_override: {
        Args: { p_override: boolean; p_quote_id: string; p_reason: string }
        Returns: undefined
      }
      cancel_invoice: { Args: { p_invoice: string }; Returns: undefined }
      claim_directory_membership: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      consume_prospect_rate_limit: {
        Args: {
          p_identifier_hash: string
          p_limit?: number
          p_window_seconds?: number
        }
        Returns: boolean
      }
      convert_lead: {
        Args: { p_client_id?: string; p_lead_id: string }
        Returns: Json
      }
      create_client_api_key: {
        Args: { p_name: string; p_organization_id: string }
        Returns: string
      }
      create_client_feed_key: {
        Args: { p_name: string; p_organization_id: string }
        Returns: string
      }
      create_invoice_from_quote: {
        Args: { p_quote_id: string }
        Returns: string
      }
      create_plan_item_invoice: { Args: { p_item_id: string }; Returns: string }
      create_quote_access_link: {
        Args: {
          p_quote_id: string
          p_recipient_email: string
          p_recipient_name?: string
        }
        Returns: string
      }
      create_terms_template: {
        Args: {
          p_applies_to: string
          p_org: string
          p_target_key: string
          p_target_kind: string
          p_title: string
        }
        Returns: string
      }
      crm_overview_activity: {
        Args: {
          p_limit?: number
          p_modules: string[]
          p_organization_id: string
        }
        Returns: Json
      }
      crm_overview_kpis: {
        Args: {
          p_modules: string[]
          p_organization_id: string
          p_timezone?: string
        }
        Returns: Json
      }
      crm_overview_pipeline: {
        Args: {
          p_modules: string[]
          p_organization_id: string
          p_timezone?: string
        }
        Returns: Json
      }
      crm_overview_revenue: {
        Args: {
          p_modules: string[]
          p_organization_id: string
          p_timezone?: string
        }
        Returns: Json
      }
      delete_organization: { Args: { target_org: string }; Returns: undefined }
      deliver_calendar_reminders: {
        Args: { p_organization_id: string }
        Returns: number
      }
      discard_terms_draft: { Args: { p_template: string }; Returns: undefined }
      duplicate_quote: { Args: { p_id: string }; Returns: string }
      enqueue_automation_rule: {
        Args: { p_input?: Json; p_rule_id: string }
        Returns: string
      }
      forecast_months: {
        Args: { p_org: string }
        Returns: {
          bucket: string
          collected: number
          currency: string
          invoices_due: number
          month: string
          pipeline: number
        }[]
      }
      get_clients_for_api_key: {
        Args: {
          p_cursor?: string
          p_key: string
          p_limit?: number
          p_updated_since?: string
        }
        Returns: Json
      }
      get_hive_feed_status: {
        Args: { p_client_id?: string; p_organization_id: string }
        Returns: Json
      }
      get_origin_products_admin: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      has_right: {
        Args: { p_action: string; p_module: string; p_organization_id: string }
        Returns: boolean
      }
      has_role: { Args: { org: string; roles: string[] }; Returns: boolean }
      has_role_for: {
        Args: { actor: string; org: string; roles: string[] }
        Returns: boolean
      }
      ingest_integration_event: {
        Args: {
          p_connection_id: string
          p_event_key: string
          p_external_id?: string
          p_payload?: Json
          p_secret: string
        }
        Returns: {
          event_id: number
          run_ids: string[]
        }[]
      }
      invitation_preview: {
        Args: { raw_token: string }
        Returns: {
          email: string
          organization_name: string
        }[]
      }
      is_himark_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_member_of: { Args: { org: string }; Returns: boolean }
      issue_invoice: { Args: { p_id: string }; Returns: Json }
      list_client_feed_keys: {
        Args: { p_organization_id: string }
        Returns: {
          created_at: string
          id: string
          last_used_at: string
          name: string
          revoked_at: string
        }[]
      }
      list_organization_members: {
        Args: { p_organization_id: string }
        Returns: {
          email: string
          full_name: string
          role_id: string
          status: string
          user_id: string
        }[]
      }
      list_provisioned_organizations: {
        Args: Record<PropertyKey, never>
        Returns: {
          admin_email: string
          created_at: string
          id: string
          name: string
          slug: string
          status: string
        }[]
      }
      mark_expired_quotes: {
        Args: { p_organization_id?: string }
        Returns: number
      }
      mark_overdue_invoices: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      market_import: {
        Args: { p_organization_id: string; p_rows: Json }
        Returns: Json
      }
      next_document_number: {
        Args: { p_kind: string; p_org: string }
        Returns: string
      }
      portal_decide: {
        Args: {
          p_code: string
          p_consent: boolean
          p_consent_text: string
          p_decision: string
          p_decline_comments: string
          p_decline_reason: string
          p_ip: string
          p_signatory_name: string
          p_signatory_organisation: string
          p_signatory_position: string
          p_snapshot_hash: string
          p_token: string
          p_user_agent: string
        }
        Returns: Json
      }
      portal_get_quote: { Args: { p_token: string }; Returns: Json }
      portal_issue_code: { Args: { p_token: string }; Returns: Json }
      portal_record_view: { Args: { p_token: string }; Returns: undefined }
      provision_organization: {
        Args: {
          p_actor_id: string
          p_admin_email: string
          p_expires_at: string
          p_name: string
          p_slug: string
          p_tier?: string
          p_token_hash: string
        }
        Returns: string
      }
      publish_engagement_form_version: {
        Args: { p_version_id: string }
        Returns: undefined
      }
      record_acquisition_visit: { Args: { p_token: string }; Returns: boolean }
      record_document_email: {
        Args: {
          p_body: string
          p_bytes: number
          p_id: string
          p_kind: string
          p_sha256: string
          p_subject: string
          p_to: string
        }
        Returns: string
      }
      record_payment: {
        Args: {
          p_amount: number
          p_invoice: string
          p_method: string
          p_received_on: string
          p_reference: string
        }
        Returns: string
      }
      record_timeline: {
        Args: {
          p_before?: string
          p_before_id?: string
          p_id: string
          p_kind: string
          p_limit?: number
        }
        Returns: {
          body: string | null
          client_id: string | null
          created_at: string
          created_by: string | null
          details: NonNullable<Json>
          id: string
          kind: string
          lead_id: string | null
          occurred_at: string
          opportunity_id: string | null
          organization_id: string
          quote_id: string | null
          subject: string
        }[]
        SetofOptions: {
          from: "*"
          to: "activities"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      register_summary: {
        Args: { p_kind: string; p_org: string }
        Returns: Json
      }
      reissue_invitation: {
        Args: {
          p_actor_id: string
          p_email: string
          p_expires_at: string
          p_organization_id: string
          p_token_hash: string
        }
        Returns: undefined
      }
      reorder_framework_phases: {
        Args: { p_framework_id: string; p_phase_ids: string[] }
        Returns: undefined
      }
      restore_terms_version: { Args: { p_version: string }; Returns: string }
      revise_quote: { Args: { p_id: string }; Returns: string }
      revoke_client_api_key: { Args: { p_key_id: string }; Returns: undefined }
      revoke_client_feed_key: { Args: { p_key_id: string }; Returns: undefined }
      revoke_quote_access_link: {
        Args: { p_link_id: string; p_reason?: string }
        Returns: undefined
      }
      rights_editable: {
        Args: { p_email: string; p_organization_id: string; p_user_id: string }
        Returns: boolean
      }
      rights_value: {
        Args: {
          p_action: string
          p_module: string
          p_overrides: Json
          p_restrictions: Json
          p_role: string
        }
        Returns: boolean
      }
      rls_test_give_azure_identity: {
        Args: { target_email: string; target_user_id: string }
        Returns: undefined
      }
      rotate_integration_secret: {
        Args: { p_connection_id: string }
        Returns: string
      }
      save_origin_product: {
        Args: {
          p_category: string
          p_credit_unit: string
          p_description: string
          p_engagement_type: string
          p_entitlements: Json
          p_fixed_price?: number
          p_maximum_credits: number
          p_minimum_credits: number
          p_name: string
          p_product_id: string
          p_status: string
        }
        Returns: string
      }
      save_terms_draft: {
        Args: {
          p_body: string
          p_change_note: string
          p_effective_from: string
          p_inclusions: string
          p_template: string
        }
        Returns: string
      }
      search_organization_records: {
        Args: {
          result_limit?: number
          search_query: string
          target_organization: string
        }
        Returns: {
          href: string
          rank: number
          record_id: string
          resource: string
          subtitle: string
          title: string
          updated_at: string
        }[]
      }
      seed_commercial_terms: { Args: { p_org: string }; Returns: undefined }
      send_quote: { Args: { p_id: string }; Returns: Json }
      set_document_offerings: {
        Args: { p_document: string; p_kind: string; p_offerings: Json }
        Returns: undefined
      }
      set_document_terms: {
        Args: {
          p_document: string
          p_edited: boolean
          p_inclusions: string
          p_kind: string
          p_sources: Json
          p_terms: string
        }
        Returns: undefined
      }
      set_primary_contact: {
        Args: { p_contact_id: string }
        Returns: undefined
      }
      show_limit: { Args: Record<PropertyKey, never>; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
      submit_prospect_engagement: {
        Args: { p_submission: Json }
        Returns: Json
      }
      team_microsoft_user_ids: {
        Args: { p_organization_id: string }
        Returns: string[]
      }
      void_payment: {
        Args: { p_payment: string; p_reason: string }
        Returns: undefined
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
