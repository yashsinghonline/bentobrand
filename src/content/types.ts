// Shared types for the site content pages and footer navigation.

export type View = "landing" | "editor" | "page";

export type ContentSection = { heading: string; paragraphs?: string[]; list?: string[] };

export type ContentPageData = {
  slug: string;
  title: string;
  tagline: string;
  sections: ContentSection[];
};

export type FooterLink = { label: string; to: string };

// Central navigation target format:
//  - a page slug (e.g. "guides", "features") opens a content page
//  - "home" returns to the landing page (top)
//  - "section:<id>" smoothly scrolls a landing section into view
export type Navigate = (target: string) => void;
