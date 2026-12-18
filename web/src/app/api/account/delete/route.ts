import { bearerToken, dbErrorCode, json, supabaseAdmin, supabaseAsUser } from "@/lib/server/supabase";

/**
 * "Delete my account". delete_my_account() checks there is nothing open, cancels the box and
 * strips personal details from old orders; then we delete the login, which removes the profile.
 */
export async function POST(req: Request) {
  const token = bearerToken(req);
  if (!token) return json({ error: "NOT_SIGNED_IN" }, 401);

  const asUser = supabaseAsUser(token);
  const { data: auth, error: authError } = await asUser.auth.getUser(token);
  if (authError || !auth.user) return json({ error: "NOT_SIGNED_IN" }, 401);

  const { error } = await asUser.rpc("delete_my_account");
  if (error) {
    const { code, detail } = dbErrorCode(error.message);
    return json({ error: code, detail }, code === "UNKNOWN" ? 500 : 409);
  }

  const { error: delError } = await supabaseAdmin().auth.admin.deleteUser(auth.user.id);
  if (delError) {
    console.error("account delete: auth user", auth.user.id, delError.message);
    return json({ error: "UNKNOWN" }, 500);
  }
  return json({ ok: true });
}
