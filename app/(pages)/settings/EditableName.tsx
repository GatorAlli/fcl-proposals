"use client";

import { useState } from "react";
import { FiEdit3 } from "react-icons/fi";
import { IoCheckmark } from "react-icons/io5";
import { RxCross2 } from "react-icons/rx";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function EditableName({
  name,
  editable,
  isCurrentUser,
  disabled,
  onSave,
}: {
  name: string;
  editable: boolean;
  isCurrentUser: boolean;
  disabled: boolean;
  onSave: (name: string, onSuccess: () => void) => void;
}) {
  // null means the name is not being edited.
  const [draft, setDraft] = useState<string | null>(null);
  const unchanged =
    draft === null || !draft.trim() || draft.trim() === name.trim();

  if (draft === null) {
    return (
      // Both states share one size, so editing never moves the rest of the table.
      <div className="flex h-9 w-72 items-center gap-2">
        <span className="truncate" title={name}>
          {name}
        </span>
        {isCurrentUser && (
          <span className="shrink-0 text-muted-foreground">(you)</span>
        )}
        {editable && (
          <Button
            type="button"
            size="icon-xs"
            variant="secondary"
            disabled={disabled}
            aria-label={`Edit name of ${name}`}
            onClick={() => setDraft(name)}
          >
            <FiEdit3 />
          </Button>
        )}
      </div>
    );
  }

  return (
    <form
      className="flex h-9 w-72 items-center gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (!unchanged) onSave(draft, () => setDraft(null));
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && !disabled) setDraft(null);
      }}
    >
      <Input
        className="h-9 min-w-0 flex-1 border-input bg-card px-3 shadow-sm focus-visible:border-input"
        aria-label={`Name of ${name}`}
        autoFocus
        autoComplete="off"
        maxLength={200}
        disabled={disabled}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
      />
      <Button
        type="submit"
        size="icon-xs"
        disabled={disabled || unchanged}
        aria-label="Save name"
      >
        <IoCheckmark />
      </Button>
      <Button
        type="button"
        size="icon-xs"
        className="bg-destructive text-white hover:bg-destructive/80"
        disabled={disabled}
        aria-label="Discard name change"
        onClick={() => setDraft(null)}
      >
        <RxCross2 />
      </Button>
    </form>
  );
}
