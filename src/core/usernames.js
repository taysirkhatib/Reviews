// USERNAMES: a shop's owners and managers sign in with a short name. Supabase Auth knows only emails, so "downtown" of the
// shop blend is kept there as downtown@blend.login: no mailbox, and never shown. (Older logins with a real email keep working.)
export const loginEmail = (typed, slug) => {
  const name = typed.trim().toLowerCase();
  return name.includes("@") ? name : `${name}@${slug}.login`;
};
// what people see: a login's name, or a line of the activity log with some in it
export const usernameOf = (text) => String(text ?? "").replace(/@[a-z0-9-]+\.login\b/gi, "");
