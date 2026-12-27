// The stages a proposal can be in; "Others" carries its own free text.
// New proposals start as "Current".
export const projectStatuses = [
  "Current",
  "Secured",
  "Lost",
  "Others",
] as const;

export type ProjectStatus = (typeof projectStatuses)[number];

export const DEFAULT_PROJECT_STATUS: ProjectStatus = "Current";

export function isProjectStatus(value: unknown): value is ProjectStatus {
  return projectStatuses.includes(value as ProjectStatus);
}

// What to display: the typed text replaces "Others".
export function projectStatusLabel(
  status: ProjectStatus,
  otherText: string | null,
): string {
  return (status === "Others" && otherText?.trim()) || status;
}
