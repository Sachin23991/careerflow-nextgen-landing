import type { KeyboardEvent } from "react";

export function selectionControl(select: () => void, selected?: boolean) {
  return {
    role: "button",
    tabIndex: 0,
    "aria-pressed": selected,
    onClick: select,
    onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        select();
      }
    },
  };
}
