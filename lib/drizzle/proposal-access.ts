// Roles come from the authenticated user's database profile, never from FormData.
// Revoked (confidential) proposals exist only for admins, on every read and write path.
export function canViewProposal(
  status: string | null | undefined,
  proposalManagerAccess: boolean,
) {
  return status === "admin" || proposalManagerAccess;
}

export function canEditProposal(
  status: string | null | undefined,
  proposalManagerAccess: boolean,
) {
  return status === "admin" || (status === "proposal" && proposalManagerAccess);
}
