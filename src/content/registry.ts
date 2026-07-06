import type { ContentPageData, FooterLink } from "./types";

import { featuresPage } from "../pages/Features";

import { guidesPage } from "../pages/Guides";
import { keyboardShortcutsPage } from "../pages/KeyboardShortcuts";
import { communityPage } from "../pages/Community";

import { aboutPage } from "../pages/About";
import { pressPage } from "../pages/Press";

import { privacyPage } from "../pages/Privacy";
import { termsPage } from "../pages/Terms";
import { licensePage } from "../pages/License";

// Central registry of every content page keyed by its slug.
export const contentPages: Record<string, ContentPageData> = {
  features: featuresPage,

  guides: guidesPage,
  "keyboard-shortcuts": keyboardShortcutsPage,
  community: communityPage,

  about: aboutPage,
  press: pressPage,

  privacy: privacyPage,
  terms: termsPage,
  license: licensePage,
};

// Footer structure — every link now points to a dedicated content page.
export const footerLinks: { title: string; links: FooterLink[] }[] = [
  
  {
    title: "Resources",
    links: [
      { label: "Guides", to: "guides" },
      { label: "Keyboard Shortcuts", to: "keyboard-shortcuts" },
      { label: "Community", to: "community" },
    ],
  },
  {
    title: "Company",
    links: [
            { label: "Features", to: "features" },
      { label: "About", to: "about" },
      { label: "Press", to: "press" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy", to: "privacy" },
      { label: "Terms", to: "terms" },
      { label: "License", to: "license" },
    ],
  },
];
