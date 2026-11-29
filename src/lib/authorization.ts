/**
 * Centralized authorization primitives.
 * Route handlers must call these only after resolving the session on the server.
 */
export type AppRole = "CUSTOMER" | "ADMIN";

export type AuthenticatedUser = {
  id: string;
  role: AppRole;
  disabledAt: Date | null;
};

export function isActiveUser(user: AuthenticatedUser | null): user is AuthenticatedUser {
  return Boolean(user && !user.disabledAt);
}

export function canManagePlatform(user: AuthenticatedUser | null): boolean {
  return isActiveUser(user) && user.role === "ADMIN";
}
