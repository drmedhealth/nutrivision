import { describe, expect, it } from "vitest";
import type { ChatTurn } from "@/lib/schemas";
import { toProviderHistory } from "./history";

const turn = (i: number, role: ChatTurn["role"]): ChatTurn => ({
  id: `${i}`,
  role,
  content: `m${i}`,
});

describe("toProviderHistory", () => {
  it("never starts with an assistant turn when the window cuts mid-conversation", () => {
    // u,a,u,a,...,u (15 turns): the last 12 would start with an assistant turn.
    const turns = Array.from({ length: 15 }, (_, i) => turn(i, i % 2 ? "assistant" : "user"));
    const out = toProviderHistory(turns, 12);
    expect(out[0]?.role).toBe("user");
    expect(out.at(-1)).toEqual({ role: "user", content: "m14" });
    expect(out).toHaveLength(11);
  });

  it("keeps short conversations intact and strips ids", () => {
    const out = toProviderHistory([turn(0, "user"), turn(1, "assistant"), turn(2, "user")]);
    expect(out).toEqual([
      { role: "user", content: "m0" },
      { role: "assistant", content: "m1" },
      { role: "user", content: "m2" },
    ]);
  });
});
