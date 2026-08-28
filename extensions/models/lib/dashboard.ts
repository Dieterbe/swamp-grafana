/** Build an idempotent dashboard update without moving an existing dashboard. */
export function dashboardPushPayload(
  dashboard: Record<string, unknown>,
  existing?: { folderUid?: string },
): Record<string, unknown> {
  return {
    dashboard: { ...dashboard, id: null },
    overwrite: true,
    ...(existing && typeof existing.folderUid === "string"
      ? { folderUid: existing.folderUid }
      : {}),
  };
}
