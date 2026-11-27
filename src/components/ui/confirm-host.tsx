"use client";

import { useState } from "react";
import { useConfirmStore } from "@/stores/confirm-store";
import { Button } from "./button";
import { Dialog } from "./dialog";
import { Input } from "./field";

/** Renders the active confirmAction() request as an accessible alert dialog. */
export function ConfirmHost() {
  const request = useConfirmStore((s) => s.request);
  const settle = useConfirmStore((s) => s.settle);
  return request ? (
    <ConfirmBody key={request.title + (request.typeToConfirm ?? "")} settle={settle} />
  ) : null;
}

function ConfirmBody({ settle }: { settle: (ok: boolean) => void }) {
  const request = useConfirmStore((s) => s.request);
  const [typed, setTyped] = useState("");
  if (!request) return null;
  const blocked = Boolean(request.typeToConfirm) && typed.trim() !== request.typeToConfirm;
  return (
    <Dialog
      open
      role="alertdialog"
      onOpenChange={(open) => {
        if (!open) settle(false);
      }}
      title={request.title}
      description={request.description}
      footer={
        <>
          <Button variant="outline" onClick={() => settle(false)}>
            {request.cancelLabel ?? "Cancel"}
          </Button>
          <Button
            variant={request.tone === "primary" ? "primary" : "danger"}
            disabled={blocked}
            onClick={() => settle(true)}
          >
            {request.confirmLabel ?? "Confirm"}
          </Button>
        </>
      }
    >
      {request.typeToConfirm ? (
        <label className="flex flex-col gap-1.5 text-sm">
          <span>
            Type <strong className="font-mono">{request.typeToConfirm}</strong> to confirm
          </span>
          <Input
            autoFocus
            autoComplete="off"
            spellCheck={false}
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
          />
        </label>
      ) : null}
    </Dialog>
  );
}
