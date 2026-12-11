import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(url, key);

export type ChannelProfile = {
  id: number;
  channel_name: string;
  handle: string;
  bio: string;
  avatar_url: string;
  verified: boolean;
  badge_text: string;
  updated_at?: string;
};

export const DEFAULT_PROFILE: ChannelProfile = {
  id: 1,
  channel_name: "Detragram",
  handle: "@detragram",
  bio: "Official creator broadcast channel.",
  avatar_url: "",
  verified: true,
  badge_text: "Broadcast Channel",
};

export async function fetchChannelProfile(): Promise<ChannelProfile> {
  const { data, error } = await supabase
    .from("channel_profile")
    .select("*")
    .eq("id", 1)
    .maybeSingle();

  if (error || !data) {
    return DEFAULT_PROFILE;
  }
  return {
    ...DEFAULT_PROFILE,
    ...data,
    avatar_url: data.avatar_url || "",
  };
}
