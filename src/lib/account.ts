/**
 * Settings → "Your data": download what we hold, and delete the account (backend api/account.py).
 * Deletion asks for the account's email typed out and the password, the way GitHub, Notion and Google confirm it.
 */
import { api } from "./api";

/** The typed confirmation matches this account (case and surrounding spaces ignored) and a password was given. */
export function canConfirmDelete(typed: string, email: string | null | undefined, password: string): boolean {
  return !!email && typed.trim().toLowerCase() === email.trim().toLowerCase() && password.length > 0;
}

export function exportFilename(today = new Date()): string {
  return `grcmentor-data-${today.toISOString().slice(0, 10)}.json`;
}

export const accountApi = {
  /** Permanently delete the signed-in account. 400 = wrong email or password; nothing was deleted. */
  deleteAccount: (email: string, password: string) => api.post<void>("/me/delete", { email, password }, { noRefresh: true }),
  exportData: () => api.download("/me/export"),
};
