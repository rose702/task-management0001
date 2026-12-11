// Generated-equivalent User entity (see Board.js note).
// Pages use User.me() — the auth client provides me(); entity CRUD for the
// User schema (role/email/full_name) is available via api.entities.User.
import { api } from "@/api/client";

export const User = api.auth;
