import type { ContentPageData } from "../content/types";

export const keyboardShortcutsPage: ContentPageData = {
  slug: "keyboard-shortcuts",
  title: "Keyboard Shortcuts",
  tagline: "Work at the speed of thought with these shortcuts (also available inside the editor via ?).",
  sections: [
    {
      heading: "General",
      list: ["? or Ctrl/Cmd / — Toggle the shortcuts guide", "Escape — Deselect / close panels", "Tab / Shift + Tab — Cycle through layers", "Ctrl/Cmd + Shift + T — Toggle theme"],
    },
    {
      heading: "Canvas & zoom",
      list: ["Scroll wheel — Zoom toward cursor", "Shift + drag or middle-mouse — Pan", "Ctrl/Cmd + and Ctrl/Cmd − — Zoom in / out", "Ctrl/Cmd 0 — Zoom to 100%", "Ctrl/Cmd 1 — Zoom to fit", "Ctrl/Cmd ' or Ctrl/Cmd G — Toggle smart alignment"],
    },
    {
      heading: "Creating elements",
      list: ["R — Rounded rectangle", "O — Circle", "L — Line", "T — Text box", "F — New frame", "Double-click canvas — Add text at cursor"],
    },
    {
      heading: "Editing & layers",
      list: ["Enter — Edit selected text inline", "Arrow keys — Nudge 1px (Shift = 10px)", "Ctrl/Cmd C / V — Copy / paste", "Ctrl/Cmd D — Duplicate", "Delete / Backspace — Delete (unless locked)", "Ctrl/Cmd L — Lock / unlock", "Ctrl/Cmd H — Hide / show", "] and [ — Move up / down", "Shift ] / Shift [ — Bring to front / send to back"],
    },
    {
      heading: "Mouse",
      list: ["Left-click — Select (and copy to clipboard)", "Left-click empty canvas — Paste the copied element", "Right-click — Context menu", "Right-click + drag — Rubber-band select multiple elements", "Shift + click — Add / remove from selection"],
    },
  ],
};
