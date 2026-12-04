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
      analysis_runs: {
        Row: {
          assessment_id: string
          engine: string
          id: string
          is_live_ai: boolean
          owner_id: string
          run_at: string
          summary: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          assessment_id: string
          engine: string
          id?: string
          is_live_ai?: boolean
          owner_id: string
          run_at?: string
          summary: NonNullable<Json>
        }
        Update: {
          assessment_id?: string
          engine?: string
          id?: string
          is_live_ai?: boolean
          owner_id?: string
          run_at?: string
          summary?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "analysis_runs_assessment_id_fkey"
            columns: ["assessment_id"]
            isOneToOne: false
            referencedRelation: "assessments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "analysis_runs_assessment_id_fkey"
            columns: ["assessment_id"]
            isOneToOne: false
            referencedRelation: "student_learning_gaps"
            referencedColumns: ["assessment_id"]
          },
          {
            foreignKeyName: "analysis_runs_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      approval_history: {
        Row: {
          action: string
          actor_id: string
          at: string
          id: number
          item_id: string | null
          item_label: string
          item_type: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id: string
          at?: string
          id?: never
          item_id?: string | null
          item_label: string
          item_type: string
        }
        Update: {
          action?: string
          actor_id?: string
          at?: string
          id?: never
          item_id?: string | null
          item_label?: string
          item_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "approval_history_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      assessment_questions: {
        Row: {
          answer_key: string | null
          assessment_id: string
          explanation: string | null
          id: string
          options: NonNullable<Json>
          passage: string | null
          position: number
          prompt: string
          rubric: NonNullable<Json>
          type: string
        }
        ComputedFields: never
        Insert: {
          answer_key?: string | null
          assessment_id: string
          explanation?: string | null
          id?: string
          options?: NonNullable<Json>
          passage?: string | null
          position: number
          prompt: string
          rubric?: NonNullable<Json>
          type: string
        }
        Update: {
          answer_key?: string | null
          assessment_id?: string
          explanation?: string | null
          id?: string
          options?: NonNullable<Json>
          passage?: string | null
          position?: number
          prompt?: string
          rubric?: NonNullable<Json>
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "assessment_questions_assessment_id_fkey"
            columns: ["assessment_id"]
            isOneToOne: false
            referencedRelation: "assessments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assessment_questions_assessment_id_fkey"
            columns: ["assessment_id"]
            isOneToOne: false
            referencedRelation: "student_learning_gaps"
            referencedColumns: ["assessment_id"]
          },
        ]
      }
      assessments: {
        Row: {
          classroom_id: string
          content_version: number
          created_at: string
          due_date: string | null
          grade: number | null
          id: string
          instructions: string | null
          published_at: string | null
          skill: string
          status: string
          subject: string
          title: string
        }
        ComputedFields: never
        Insert: {
          classroom_id: string
          content_version?: number
          created_at?: string
          due_date?: string | null
          grade?: number | null
          id?: string
          instructions?: string | null
          published_at?: string | null
          skill?: string
          status?: string
          subject?: string
          title: string
        }
        Update: {
          classroom_id?: string
          content_version?: number
          created_at?: string
          due_date?: string | null
          grade?: number | null
          id?: string
          instructions?: string | null
          published_at?: string | null
          skill?: string
          status?: string
          subject?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "assessments_classroom_id_fkey"
            columns: ["classroom_id"]
            isOneToOne: false
            referencedRelation: "classrooms"
            referencedColumns: ["id"]
          },
        ]
      }
      classroom_members: {
        Row: {
          classroom_id: string
          joined_at: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          classroom_id: string
          joined_at?: string
          student_id: string
        }
        Update: {
          classroom_id?: string
          joined_at?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "classroom_members_classroom_id_fkey"
            columns: ["classroom_id"]
            isOneToOne: false
            referencedRelation: "classrooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "classroom_members_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      classrooms: {
        Row: {
          archived: boolean
          created_at: string
          description: string | null
          grade: number | null
          id: string
          invite_code: string
          name: string
          owner_id: string
          school_id: string
          subject: string
          term: string
        }
        ComputedFields: never
        Insert: {
          archived?: boolean
          created_at?: string
          description?: string | null
          grade?: number | null
          id?: string
          invite_code?: string
          name: string
          owner_id: string
          school_id: string
          subject?: string
          term?: string
        }
        Update: {
          archived?: boolean
          created_at?: string
          description?: string | null
          grade?: number | null
          id?: string
          invite_code?: string
          name?: string
          owner_id?: string
          school_id?: string
          subject?: string
          term?: string
        }
        Relationships: [
          {
            foreignKeyName: "classrooms_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "classrooms_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      cluster_members: {
        Row: {
          cluster_id: string
          evidence: NonNullable<Json>
          isolated: boolean
          student_id: string
        }
        ComputedFields: never
        Insert: {
          cluster_id: string
          evidence: NonNullable<Json>
          isolated?: boolean
          student_id: string
        }
        Update: {
          cluster_id?: string
          evidence?: NonNullable<Json>
          isolated?: boolean
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cluster_members_cluster_id_fkey"
            columns: ["cluster_id"]
            isOneToOne: false
            referencedRelation: "misconception_clusters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cluster_members_cluster_id_fkey"
            columns: ["cluster_id"]
            isOneToOne: false
            referencedRelation: "student_learning_gaps"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cluster_members_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      demo_assignments: {
        Row: {
          content: NonNullable<Json>
          grade: number
          id: string
          skill: string
          subject: string
          title: string
        }
        ComputedFields: never
        Insert: {
          content: NonNullable<Json>
          grade: number
          id: string
          skill: string
          subject: string
          title: string
        }
        Update: {
          content?: NonNullable<Json>
          grade?: number
          id?: string
          skill?: string
          subject?: string
          title?: string
        }
        Relationships: []
      }
      feedback: {
        Row: {
          body: string
          cluster_id: string | null
          generated_by: string
          id: string
          next_step: string | null
          question_position: number | null
          released_at: string | null
          status: string
          student_id: string
          submission_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body: string
          cluster_id?: string | null
          generated_by: string
          id?: string
          next_step?: string | null
          question_position?: number | null
          released_at?: string | null
          status?: string
          student_id: string
          submission_id?: string | null
          updated_at?: string
        }
        Update: {
          body?: string
          cluster_id?: string | null
          generated_by?: string
          id?: string
          next_step?: string | null
          question_position?: number | null
          released_at?: string | null
          status?: string
          student_id?: string
          submission_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "feedback_cluster_id_fkey"
            columns: ["cluster_id"]
            isOneToOne: false
            referencedRelation: "misconception_clusters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feedback_cluster_id_fkey"
            columns: ["cluster_id"]
            isOneToOne: false
            referencedRelation: "student_learning_gaps"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feedback_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feedback_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "submissions"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_assignments: {
        Row: {
          assigned_at: string
          assigned_by: string
          cluster_id: string
          lesson_id: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string
          assigned_by: string
          cluster_id: string
          lesson_id: string
          student_id: string
        }
        Update: {
          assigned_at?: string
          assigned_by?: string
          cluster_id?: string
          lesson_id?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lesson_assignments_assigned_by_fkey"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_assignments_cluster_id_fkey"
            columns: ["cluster_id"]
            isOneToOne: false
            referencedRelation: "misconception_clusters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_assignments_cluster_id_fkey"
            columns: ["cluster_id"]
            isOneToOne: false
            referencedRelation: "student_learning_gaps"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_assignments_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_assignments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_progress: {
        Row: {
          answers: NonNullable<Json>
          completed_at: string | null
          lesson_id: string
          started_at: string
          steps_done: NonNullable<Json>
          student_id: string
        }
        ComputedFields: never
        Insert: {
          answers?: NonNullable<Json>
          completed_at?: string | null
          lesson_id: string
          started_at?: string
          steps_done?: NonNullable<Json>
          student_id: string
        }
        Update: {
          answers?: NonNullable<Json>
          completed_at?: string | null
          lesson_id?: string
          started_at?: string
          steps_done?: NonNullable<Json>
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lesson_progress_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_progress_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_recommendations: {
        Row: {
          cluster_id: string
          decided_at: string | null
          lesson_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          cluster_id: string
          decided_at?: string | null
          lesson_id: string
          status?: string
        }
        Update: {
          cluster_id?: string
          decided_at?: string | null
          lesson_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "lesson_recommendations_cluster_id_fkey"
            columns: ["cluster_id"]
            isOneToOne: true
            referencedRelation: "misconception_clusters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_recommendations_cluster_id_fkey"
            columns: ["cluster_id"]
            isOneToOne: true
            referencedRelation: "student_learning_gaps"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_recommendations_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_videos: {
        Row: {
          channel: string
          cluster_id: string
          explanation: string
          id: string
          lesson_id: string
          title: string
          video_id: string
        }
        ComputedFields: never
        Insert: {
          channel: string
          cluster_id: string
          explanation: string
          id?: string
          lesson_id: string
          title: string
          video_id: string
        }
        Update: {
          channel?: string
          cluster_id?: string
          explanation?: string
          id?: string
          lesson_id?: string
          title?: string
          video_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lesson_videos_cluster_id_fkey"
            columns: ["cluster_id"]
            isOneToOne: false
            referencedRelation: "misconception_clusters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_videos_cluster_id_fkey"
            columns: ["cluster_id"]
            isOneToOne: false
            referencedRelation: "student_learning_gaps"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_videos_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      lessons: {
        Row: {
          content: NonNullable<Json>
          family: string
          grade_max: number
          grade_min: number
          id: string
          minutes: number
          objective: string
          subject: string
          title: string
        }
        ComputedFields: never
        Insert: {
          content: NonNullable<Json>
          family: string
          grade_max?: number
          grade_min?: number
          id: string
          minutes?: number
          objective: string
          subject?: string
          title: string
        }
        Update: {
          content?: NonNullable<Json>
          family?: string
          grade_max?: number
          grade_min?: number
          id?: string
          minutes?: number
          objective?: string
          subject?: string
          title?: string
        }
        Relationships: []
      }
      migration_identities: {
        Row: {
          email: string
          linked_at: string | null
          mapped_user_id: string | null
          original_user_id: string
        }
        ComputedFields: never
        Insert: {
          email: string
          linked_at?: string | null
          mapped_user_id?: string | null
          original_user_id: string
        }
        Update: {
          email?: string
          linked_at?: string | null
          mapped_user_id?: string | null
          original_user_id?: string
        }
        Relationships: []
      }
      misconception_clusters: {
        Row: {
          decided_at: string | null
          family: string
          id: string
          insight: string
          rationale: string
          run_id: string
          shared_with_students: boolean
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          decided_at?: string | null
          family: string
          id?: string
          insight: string
          rationale: string
          run_id: string
          shared_with_students?: boolean
          status?: string
          title: string
        }
        Update: {
          decided_at?: string | null
          family?: string
          id?: string
          insight?: string
          rationale?: string
          run_id?: string
          shared_with_students?: boolean
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "misconception_clusters_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "analysis_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string
          id: string
          school_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          full_name?: string
          id: string
          school_id?: string | null
        }
        Update: {
          created_at?: string
          full_name?: string
          id?: string
          school_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      schools: {
        Row: {
          created_at: string
          id: string
          name: string
          retention_days: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          retention_days?: number
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          retention_days?: number
        }
        Relationships: []
      }
      submission_drafts: {
        Row: {
          answers: NonNullable<Json>
          assessment_id: string
          saved_at: string
          student_id: string
          work: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          answers?: NonNullable<Json>
          assessment_id: string
          saved_at?: string
          student_id: string
          work?: NonNullable<Json>
        }
        Update: {
          answers?: NonNullable<Json>
          assessment_id?: string
          saved_at?: string
          student_id?: string
          work?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "submission_drafts_assessment_id_fkey"
            columns: ["assessment_id"]
            isOneToOne: false
            referencedRelation: "assessments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "submission_drafts_assessment_id_fkey"
            columns: ["assessment_id"]
            isOneToOne: false
            referencedRelation: "student_learning_gaps"
            referencedColumns: ["assessment_id"]
          },
          {
            foreignKeyName: "submission_drafts_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      submissions: {
        Row: {
          answers: NonNullable<Json>
          assessment_id: string
          id: string
          source: string
          student_id: string
          submitted_at: string
          teacher_marks: NonNullable<Json>
          work: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          answers: NonNullable<Json>
          assessment_id: string
          id?: string
          source?: string
          student_id: string
          submitted_at?: string
          teacher_marks?: NonNullable<Json>
          work?: NonNullable<Json>
        }
        Update: {
          answers?: NonNullable<Json>
          assessment_id?: string
          id?: string
          source?: string
          student_id?: string
          submitted_at?: string
          teacher_marks?: NonNullable<Json>
          work?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "submissions_assessment_id_fkey"
            columns: ["assessment_id"]
            isOneToOne: false
            referencedRelation: "assessments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "submissions_assessment_id_fkey"
            columns: ["assessment_id"]
            isOneToOne: false
            referencedRelation: "student_learning_gaps"
            referencedColumns: ["assessment_id"]
          },
          {
            foreignKeyName: "submissions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          role: Database["public"]["Enums"]["miq_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          role: Database["public"]["Enums"]["miq_role"]
          user_id: string
        }
        Update: {
          role?: Database["public"]["Enums"]["miq_role"]
          user_id?: string
        }
        Relationships: []
      }
      video_searches: {
        Row: {
          cluster_id: string
          id: string
          owner_id: string
          query: string
          searched_at: string
          videos: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          cluster_id: string
          id?: string
          owner_id: string
          query: string
          searched_at?: string
          videos?: NonNullable<Json>
        }
        Update: {
          cluster_id?: string
          id?: string
          owner_id?: string
          query?: string
          searched_at?: string
          videos?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "video_searches_cluster_id_fkey"
            columns: ["cluster_id"]
            isOneToOne: false
            referencedRelation: "misconception_clusters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "video_searches_cluster_id_fkey"
            columns: ["cluster_id"]
            isOneToOne: false
            referencedRelation: "student_learning_gaps"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "video_searches_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      work_images: {
        Row: {
          assessment_id: string
          confirmed_text: string | null
          created_at: string
          feedback_id: string | null
          id: string
          owner_id: string
          question_position: number
          storage_path: string
          student_id: string
          transcription: string
        }
        ComputedFields: never
        Insert: {
          assessment_id: string
          confirmed_text?: string | null
          created_at?: string
          feedback_id?: string | null
          id?: string
          owner_id: string
          question_position: number
          storage_path: string
          student_id: string
          transcription?: string
        }
        Update: {
          assessment_id?: string
          confirmed_text?: string | null
          created_at?: string
          feedback_id?: string | null
          id?: string
          owner_id?: string
          question_position?: number
          storage_path?: string
          student_id?: string
          transcription?: string
        }
        Relationships: [
          {
            foreignKeyName: "work_images_assessment_id_fkey"
            columns: ["assessment_id"]
            isOneToOne: false
            referencedRelation: "assessments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_images_assessment_id_fkey"
            columns: ["assessment_id"]
            isOneToOne: false
            referencedRelation: "student_learning_gaps"
            referencedColumns: ["assessment_id"]
          },
          {
            foreignKeyName: "work_images_feedback_id_fkey"
            columns: ["feedback_id"]
            isOneToOne: false
            referencedRelation: "feedback"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_images_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_images_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      student_learning_gaps: {
        Row: {
          assessment_id: string | null
          assessment_title: string | null
          family: string | null
          id: string | null
          title: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      student_questions: {
        Row: {
          assessment_id: string | null
          id: string | null
          options: Json | null
          passage: string | null
          position: number | null
          prompt: string | null
          rubric: Json | null
          type: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "assessment_questions_assessment_id_fkey"
            columns: ["assessment_id"]
            isOneToOne: false
            referencedRelation: "assessments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assessment_questions_assessment_id_fkey"
            columns: ["assessment_id"]
            isOneToOne: false
            referencedRelation: "student_learning_gaps"
            referencedColumns: ["assessment_id"]
          },
        ]
      }
    }
    Functions: {
      complete_onboarding: {
        Args: {
          p_name: string
          p_role: Database["public"]["Enums"]["miq_role"]
          p_school: string
        }
        Returns: undefined
      }
      in_classroom: { Args: { c: string }; Returns: boolean }
      join_classroom: { Args: { code: string }; Returns: string }
      miq_store_analysis: {
        Args: { p_assessment: string; p_payload: Json }
        Returns: string
      }
      my_role: {
        Args: Record<PropertyKey, never>
        Returns: Database["public"]["Enums"]["miq_role"]
      }
      owns_assessment: { Args: { a: string }; Returns: boolean }
      owns_classroom: { Args: { c: string }; Returns: boolean }
      owns_cluster: { Args: { cl: string }; Returns: boolean }
      purge_expired_submissions: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      save_work_image_grade: {
        Args: {
          p_body: string
          p_family: string
          p_image: string
          p_next: string
          p_text: string
          p_title: string
        }
        Returns: string
      }
      submit_assessment: {
        Args: { p_answers: Json; p_assessment: string; p_work: Json }
        Returns: string
      }
      teaches_student: { Args: { s: string }; Returns: boolean }
    }
    Enums: {
      miq_role: "teacher" | "student"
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
      miq_role: ["teacher", "student"],
    },
  },
} as const
