import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(url && key);

export const supabase = isSupabaseConfigured
  ? createClient(url as string, key as string, {
      auth: { persistSession: true, autoRefreshToken: true },
    })
  : null;

export interface ListingRow {
  verified_author?:string | null;
  id: string;
  owner_id: string | null;
  kind: "estate" | "auto" | "goods" | "service";
  deal: string;
  title: string;
  city: string;
  address: string | null;
  price: number | null;
  description: string | null;
  photos: string[] | null;
  details: Record<string, unknown> | null;
  contacts: Record<string, unknown> | null;
  created_at: string;
}

export interface ChatRow {
  id: string;
  owner_id: string | null;
  peer_id: string | null;
  listing_id: string | null;
  initials: string;
  name: string;
  service: string;
  city: string;
  status: string;
  subject: string;
  tags: string[] | null;
  unread: number;
  updated_at: string;
}

export interface MessageRow {
  attachment: { path: string; name: string } | null;
  id: string;
  chat_id: string;
  sender_id: string | null;
  out: boolean;
  text: string;
  read: boolean;
  created_at: string;
}

export interface ProfileRow {
  slug: string;
  owner_id: string | null;
  role: "performer" | "client";
  name: string;
  headline: string;
  city: string;
  about: string;
  phone: string;
  photos: string[] | null;
  registered_at: string;
}
