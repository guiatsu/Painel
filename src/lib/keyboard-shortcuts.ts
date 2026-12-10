export type EntryField = "amount" | "date" | "description" | "other";

export type EntryKeyboardInput = {
  key: string;
  field: EntryField;
  altKey?: boolean;
  shiftKey?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
};

export type EntryNavigationAction = "next" | "previous" | "remove" | null;

export function getEntryNavigationAction({
  key,
  field,
  altKey = false,
  shiftKey = false,
  ctrlKey = false,
  metaKey = false,
}: EntryKeyboardInput): EntryNavigationAction {
  const noControlModifier = !ctrlKey && !metaKey;

  if (altKey && noControlModifier && key === "ArrowUp") return "previous";
  if (altKey && noControlModifier && key === "ArrowDown") return "next";
  if (altKey && noControlModifier && key === "Backspace") return "remove";
  if (field === "amount" && !altKey && noControlModifier && key === "Enter") {
    return shiftKey ? "previous" : "next";
  }

  return null;
}
