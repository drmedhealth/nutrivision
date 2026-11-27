import { describe, expect, it } from "vitest";
import { filterThreeMessage } from "./three-console";

describe("filterThreeMessage", () => {
  it("drops only the upstream THREE.Clock deprecation", () => {
    expect(
      filterThreeMessage(
        "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.",
      ),
    ).toBe(false);
    expect(filterThreeMessage("THREE.WebGLRenderer: Context Lost.")).toBe(true);
  });
});
