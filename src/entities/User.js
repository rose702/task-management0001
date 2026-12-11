// Generated-equivalent User entity (see Board.js note).
// Pages use User.me() — the auth client provides me(); entity CRUD for the
// User schema (role/email/full_name) is available via base44.entities.User.
import { base44 } from "@/api/base44Client";

export const User = base44.auth;
