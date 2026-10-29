// QUESTIONS: edit this list to change what customers rate (all are required), in this order.
// A new question also needs a matching column in supabase/schema.sql.
// The "overall" rating is not a question: it is the rounded average of these answers.
// short = the compact name used in the dashboard's Follow-up table.
export const QUESTIONS = [
  { key: "speed", label: "Speed Service", short: "Speed", required: true },
  { key: "staff", label: "Friendly staff", short: "Staff", required: true },
  { key: "coffee", label: "Coffee quality", short: "Coffee", required: true },
];
