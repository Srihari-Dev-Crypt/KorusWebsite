export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  "";
export const configured = Boolean(supabaseUrl && supabaseKey);
export function connection() {
  if (!configured)
    throw new Error("The archive database has not been connected.");
  return [supabaseUrl, supabaseKey] as const;
}
