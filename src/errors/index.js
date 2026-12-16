// ERRORS: everything about what goes wrong and what people are told.
//   messages.js  every error line shown on the site, by page (the wording lives only there)
//   database.js  which kind of database error it was (setup missing, not allowed, a spam limit…)
//   login.js     which kind of sign-in failure it was
export * from "./messages";
export * from "./database";
export * from "./login";
