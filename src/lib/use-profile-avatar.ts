"use client";

import { useEffect, useState } from "react";

import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

const PROFILE_UPDATED_EVENT = "donely:profile-updated";

export function notifyProfileUpdated() {
  window.dispatchEvent(new Event(PROFILE_UPDATED_EVENT));
}

interface ProfileAvatarState {
  photo: string | null;
  initial: string;
}

const emptyState: ProfileAvatarState = { photo: null, initial: "?" };

export function useProfileAvatar(): ProfileAvatarState {
  const { user, email } = useAuth();
  const userId = user?.id ?? null;
  const [state, setState] = useState<ProfileAvatarState>(emptyState);

  useEffect(() => {
    if (!userId || !supabase) {
      setState({
        photo: null,
        initial: (email?.[0] ?? "?").toUpperCase(),
      });
      return;
    }

    const client = supabase;
    let active = true;

    const load = async () => {
      const { data } = await client
        .from("profiles")
        .select("role, name, photos, updated_at")
        .eq("owner_id", userId);
      if (!active) return;

      const rows = (data ?? []) as Array<{
        role: string;
        name: string | null;
        photos: string[] | null;
        updated_at: string | null;
      }>;
      const sorted = [...rows].sort((left, right) =>
        String(right.updated_at ?? "").localeCompare(
          String(left.updated_at ?? "")
        )
      );
      const withPhoto = sorted.find(
        (row) => Array.isArray(row.photos) && row.photos.length > 0
      );
      const named = withPhoto ?? sorted.find((row) => row.name);
      const name = named?.name?.trim() || email || "";

      setState({
        photo: withPhoto?.photos?.[0] ?? null,
        initial: (name[0] ?? "?").toUpperCase(),
      });
    };

    void load();
    window.addEventListener(PROFILE_UPDATED_EVENT, load);
    return () => {
      active = false;
      window.removeEventListener(PROFILE_UPDATED_EVENT, load);
    };
  }, [userId, email]);

  return state;
}
