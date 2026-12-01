
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {

  "private": {
          Tables: {
            "admin_memberships": {
                  Row: {
                    "user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "user_id": string
                  }
                  Update: {
                    "user_id"?: string
                  }
                  Relationships: [

                  ]
                },"jobs": {
                  Row: {
                    "attempts": number,"available_at": string,"created_at": string,"id": string,"inquiry_id": string | null,"key": string,"kind": string,"last_error": string | null,"payload": NonNullable<Json>,"profile_id": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attempts"?: number,"available_at"?: string,"created_at"?: string,"id"?: string,"inquiry_id"?: string | null,"key": string,"kind": string,"last_error"?: string | null,"payload"?: NonNullable<Json>,"profile_id"?: string | null,"status"?: string
                  }
                  Update: {
                    "attempts"?: number,"available_at"?: string,"created_at"?: string,"id"?: string,"inquiry_id"?: string | null,"key"?: string,"kind"?: string,"last_error"?: string | null,"payload"?: NonNullable<Json>,"profile_id"?: string | null,"status"?: string
                  }
                  Relationships: [

                  ]
                },"plan_limits": {
                  Row: {
                    "plan": string,"products": number,"published_posts": number,"services": number
                  }
                  ComputedFields: never
                  Insert: {
                    "plan": string,"products": number,"published_posts": number,"services": number
                  }
                  Update: {
                    "plan"?: string,"products"?: number,"published_posts"?: number,"services"?: number
                  }
                  Relationships: [

                  ]
                },"rate_limits": {
                  Row: {
                    "expires_at": string,"hits": number,"window_key": string
                  }
                  ComputedFields: never
                  Insert: {
                    "expires_at": string,"hits": number,"window_key": string
                  }
                  Update: {
                    "expires_at"?: string,"hits"?: number,"window_key"?: string
                  }
                  Relationships: [

                  ]
                },"reserved_usernames": {
                  Row: {
                    "username": string
                  }
                  ComputedFields: never
                  Insert: {
                    "username": string
                  }
                  Update: {
                    "username"?: string
                  }
                  Relationships: [

                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "assert_images":
{ Args: { "p_images": Json,"p_profile": string }; Returns: undefined
                           },
"owner_profile":
{ Args: { "p_owner": string,"p_profile": string }; Returns: Database["public"]['Tables']["profiles"]['Row']
                          SetofOptions: {
        from: "*"
        to: "profiles"
        isOneToOne: true
        isSetofReturn: false
      } },
"owns_profile":
{ Args: { "p_id": string }; Returns: boolean
                           },
"profile_public":
{ Args: { "p_id": string }; Returns: boolean
                           },
"target_public":
{ Args: { "p_id": string,"p_kind": string,"p_profile": string }; Returns: boolean
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "analytics_events": {
                  Row: {
                    "created_at": string,"dedupe_key": string | null,"entity_id": string | null,"id": string,"name": string,"post_id": string | null,"profile_id": string,"session_hash": string | null,"source_host": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"dedupe_key"?: string | null,"entity_id"?: string | null,"id"?: string,"name": string,"post_id"?: string | null,"profile_id": string,"session_hash"?: string | null,"source_host"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"dedupe_key"?: string | null,"entity_id"?: string | null,"id"?: string,"name"?: string,"post_id"?: string | null,"profile_id"?: string,"session_hash"?: string | null,"source_host"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "analytics_events_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "analytics_events_profile_id_post_id_fkey"
      columns: ["profile_id","post_id"]
isOneToOne: false
      referencedRelation: "posts"
      referencedColumns: ["profile_id","id"]
    }
                  ]
                },"bookings": {
                  Row: {
                    "confirmed_end": string | null,"confirmed_start": string | null,"created_at": string,"duration_minutes": number,"id": string,"inquiry_id": string,"preferred_date": string,"preferred_time": string | null,"profile_id": string,"service_name": string,"status": string,"timezone": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "confirmed_end"?: string | null,"confirmed_start"?: string | null,"created_at"?: string,"duration_minutes": number,"id"?: string,"inquiry_id": string,"preferred_date": string,"preferred_time"?: string | null,"profile_id": string,"service_name": string,"status"?: string,"timezone": string,"updated_at"?: string
                  }
                  Update: {
                    "confirmed_end"?: string | null,"confirmed_start"?: string | null,"created_at"?: string,"duration_minutes"?: number,"id"?: string,"inquiry_id"?: string,"preferred_date"?: string,"preferred_time"?: string | null,"profile_id"?: string,"service_name"?: string,"status"?: string,"timezone"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "bookings_profile_id_inquiry_id_fkey"
      columns: ["profile_id","inquiry_id"]
isOneToOne: false
      referencedRelation: "inbox_items"
      referencedColumns: ["profile_id","id"]
    },{
      foreignKeyName: "bookings_profile_id_inquiry_id_fkey"
      columns: ["profile_id","inquiry_id"]
isOneToOne: false
      referencedRelation: "inquiries"
      referencedColumns: ["profile_id","id"]
    }
                  ]
                },"categories": {
                  Row: {
                    "created_at": string,"cta_label": string,"default_action": string,"default_sections": (string)[],"id": string,"is_active": boolean,"name": string,"slug": string,"updated_at": string,"work_label": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cta_label"?: string,"default_action"?: string,"default_sections"?: (string)[],"id"?: string,"is_active"?: boolean,"name": string,"slug": string,"updated_at"?: string,"work_label"?: string
                  }
                  Update: {
                    "created_at"?: string,"cta_label"?: string,"default_action"?: string,"default_sections"?: (string)[],"id"?: string,"is_active"?: boolean,"name"?: string,"slug"?: string,"updated_at"?: string,"work_label"?: string
                  }
                  Relationships: [

                  ]
                },"entitlements": {
                  Row: {
                    "created_at": string,"plan": string,"profile_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"plan"?: string,"profile_id": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"plan"?: string,"profile_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "entitlements_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"inquiries": {
                  Row: {
                    "archived_at": string | null,"consent_at": string,"consent_version": string,"contacted_at": string | null,"created_at": string,"customer_email": string,"customer_name": string,"customer_phone": string | null,"id": string,"idempotency_key": string,"kind": string,"message": string,"payload_hash": string,"post_id": string | null,"product_id": string | null,"profile_id": string,"read_at": string | null,"service_id": string | null,"state": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string | null,"consent_at"?: string,"consent_version"?: string,"contacted_at"?: string | null,"created_at"?: string,"customer_email": string,"customer_name": string,"customer_phone"?: string | null,"id"?: string,"idempotency_key": string,"kind": string,"message": string,"payload_hash": string,"post_id"?: string | null,"product_id"?: string | null,"profile_id": string,"read_at"?: string | null,"service_id"?: string | null,"state"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "archived_at"?: string | null,"consent_at"?: string,"consent_version"?: string,"contacted_at"?: string | null,"created_at"?: string,"customer_email"?: string,"customer_name"?: string,"customer_phone"?: string | null,"id"?: string,"idempotency_key"?: string,"kind"?: string,"message"?: string,"payload_hash"?: string,"post_id"?: string | null,"product_id"?: string | null,"profile_id"?: string,"read_at"?: string | null,"service_id"?: string | null,"state"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "inquiries_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "inquiries_profile_id_post_id_fkey"
      columns: ["profile_id","post_id"]
isOneToOne: false
      referencedRelation: "posts"
      referencedColumns: ["profile_id","id"]
    },{
      foreignKeyName: "inquiries_profile_id_product_id_fkey"
      columns: ["profile_id","product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["profile_id","id"]
    },{
      foreignKeyName: "inquiries_profile_id_service_id_fkey"
      columns: ["profile_id","service_id"]
isOneToOne: false
      referencedRelation: "services"
      referencedColumns: ["profile_id","id"]
    }
                  ]
                },"inquiry_notes": {
                  Row: {
                    "body": string,"created_at": string,"id": string,"inquiry_id": string,"profile_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"created_at"?: string,"id"?: string,"inquiry_id": string,"profile_id": string,"updated_at"?: string
                  }
                  Update: {
                    "body"?: string,"created_at"?: string,"id"?: string,"inquiry_id"?: string,"profile_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "inquiry_notes_profile_id_inquiry_id_fkey"
      columns: ["profile_id","inquiry_id"]
isOneToOne: false
      referencedRelation: "inbox_items"
      referencedColumns: ["profile_id","id"]
    },{
      foreignKeyName: "inquiry_notes_profile_id_inquiry_id_fkey"
      columns: ["profile_id","inquiry_id"]
isOneToOne: false
      referencedRelation: "inquiries"
      referencedColumns: ["profile_id","id"]
    }
                  ]
                },"media": {
                  Row: {
                    "bytes": number,"created_at": string,"finalized_at": string | null,"height": number | null,"id": string,"path": string,"profile_id": string,"staging_removed_at": string | null,"status": string,"updated_at": string,"width": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "bytes": number,"created_at"?: string,"finalized_at"?: string | null,"height"?: number | null,"id"?: string,"path": string,"profile_id": string,"staging_removed_at"?: string | null,"status"?: string,"updated_at"?: string,"width"?: number | null
                  }
                  Update: {
                    "bytes"?: number,"created_at"?: string,"finalized_at"?: string | null,"height"?: number | null,"id"?: string,"path"?: string,"profile_id"?: string,"staging_removed_at"?: string | null,"status"?: string,"updated_at"?: string,"width"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "media_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"moderation_actions": {
                  Row: {
                    "action": string,"administrator_id": string | null,"created_at": string,"id": string,"reason": string,"target_id": string,"target_type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"administrator_id"?: string | null,"created_at"?: string,"id"?: string,"reason": string,"target_id": string,"target_type": string
                  }
                  Update: {
                    "action"?: string,"administrator_id"?: string | null,"created_at"?: string,"id"?: string,"reason"?: string,"target_id"?: string,"target_type"?: string
                  }
                  Relationships: [

                  ]
                },"post_media": {
                  Row: {
                    "alt": string,"created_at": string,"media_id": string,"position": number,"post_id": string,"profile_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "alt"?: string,"created_at"?: string,"media_id": string,"position": number,"post_id": string,"profile_id": string
                  }
                  Update: {
                    "alt"?: string,"created_at"?: string,"media_id"?: string,"position"?: number,"post_id"?: string,"profile_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "post_media_profile_id_media_id_fkey"
      columns: ["profile_id","media_id"]
isOneToOne: false
      referencedRelation: "media"
      referencedColumns: ["profile_id","id"]
    },{
      foreignKeyName: "post_media_profile_id_post_id_fkey"
      columns: ["profile_id","post_id"]
isOneToOne: false
      referencedRelation: "posts"
      referencedColumns: ["profile_id","id"]
    }
                  ]
                },"posts": {
                  Row: {
                    "action": string,"created_at": string,"description": string,"id": string,"kind": string,"location": string,"pinned": boolean,"product_id": string | null,"profile_id": string,"published_at": string | null,"removed_at": string | null,"service_id": string | null,"slug": string,"tag": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action"?: string,"created_at"?: string,"description"?: string,"id"?: string,"kind"?: string,"location"?: string,"pinned"?: boolean,"product_id"?: string | null,"profile_id": string,"published_at"?: string | null,"removed_at"?: string | null,"service_id"?: string | null,"slug": string,"tag"?: string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "action"?: string,"created_at"?: string,"description"?: string,"id"?: string,"kind"?: string,"location"?: string,"pinned"?: boolean,"product_id"?: string | null,"profile_id"?: string,"published_at"?: string | null,"removed_at"?: string | null,"service_id"?: string | null,"slug"?: string,"tag"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "posts_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "posts_profile_id_product_id_fkey"
      columns: ["profile_id","product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["profile_id","id"]
    },{
      foreignKeyName: "posts_profile_id_service_id_fkey"
      columns: ["profile_id","service_id"]
isOneToOne: false
      referencedRelation: "services"
      referencedColumns: ["profile_id","id"]
    }
                  ]
                },"product_media": {
                  Row: {
                    "alt": string,"created_at": string,"media_id": string,"position": number,"product_id": string,"profile_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "alt"?: string,"created_at"?: string,"media_id": string,"position": number,"product_id": string,"profile_id": string
                  }
                  Update: {
                    "alt"?: string,"created_at"?: string,"media_id"?: string,"position"?: number,"product_id"?: string,"profile_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_media_profile_id_media_id_fkey"
      columns: ["profile_id","media_id"]
isOneToOne: false
      referencedRelation: "media"
      referencedColumns: ["profile_id","id"]
    },{
      foreignKeyName: "product_media_profile_id_product_id_fkey"
      columns: ["profile_id","product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["profile_id","id"]
    }
                  ]
                },"products": {
                  Row: {
                    "availability": string,"created_at": string,"currency": string,"description": string,"external_url": string | null,"id": string,"name": string,"position": number,"price_minor": number,"profile_id": string,"published_at": string | null,"removed_at": string | null,"slug": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "availability"?: string,"created_at"?: string,"currency"?: string,"description"?: string,"external_url"?: string | null,"id"?: string,"name": string,"position"?: number,"price_minor": number,"profile_id": string,"published_at"?: string | null,"removed_at"?: string | null,"slug": string,"updated_at"?: string
                  }
                  Update: {
                    "availability"?: string,"created_at"?: string,"currency"?: string,"description"?: string,"external_url"?: string | null,"id"?: string,"name"?: string,"position"?: number,"price_minor"?: number,"profile_id"?: string,"published_at"?: string | null,"removed_at"?: string | null,"slug"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "products_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profile_contacts": {
                  Row: {
                    "created_at": string,"enabled": boolean,"id": string,"kind": string,"profile_id": string,"updated_at": string,"value": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"enabled"?: boolean,"id"?: string,"kind": string,"profile_id": string,"updated_at"?: string,"value": string
                  }
                  Update: {
                    "created_at"?: string,"enabled"?: boolean,"id"?: string,"kind"?: string,"profile_id"?: string,"updated_at"?: string,"value"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profile_contacts_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profile_settings": {
                  Row: {
                    "accent": string,"booking_enabled": boolean,"contact_enabled": boolean,"cover_position": number,"created_at": string,"gallery_layout": string,"hidden_sections": (string)[],"primary_action": string,"primary_label": string,"product_inquiries_enabled": boolean,"profile_id": string,"quote_enabled": boolean,"secondary_action": string,"section_labels": NonNullable<Json>,"section_order": (string)[],"theme": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accent"?: string,"booking_enabled"?: boolean,"contact_enabled"?: boolean,"cover_position"?: number,"created_at"?: string,"gallery_layout"?: string,"hidden_sections"?: (string)[],"primary_action"?: string,"primary_label"?: string,"product_inquiries_enabled"?: boolean,"profile_id": string,"quote_enabled"?: boolean,"secondary_action"?: string,"section_labels"?: NonNullable<Json>,"section_order"?: (string)[],"theme"?: string,"updated_at"?: string
                  }
                  Update: {
                    "accent"?: string,"booking_enabled"?: boolean,"contact_enabled"?: boolean,"cover_position"?: number,"created_at"?: string,"gallery_layout"?: string,"hidden_sections"?: (string)[],"primary_action"?: string,"primary_label"?: string,"product_inquiries_enabled"?: boolean,"profile_id"?: string,"quote_enabled"?: boolean,"secondary_action"?: string,"section_labels"?: NonNullable<Json>,"section_order"?: (string)[],"theme"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profile_settings_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "availability": string,"avatar_media_id": string | null,"bio": string,"category_id": string | null,"city": string,"country": string,"cover_media_id": string | null,"created_at": string,"deleting_at": string | null,"display_name": string,"id": string,"onboarded_at": string | null,"onboarding_step": number,"owner_id": string,"published_at": string | null,"remote_available": boolean,"suspended_at": string | null,"timezone": string,"title": string,"updated_at": string,"username": string
                  }
                  ComputedFields: never
                  Insert: {
                    "availability"?: string,"avatar_media_id"?: string | null,"bio"?: string,"category_id"?: string | null,"city"?: string,"country"?: string,"cover_media_id"?: string | null,"created_at"?: string,"deleting_at"?: string | null,"display_name": string,"id"?: string,"onboarded_at"?: string | null,"onboarding_step"?: number,"owner_id": string,"published_at"?: string | null,"remote_available"?: boolean,"suspended_at"?: string | null,"timezone"?: string,"title"?: string,"updated_at"?: string,"username": string
                  }
                  Update: {
                    "availability"?: string,"avatar_media_id"?: string | null,"bio"?: string,"category_id"?: string | null,"city"?: string,"country"?: string,"cover_media_id"?: string | null,"created_at"?: string,"deleting_at"?: string | null,"display_name"?: string,"id"?: string,"onboarded_at"?: string | null,"onboarding_step"?: number,"owner_id"?: string,"published_at"?: string | null,"remote_available"?: boolean,"suspended_at"?: string | null,"timezone"?: string,"title"?: string,"updated_at"?: string,"username"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profiles_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "profiles_id_avatar_media_id_fkey"
      columns: ["id","avatar_media_id"]
isOneToOne: false
      referencedRelation: "media"
      referencedColumns: ["profile_id","id"]
    },{
      foreignKeyName: "profiles_id_cover_media_id_fkey"
      columns: ["id","cover_media_id"]
isOneToOne: false
      referencedRelation: "media"
      referencedColumns: ["profile_id","id"]
    }
                  ]
                },"reports": {
                  Row: {
                    "created_at": string,"detail": string,"id": string,"profile_id": string | null,"reason": string,"status": string,"target_id": string,"target_type": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"detail"?: string,"id"?: string,"profile_id"?: string | null,"reason": string,"status"?: string,"target_id": string,"target_type": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"detail"?: string,"id"?: string,"profile_id"?: string | null,"reason"?: string,"status"?: string,"target_id"?: string,"target_type"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reports_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"service_media": {
                  Row: {
                    "alt": string,"created_at": string,"media_id": string,"profile_id": string,"service_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "alt"?: string,"created_at"?: string,"media_id": string,"profile_id": string,"service_id": string
                  }
                  Update: {
                    "alt"?: string,"created_at"?: string,"media_id"?: string,"profile_id"?: string,"service_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "service_media_profile_id_media_id_fkey"
      columns: ["profile_id","media_id"]
isOneToOne: false
      referencedRelation: "media"
      referencedColumns: ["profile_id","id"]
    },{
      foreignKeyName: "service_media_profile_id_service_id_fkey"
      columns: ["profile_id","service_id"]
isOneToOne: false
      referencedRelation: "services"
      referencedColumns: ["profile_id","id"]
    }
                  ]
                },"services": {
                  Row: {
                    "active": boolean,"availability": string,"created_at": string,"currency": string,"delivery": string,"description": string,"duration_minutes": number | null,"id": string,"name": string,"position": number,"price_minor": number | null,"price_type": string,"profile_id": string,"removed_at": string | null,"slug": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"availability"?: string,"created_at"?: string,"currency"?: string,"delivery"?: string,"description"?: string,"duration_minutes"?: number | null,"id"?: string,"name": string,"position"?: number,"price_minor"?: number | null,"price_type"?: string,"profile_id": string,"removed_at"?: string | null,"slug": string,"updated_at"?: string
                  }
                  Update: {
                    "active"?: boolean,"availability"?: string,"created_at"?: string,"currency"?: string,"delivery"?: string,"description"?: string,"duration_minutes"?: number | null,"id"?: string,"name"?: string,"position"?: number,"price_minor"?: number | null,"price_type"?: string,"profile_id"?: string,"removed_at"?: string | null,"slug"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "services_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"social_links": {
                  Row: {
                    "created_at": string,"id": string,"label": string,"position": number,"profile_id": string,"updated_at": string,"url": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"label": string,"position": number,"profile_id": string,"updated_at"?: string,"url": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"label"?: string,"position"?: number,"profile_id"?: string,"updated_at"?: string,"url"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "social_links_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "inbox_items": {
                  Row: {
                    "archived_at": string | null,"booking_status": string | null,"created_at": string,"customer_email": string,"customer_name": string,"id": string,"inbox_state": string | null,"kind": string,"message": string,"profile_id": string,"read_at": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "inquiries_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "add_report":
{ Args: { "p_detail": string,"p_profile": string,"p_reason": string,"p_target": string,"p_type": string }; Returns: string
                           },
"analytics_summary":
{ Args: { "p_days": number,"p_owner": string,"p_profile": string }; Returns: Json
                           },
"begin_deletion":
{ Args: { "p_owner": string,"p_profile": string }; Returns: undefined
                           },
"claim_jobs":
{ Args: { "p_count": number }; Returns: Database["private"]['Tables']["jobs"]['Row'][]
                          SetofOptions: {
        from: "*"
        to: "jobs"
        isOneToOne: false
        isSetofReturn: true
      } },
"claim_profile":
{ Args: { "p_name": string,"p_owner": string,"p_timezone": string,"p_username": string }; Returns: {
              "availability": string,
"avatar_media_id": string | null,
"bio": string,
"category_id": string | null,
"city": string,
"country": string,
"cover_media_id": string | null,
"created_at": string,
"deleting_at": string | null,
"display_name": string,
"id": string,
"onboarded_at": string | null,
"onboarding_step": number,
"owner_id": string,
"published_at": string | null,
"remote_available": boolean,
"suspended_at": string | null,
"timezone": string,
"title": string,
"updated_at": string,
"username": string
            }
                          SetofOptions: {
        from: "*"
        to: "profiles"
        isOneToOne: true
        isSetofReturn: false
      } },
"create_media":
{ Args: { "p_bytes": number,"p_owner": string,"p_profile": string }; Returns: {
              "bytes": number,
"created_at": string,
"finalized_at": string | null,
"height": number | null,
"id": string,
"path": string,
"profile_id": string,
"staging_removed_at": string | null,
"status": string,
"updated_at": string,
"width": number | null
            }
                          SetofOptions: {
        from: "*"
        to: "media"
        isOneToOne: true
        isSetofReturn: false
      } },
"delete_catalog":
{ Args: { "p_id": string,"p_kind": string,"p_owner": string,"p_profile": string }; Returns: undefined
                           },
"finish_job":
{ Args: { "p_attempt": number,"p_error": string,"p_id": string,"p_ok": boolean }; Returns: undefined
                           },
"inbox_action":
{ Args: { "p_action": string,"p_id": string,"p_owner": string,"p_profile": string,"p_value"?: string }; Returns: undefined
                           },
"is_admin":
{ Args: { "p_actor": string }; Returns: boolean
                           },
"list_accounts":
{ Args: { "p_actor": string,"p_offset": number,"p_search": string }; Returns: {
              "created_at": string,"email": string,"id": string,"username": string
            }[]
                           },
"maintenance_media":
{ Args: { "p_count": number }; Returns: {
              "id": string,"path": string,"remove_asset": boolean,"staging_removed_at": string
            }[]
                           },
"manage_post":
{ Args: { "p_action": string,"p_id": string,"p_owner": string,"p_profile": string }; Returns: undefined
                           },
"media_path":
{ Args: { "p_id": string }; Returns: string
                           },
"moderate":
{ Args: { "p_action": string,"p_actor": string,"p_id": string,"p_reason": string,"p_type": string }; Returns: undefined
                           },
"queue_welcome":
{ Args: { "p_owner": string }; Returns: undefined
                           },
"record_event":
{ Args: { "p_dedupe": string,"p_kind": string,"p_name": string,"p_profile": string,"p_session": string,"p_source": string,"p_target": string }; Returns: undefined
                           },
"retire_media":
{ Args: { "p_count": number }; Returns: undefined
                           },
"save_catalog":
{ Args: { "p_data": Json,"p_id": string,"p_kind": string,"p_owner": string,"p_profile": string }; Returns: string
                           },
"save_category":
{ Args: { "p_actor": string,"p_data": Json,"p_id": string }; Returns: undefined
                           },
"save_post":
{ Args: { "p_data": Json,"p_id": string,"p_owner": string,"p_profile": string }; Returns: string
                           },
"save_profile":
{ Args: { "p_data": Json,"p_owner": string,"p_profile": string }; Returns: undefined
                           },
"submit_inquiry":
{ Args: { "p_data": Json,"p_hash": string,"p_key": string,"p_profile": string }; Returns: string
                           },
"take_rate":
{ Args: { "p_limit": number,"p_seconds": number,"p_window": string }; Returns: boolean
                           },
"username_available":
{ Args: { "p_username": string }; Returns: boolean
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

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "private": {
          Enums: {

          }
        },"public": {
          Enums: {

          }
        }
} as const
