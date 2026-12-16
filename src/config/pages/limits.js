// HOW LONG THE WORDS ON THE TWO EXTRA PAGES MAY BE (what Settings lets an admin type, and what is kept when
// reading what was saved). The feedback message limits are also checked by the database (supabase/schema.sql).
export const TEXT_MAX = 80; // a heading or a line on the pages
export const LOVES_MAX = 4; // saved word lists (they pick the word highlighted in each top comment)
export const WORDS_MAX = 8; // words counted per item
export const WORD_MAX = 30;
export const FEATURED_MAX = 16; // comments shown on the reviews page (the database shows at most 16)
export const NAME_MAX = 30; // the name shown on a picked comment

export const MESSAGE_MIN = 5; // a suggestion / complaint, in characters (same in supabase/schema.sql)
export const MESSAGE_MAX = 300;
