import { describe, expect, it, vi } from "vitest";
import { saveAndVerifySettings, settingsEqual, settingsFromRows } from "@/lib/store-settings";

describe("saved storefront settings", () => {
  it("compares settings independently of database row order", () => {
    expect(
      settingsEqual(
        { about: "Story", announcement: "Drop" },
        { announcement: "Drop", about: "Story" },
      ),
    ).toBe(true);
    expect(settingsEqual({ about: "Draft" }, { about: "Saved" })).toBe(false);
  });

  it("uses the same row-to-settings mapping for storefront and editor data", () => {
    expect(
      settingsFromRows([
        { key: "about", value: "Our story" },
        { key: "store_font", value: "editorial" },
      ]),
    ).toEqual({ about: "Our story", store_font: "editorial" });
  });

  it("only returns a saved snapshot after reading the same values back", async () => {
    const upsert = vi.fn(async () => {});
    const read = vi.fn(async () => [{ key: "announcement", value: "New drop" }]);

    await expect(
      saveAndVerifySettings({ announcement: "New drop" }, upsert, read),
    ).resolves.toEqual({ announcement: "New drop" });
    expect(upsert).toHaveBeenCalledWith([{ key: "announcement", value: "New drop" }]);
  });

  it("rejects a database readback that differs from the submitted values", async () => {
    await expect(
      saveAndVerifySettings(
        { announcement: "New drop" },
        async () => {},
        async () => [{ key: "announcement", value: "Old drop" }],
      ),
    ).rejects.toThrow("Saved settings did not match");
  });
});
