/**
 * Course entitlement: whether this account may use GRC 101. The server owns it and this is the only client-side read.
 *
 * `enrolled` on GET /me is the backend's own answer (services/billing.is_entitled): always true while payments are not
 * required, an active enrollment row (purchase, free beta, admin grant) once they are. `free_access` is the older
 * free-seat column and is only the fallback for a backend that does not send `enrolled` yet.
 *
 * ponytail: still a UI gate; the course routes enforce it themselves with 402 (require_enrollment), which lib/api.ts
 * turns into a trip to /checkout.
 */
import type { User } from "./auth";

export function isEntitled(user: User | null | undefined): boolean {
  if (!user) return false;
  return typeof user.enrolled === "boolean" ? user.enrolled : !!user.freeAccess;
}
