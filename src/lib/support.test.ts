import { describe, expect, it } from "vitest";
import { SUPPORT, isPlaceholderLink, supportButtons } from "./support";

describe("SUPPORT addresses", () => {
  it("pins the official BTC address exactly", () => {
    expect(SUPPORT.btc).toBe("bc1q9zzd3725w54uxh6wuty4cw2ua0myk8m42hr86t");
  });

  it("shows every configured donation button", () => {
    expect(SUPPORT.buyMeACoffee).toBe("https://buymeacoffee.com/drnileshlp");
    expect(SUPPORT.kofi).toBe("https://ko-fi.com/drnileshlp");
    expect(supportButtons().map((b) => b.id)).toEqual(["github", "kofi", "bmc"]);
  });

  it("pins the official ETH address exactly", () => {
    expect(SUPPORT.eth).toBe("0xDaE66ac4dB7FF14EE7ceEEBaAa6d5a916fB30E0d");
  });

  it("points GitHub Sponsors at the maintainer", () => {
    expect(SUPPORT.githubSponsors).toBe("https://github.com/sponsors/drmedhealth");
  });
});

describe("supportButtons", () => {
  it("hides Ko-fi and Buy Me a Coffee while they hold placeholder usernames", () => {
    expect(isPlaceholderLink("https://ko-fi.com/KOFI_USERNAME")).toBe(true);
    expect(
      supportButtons({ ...SUPPORT, kofi: "https://ko-fi.com/KOFI_USERNAME" }).map((b) => b.id),
    ).toEqual(["github", "bmc"]);
    expect(supportButtons(SUPPORT).map((b) => b.id)).toEqual(
      [
        "github",
        isPlaceholderLink(SUPPORT.kofi) ? null : "kofi",
        isPlaceholderLink(SUPPORT.buyMeACoffee) ? null : "bmc",
      ].filter(Boolean),
    );
  });

  it("shows them once real usernames are set", () => {
    const ids = supportButtons({
      ...SUPPORT,
      kofi: "https://ko-fi.com/someone",
      buyMeACoffee: "https://buymeacoffee.com/someone",
    }).map((b) => b.id);
    expect(ids).toEqual(["github", "kofi", "bmc"]);
  });
});
