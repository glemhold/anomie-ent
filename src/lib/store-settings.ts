export type StoreSettingRow = { key: string; value: string };

export function settingsFromRows(rows: readonly StoreSettingRow[]): Record<string, string> {
  return Object.fromEntries(rows.map(({ key, value }) => [key, value]));
}

export function settingsEqual(
  left: Record<string, string>,
  right: Record<string, string>,
): boolean {
  const leftKeys = Object.keys(left).sort();
  const rightKeys = Object.keys(right).sort();
  return (
    leftKeys.length === rightKeys.length &&
    leftKeys.every((key, index) => key === rightKeys[index] && left[key] === right[key])
  );
}

export async function saveAndVerifySettings(
  settings: Record<string, string>,
  upsert: (rows: StoreSettingRow[]) => Promise<void>,
  read: () => Promise<readonly StoreSettingRow[]>,
): Promise<Record<string, string>> {
  const snapshot = { ...settings };
  await upsert(Object.entries(snapshot).map(([key, value]) => ({ key, value })));
  const persisted = settingsFromRows(await read());
  if (!settingsEqual(snapshot, persisted)) {
    throw new Error(
      "Saved settings did not match the values returned by the store. Refresh and try again.",
    );
  }
  return persisted;
}
