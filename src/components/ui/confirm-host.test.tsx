import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { confirmAction } from "@/stores/confirm-store";
import { ConfirmHost } from "./confirm-host";

describe("ConfirmHost", () => {
  it("resolves true when confirmed and false when cancelled", async () => {
    render(<ConfirmHost />);
    let result: Promise<boolean> = Promise.resolve(false);
    act(() => {
      result = confirmAction({ title: "Delete it?", confirmLabel: "Delete" });
    });
    await userEvent.click(await screen.findByRole("button", { name: "Delete" }));
    await expect(result).resolves.toBe(true);

    act(() => {
      result = confirmAction({ title: "Delete again?" });
    });
    await userEvent.click(await screen.findByRole("button", { name: "Cancel" }));
    await expect(result).resolves.toBe(false);
  });

  it("requires the typed phrase before enabling the confirm button", async () => {
    render(<ConfirmHost />);
    let result: Promise<boolean> = Promise.resolve(false);
    act(() => {
      result = confirmAction({ title: "Wipe?", confirmLabel: "Wipe", typeToConfirm: "DELETE" });
    });
    const button = await screen.findByRole("button", { name: "Wipe" });
    expect(button).toBeDisabled();
    await userEvent.type(screen.getByRole("textbox"), "DELETE");
    expect(button).toBeEnabled();
    await userEvent.click(button);
    await expect(result).resolves.toBe(true);
  });
});
