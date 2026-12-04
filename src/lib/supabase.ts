"use client";
import { createClient } from "@supabase/supabase-js";

// The project URL and publishable key are meant to be public: they ship to every browser.
// Row-level security in the database is what keeps each person's data private.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://dkjxydvontvnzqcldqzk.supabase.co";
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "sb_publishable_YvBaGesCnXltHL6FX1Kg1g_VBLheMZl";

export const supabase = createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true } });
