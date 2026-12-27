export const accessLabels = {
  admin: "Admin",
  proposal: "Proposal manager",
  guest: "Guest",
} as const;

export type UserAccess = keyof typeof accessLabels;
export type ManagedUser = {
  id: string;
  name: string;
  email: string;
  access: string | null;
  pending: boolean;
};

export function readUsername(value: unknown): string {
  if (typeof value !== "string" || !value.trim() || value.trim().length > 200) {
    throw new Error("Enter a username of at most 200 characters.");
  }
  return value.trim();
}

// Admins rename themselves, guests and proposal managers, never other admins.
export function canRenameUser(
  actorId: string,
  target: { id: string; access: string | null | undefined },
) {
  return (
    target.id === actorId ||
    target.access === "guest" ||
    target.access === "proposal"
  );
}

export function readInvitation(input: unknown) {
  if (!input || typeof input !== "object")
    throw new Error("Enter the user details.");
  const { name, email, access } = input as Record<string, unknown>;
  const username = readUsername(name);
  if (
    typeof email !== "string" ||
    email.trim().length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  ) {
    throw new Error("Enter a valid email address.");
  }
  if (typeof access !== "string" || !Object.hasOwn(accessLabels, access)) {
    throw new Error("Choose Admin, Proposal manager, or Guest access.");
  }
  return {
    name: username,
    email: email.trim().toLowerCase(),
    access: access as UserAccess,
  };
}

export function readUserId(value: unknown): string {
  if (
    typeof value !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      value,
    )
  ) {
    throw new Error("Invalid user.");
  }
  return value;
}
