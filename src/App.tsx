import { useEffect, useMemo, useRef, useState } from "react";
import type { View, Navigate } from "./content/types";
import { ContentPage } from "./components/ContentPage";
import { SiteFooter } from "./components/SiteFooter";
import { LogoMark } from "./components/LogoMark";

type ShapeKind =
  | "rectangle"
  | "rounded"
  | "circle"
  | "ellipse"
  | "pill"
  | "square"
  | "triangle"
  | "hexagon"
  | "diamond"
  | "blob"
  | "line"
  | "frame";

type ElementKind = "shape" | "text";

type ImageFit = "contain" | "cover" | "fill";

type ImageState = {
  src: string;
  name: string;
  scale: number;
  x: number;
  y: number;
  rotate: number;
  brightness: number;
  contrast: number;
  saturation: number;
  blur: number;
  fit: ImageFit;
  flipH: boolean;
  flipV: boolean;
};

type BoardElement = {
  id: string;
  name: string;
  kind: ElementKind;
  shape: ShapeKind;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  radius: number;
  fill: string;
  stroke: string;
  strokeWidth: number;
  opacity: number;
  shadow: number;
  text?: string;
  fontSize?: number;
  fontWeight?: number;
  letterSpacing?: number;
  image?: ImageState;
  locked?: boolean;
  hidden?: boolean;
  isFrame?: boolean;
  frameName?: string;
};

type Snapshot = BoardElement[];
type ExportFormat = "svg" | "png" | "jpeg" | "pdf";

export type AlignmentGuide =
  | { id: string; type: "v"; x: number; y1: number; y2: number; label?: string }
  | { id: string; type: "h"; y: number; x1: number; x2: number; label?: string }
  | { id: string; type: "gap-v"; x: number; y1: number; y2: number; gap: number }
  | { id: string; type: "gap-h"; y: number; x1: number; x2: number; gap: number };

const boardWidth = 12000;
const boardHeight = 8000;
const snapSize = 12;
const SNAP_THRESHOLD = 8;

type CanvasPreset = { id: string; label: string; width: number; height: number };

const canvasPresets: CanvasPreset[] = [
  { id: "brand-board", label: "Brand Board (1200×800)", width: 1200, height: 800 },
  { id: "presentation", label: "Presentation 16:9 (1920×1080)", width: 1920, height: 1080 },
  { id: "square", label: "Social Square (1080×1080)", width: 1080, height: 1080 },
  { id: "story", label: "Story 9:16 (1080×1920)", width: 1080, height: 1920 },
  { id: "a4-landscape", label: "A4 Landscape (1123×794)", width: 1123, height: 794 },
  { id: "a4-portrait", label: "A4 Portrait (794×1123)", width: 794, height: 1123 },
  { id: "poster", label: "Poster (2480×3508)", width: 2480, height: 3508 },
  { id: "wide", label: "Ultra Wide (2560×1080)", width: 2560, height: 1080 },
  { id: "custom", label: "Custom Size", width: 1400, height: 1000 },
];

const shapePalette: { shape: ShapeKind; label: string }[] = [
  { shape: "rectangle", label: "Rectangle" },
  { shape: "rounded", label: "Rounded" },
  { shape: "circle", label: "Circle" },
  { shape: "ellipse", label: "Ellipse" },
  { shape: "pill", label: "Pill" },
  { shape: "square", label: "Square" },
  { shape: "triangle", label: "Triangle" },
  { shape: "hexagon", label: "Hexagon" },
  { shape: "diamond", label: "Diamond" },
  { shape: "blob", label: "Blob" },
  { shape: "line", label: "Line" },
  { shape: "frame", label: "Frame" },
];

const showcaseItems = [
  ["Coffee Brand", "#5b3928", "#f7dcc1"],
  ["Restaurant", "#742c2c", "#f5c6a5"],
  ["Fashion", "#19191b", "#e7ded4"],
  ["Cosmetics", "#b36a7d", "#fae7ec"],
  ["Technology", "#1d4ed8", "#dbeafe"],
  ["Luxury", "#20170d", "#d7b46a"],
  ["Minimal", "#e8e1d6", "#312b27"],
  ["Startup Branding", "#3f2dd6", "#d8f254"],
];

const templateButtons = ["Brand Board", "Moodboard", "Logo Showcase", "Packaging", "Case Study", "Social Media"];

const trustedLogos = ["Northline", "Studio Verve", "Palette&Co", "Fieldnote", "Ambergris", "Kindred Labs", "Wovenly", "Havenwood"];

const detailedFeatures: { icon: string; title: string; description: string }[] = [
  {
    icon: "◱",
    title: "Infinite Canvas Workspace",
    description: "Pan and zoom across a boundless workspace. Build one board or dozens side by side without ever hitting an edge.",
  },
  {
    icon: "▦",
    title: "Frame-Based Composition",
    description: "Drop in Figma-style frames at any preset or custom size, name them, and export each independently in seconds.",
  },
  {
    icon: "✂",
    title: "Live Image Masking",
    description: "Every shape is a clipping mask. Drag images in, then pan, zoom, and rotate the photo independently of the shape.",
  },
  {
    icon: "⌁",
    title: "Smart Alignment Lines",
    description: "Magenta guides and cyan gap badges appear as you drag, so every block lines up and spaces out perfectly.",
  },
  {
    icon: "Aa",
    title: "Inline Text Editing",
    description: "Double-click any text layer to type directly on the canvas with live font, weight, and spacing controls.",
  },
  {
    icon: "⇱",
    title: "Layer Control & Locking",
    description: "Reorder, group, hide, and lock any layer. Locked elements stay put and stay out of the way — even while zooming.",
  },
  {
    icon: "⇩",
    title: "High-Resolution Export",
    description: "Export any frame or the whole board as transparent PNG, JPEG, SVG, or print-ready PDF at up to 2× resolution.",
  },
  {
    icon: "⌨",
    title: "Built for Speed",
    description: "A full keyboard-shortcut system — quick-create shapes, nudge, duplicate, and align — keeps your hands on the keys.",
  },
  {
    icon: "◐",
    title: "Dark & Light Modes",
    description: "Switch between a premium dark studio theme and a bright workspace, matched to how you like to design.",
  },
];

const workflowSteps: { step: string; title: string; description: string }[] = [
  { step: "01", title: "Pick a canvas", description: "Start from a brand board, presentation, social square, or set any custom frame size." },
  { step: "02", title: "Drag in shapes & images", description: "Compose your bento grid with shapes, masks, and uploads — or paste straight from your clipboard." },
  { step: "03", title: "Align & refine", description: "Smart guides keep every block on-grid while you fine-tune color, type, radius, and shadow." },
  { step: "04", title: "Export & share", description: "Export each frame in high resolution — PNG, JPEG, SVG, or PDF — ready for decks and socials." },
];

const testimonials: { quote: string; name: string; role: string }[] = [
  {
    quote:
      "BentoBrand replaced three separate tools in our onboarding flow. We ship full brand boards for new clients in under fifteen minutes now.",
    name: "Maren Colt",
    role: "Creative Director, Studio Verve",
  },
  {
    quote: "The alignment guides alone are worth it. Everything just snaps into place — it finally feels like designing in Figma, minus the setup.",
    name: "Devon Ash",
    role: "Freelance Brand Designer",
  },
  {
    quote: "Our whole team builds moodboards and case studies here now. The frame exports make hand-off to clients painless.",
    name: "Priya Nandakumar",
    role: "Founder, Fieldnote Agency",
  },
];

const faqItems: { question: string; answer: string }[] = [
  {
    question: "Do I need any design experience to use BentoBrand?",
    answer: "No. The drag-and-drop shapes, smart alignment guides, and ready-made templates are designed so first-time users can build a polished board in minutes.",
  },
  {
    question: "Can I export individual frames instead of the whole board?",
    answer: "Yes. Every frame has its own export control — export just that frame or the entire canvas, in PNG, JPEG, SVG, or PDF, at up to 2× resolution.",
  },
  {
    question: "What image formats can I upload?",
    answer: "PNG, JPG, JPEG, WEBP, and SVG are all supported, via drag-and-drop, the file picker, or pasting straight from your clipboard.",
  },
  {
    question: "Is there a limit to how big my canvas can be?",
    answer: "The canvas is effectively infinite — build a single frame or dozens of them side-by-side without ever running out of room.",
  },
];



function createId(prefix = "el") {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

function cloneElements(elements: BoardElement[]): Snapshot {
  return elements.map((element) => ({ ...element, image: element.image ? { ...element.image } : undefined }));
}

function getShapeDefaults(shape: ShapeKind, x = 1200, y = 800): BoardElement {
  const id = createId(shape);
  const base: BoardElement = {
    id,
    name: shapeLabel(shape),
    kind: "shape",
    shape,
    x,
    y,
    width: 260,
    height: 180,
    rotation: 0,
    radius: shape === "rounded" ? 28 : 0,
    fill: "#f5f0e8",
    stroke: "#1f2937",
    strokeWidth: 0,
    opacity: 100,
    shadow: 10,
  };

  if (shape === "circle" || shape === "square") {
    base.width = 180;
    base.height = 180;
  }
  if (shape === "ellipse" || shape === "pill") {
    base.width = 280;
    base.height = 140;
  }
  if (shape === "line") {
    base.width = 300;
    base.height = 8;
    base.fill = "#111827";
    base.shadow = 0;
  }
  if (shape === "frame") {
    base.width = 600;
    base.height = 400;
    base.fill = "#ffffff";
    base.stroke = "#d9d4ca";
    base.strokeWidth = 2;
    base.radius = 32;
    base.shadow = 16;
    base.isFrame = true;
    base.frameName = "Frame";
    base.name = "Frame";
  }

  return base;
}

function shapeLabel(shape: ShapeKind) {
  return shape
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

// The canvas now opens completely blank — no starter template is placed
// automatically. This generator is only used when the user explicitly
// clicks a template button in the left sidebar.
function initialElements(): BoardElement[] {
  return [];
}

function buildBentoTemplate(): BoardElement[] {
  return [
    {
      ...getShapeDefaults("frame", 1100, 650),
      id: "frame-main",
      name: "Bento Presentation Frame",
      width: 1200,
      height: 800,
      fill: "#f7f1e8",
      stroke: "#dacfc0",
      strokeWidth: 2,
      shadow: 28,
      isFrame: true,
      frameName: "Brand Board",
    },
    {
      ...getShapeDefaults("rounded", 1160, 710),
      id: "hero-visual",
      name: "Hero Mask",
      width: 500,
      height: 440,
      radius: 34,
      fill: "linear-gradient(135deg, #1f2937, #724f3a)",
      shadow: 22,
    },
    {
      ...getShapeDefaults("rounded", 1700, 710),
      id: "palette-swatch",
      name: "Color Story",
      width: 290,
      height: 200,
      radius: 34,
      fill: "#c99b6b",
      shadow: 14,
    },
    {
      ...getShapeDefaults("circle", 2030, 710),
      id: "seal-mark",
      name: "Logo Seal",
      width: 200,
      height: 200,
      fill: "#111111",
      shadow: 14,
    },
    {
      ...getShapeDefaults("pill", 1700, 950),
      id: "type-pill",
      name: "Typography Capsule",
      width: 530,
      height: 200,
      fill: "#ffffff",
      shadow: 14,
    },
    {
      ...getShapeDefaults("blob", 1160, 1190),
      id: "texture-blob",
      name: "Texture Mask",
      width: 320,
      height: 180,
      fill: "#2f493d",
      shadow: 12,
    },
    {
      ...getShapeDefaults("rounded", 1510, 1190),
      id: "mockup-block",
      name: "Mockup Block",
      width: 720,
      height: 180,
      radius: 30,
      fill: "#2c221c",
      shadow: 14,
    },
    {
      id: "brand-title",
      name: "Brand Title",
      kind: "text",
      shape: "rectangle",
      x: 1750,
      y: 1000,
      width: 420,
      height: 90,
      rotation: 0,
      radius: 0,
      fill: "transparent",
      stroke: "#171412",
      strokeWidth: 0,
      opacity: 100,
      shadow: 0,
      text: "NORTHLINE\nROASTERS",
      fontSize: 32,
      fontWeight: 700,
      letterSpacing: 4,
    },
  ];
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function snap(value: number) {
  return Math.round(value / snapSize) * snapSize;
}

function cssClipPath(shape: ShapeKind) {
  switch (shape) {
    case "triangle":
      return "polygon(50% 0%, 100% 100%, 0% 100%)";
    case "hexagon":
      return "polygon(25% 4%, 75% 4%, 100% 50%, 75% 96%, 25% 96%, 0% 50%)";
    case "diamond":
      return "polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)";
    case "blob":
      return "polygon(58% 0%, 79% 8%, 96% 26%, 98% 52%, 86% 77%, 61% 96%, 34% 100%, 11% 88%, 0% 63%, 7% 35%, 25% 11%)";
    default:
      return undefined;
  }
}

function borderRadiusFor(element: BoardElement) {
  if (element.shape === "circle" || element.shape === "ellipse") return "999px";
  if (element.shape === "pill") return "999px";
  if (element.shape === "line") return "999px";
  return `${element.radius}px`;
}

function svgClipPoints(shape: ShapeKind) {
  switch (shape) {
    case "triangle":
      return "50,0 100,100 0,100";
    case "hexagon":
      return "25,4 75,4 100,50 75,96 25,96 0,50";
    case "diamond":
      return "50,0 100,50 50,100 0,50";
    default:
      return "";
  }
}

function calculateSnapAndGuides(
  draggingId: string,
  rawX: number,
  rawY: number,
  width: number,
  height: number,
  elements: BoardElement[],
  snapEnabled: boolean
) {
  let snappedX = rawX;
  let snappedY = rawY;
  const guides: AlignmentGuide[] = [];

  if (snapEnabled) {
    snappedX = snap(rawX);
    snappedY = snap(rawY);
  }

  const otherElements = elements.filter((el) => el.id !== draggingId && !el.hidden);
  if (otherElements.length === 0) {
    return { snappedX, snappedY, guides };
  }

  let bestDiffX = SNAP_THRESHOLD;
  let bestDiffY = SNAP_THRESHOLD;

  const curLeft = rawX;
  const curCenterX = rawX + width / 2;
  const curRight = rawX + width;

  const curTop = rawY;
  const curCenterY = rawY + height / 2;
  const curBottom = rawY + height;

  // Find best X alignment snap
  otherElements.forEach((other) => {
    const oLeft = other.x;
    const oCenterX = other.x + other.width / 2;
    const oRight = other.x + other.width;

    const xPairs = [
      { a: curLeft, b: oLeft, offset: 0 },
      { a: curLeft, b: oRight, offset: 0 },
      { a: curCenterX, b: oCenterX, offset: -width / 2 },
      { a: curRight, b: oLeft, offset: -width },
      { a: curRight, b: oRight, offset: -width },
    ];

    xPairs.forEach(({ a, b, offset }) => {
      const diff = Math.abs(a - b);
      if (diff < bestDiffX) {
        bestDiffX = diff;
        snappedX = b + offset;
      }
    });
  });

  // Find best Y alignment snap
  otherElements.forEach((other) => {
    const oTop = other.y;
    const oCenterY = other.y + other.height / 2;
    const oBottom = other.y + other.height;

    const yPairs = [
      { a: curTop, b: oTop, offset: 0 },
      { a: curTop, b: oBottom, offset: 0 },
      { a: curCenterY, b: oCenterY, offset: -height / 2 },
      { a: curBottom, b: oTop, offset: -height },
      { a: curBottom, b: oBottom, offset: -height },
    ];

    yPairs.forEach(({ a, b, offset }) => {
      const diff = Math.abs(a - b);
      if (diff < bestDiffY) {
        bestDiffY = diff;
        snappedY = b + offset;
      }
    });
  });

  const finalLeft = snappedX;
  const finalCenterX = snappedX + width / 2;
  const finalRight = snappedX + width;

  const finalTop = snappedY;
  const finalCenterY = snappedY + height / 2;
  const finalBottom = snappedY + height;

  otherElements.forEach((other, index) => {
    const oLeft = other.x;
    const oCenterX = other.x + other.width / 2;
    const oRight = other.x + other.width;
    const oTop = other.y;
    const oCenterY = other.y + other.height / 2;
    const oBottom = other.y + other.height;

    // Vertical line matches
    const vMatches = [
      { val: finalLeft, target: oLeft },
      { val: finalLeft, target: oRight },
      { val: finalCenterX, target: oCenterX },
      { val: finalRight, target: oLeft },
      { val: finalRight, target: oRight },
    ];

    vMatches.forEach(({ val, target }) => {
      if (Math.abs(val - target) < 1.5) {
        const minY = Math.min(finalTop, oTop) - 30;
        const maxY = Math.max(finalBottom, oBottom) + 30;
        guides.push({
          id: `v-${index}-${target}`,
          type: "v",
          x: Math.round(target),
          y1: Math.round(minY),
          y2: Math.round(maxY),
          label: `X: ${Math.round(target)}`,
        });
      }
    });

    // Horizontal line matches
    const hMatches = [
      { val: finalTop, target: oTop },
      { val: finalTop, target: oBottom },
      { val: finalCenterY, target: oCenterY },
      { val: finalBottom, target: oTop },
      { val: finalBottom, target: oBottom },
    ];

    hMatches.forEach(({ val, target }) => {
      if (Math.abs(val - target) < 1.5) {
        const minX = Math.min(finalLeft, oLeft) - 30;
        const maxX = Math.max(finalRight, oRight) + 30;
        guides.push({
          id: `h-${index}-${target}`,
          type: "h",
          y: Math.round(target),
          x1: Math.round(minX),
          x2: Math.round(maxX),
          label: `Y: ${Math.round(target)}`,
        });
      }
    });

    // Horizontal Gap indicators
    const vertOverlap = Math.max(0, Math.min(finalBottom, oBottom) - Math.max(finalTop, oTop)) > 10;
    if (vertOverlap) {
      if (finalRight < oLeft && oLeft - finalRight < 400) {
        const gap = Math.round(oLeft - finalRight);
        guides.push({
          id: `gap-h-${index}`,
          type: "gap-h",
          y: Math.round(Math.max(finalTop, oTop) + 15),
          x1: Math.round(finalRight),
          x2: Math.round(oLeft),
          gap,
        });
      } else if (oRight < finalLeft && finalLeft - oRight < 400) {
        const gap = Math.round(finalLeft - oRight);
        guides.push({
          id: `gap-h-${index}`,
          type: "gap-h",
          y: Math.round(Math.max(finalTop, oTop) + 15),
          x1: Math.round(oRight),
          x2: Math.round(finalLeft),
          gap,
        });
      }
    }

    // Vertical Gap indicators
    const horizOverlap = Math.max(0, Math.min(finalRight, oRight) - Math.max(finalLeft, oLeft)) > 10;
    if (horizOverlap) {
      if (finalBottom < oTop && oTop - finalBottom < 400) {
        const gap = Math.round(oTop - finalBottom);
        guides.push({
          id: `gap-v-${index}`,
          type: "gap-v",
          x: Math.round(Math.max(finalLeft, oLeft) + 15),
          y1: Math.round(finalBottom),
          y2: Math.round(oTop),
          gap,
        });
      } else if (oBottom < finalTop && finalTop - oBottom < 400) {
        const gap = Math.round(finalTop - oBottom);
        guides.push({
          id: `gap-v-${index}`,
          type: "gap-v",
          x: Math.round(Math.max(finalLeft, oLeft) + 15),
          y1: Math.round(oBottom),
          y2: Math.round(finalTop),
          gap,
        });
      }
    }
  });

  return { snappedX, snappedY, guides };
}

function readImageFile(file: File) {
  return new Promise<ImageState>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      resolve({
        src: String(reader.result),
        name: file.name,
        scale: 1,
        x: 0,
        y: 0,
        rotate: 0,
        brightness: 100,
        contrast: 100,
        saturation: 100,
        blur: 0,
        fit: "contain",
        flipH: false,
        flipV: false,
      });
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function downloadUrl(url: string, filename: string) {
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

function App() {
  const [view, setView] = useState<View>("landing");
  const [pageSlug, setPageSlug] = useState<string>("guides");
  const pendingScrollRef = useRef<string | null>(null);
  const viewRef = useRef<View>("landing");
  useEffect(() => {
    viewRef.current = view;
  }, [view]);

  function scrollToId(id: string) {
    requestAnimationFrame(() => {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      else window.scrollTo({ top: 0 });
    });
  }

  // Central navigation: content page slugs, "home", or "section:<id>" to scroll a landing section.
  const navigate: Navigate = (target) => {
    if (target.startsWith("section:")) {
      const id = target.slice("section:".length);
      if (viewRef.current === "landing") {
        // Already on landing — scroll right away.
        scrollToId(id);
      } else {
        pendingScrollRef.current = id;
        setView("landing");
      }
    } else if (target === "home") {
      pendingScrollRef.current = null;
      setView("landing");
      requestAnimationFrame(() => window.scrollTo({ top: 0 }));
    } else {
      setPageSlug(target);
      setView("page");
      requestAnimationFrame(() => window.scrollTo({ top: 0 }));
    }
  };

  // After switching to landing, scroll to the requested section (if any).
  useEffect(() => {
    if (view !== "landing" || !pendingScrollRef.current) return;
    const id = pendingScrollRef.current;
    pendingScrollRef.current = null;
    scrollToId(id);
  }, [view]);

  if (view === "editor") return <Editor onBack={() => setView("landing")} />;
  if (view === "page") return <ContentPage slug={pageSlug} navigate={navigate} onStartEditor={() => setView("editor")} />;
  return <LandingPage onStart={() => setView("editor")} navigate={navigate} />;
}

function LandingPage({ onStart, navigate }: { onStart: () => void; navigate: (target: string) => void }) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <main className="min-h-screen overflow-x-hidden bg-[#f4efe7] text-[#171412]">
      {/* ───────────────────── Nav ───────────────────── */}
      <nav className="fixed left-5 right-5 top-5 z-30 flex items-center justify-between rounded-full border border-black/10 bg-[#f9f5ee]/85 px-4 py-3 text-sm shadow-[0_20px_70px_rgba(39,31,24,0.12)] backdrop-blur-xl sm:left-8 sm:right-8 lg:left-12 lg:right-12">
        <button className="flex items-center gap-3" onClick={() => navigate("home")} aria-label="BentoBrand home">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-[#171412] text-white">
            <LogoMark />
          </span>
          <span className="font-semibold tracking-tight">BentoBrand</span>
        </button>
        <div className="hidden items-center gap-8 text-[#5f5850] md:flex">
          <button onClick={() => navigate("section:showcase")} className="transition hover:text-[#171412]">
            Examples
          </button>
          <button onClick={() => navigate("section:features")} className="transition hover:text-[#171412]">
            Features
          </button>
          <button onClick={() => navigate("section:workflow")} className="transition hover:text-[#171412]">
            How it works
          </button>
          <button onClick={() => navigate("section:faq")} className="transition hover:text-[#171412]">
            FAQ
          </button>
        </div>
        <button
          onClick={onStart}
          className="rounded-full bg-[#171412] px-5 py-2.5 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-[#2a241f]"
        >
          Open Editor
        </button>
      </nav>

      {/* ───────────────────── Hero ───────────────────── */}
      <section className="relative flex min-h-screen items-center overflow-hidden px-5 pt-24 sm:px-8 lg:px-12">
        <HeroProductPlane />

        <div className="relative z-10 mx-auto flex min-h-[78vh] w-full max-w-7xl items-end pb-16 pt-10">
          <div className="max-w-4xl animate-rise">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#171412]/10 bg-white/60 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#8b5e3c] backdrop-blur">
              <span className="h-1.5 w-1.5 rounded-full bg-[#8b5e3c]" />
An open-source platform for modern branding.            </div>
            <h1 className="max-w-5xl text-5xl font-semibold tracking-[-0.06em] text-[#171412] sm:text-7xl lg:text-8xl">
              Create Beautiful Bento Branding Presentations
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-[#5f5850] sm:text-xl">
              Drag, drop, resize, mask images, and build premium branding boards in minutes across a fully editable, infinite canvas — no design experience required.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <button
                onClick={onStart}
                className="group inline-flex items-center justify-center rounded-full bg-[#171412] px-7 py-4 text-sm font-semibold text-white shadow-[0_20px_60px_rgba(23,20,18,0.25)] transition hover:-translate-y-0.5 hover:bg-[#2a241f]"
              >
                Start Designing
                <span className="ml-3 transition group-hover:translate-x-1">-&gt;</span>
              </button>
              <button
                onClick={() => navigate("section:showcase")}
                className="inline-flex items-center justify-center rounded-full border border-[#171412]/15 bg-[#f9f5ee]/80 px-7 py-4 text-sm font-semibold text-[#171412] backdrop-blur transition hover:-translate-y-0.5 hover:border-[#171412]/35"
              >
                Explore Examples
              </button>
            </div>
            <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3 text-sm text-[#5f5850]">
              <span className="flex items-center gap-2">
                <span className="text-[#8b5e3c]">✓</span> No sign up & payments
              </span>
              <span className="flex items-center gap-2">
                <span className="text-[#8b5e3c]">✓</span> Export in 4 formats
              </span>
              <span className="flex items-center gap-2">
                <span className="text-[#8b5e3c]">✓</span> Unlimited canvas size
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ───────────────────── Trusted by ───────────────────── */}
      <section className="border-x border-[#171412]/10 bg-[#eee5d7] px-1 py-1 sm:px-1 lg:px-1">
        <div className="mx-auto max-w-7xl">
          <p className="mb-6 text-center text-xs font-semibold uppercase tracking-[0.3em] text-[#8b7c6a]">
            Trusted by design teams and independent studios
          </p>
        </div>
      </section>

      {/* ───────────────────── Showcase Gallery ───────────────────── */}
      <section id="showcase" className="px-5 py-24 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold uppercase tracking-[0.28em] text-[#8b5e3c]">Showcase Gallery</p>
            <h2 className="mt-4 text-4xl font-semibold tracking-[-0.04em] sm:text-6xl">Brand boards for every visual system.</h2>
            <p className="mt-5 max-w-xl text-lg leading-7 text-[#5f5850]">
              Explore ready-made bento layouts across categories — every example opens directly in the editor so you can remix it as your own.
            </p>
          </div>
          <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {showcaseItems.map(([title, dark, light], index) => (
              <button
                key={title}
                onClick={onStart}
                className="group min-h-72 overflow-hidden rounded-[2rem] bg-white text-left shadow-[0_30px_80px_rgba(61,45,31,0.12)] transition duration-500 hover:-translate-y-2"
                style={{ animationDelay: `${index * 80}ms` }}
              >
                <div className="h-full p-4">
                  <div className="grid h-full grid-cols-5 grid-rows-5 gap-2 rounded-[1.5rem] p-2" style={{ backgroundColor: light }}>
                    <div className="col-span-3 row-span-3 rounded-[1.2rem]" style={{ backgroundColor: dark }} />
                    <div className="col-span-2 row-span-2 rounded-full" style={{ backgroundColor: "#ffffff" }} />
                    <div className="col-span-2 row-span-1 rounded-full" style={{ backgroundColor: dark }} />
                    <div className="col-span-2 row-span-2 rounded-[1.2rem]" style={{ backgroundColor: "#ffffff" }} />
                    <div className="col-span-3 row-span-2 rounded-[1.2rem]" style={{ backgroundColor: dark }} />
                  </div>
                </div>
                <div className="flex items-center justify-between px-6 pb-6 text-sm font-semibold">
                  <span>{title}</span>
                  <span className="transition group-hover:translate-x-1">Open</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ───────────────────── Stats ───────────────────── */}
      <section className="px-5 pb-4 sm:px-8 lg:px-12">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 rounded-[2rem] border border-[#171412]/10 bg-[#171412] px-8 py-12 text-white sm:grid-cols-4">
          {[
            ["10+", "Branding elements"],
            ["60fps", "Canvas performance"],
            ["4", "Export formats"],
            ["5min", "Average build time"],
          ].map(([value, label]) => (
            <div key={label} className="text-center">
              <p className="text-3xl font-semibold tracking-tight sm:text-5xl">{value}</p>
              <p className="mt-2 text-xs uppercase tracking-[0.2em] text-white/50 sm:text-sm">{label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ───────────────────── Features ───────────────────── */}
      <section id="features" className="px-5 py-28 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold uppercase tracking-[0.28em] text-[#8b5e3c]">Features</p>
            <h2 className="mt-4 text-4xl font-semibold tracking-[-0.04em] sm:text-6xl">Built for seamless design and effortless export.</h2>
            <p className="mt-6 max-w-xl text-lg leading-8 text-[#5f5850]">
              BentoBrand keeps the canvas precise and editable everywhere: smart alignment lines, direct inline typing, shape masks, and instant frame export.
            </p>
          </div>
          <div className="mt-14 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {detailedFeatures.map((feature) => (
              <div
                key={feature.title}
                className="group rounded-3xl border border-[#171412]/10 bg-white/60 p-7 backdrop-blur transition duration-300 hover:-translate-y-1 hover:bg-white hover:shadow-[0_30px_60px_rgba(61,45,31,0.12)]"
              >
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#171412] text-lg font-semibold text-white transition group-hover:bg-[#8b5e3c]">
                  {feature.icon}
                </span>
                <h3 className="mt-5 text-xl font-semibold tracking-[-0.02em]">{feature.title}</h3>
                <p className="mt-2 text-sm leading-6 text-[#5f5850]">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ───────────────────── How it works ───────────────────── */}
      <section id="workflow" className="bg-[#171412] px-5 py-28 text-white sm:px-8 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.28em] text-[#d8ab7a]">How it works</p>
            <h2 className="mt-4 text-4xl font-semibold tracking-[-0.04em] sm:text-6xl">From blank canvas to export in four steps.</h2>
          </div>
          <div className="mt-16 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {workflowSteps.map((item, index) => (
              <div key={item.step} className="relative pt-8">
                <span className="absolute left-0 top-0 text-6xl font-bold text-white/10">{item.step}</span>
                <div className="relative border-t border-white/15 pt-6">
                  <h3 className="text-xl font-semibold tracking-[-0.02em]">{item.title}</h3>
                  <p className="mt-3 text-sm leading-6 text-white/55">{item.description}</p>
                </div>
                {index < workflowSteps.length - 1 && (
                  <span className="absolute -right-4 top-14 hidden text-2xl text-white/20 lg:block">→</span>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ───────────────────── Testimonials ───────────────────── */}
      <section className="px-5 py-28 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.28em] text-[#8b5e3c]">Loved by designers</p>
            <h2 className="mt-4 text-4xl font-semibold tracking-[-0.04em] sm:text-6xl">Teams ship brand boards faster.</h2>
          </div>
          <div className="mt-14 grid grid-cols-1 gap-5 lg:grid-cols-3">
            {testimonials.map((testimonial) => (
              <figure
                key={testimonial.name}
                className="flex flex-col justify-between rounded-3xl border border-[#171412]/10 bg-white p-8 shadow-[0_30px_80px_rgba(61,45,31,0.08)]"
              >
                <blockquote className="text-lg leading-7 text-[#33291f]">“{testimonial.quote}”</blockquote>
                <figcaption className="mt-6 flex items-center gap-3">
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-[#171412] text-sm font-semibold text-white">
                    {testimonial.name
                      .split(" ")
                      .map((part) => part[0])
                      .join("")}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[#171412]">{testimonial.name}</p>
                    <p className="text-xs text-[#8b7c6a]">{testimonial.role}</p>
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* ───────────────────── FAQ ───────────────────── */}
      <section id="faq" className="px-5 pb-28 sm:px-8 lg:px-12">
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[0.7fr_1.3fr]">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.28em] text-[#8b5e3c]">FAQ</p>
            <h2 className="mt-4 text-4xl font-semibold tracking-[-0.04em] sm:text-5xl">Answers before you start.</h2>
            <p className="mt-5 max-w-sm text-base leading-7 text-[#5f5850]">
              Can't find what you're looking for? Open the editor and press <strong className="text-[#171412]">?</strong> for the full shortcuts and help guide.
            </p>
          </div>
          <div className="space-y-3">
            {faqItems.map((item, index) => {
              const isOpen = openFaq === index;
              return (
                <div key={item.question} className="overflow-hidden rounded-2xl border border-[#171412]/10 bg-white">
                  <button
                    onClick={() => setOpenFaq(isOpen ? null : index)}
                    className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left"
                  >
                    <span className="text-base font-semibold text-[#171412]">{item.question}</span>
                    <span className={`shrink-0 text-xl text-[#8b5e3c] transition-transform ${isOpen ? "rotate-45" : ""}`}>+</span>
                  </button>
                  {isOpen && <p className="px-6 pb-5 text-sm leading-6 text-[#5f5850]">{item.answer}</p>}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ───────────────────── Final CTA ───────────────────── */}
      <section className="px-5 pb-24 sm:px-8 lg:px-12">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[2.5rem] bg-[#171412] px-8 py-20 text-center text-white sm:py-28">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(216,171,122,0.25),transparent_45%),radial-gradient(circle_at_80%_80%,rgba(124,92,255,0.2),transparent_45%)]" />
          <div className="relative z-10">
            <h2 className="mx-auto max-w-3xl text-4xl font-semibold tracking-[-0.04em] sm:text-6xl">
              Start building your next brand presentation today.
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-lg text-white/60">
              Free to start. No downloads, no plugins — just an infinite canvas and your ideas.
            </p>
            <button
              onClick={onStart}
              className="group mt-9 inline-flex items-center justify-center rounded-full bg-white px-8 py-4 text-sm font-semibold text-[#171412] shadow-[0_20px_60px_rgba(0,0,0,0.35)] transition hover:-translate-y-0.5"
            >
              Start Designing Free
              <span className="ml-3 transition group-hover:translate-x-1">-&gt;</span>
            </button>
          </div>
        </div>
      </section>

      {/* ───────────────────── Footer ───────────────────── */}
      <SiteFooter navigate={navigate} />
    </main>
  );
}

function HeroProductPlane() {
  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_15%,rgba(237,205,157,0.9),transparent_34%),linear-gradient(135deg,#f7f1e8_0%,#eee0cf_45%,#d9cab8_100%)]" />
      <div className="absolute inset-y-0 right-0 w-full opacity-80 [mask-image:linear-gradient(90deg,transparent_0%,black_42%,black_100%)]">
        <div className="hero-plane absolute right-[-10vw] top-[10vh] h-[78vh] w-[82vw] min-w-[980px] rounded-[2.5rem] border border-white/50 bg-[#11100f] p-4 shadow-[0_60px_160px_rgba(42,31,23,0.45)]">
          <div className="flex h-10 items-center justify-between border-b border-white/10 px-2 pb-3 text-xs text-white/55">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-[#ff6b5f]" />
              <span className="h-3 w-3 rounded-full bg-[#f7c75a]" />
              <span className="h-3 w-3 rounded-full bg-[#67d17c]" />
            </div>
            <span>BentoBrand Infinite Editor</span>
          </div>
          <div className="grid h-[calc(100%-2.5rem)] grid-cols-[190px_1fr_220px] gap-4 pt-4">
            <div className="rounded-3xl border border-white/10 bg-white/7 p-4">
              <div className="mb-4 h-3 w-24 rounded-full bg-white/25" />
              <div className="grid grid-cols-2 gap-3">
                {Array.from({ length: 10 }).map((_, index) => (
                  <div key={index} className="h-16 rounded-2xl border border-white/10 bg-white/10" />
                ))}
              </div>
            </div>
            <div className="relative overflow-hidden rounded-[2rem] bg-[#d7c7b5] p-10">
              <div className="absolute inset-0 opacity-25 [background-image:linear-gradient(#7d7268_1px,transparent_1px),linear-gradient(90deg,#7d7268_1px,transparent_1px)] [background-size:32px_32px]" />
              <div className="hero-board relative mx-auto grid h-full max-w-3xl grid-cols-6 grid-rows-5 gap-4 rounded-[2rem] bg-[#f6efe5] p-5 shadow-[0_40px_100px_rgba(31,26,22,0.3)]">
                <div className="col-span-3 row-span-3 rounded-[1.6rem] bg-[linear-gradient(135deg,#1f2937,#9b6b4a)]" />
                <div className="col-span-2 row-span-1 rounded-[1.6rem] bg-[#c99b6b]" />
                <div className="col-span-1 row-span-1 rounded-full bg-[#111]" />
                <div className="col-span-3 row-span-2 rounded-[1.6rem] bg-white" />
                <div className="col-span-3 row-span-2 rounded-[1.6rem] bg-[#2f493d]" />
              </div>
            </div>
            <div className="rounded-3xl border border-white/10 bg-white/7 p-4">
              <div className="mb-5 h-3 w-28 rounded-full bg-white/25" />
              {Array.from({ length: 8 }).map((_, index) => (
                <div key={index} className="mb-4">
                  <div className="mb-2 h-2 w-16 rounded-full bg-white/20" />
                  <div className="h-9 rounded-xl bg-white/10" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(244,239,231,0.96)_0%,rgba(244,239,231,0.86)_28%,rgba(244,239,231,0.18)_68%,rgba(244,239,231,0.05)_100%)]" />
    </div>
  );
}

function Editor({ onBack }: { onBack: () => void }) {
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const snapshotSkipRef = useRef(false);
  const [elements, setElements] = useState<BoardElement[]>(initialElements);
  const [selectedId, setSelectedId] = useState<string>("");
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(0.8);
  const [offset, setOffset] = useState({ x: 120, y: 100 });
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [copied, setCopied] = useState<BoardElement | null>(null);
  const [history, setHistory] = useState<Snapshot[]>([initialElements()]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [status, setStatus] = useState("Infinite workspace • Press ? for shortcuts");
  const [isPanning, setIsPanning] = useState(false);
  const [activeGuides, setActiveGuides] = useState<AlignmentGuide[]>([]);
  const [showCanvasMenu, setShowCanvasMenu] = useState(false);
  const [customSize, setCustomSize] = useState({ width: 1400, height: 1000 });
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; id: string | null } | null>(null);
  // Rubber-band (marquee) selection — drawn with a right-click drag on empty canvas
  const [marquee, setMarquee] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null);
  // Multi-selection batch (marquee / shift-click). `selectedId` still tracks the
  // "primary" element for the properties panel; `selectionBatch` drives highlight.
  const [selectionBatch, setSelectionBatch] = useState<string[]>([]);
  // Set briefly after a marquee drag so the trailing right-click contextmenu
  // event doesn't also pop open the canvas menu.
  const marqueeSuppressRef = useRef(false);

  const frames = useMemo(() => elements.filter((element) => element.isFrame && !element.hidden), [elements]);

  const selected = useMemo(() => elements.find((element) => element.id === selectedId), [elements, selectedId]);
  const visibleElements = useMemo(() => elements.filter((element) => !element.hidden), [elements]);

  useEffect(() => {
    if (snapshotSkipRef.current) {
      snapshotSkipRef.current = false;
      return;
    }

    const timer = window.setTimeout(() => {
      setHistory((prev) => {
        const clipped = prev.slice(0, historyIndex + 1);
        return [...clipped, cloneElements(elements)].slice(-100);
      });
      setHistoryIndex((prev) => Math.min(prev + 1, 99));
    }, 450);

    return () => window.clearTimeout(timer);
  }, [elements, historyIndex]);

  useEffect(() => {
    const timer = window.setInterval(() => setStatus(`Autosaved ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`), 10000);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const mod = (e: KeyboardEvent) => e.metaKey || e.ctrlKey;

    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTyping = target?.tagName === "INPUT" || target?.tagName === "TEXTAREA" || target?.isContentEditable;

      // Shortcuts guide — always available
      if (event.key === "?" || (mod(event) && event.key === "/")) {
        event.preventDefault();
        setShowShortcuts((v) => !v);
        return;
      }

      // Escape — deselect or close panels
      if (event.key === "Escape") {
        event.preventDefault();
        if (showShortcuts) { setShowShortcuts(false); return; }
        if (editingTextId) { setEditingTextId(null); return; }
        if (selectedId) { setSelectedId(""); return; }
        return;
      }

      if (isTyping) return;

      const key = event.key.toLowerCase();

      // --- Undo / Redo ---
      if (mod(event) && key === "z") {
        event.preventDefault();
        event.shiftKey ? redo() : undo();
        return;
      }

      // --- Copy ---
      if (mod(event) && key === "c" && selected) {
        event.preventDefault();
        setCopied({ ...selected, image: selected.image ? { ...selected.image } : undefined });
        setStatus(`Copied "${selected.name}"`);
        return;
      }

      // --- Paste ---
      if (mod(event) && key === "v" && copied) {
        event.preventDefault();
        duplicateElement(copied);
        return;
      }

      // --- Duplicate ---
      if (mod(event) && key === "d" && selected) {
        event.preventDefault();
        duplicateElement(selected);
        return;
      }

      // --- Select All ---
      if (mod(event) && key === "a") {
        event.preventDefault();
        if (elements.length > 0) {
          setSelectedId(elements[elements.length - 1].id);
          setStatus(`${elements.length} layers on canvas`);
        }
        return;
      }

      // --- Delete / Backspace ---
      if (event.key === "Delete" || event.key === "Backspace") {
        if (selected && !selected.locked) {
          event.preventDefault();
          setElements((cur) => cur.filter((el) => el.id !== selected.id));
          setSelectedId("");
          setStatus(`Deleted "${selected.name}"`);
        } else if (selected?.locked) {
          setStatus(`Cannot delete — "${selected.name}" is locked`);
        }
        return;
      }

      // --- Lock / Unlock (Ctrl+Shift+L or Ctrl+L) ---
      if (mod(event) && key === "l" && selected) {
        event.preventDefault();
        const newLocked = !selected.locked;
        updateElement(selected.id, { locked: newLocked });
        setStatus(`${newLocked ? "Locked" : "Unlocked"} "${selected.name}"`);
        return;
      }

      // --- Hide / Show (Ctrl+H or Ctrl+Shift+H) ---
      if (mod(event) && key === "h" && selected) {
        event.preventDefault();
        const newHidden = !selected.hidden;
        updateElement(selected.id, { hidden: newHidden });
        if (newHidden) setSelectedId("");
        setStatus(`${newHidden ? "Hidden" : "Shown"} "${selected.name}"`);
        return;
      }

      // --- Bring to front (]) ---
      if (event.key === "]" && selected) {
        event.preventDefault();
        if (event.shiftKey || mod(event)) {
          reorderLayer(selected.id, "top");
          setStatus(`Brought "${selected.name}" to front`);
        } else {
          reorderLayer(selected.id, "up");
          setStatus(`Moved "${selected.name}" up`);
        }
        return;
      }

      // --- Send to back ([) ---
      if (event.key === "[" && selected) {
        event.preventDefault();
        if (event.shiftKey || mod(event)) {
          reorderLayer(selected.id, "bottom");
          setStatus(`Sent "${selected.name}" to back`);
        } else {
          reorderLayer(selected.id, "down");
          setStatus(`Moved "${selected.name}" down`);
        }
        return;
      }

      // --- Enter = edit text on selected text layer ---
      if (event.key === "Enter" && selected?.kind === "text" && !selected.locked) {
        event.preventDefault();
        setEditingTextId(selected.id);
        return;
      }

      // --- Tab = cycle selection through layers ---
      if (event.key === "Tab") {
        event.preventDefault();
        const vis = visibleElements;
        if (vis.length === 0) return;
        const idx = vis.findIndex((el) => el.id === selectedId);
        const nextIdx = event.shiftKey
          ? (idx <= 0 ? vis.length - 1 : idx - 1)
          : (idx < 0 || idx >= vis.length - 1 ? 0 : idx + 1);
        setSelectedId(vis[nextIdx].id);
        setStatus(`Selected "${vis[nextIdx].name}"`);
        return;
      }

      // --- Arrow nudge ---
      if (selected && !selected.locked && ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) {
        event.preventDefault();
        const amount = event.shiftKey ? 10 : 1;
        const delta = {
          ArrowLeft: { x: -amount, y: 0 },
          ArrowRight: { x: amount, y: 0 },
          ArrowUp: { x: 0, y: -amount },
          ArrowDown: { x: 0, y: amount },
        }[event.key] ?? { x: 0, y: 0 };
        updateElement(selected.id, { x: selected.x + delta.x, y: selected.y + delta.y });
        return;
      }

      // --- Zoom ---
      if (mod(event) && (event.key === "=" || event.key === "+")) {
        event.preventDefault();
        setZoom((cur) => clamp(cur + 0.1, 0.1, 8));
        return;
      }
      if (mod(event) && event.key === "-") {
        event.preventDefault();
        setZoom((cur) => clamp(cur - 0.1, 0.1, 8));
        return;
      }

      // --- Zoom to 100% (Ctrl+0) ---
      if (mod(event) && event.key === "0") {
        event.preventDefault();
        setZoom(1);
        setStatus("Zoom 100%");
        return;
      }

      // --- Zoom to fit (Ctrl+1) ---
      if (mod(event) && event.key === "1") {
        event.preventDefault();
        zoomToFit();
        return;
      }

      // --- Toggle grid/snap (Ctrl+') ---
      if (mod(event) && (event.key === "'" || event.key === "g")) {
        event.preventDefault();
        setSnapEnabled((v) => {
          setStatus(v ? "Smart Alignment OFF" : "Smart Alignment ON");
          return !v;
        });
        return;
      }

      // --- Toggle dark/light theme (Ctrl+Shift+T) ---
      if (mod(event) && event.shiftKey && key === "t") {
        event.preventDefault();
        setTheme((t) => t === "dark" ? "light" : "dark");
        return;
      }

      // --- Quick shape shortcuts ---
      if (key === "r" && !mod(event)) { addElement("rounded"); setStatus("Added rounded rectangle"); return; }
      if (key === "o" && !mod(event)) { addElement("circle"); setStatus("Added circle"); return; }
      if (key === "l" && !mod(event)) { addElement("line"); setStatus("Added line"); return; }
      if (key === "t" && !mod(event)) { addText(); setStatus("Added text box"); return; }
      if (key === "f" && !mod(event)) {
        createFrame({ id: "brand-board", label: "Brand Board", width: 1200, height: 800 });
        return;
      }
    };

    const handlePaste = async (event: ClipboardEvent) => {
      const file = Array.from(event.clipboardData?.files ?? []).find((item) => item.type.startsWith("image/"));
      if (!file) return;
      const image = await readImageFile(file);
      if (selectedId) applyImageToElement(selectedId, image);
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("paste", handlePaste);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("paste", handlePaste);
    };
  }, [selected, copied, selectedId, historyIndex, history, elements, visibleElements, editingTextId, showShortcuts, snapEnabled]);

  function undo() {
    if (historyIndex <= 0) return;
    const nextIndex = historyIndex - 1;
    snapshotSkipRef.current = true;
    setElements(cloneElements(history[nextIndex]));
    setHistoryIndex(nextIndex);
    setStatus("Undo");
  }

  function redo() {
    if (historyIndex >= history.length - 1) return;
    const nextIndex = historyIndex + 1;
    snapshotSkipRef.current = true;
    setElements(cloneElements(history[nextIndex]));
    setHistoryIndex(nextIndex);
    setStatus("Redo");
  }

  function zoomToFit() {
    if (visibleElements.length === 0) return;
    const pad = 80;
    const minX = Math.min(...visibleElements.map((e) => e.x));
    const minY = Math.min(...visibleElements.map((e) => e.y));
    const maxX = Math.max(...visibleElements.map((e) => e.x + e.width));
    const maxY = Math.max(...visibleElements.map((e) => e.y + e.height));
    const contentW = maxX - minX + pad * 2;
    const contentH = maxY - minY + pad * 2;
    const rect = canvasRef.current?.getBoundingClientRect();
    const viewW = rect?.width ?? 900;
    const viewH = rect?.height ?? 600;
    const newZoom = clamp(Math.min(viewW / contentW, viewH / contentH), 0.1, 2);
    setZoom(newZoom);
    setOffset({
      x: (viewW - contentW * newZoom) / 2 - (minX - pad) * newZoom,
      y: (viewH - contentH * newZoom) / 2 - (minY - pad) * newZoom,
    });
    setStatus(`Zoom to fit — ${Math.round(newZoom * 100)}%`);
  }

  function updateElement(id: string, patch: Partial<BoardElement>) {
    setElements((current) => current.map((element) => (element.id === id ? { ...element, ...patch } : element)));
  }

  function updateImage(id: string, patch: Partial<ImageState>) {
    setElements((current) =>
      current.map((element) => (element.id === id && element.image ? { ...element, image: { ...element.image, ...patch } } : element)),
    );
  }

  function addElement(shape: ShapeKind, position?: { x: number; y: number }) {
    const element = getShapeDefaults(shape, position?.x ?? 1200, position?.y ?? 800);
    if (snapEnabled) {
      element.x = snap(element.x);
      element.y = snap(element.y);
    }
    setElements((current) => [...current, element]);
    setSelectedId(element.id);
    setStatus(`Added ${element.name}`);
  }

  function addText(position?: { x: number; y: number }) {
    const text: BoardElement = {
      id: createId("text"),
      name: "Text Box",
      kind: "text",
      shape: "rectangle",
      x: position?.x ?? 1300,
      y: position?.y ?? 900,
      width: 320,
      height: 90,
      rotation: 0,
      radius: 0,
      fill: "transparent",
      stroke: "#171412",
      strokeWidth: 0,
      opacity: 100,
      shadow: 0,
      text: "Click or Type text here",
      fontSize: 32,
      fontWeight: 700,
      letterSpacing: -1,
    };
    setElements((current) => [...current, text]);
    setSelectedId(text.id);
    setEditingTextId(text.id);
  }

  function duplicateElement(element: BoardElement) {
    const duplicate = {
      ...element,
      id: createId("copy"),
      name: `${element.name} Copy`,
      x: element.x + 32,
      y: element.y + 32,
      image: element.image ? { ...element.image } : undefined,
    };
    setElements((current) => [...current, duplicate]);
    setSelectedId(duplicate.id);
    setStatus(`Duplicated ${element.name}`);
  }

  function reorderLayer(id: string, direction: "up" | "down" | "top" | "bottom") {
    setElements((current) => {
      const index = current.findIndex((element) => element.id === id);
      if (index < 0) return current;
      const copy = [...current];
      const [item] = copy.splice(index, 1);
      if (direction === "top") copy.push(item);
      else if (direction === "bottom") copy.unshift(item);
      else if (direction === "up") copy.splice(Math.min(copy.length, index + 1), 0, item);
      else copy.splice(Math.max(0, index - 1), 0, item);
      return copy;
    });
  }

  function alignSelected(alignment: "left" | "center" | "right" | "top" | "middle" | "bottom") {
    if (!selected) return;
    // Align relative to the frame the element sits inside, or the nearest
    // frame on the board — no more hardcoded reliance on a single default frame.
    const containingFrame = elements.find(
      (el) =>
        el.isFrame &&
        el.id !== selected.id &&
        selected.x + selected.width / 2 >= el.x &&
        selected.x + selected.width / 2 <= el.x + el.width &&
        selected.y + selected.height / 2 >= el.y &&
        selected.y + selected.height / 2 <= el.y + el.height,
    );
    const anyFrame = elements.find((el) => el.isFrame && el.id !== selected.id);
    const frame = containingFrame ?? anyFrame ?? { x: selected.x - 200, y: selected.y - 200, width: selected.width + 400, height: selected.height + 400 };
    const patch: Partial<BoardElement> = {};
    if (alignment === "left") patch.x = frame.x;
    if (alignment === "center") patch.x = frame.x + frame.width / 2 - selected.width / 2;
    if (alignment === "right") patch.x = frame.x + frame.width - selected.width;
    if (alignment === "top") patch.y = frame.y;
    if (alignment === "middle") patch.y = frame.y + frame.height / 2 - selected.height / 2;
    if (alignment === "bottom") patch.y = frame.y + frame.height - selected.height;
    updateElement(selected.id, patch);
    setStatus(`Aligned ${alignment}`);
  }

  async function handleFileInput(files: FileList | null) {
    const file = files?.[0];
    if (!file || !file.type.startsWith("image/")) return;
    const image = await readImageFile(file);
    if (selected) {
      applyImageToElement(selected.id, image);
    } else {
      const element = getShapeDefaults("rounded", 1300, 850);
      element.name = image.name;
      element.image = image;
      setElements((current) => [...current, element]);
      setSelectedId(element.id);
    }
    if (fileRef.current) fileRef.current.value = "";
  }

  function applyImageToElement(id: string, image: ImageState) {
    setElements((current) => current.map((element) => (element.id === id ? { ...element, image, fill: element.fill === "transparent" ? "#f5f0e8" : element.fill } : element)));
    setStatus(`Masked ${image.name}`);
  }

  function getCanvasPoint(clientX: number, clientY: number) {
    const bounds = canvasRef.current?.getBoundingClientRect();
    if (!bounds) return { x: 1200, y: 800 };
    return {
      x: (clientX - bounds.left - offset.x) / zoom,
      y: (clientY - bounds.top - offset.y) / zoom,
    };
  }

  function handleCanvasClick(event: React.MouseEvent) {
    // Close context menu on any click inside the canvas
    setContextMenu(null);
    // Left-click on empty canvas with a copied element → paste it there
    const isBackground = event.target === canvasRef.current || (event.target as HTMLElement).classList.contains("canvas-bg");
    if (isBackground) {
      if (copied) {
        const point = getCanvasPoint(event.clientX, event.clientY);
        const copy = {
          ...copied,
          id: createId("copy"),
          name: `${copied.name} Copy`,
          x: Math.round(point.x - copied.width / 2),
          y: Math.round(point.y - copied.height / 2),
          image: copied.image ? { ...copied.image } : undefined,
        };
        setElements((current) => [...current, copy]);
        setSelectedId(copy.id);
        setStatus(`Pasted ${copied.name}`);
        return;
      }
      setSelectedId("");
      setSelectionBatch([]);
      setEditingTextId(null);
    }
  }

  function handleCanvasDoubleClick(event: React.MouseEvent) {
    if (event.target === canvasRef.current || (event.target as HTMLElement).classList.contains("canvas-bg")) {
      const point = getCanvasPoint(event.clientX, event.clientY);
      addText({ x: Math.round(point.x), y: Math.round(point.y) });
    }
  }

  function handleCanvasContextMenu(event: React.MouseEvent) {
    if (marqueeSuppressRef.current) {
      marqueeSuppressRef.current = false;
      return;
    }
    const isBackground = event.target === canvasRef.current || (event.target as HTMLElement).classList.contains("canvas-bg");
    if (isBackground) {
      event.preventDefault();
      setContextMenu({ x: event.clientX, y: event.clientY, id: null });
    }
  }

  // Open context menu for a specific element (called from CanvasElement)
  function openElementMenu(event: React.MouseEvent, id: string) {
    event.preventDefault();
    event.stopPropagation();
    setSelectedId(id);
    setContextMenu({ x: event.clientX, y: event.clientY, id });
  }

  function copyElement(id: string) {
    const el = elements.find((e) => e.id === id);
    if (!el) return;
    setCopied({ ...el, image: el.image ? { ...el.image } : undefined });
    setStatus(`Copied ${el.name}`);
  }

  function pasteElementAt(x: number, y: number) {
    if (!copied) return;
    const copy = {
      ...copied,
      id: createId("copy"),
      name: `${copied.name} Copy`,
      x: Math.round(x - copied.width / 2),
      y: Math.round(y - copied.height / 2),
      image: copied.image ? { ...copied.image } : undefined,
    };
    setElements((current) => [...current, copy]);
    setSelectedId(copy.id);
    setStatus(`Pasted ${copied.name}`);
  }

  function handleCanvasDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    const shape = event.dataTransfer.getData("application/bentobrand-shape") as ShapeKind;
    const file = Array.from(event.dataTransfer.files ?? []).find((item) => item.type.startsWith("image/"));
    const point = getCanvasPoint(event.clientX, event.clientY);
    const position = { x: snapEnabled ? snap(point.x) : point.x, y: snapEnabled ? snap(point.y) : point.y };
    if (shape) addElement(shape, position);
    if (file) {
      readImageFile(file).then((image) => {
        const element = getShapeDefaults("rounded", position.x, position.y);
        element.name = file.name;
        element.width = 320;
        element.height = 220;
        element.image = image;
        setElements((current) => [...current, element]);
        setSelectedId(element.id);
      });
    }
  }

  // Native, non-passive wheel listener scoped strictly to the canvas element.
  // React's synthetic onWheel is attached as a passive listener, so calling
  // preventDefault() there does NOT stop the browser/page from zooming or
  // scrolling — only a native listener with { passive: false } can. This keeps
  // zoom/scroll fully contained to the canvas and never touches the sidebars
  // or the rest of the page.
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const onWheelNative = (event: WheelEvent) => {
      event.preventDefault();
      event.stopPropagation();
      setZoom((current) => clamp(current - event.deltaY * 0.001, 0.1, 8));
    };
    el.addEventListener("wheel", onWheelNative, { passive: false });
    return () => el.removeEventListener("wheel", onWheelNative);
  }, []);

  function startPan(event: React.PointerEvent<HTMLDivElement>) {
    const isBackground = event.target === canvasRef.current || (event.target as HTMLElement).classList.contains("canvas-bg");
    if (event.button !== 1 && !event.shiftKey && !isBackground) return;
    const start = { x: event.clientX, y: event.clientY, offsetX: offset.x, offsetY: offset.y };
    setIsPanning(true);
    const move = (moveEvent: PointerEvent) => {
      setOffset({ x: start.offsetX + moveEvent.clientX - start.x, y: start.offsetY + moveEvent.clientY - start.y });
    };
    const end = () => {
      setIsPanning(false);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
  }

  // Rubber-band selection: right-click drag on empty canvas draws a marquee
  // and selects every visible element whose center falls inside the rectangle.
  function startMarquee(event: React.PointerEvent<HTMLDivElement>) {
    const isBackground = event.target === canvasRef.current || (event.target as HTMLElement).classList.contains("canvas-bg");
    if (event.button !== 2 || !isBackground) return;
    event.preventDefault();
    const start = getCanvasPoint(event.clientX, event.clientY);
    setContextMenu(null);
    setSelectedId("");
    setMarquee({ x1: start.x, y1: start.y, x2: start.x, y2: start.y });

    const move = (moveEvent: PointerEvent) => {
      const point = getCanvasPoint(moveEvent.clientX, moveEvent.clientY);
      setMarquee((current) => (current ? { ...current, x2: point.x, y2: point.y } : current));
    };
    const end = (endEvent: PointerEvent) => {
      const endPoint = getCanvasPoint(endEvent.clientX, endEvent.clientY);
      const minX = Math.min(start.x, endPoint.x);
      const maxX = Math.max(start.x, endPoint.x);
      const minY = Math.min(start.y, endPoint.y);
      const maxY = Math.max(start.y, endPoint.y);
      setElements((current) => {
        current.forEach((el) => {
          if (el.hidden) return;
          const cx = el.x + el.width / 2;
          const cy = el.y + el.height / 2;
          if (cx >= minX && cx <= maxX && cy >= minY && cy <= maxY) {
            // mark selected via selection set below
          }
        });
        return current;
      });
      // Use a dedicated selection batch so multiple elements highlight at once
      const matched = visibleElements.filter((el) => {
        if (el.hidden) return false;
        const cx = el.x + el.width / 2;
        const cy = el.y + el.height / 2;
        return cx >= minX && cx <= maxX && cy >= minY && cy <= maxY;
      });
      if (matched.length > 0) {
        setSelectionBatch(matched.map((m) => m.id));
        setStatus(`Selected ${matched.length} elements`);
      }
      setMarquee(null);
      marqueeSuppressRef.current = true;
      // brief delay so the native contextmenu event from this same right-click is skipped
      window.setTimeout(() => {
        marqueeSuppressRef.current = false;
      }, 0);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
  }

  function applyTemplate(name: string) {
    const baseX = 1100;
    const baseY = 650;
    const palette =
      name === "Luxury"
        ? ["#16110d", "#c8a35c", "#efe4d1"]
        : name === "Skincare"
          ? ["#f3d9df", "#a66f7f", "#fff8f1"]
          : ["#f7f1e8", "#2f493d", "#c99b6b"];

    const template = buildBentoTemplate().map((element) => ({ ...element, image: undefined }));
    template[0].fill = palette[0];
    template[1].fill = palette[1];
    template[2].fill = palette[2];
    template[3].fill = "#111111";
    template[4].fill = "#ffffff";
    template[5].fill = palette[1];
    template[6].fill = "#2c221c";
    template.forEach((element) => {
      element.x += baseX - 1100;
      element.y += baseY - 650;
    });
    setElements(template);
    setSelectedId(template[1].id);
    setStatus(`Applied ${name} template`);
  }

  function createFrame(preset: CanvasPreset) {
    const point = getCanvasPoint(
      (canvasRef.current?.getBoundingClientRect().width ?? 800) / 2 + (canvasRef.current?.getBoundingClientRect().left ?? 0),
      (canvasRef.current?.getBoundingClientRect().height ?? 600) / 2 + (canvasRef.current?.getBoundingClientRect().top ?? 0),
    );
    const width = preset.id === "custom" ? customSize.width : preset.width;
    const height = preset.id === "custom" ? customSize.height : preset.height;
    const existingFrames = elements.filter((el) => el.isFrame).length;
    const frame: BoardElement = {
      ...getShapeDefaults("frame", Math.round(point.x - width / 2), Math.round(point.y - height / 2)),
      width,
      height,
      isFrame: true,
      frameName: `${preset.label.split(" (")[0]} ${existingFrames + 1}`,
      name: `Frame ${existingFrames + 1}`,
      fill: "#ffffff",
      radius: 8,
      shadow: 24,
    };
    setElements((current) => [...current, frame]);
    setSelectedId(frame.id);
    setShowCanvasMenu(false);
    setStatus(`Created ${frame.frameName} (${width}×${height})`);
  }

  // Figma-style: export whole board (all visible) OR a single selected frame region.
  function exportBoard(format: ExportFormat, frameId?: string) {
    const targetFrame = frameId ? elements.find((el) => el.id === frameId) : undefined;

    // Determine crop region: a frame, or the tight bounding box of all visible elements.
    let cropX = 0;
    let cropY = 0;
    let cropW = boardWidth;
    let cropH = boardHeight;

    if (targetFrame) {
      cropX = targetFrame.x;
      cropY = targetFrame.y;
      cropW = targetFrame.width;
      cropH = targetFrame.height;
    } else if (visibleElements.length > 0) {
      const pad = 40;
      const minX = Math.min(...visibleElements.map((e) => e.x));
      const minY = Math.min(...visibleElements.map((e) => e.y));
      const maxX = Math.max(...visibleElements.map((e) => e.x + e.width));
      const maxY = Math.max(...visibleElements.map((e) => e.y + e.height));
      cropX = minX - pad;
      cropY = minY - pad;
      cropW = maxX - minX + pad * 2;
      cropH = maxY - minY + pad * 2;
    }

    // Which elements to render: everything inside the frame region, or all visible.
    const renderList = targetFrame
      ? visibleElements.filter((el) => {
          const cx = el.x + el.width / 2;
          const cy = el.y + el.height / 2;
          return cx >= cropX && cx <= cropX + cropW && cy >= cropY && cy <= cropY + cropH;
        })
      : visibleElements;

    const svg = buildSvg(renderList, "", false, { x: cropX, y: cropY, width: cropW, height: cropH });
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const filename = targetFrame ? `${(targetFrame.frameName ?? "frame").replace(/\s+/g, "-").toLowerCase()}` : "bentobrand-board";

    if (format === "svg") {
      downloadUrl(url, `${filename}.svg`);
      setStatus(`Exported ${targetFrame ? targetFrame.frameName : "board"} as SVG`);
      return;
    }

    const scale = 2; // 2x high resolution like Figma
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(cropW * scale);
      canvas.height = Math.round(cropH * scale);
      const context = canvas.getContext("2d");
      if (!context) return;
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      if (format === "pdf") {
        const pngUrl = canvas.toDataURL("image/png");
        const printWindow = window.open("", "_blank");
        printWindow?.document.write(`<html><head><title>BentoBrand PDF Export</title></head><body style="margin:0"><img src="${pngUrl}" style="width:100%"/><script>window.onload=()=>window.print()</script></body></html>`);
        setStatus("Opened print-to-PDF export");
      } else {
        downloadUrl(canvas.toDataURL(format === "png" ? "image/png" : "image/jpeg", 0.95), `${filename}.${format}`);
        setStatus(`Exported ${targetFrame ? targetFrame.frameName : "board"} @2x ${format.toUpperCase()}`);
      }
      URL.revokeObjectURL(url);
    };
    image.src = url;
  }

  const shellClass = theme === "dark" ? "bg-[#0a0a0b] text-white" : "bg-[#ece7df] text-[#171412]";

  return (
    <div className={`flex h-screen w-screen flex-col overflow-hidden ${shellClass}`}>
      <TopToolbar
        onBack={onBack}
        zoom={zoom}
        setZoom={setZoom}
        theme={theme}
        setTheme={setTheme}
        undo={undo}
        redo={redo}
        canUndo={historyIndex > 0}
        canRedo={historyIndex < history.length - 1}
        exportBoard={exportBoard}
        snapEnabled={snapEnabled}
        setSnapEnabled={setSnapEnabled}
        frames={frames}
        showCanvasMenu={showCanvasMenu}
        setShowCanvasMenu={setShowCanvasMenu}
        createFrame={createFrame}
        customSize={customSize}
        setCustomSize={setCustomSize}
      />
      <div className="grid min-h-0 flex-1 grid-cols-[280px_minmax(0,1fr)_320px]">
        <LeftPanel
          onAddShape={addElement}
          onAddText={addText}
          onUpload={() => fileRef.current?.click()}
          applyTemplate={applyTemplate}
          theme={theme}
        />
        <section
          ref={canvasRef}
          className={`relative overflow-hidden overscroll-contain ${theme === "dark" ? "bg-[#0c0c0d]" : "bg-[#dcd4c8]"} ${isPanning ? "cursor-grabbing" : "cursor-default"}`}
          style={{ touchAction: "none" }}
          onClick={handleCanvasClick}
          onDoubleClick={handleCanvasDoubleClick}
          onContextMenu={handleCanvasContextMenu}
          onDrop={handleCanvasDrop}
          onDragOver={(event) => event.preventDefault()}
          onPointerDown={(event) => {
            // Right-click drag on empty canvas → marquee selection
            if (event.button === 2) {
              startMarquee(event as React.PointerEvent<HTMLDivElement>);
              return;
            }
            startPan(event as React.PointerEvent<HTMLDivElement>);
          }}
        >
          <div className="pointer-events-auto absolute left-4 top-4 z-20 flex items-center gap-3 rounded-full border border-white/8 bg-[#111113]/85 px-4 py-2 text-[11px] text-white/60 shadow-[0_10px_30px_rgba(0,0,0,0.4)] backdrop-blur-xl">
            <span className="flex items-center gap-1.5 font-medium text-white/75">
              <span className={`h-1.5 w-1.5 rounded-full ${snapEnabled ? "bg-[#8b7cff]" : "bg-white/25"}`} />
              Snap {snapEnabled ? "on" : "off"}
            </span>
            <span className="opacity-15">/</span>
            <span className="opacity-50">R · O · L · T · F quick shapes</span>
            <span className="opacity-15">/</span>
            <span className="opacity-50">Right-drag to select · Shift-click to add</span>
            <span className="opacity-15">/</span>
            <button onClick={() => setShowShortcuts(true)} className="rounded-md bg-white/6 px-2 py-0.5 font-medium text-white/70 transition hover:bg-white/12 hover:text-white">
              ? Shortcuts
            </button>
          </div>
          {/* Empty-state hint — canvas opens fully blank, no starter template */}
          {elements.length === 0 && (
            <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
              <div className="pointer-events-auto max-w-xs rounded-2xl border border-white/8 bg-[#111113]/80 px-6 py-7 text-center shadow-[0_20px_60px_rgba(0,0,0,0.4)] backdrop-blur-xl">
                <p className="text-[13px] font-semibold text-white/80">Your canvas is empty</p>
                <p className="mt-1.5 text-[12px] leading-5 text-white/40">
                  Press <kbd className="rounded border border-white/15 bg-white/8 px-1.5 py-0.5 text-[11px]">F</kbd> for a frame, drag a shape from the
                  left, or pick a template to get started.
                </p>
              </div>
            </div>
          )}
          {/* Infinite grid fills the whole viewport, not just a bounded grey box */}
          <div
            className="canvas-bg pointer-events-none absolute inset-0 canvas-grid"
            style={{ backgroundPosition: `${offset.x}px ${offset.y}px`, backgroundSize: `${24 * zoom}px ${24 * zoom}px, ${24 * zoom}px ${24 * zoom}px, ${120 * zoom}px ${120 * zoom}px, ${120 * zoom}px ${120 * zoom}px` }}
          />
          <div
            className="absolute left-0 top-0 origin-top-left transition-transform duration-75 ease-out"
            style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})`, width: boardWidth, height: boardHeight }}
          >
            {/* Frame name labels (Figma-style) rendered above each frame */}
            {frames.map((frame) => (
              <div
                key={`label-${frame.id}`}
                className="absolute flex items-center gap-1.5 whitespace-nowrap text-[12px] font-medium text-white/35"
                style={{ left: frame.x, top: frame.y - 22 / zoom, transform: `scale(${1 / zoom})`, transformOrigin: "left bottom", zIndex: 0 }}
                onClick={(event) => {
                  event.stopPropagation();
                  setSelectedId(frame.id);
                }}
              >
                {frame.locked ? <span title="Locked">🔒</span> : null}
                <span className="text-white/60">{frame.frameName ?? frame.name}</span>
                <span className="opacity-50">
                  {Math.round(frame.width)}×{Math.round(frame.height)}
                </span>
                <button
                  onClick={(event) => {
                    event.stopPropagation();
                    exportBoard("png", frame.id);
                  }}
                  className="ml-1 rounded border border-white/10 bg-white/8 px-1.5 py-0.5 text-[10px] font-semibold text-white/80 transition hover:bg-white/15 hover:text-white"
                >
                  Export
                </button>
              </div>
            ))}

            {/* Rubber-band selection rectangle */}
            {marquee && (
              <div
                className="pointer-events-none absolute z-[5] border border-[#8b7cff] bg-[#8b7cff]/15"
                style={{
                  left: Math.min(marquee.x1, marquee.x2),
                  top: Math.min(marquee.y1, marquee.y2),
                  width: Math.abs(marquee.x2 - marquee.x1),
                  height: Math.abs(marquee.y2 - marquee.y1),
                }}
              />
            )}

            {visibleElements.map((element) => (
              <CanvasElement
                key={element.id}
                element={element}
                selected={element.id === selectedId || selectionBatch.includes(element.id)}
                editingText={editingTextId === element.id}
                zoom={zoom}
                snapEnabled={snapEnabled}
                elements={elements}
                onSelect={(id, addToBatch) => {
                  if (addToBatch) {
                    setSelectedId(id);
                    setSelectionBatch((current) => (current.includes(id) ? current.filter((x) => x !== id) : [...current, id]));
                  } else {
                    setSelectedId(id);
                    setSelectionBatch([id]);
                  }
                  if (editingTextId !== id) setEditingTextId(null);
                  // Left-click selects and also copies to the internal clipboard,
                  // so a following left-click on empty canvas pastes it (mouse-only copy/paste).
                  const el = elements.find((e) => e.id === id);
                  if (el) setCopied({ ...el, image: el.image ? { ...el.image } : undefined });
                }}
                onStartTextEdit={(id) => setEditingTextId(id)}
                onEndTextEdit={() => setEditingTextId(null)}
                updateElement={updateElement}
                updateImage={updateImage}
                applyImage={applyImageToElement}
                setActiveGuides={setActiveGuides}
                onTriggerUpload={() => fileRef.current?.click()}
                duplicateElement={duplicateElement}
                reorderLayer={reorderLayer}
                onContextMenu={openElementMenu}
              />
            ))}

            <AlignmentGuidesOverlay guides={activeGuides} />
          </div>
          <MiniMap elements={visibleElements} selectedId={selectedId} />
          {contextMenu && (
            <ContextMenu
              x={contextMenu.x}
              y={contextMenu.y}
              element={contextMenu.id ? elements.find((e) => e.id === contextMenu.id) : undefined}
              hasClipboard={!!copied}
              copiedName={copied?.name}
              onClose={() => setContextMenu(null)}
              onSelect={(id) => {
                setSelectedId(id);
                setContextMenu(null);
              }}
              onCopy={(id) => {
                copyElement(id);
                setContextMenu(null);
              }}
              onPaste={(x, y) => {
                pasteElementAt(x, y);
                setContextMenu(null);
              }}
              onDuplicate={(id) => {
                const el = elements.find((e) => e.id === id);
                if (el) duplicateElement(el);
                setContextMenu(null);
              }}
              onDelete={(id) => {
                setElements((current) => current.filter((e) => e.id !== id));
                if (selectedId === id) setSelectedId("");
                setContextMenu(null);
              }}
              onToggleLock={(id) => {
                updateElement(id, { locked: !elements.find((e) => e.id === id)?.locked });
                setContextMenu(null);
              }}
              onToggleHide={(id) => {
                updateElement(id, { hidden: !elements.find((e) => e.id === id)?.hidden });
                setContextMenu(null);
              }}
              onBringForward={(id) => {
                reorderLayer(id, "up");
                setContextMenu(null);
              }}
              onSendBackward={(id) => {
                reorderLayer(id, "down");
                setContextMenu(null);
              }}
              onBringToFront={(id) => {
                reorderLayer(id, "top");
                setContextMenu(null);
              }}
              onSendToBack={(id) => {
                reorderLayer(id, "bottom");
                setContextMenu(null);
              }}
              onAddText={() => addText({ x: Math.round(getCanvasPoint(contextMenu!.x, contextMenu!.y).x - 160), y: Math.round(getCanvasPoint(contextMenu!.x, contextMenu!.y).y - 45) })}
              onAddFrame={() =>
                createFrame({ id: "brand-board", label: "Brand Board", width: 1200, height: 800 })
              }
            />
          )}
        </section>
        <RightPanel
          selected={selected}
          elements={elements}
          updateElement={updateElement}
          updateImage={updateImage}
          duplicateElement={duplicateElement}
          reorderLayer={reorderLayer}
          selectElement={setSelectedId}
          alignSelected={alignSelected}
          snapEnabled={snapEnabled}
          setSnapEnabled={setSnapEnabled}
          theme={theme}
          onReplaceImage={() => fileRef.current?.click()}
        />
      </div>
      <BottomStatusBar status={status} zoom={zoom} elements={elements} snapEnabled={snapEnabled} setSnapEnabled={setSnapEnabled} onShowShortcuts={() => setShowShortcuts(true)} />
      <input ref={fileRef} className="hidden" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={(event) => handleFileInput(event.target.files)} />
      {showShortcuts && <ShortcutsGuide onClose={() => setShowShortcuts(false)} />}
    </div>
  );
}

function TopToolbar({
  onBack,
  zoom,
  setZoom,
  theme,
  setTheme,
  undo,
  redo,
  canUndo,
  canRedo,
  exportBoard,
  snapEnabled,
  setSnapEnabled,
  frames,
  showCanvasMenu,
  setShowCanvasMenu,
  createFrame,
  customSize,
  setCustomSize,
}: {
  onBack: () => void;
  zoom: number;
  setZoom: (value: number | ((value: number) => number)) => void;
  theme: "dark" | "light";
  setTheme: (theme: "dark" | "light") => void;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  exportBoard: (format: ExportFormat, frameId?: string) => void;
  snapEnabled: boolean;
  setSnapEnabled: (snap: boolean) => void;
  frames: BoardElement[];
  showCanvasMenu: boolean;
  setShowCanvasMenu: (show: boolean) => void;
  createFrame: (preset: CanvasPreset) => void;
  customSize: { width: number; height: number };
  setCustomSize: (size: { width: number; height: number }) => void;
}) {
  const [showExportMenu, setShowExportMenu] = useState(false);
  return (
    <header className="relative z-40 flex h-14 shrink-0 items-center justify-between border-b border-white/8 bg-[#0d0d0e] px-4 text-white">
      <div className="flex items-center gap-3">
        <button onClick={onBack} className="grid h-9 w-9 place-items-center rounded-lg bg-white/5 text-white/70 transition hover:bg-white/10 hover:text-white" aria-label="Back to landing page">
          <LogoMark />
        </button>
        <div className="hidden sm:block">
          <p className="text-[13px] font-medium leading-tight text-white/90">BentoBrand</p>
          <p className="text-[11px] text-white/35">
            {frames.length} frame{frames.length === 1 ? "" : "s"}
          </p>
        </div>
        <span className="mx-1 h-5 w-px bg-white/8" />
        {/* Canvas size / frame creation menu */}
        <div className="relative">
          <button
            onClick={() => setShowCanvasMenu(!showCanvasMenu)}
            className="flex items-center gap-1.5 rounded-lg border border-white/8 bg-white/5 px-3 py-1.5 text-[12px] font-medium text-white/75 transition hover:bg-white/10 hover:text-white"
          >
            + Frame
            <span className="text-white/30">▾</span>
          </button>
          {showCanvasMenu && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setShowCanvasMenu(false)} />
              <div className="absolute left-0 top-10 z-50 w-72 rounded-xl border border-white/8 bg-[#161617] p-3 shadow-[0_30px_80px_rgba(0,0,0,0.55)]">
                <p className="px-1 pb-2 text-[10px] font-semibold uppercase tracking-wider text-white/30">Add a frame</p>
                <div className="max-h-72 space-y-0.5 overflow-y-auto">
                  {canvasPresets.map((preset) => (
                    <button
                      key={preset.id}
                      onClick={() => createFrame(preset)}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[13px] text-white/80 transition hover:bg-white/8"
                    >
                      <span>{preset.label.split(" (")[0]}</span>
                      <span className="text-[11px] text-white/30">
                        {preset.id === "custom" ? "custom" : `${preset.width}×${preset.height}`}
                      </span>
                    </button>
                  ))}
                </div>
                <div className="mt-2 rounded-lg bg-white/[0.04] p-2.5">
                  <p className="mb-1.5 text-[10px] uppercase tracking-wider text-white/30">Custom dimensions</p>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      value={customSize.width}
                      onChange={(e) => setCustomSize({ ...customSize, width: Number(e.target.value) })}
                      className="w-full rounded-md border border-white/8 bg-white/5 px-2 py-1 text-[13px] outline-none focus:border-white/25"
                    />
                    <span className="text-white/25">×</span>
                    <input
                      type="number"
                      value={customSize.height}
                      onChange={(e) => setCustomSize({ ...customSize, height: Number(e.target.value) })}
                      className="w-full rounded-md border border-white/8 bg-white/5 px-2 py-1 text-[13px] outline-none focus:border-white/25"
                    />
                  </div>
                  <button
                    onClick={() => createFrame({ id: "custom", label: "Custom", width: customSize.width, height: customSize.height })}
                    className="mt-2 w-full rounded-md bg-white px-3 py-1.5 text-[12px] font-semibold text-[#0d0d0e] transition hover:bg-white/90"
                  >
                    Create custom frame
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
      <div className="hidden items-center gap-1 lg:flex">
        <ToolbarButton onClick={undo} disabled={!canUndo} label="Undo" />
        <ToolbarButton onClick={redo} disabled={!canRedo} label="Redo" />
        <span className="mx-2 h-5 w-px bg-white/8" />
        <ToolbarButton onClick={() => setSnapEnabled(!snapEnabled)} label="Guides" highlight={snapEnabled} />
        <span className="mx-2 h-5 w-px bg-white/8" />
        <ToolbarButton onClick={() => setZoom((current) => clamp(current - 0.1, 0.1, 8))} label="−" />
        <span className="min-w-14 rounded-lg px-2 py-1.5 text-center text-[12px] font-medium text-white/50">{Math.round(zoom * 100)}%</span>
        <ToolbarButton onClick={() => setZoom((current) => clamp(current + 0.1, 0.1, 8))} label="+" />
        <span className="mx-2 h-5 w-px bg-white/8" />
        <ToolbarButton onClick={() => setTheme(theme === "dark" ? "light" : "dark")} label={theme === "dark" ? "Light" : "Dark"} />
      </div>
      <div className="flex items-center gap-2">
        {/* Figma-style export menu: whole board or specific frame, multiple formats */}
        <div className="relative">
          <button
            onClick={() => setShowExportMenu(!showExportMenu)}
            className="flex h-9 items-center gap-1.5 rounded-lg border border-white/8 bg-white/5 px-3.5 text-[13px] font-medium text-white/80 transition hover:bg-white/10 hover:text-white"
          >
            Export
            <span className="text-white/30">▾</span>
          </button>
          {showExportMenu && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setShowExportMenu(false)} />
              <div className="absolute right-0 top-10 z-50 w-72 rounded-xl border border-white/8 bg-[#161617] p-3 shadow-[0_30px_80px_rgba(0,0,0,0.55)]">
                <p className="px-1 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-white/30">Export whole board</p>
                <div className="grid grid-cols-4 gap-1 pb-2">
                  {(["png", "jpeg", "svg", "pdf"] as ExportFormat[]).map((format) => (
                    <button
                      key={format}
                      onClick={() => {
                        exportBoard(format);
                        setShowExportMenu(false);
                      }}
                      className="rounded-md border border-white/8 bg-white/5 px-2 py-2 text-[11px] font-medium uppercase text-white/70 transition hover:bg-white/12 hover:text-white"
                    >
                      {format}
                    </button>
                  ))}
                </div>
                {frames.length > 0 && (
                  <>
                    <p className="px-1 pb-1.5 pt-2 text-[10px] font-semibold uppercase tracking-wider text-white/30">Export a single frame @2x</p>
                    <div className="max-h-52 space-y-1 overflow-y-auto">
                      {frames.map((frame) => (
                        <div key={frame.id} className="rounded-lg bg-white/[0.04] p-2">
                          <div className="mb-1 flex items-center justify-between text-[12px]">
                            <span className="truncate text-white/75">{frame.frameName ?? frame.name}</span>
                            <span className="text-[11px] text-white/30">
                              {Math.round(frame.width)}×{Math.round(frame.height)}
                            </span>
                          </div>
                          <div className="grid grid-cols-4 gap-1">
                            {(["png", "jpeg", "svg", "pdf"] as ExportFormat[]).map((format) => (
                              <button
                                key={format}
                                onClick={() => {
                                  exportBoard(format, frame.id);
                                  setShowExportMenu(false);
                                }}
                                className="rounded-md border border-white/8 bg-white/5 px-1 py-1 text-[10px] font-medium uppercase text-white/60 transition hover:bg-white/12 hover:text-white"
                              >
                                {format}
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </>
          )}
        </div>
        <button className="rounded-lg bg-white px-3.5 py-2 text-[13px] font-semibold text-[#0d0d0e] transition hover:bg-white/90">Share</button>
      </div>
    </header>
  );
}

function ToolbarButton({ label, onClick, disabled, highlight }: { label: string; onClick: () => void; disabled?: boolean; highlight?: boolean }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`rounded-lg px-2.5 py-1.5 text-[12px] font-medium transition disabled:cursor-not-allowed disabled:opacity-30 ${
        highlight ? "bg-white/12 text-white" : "text-white/55 hover:bg-white/8 hover:text-white/90"
      }`}
    >
      {label}
    </button>
  );
}

function LeftPanel({
  onAddShape,
  onAddText,
  onUpload,
  applyTemplate,
  theme,
}: {
  onAddShape: (shape: ShapeKind) => void;
  onAddText: () => void;
  onUpload: () => void;
  applyTemplate: (name: string) => void;
  theme: "dark" | "light";
}) {
  const panelClass = theme === "dark" ? "border-white/8 bg-[#0d0d0e] text-white" : "border-black/10 bg-[#f7f1e8] text-[#171412]";
  return (
    <aside className={`min-h-0 overflow-y-auto border-r ${panelClass}`}>
      <div className="custom-scroll space-y-8 p-4">
        <PanelSection title="Shapes" caption="Drag anywhere or click to add">
          <div className="grid grid-cols-3 gap-1.5">
            {shapePalette.map(({ shape, label }) => (
              <button
                key={shape}
                draggable
                onDragStart={(event) => event.dataTransfer.setData("application/bentobrand-shape", shape)}
                onClick={() => onAddShape(shape)}
                className="group flex h-[4.5rem] flex-col items-center justify-center gap-2 rounded-xl border border-white/6 bg-white/[0.03] text-[10px] text-white/50 transition hover:border-white/12 hover:bg-white/8 hover:text-white/85"
                title={label}
              >
                <ShapeIcon shape={shape} />
                <span className="max-w-full truncate px-1">{label}</span>
              </button>
            ))}
          </div>
        </PanelSection>

        <PanelSection title="Components" caption="Interactive brand-building blocks">
          <div className="grid grid-cols-2 gap-1.5">
            <SidebarAction label="Image Frame" onClick={() => onAddShape("frame")} />
            <SidebarAction label="Text Box" onClick={onAddText} />
            <SidebarAction label="Logo Mark" onClick={() => onAddShape("circle")} />
            <SidebarAction label="Color Block" onClick={() => onAddShape("rounded")} />
            <SidebarAction label="Gradient" onClick={() => onAddShape("blob")} />
            <SidebarAction label="Divider Line" onClick={() => onAddShape("line")} />
          </div>
        </PanelSection>

        <PanelSection title="Assets" caption="PNG, JPG, WEBP, SVG or paste from clipboard">
          <button onClick={onUpload} className="w-full rounded-xl border border-dashed border-white/12 bg-white/[0.02] px-4 py-5 text-left transition hover:border-white/25 hover:bg-white/6">
            <span className="block text-[13px] font-medium text-white/85">Upload image</span>
            <span className="mt-1 block text-[11px] text-white/40">Drop images directly into any shape mask on canvas.</span>
          </button>
        </PanelSection>

        <PanelSection title="Templates" caption="One-click starting points">
          <div className="space-y-1">
            {templateButtons.map((template) => (
              <button
                key={template}
                onClick={() => applyTemplate(template)}
                className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-[13px] text-white/70 transition hover:bg-white/6 hover:text-white"
              >
                <span>{template}</span>
                <span className="text-[11px] text-white/25">Apply</span>
              </button>
            ))}
          </div>
        </PanelSection>
      </div>
    </aside>
  );
}

function PanelSection({ title, caption, children }: { title: string; caption: string; children: React.ReactNode }) {
  return (
    <section>
      <div className="mb-3">
        <h2 className="text-[11px] font-semibold uppercase tracking-wider opacity-45">{title}</h2>
        <p className="mt-1 text-[11px] opacity-30">{caption}</p>
      </div>
      {children}
    </section>
  );
}

function SidebarAction({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="rounded-lg border border-white/6 bg-white/[0.03] px-3 py-3 text-left text-[12px] text-white/65 transition hover:border-white/12 hover:bg-white/8 hover:text-white">
      {label}
    </button>
  );
}

function CanvasElement({
  element,
  selected,
  editingText,
  zoom,
  snapEnabled,
  elements,
  onSelect,
  onStartTextEdit,
  onEndTextEdit,
  updateElement,
  updateImage,
  applyImage,
  setActiveGuides,
  onTriggerUpload,
  duplicateElement,
  reorderLayer,
  onContextMenu,
}: {
  element: BoardElement;
  selected: boolean;
  editingText: boolean;
  zoom: number;
  snapEnabled: boolean;
  elements: BoardElement[];
  onSelect: (id: string, addToBatch: boolean) => void;
  onStartTextEdit: (id: string) => void;
  onEndTextEdit: () => void;
  updateElement: (id: string, patch: Partial<BoardElement>) => void;
  updateImage: (id: string, patch: Partial<ImageState>) => void;
  applyImage: (id: string, image: ImageState) => void;
  setActiveGuides: (guides: AlignmentGuide[]) => void;
  onTriggerUpload: () => void;
  duplicateElement: (element: BoardElement) => void;
  reorderLayer: (id: string, direction: "up" | "down" | "top" | "bottom") => void;
  onContextMenu: (event: React.MouseEvent, id: string) => void;
}) {
  function startDrag(event: React.PointerEvent<HTMLDivElement>) {
    if (element.locked || editingText) return;
    event.stopPropagation();
    onSelect(element.id, event.shiftKey);
    const start = { x: event.clientX, y: event.clientY, elX: element.x, elY: element.y };

    const move = (moveEvent: PointerEvent) => {
      const rawX = start.elX + (moveEvent.clientX - start.x) / zoom;
      const rawY = start.elY + (moveEvent.clientY - start.y) / zoom;

      const { snappedX, snappedY, guides } = calculateSnapAndGuides(
        element.id,
        rawX,
        rawY,
        element.width,
        element.height,
        elements,
        snapEnabled
      );

      setActiveGuides(guides);
      updateElement(element.id, { x: snappedX, y: snappedY });
    };

    const end = () => {
      setActiveGuides([]);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
    };

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
  }

  function startResize(event: React.PointerEvent<HTMLButtonElement>, corner: "br" | "bl" | "tr" | "tl") {
    event.stopPropagation();
    const start = { x: event.clientX, y: event.clientY, width: element.width, height: element.height, elX: element.x, elY: element.y };

    const move = (moveEvent: PointerEvent) => {
      const dx = (moveEvent.clientX - start.x) / zoom;
      const dy = (moveEvent.clientY - start.y) / zoom;

      let newWidth = start.width;
      let newHeight = start.height;
      let newX = start.elX;
      let newY = start.elY;

      if (corner === "br") {
        newWidth = Math.max(24, start.width + dx);
        newHeight = Math.max(12, start.height + dy);
      } else if (corner === "tr") {
        newWidth = Math.max(24, start.width + dx);
        newHeight = Math.max(12, start.height - dy);
        newY = start.elY + (start.height - newHeight);
      } else if (corner === "bl") {
        newWidth = Math.max(24, start.width - dx);
        newX = start.elX + (start.width - newWidth);
        newHeight = Math.max(12, start.height + dy);
      } else if (corner === "tl") {
        newWidth = Math.max(24, start.width - dx);
        newX = start.elX + (start.width - newWidth);
        newHeight = Math.max(12, start.height - dy);
        newY = start.elY + (start.height - newHeight);
      }

      const { snappedX, snappedY, guides } = calculateSnapAndGuides(
        element.id,
        newX,
        newY,
        newWidth,
        newHeight,
        elements,
        snapEnabled
      );

      setActiveGuides(guides);
      updateElement(element.id, { width: newWidth, height: newHeight, x: snappedX, y: snappedY });
    };

    const end = () => {
      setActiveGuides([]);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
    };

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
  }

  function startRotate(event: React.PointerEvent<HTMLButtonElement>) {
    event.stopPropagation();
    const centerX = element.x + element.width / 2;
    const centerY = element.y + element.height / 2;

    const move = (moveEvent: PointerEvent) => {
      const rad = Math.atan2(moveEvent.clientY - centerY, moveEvent.clientX - centerX);
      let deg = Math.round((rad * 180) / Math.PI) + 90;
      if (snapEnabled && Math.abs(deg % 45) < 5) deg = Math.round(deg / 45) * 45;
      updateElement(element.id, { rotation: deg });
    };

    const end = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
    };

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
  }

  function startImagePan(event: React.PointerEvent<HTMLImageElement>) {
    if (!element.image) return;
    event.stopPropagation();
    const start = { x: event.clientX, y: event.clientY, imgX: element.image.x, imgY: element.image.y };
    const move = (moveEvent: PointerEvent) => {
      updateImage(element.id, { x: start.imgX + (moveEvent.clientX - start.x) / zoom, y: start.imgY + (moveEvent.clientY - start.y) / zoom });
    };
    const end = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
  }

  async function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    const file = Array.from(event.dataTransfer.files ?? []).find((item) => item.type.startsWith("image/"));
    if (!file) return;
    applyImage(element.id, await readImageFile(file));
  }

  function handleDoubleClick(event: React.MouseEvent) {
    event.stopPropagation();
    if (element.locked) return;
    if (element.kind === "text") {
      onStartTextEdit(element.id);
    } else {
      onTriggerUpload();
    }
  }

  const style: React.CSSProperties = {
    left: element.x,
    top: element.y,
    width: element.width,
    height: element.height,
    transform: `rotate(${element.rotation}deg)`,
    opacity: element.opacity / 100,
    // Stacking order always follows the layer list (DOM order) — selection no longer
    // jumps an element above its neighbors.
  };

  const maskStyle: React.CSSProperties = {
    borderRadius: borderRadiusFor(element),
    clipPath: cssClipPath(element.shape),
    background: element.fill,
    border: element.strokeWidth ? `${element.strokeWidth}px solid ${element.stroke}` : undefined,
    boxShadow: element.shadow ? `0 ${Math.round(element.shadow * 1.4)}px ${Math.round(element.shadow * 3)}px rgba(23, 20, 18, ${element.shadow / 140})` : undefined,
  };

  if (element.kind === "text") {
    return (
      <div
        className="absolute select-none"
        style={style}
        onPointerDown={startDrag}
        onDoubleClick={handleDoubleClick}
        onContextMenu={(event) => onContextMenu(event, element.id)}
        onClick={(event) => {
          event.stopPropagation();
          onSelect(element.id, event.shiftKey);
        }}
      >
        {editingText ? (
          <textarea
            autoFocus
            className="h-full w-full resize-none rounded-xl border border-[#7c5cff] bg-white/95 p-2 text-[#171412] shadow-xl outline-none"
            style={{
              fontSize: element.fontSize,
              fontWeight: element.fontWeight,
              letterSpacing: element.letterSpacing,
            }}
            value={element.text ?? ""}
            onChange={(event) => updateElement(element.id, { text: event.target.value })}
            onBlur={onEndTextEdit}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                onEndTextEdit();
              }
            }}
          />
        ) : (
          <div
            className="flex h-full w-full items-center whitespace-pre-line leading-tight text-[#171412]"
            style={{ fontSize: element.fontSize, fontWeight: element.fontWeight, letterSpacing: element.letterSpacing, color: element.stroke }}
          >
            {element.text}
          </div>
        )}
        {selected && (
          <>
            {element.locked ? (
              <>
                <div className="pointer-events-none absolute inset-0 rounded-[inherit] border-2 border-dashed border-[#ffb020]" />
                <div className="pointer-events-none absolute left-1.5 top-1.5 rounded bg-[#ffb020]/90 px-1.5 py-0.5 text-[10px] font-bold text-black shadow-sm backdrop-blur-sm">
                  🔒 {element.name}
                </div>
              </>
            ) : (
              <SelectionHandles onResize={startResize} onRotate={startRotate} width={element.width} height={element.height} />
            )}
            <QuickToolbar
              element={element}
              duplicateElement={duplicateElement}
              reorderLayer={reorderLayer}
              onTriggerUpload={onTriggerUpload}
              onEditText={() => onStartTextEdit(element.id)}
              onToggleLock={() => updateElement(element.id, { locked: !element.locked })}
            />
          </>
        )}
      </div>
    );
  }

  return (
    <div
      className="absolute select-none"
      style={style}
      onPointerDown={startDrag}
      onDoubleClick={handleDoubleClick}
      onContextMenu={(event) => onContextMenu(event, element.id)}
      onDrop={handleDrop}
      onDragOver={(event) => event.preventDefault()}
      onClick={(event) => {
        event.stopPropagation();
        onSelect(element.id, event.shiftKey);
      }}
    >
      <div className="relative h-full w-full overflow-hidden" style={maskStyle}>
        {element.image ? (
          <img
            src={element.image.src}
            alt="Masked asset"
            className="absolute left-1/2 top-1/2 h-full w-full cursor-move"
            style={{
              objectFit: element.image.fit ?? "contain",
              filter: `brightness(${element.image.brightness}%) contrast(${element.image.contrast}%) saturate(${element.image.saturation}%) blur(${element.image.blur}px)`,
              transform: `translate(calc(-50% + ${element.image.x}px), calc(-50% + ${element.image.y}px)) rotate(${element.image.rotate}deg) scale(${
                element.image.scale * (element.image.flipH ? -1 : 1)
              }, ${element.image.scale * (element.image.flipV ? -1 : 1)})`,
            }}
            onPointerDown={startImagePan}
            draggable={false}
          />
        ) : (
          <div className="grid h-full w-full place-items-center text-center text-xs font-medium text-black/35">
            {element.shape === "frame" ? "Drop image or build inside" : "Drop image or double click"}
          </div>
        )}
      </div>
      {selected && (
        <>
          {element.locked ? (
            <>
              <div className="pointer-events-none absolute inset-0 rounded-[inherit] border-2 border-dashed border-[#ffb020]" />
              <div className="pointer-events-none absolute left-1.5 top-1.5 rounded bg-[#ffb020]/90 px-1.5 py-0.5 text-[10px] font-bold text-black shadow-sm backdrop-blur-sm">
                🔒 {element.name}
              </div>
            </>
          ) : (
            <SelectionHandles onResize={startResize} onRotate={startRotate} width={element.width} height={element.height} />
          )}
          <QuickToolbar
            element={element}
            duplicateElement={duplicateElement}
            reorderLayer={reorderLayer}
            onTriggerUpload={onTriggerUpload}
            onToggleLock={() => updateElement(element.id, { locked: !element.locked })}
          />
        </>
      )}
    </div>
  );
}

function SelectionHandles({
  onResize,
  onRotate,
  width,
  height,
}: {
  onResize: (event: React.PointerEvent<HTMLButtonElement>, corner: "br" | "bl" | "tr" | "tl") => void;
  onRotate: (event: React.PointerEvent<HTMLButtonElement>) => void;
  width: number;
  height: number;
}) {
  return (
    <>
      <div className="pointer-events-none absolute -inset-1 rounded-[inherit] border border-[#7c5cff] shadow-[0_0_0_3px_rgba(124,92,255,0.15)]" />

      {/* Rotation handle */}
      <button
        onPointerDown={onRotate}
        className="absolute -top-6 left-1/2 grid h-4 w-4 -translate-x-1/2 place-items-center rounded-full border-2 border-[#7c5cff] bg-white shadow-md transition hover:scale-125"
        title="Rotate"
      >
        <span className="h-1 w-1 rounded-full bg-[#7c5cff]" />
      </button>

      {/* Dimension indicator badge */}
      <div className="pointer-events-none absolute -bottom-7 left-1/2 -translate-x-1/2 rounded-md bg-[#7c5cff] px-2 py-0.5 text-[10px] font-semibold text-white shadow-md">
        {Math.round(width)} × {Math.round(height)}
      </div>

      {/* 4 corner handles */}
      <button
        onPointerDown={(event) => onResize(event, "tl")}
        className="absolute -left-1.5 -top-1.5 h-3 w-3 rounded-full border-2 border-[#7c5cff] bg-white shadow-md transition hover:scale-125"
        aria-label="Resize Top-Left"
      />
      <button
        onPointerDown={(event) => onResize(event, "tr")}
        className="absolute -right-1.5 -top-1.5 h-3 w-3 rounded-full border-2 border-[#7c5cff] bg-white shadow-md transition hover:scale-125"
        aria-label="Resize Top-Right"
      />
      <button
        onPointerDown={(event) => onResize(event, "bl")}
        className="absolute -bottom-1.5 -left-1.5 h-3 w-3 rounded-full border-2 border-[#7c5cff] bg-white shadow-md transition hover:scale-125"
        aria-label="Resize Bottom-Left"
      />
      <button
        onPointerDown={(event) => onResize(event, "br")}
        className="absolute -bottom-1.5 -right-1.5 h-3 w-3 rounded-full border-2 border-[#7c5cff] bg-white shadow-md transition hover:scale-125"
        aria-label="Resize Bottom-Right"
      />
    </>
  );
}

function QuickToolbar({
  element,
  duplicateElement,
  reorderLayer,
  onTriggerUpload,
  onEditText,
  onToggleLock,
}: {
  element: BoardElement;
  duplicateElement: (el: BoardElement) => void;
  reorderLayer: (id: string, dir: "up" | "down" | "top" | "bottom") => void;
  onTriggerUpload: () => void;
  onEditText?: () => void;
  onToggleLock?: () => void;
}) {
  return (
    <div className="absolute -top-10 left-0 z-30 flex items-center gap-0.5 rounded-lg border border-white/10 bg-[#161617] p-1 text-[11px] font-medium text-white/70 shadow-[0_15px_40px_rgba(0,0,0,0.5)]">
      <button onClick={() => duplicateElement(element)} className="rounded-md px-2 py-1 transition hover:bg-white/10 hover:text-white" title="Duplicate">
        Duplicate
      </button>
      {element.kind === "text" && onEditText && (
        <button onClick={onEditText} className="rounded-md px-2 py-1 transition hover:bg-white/10 hover:text-white" title="Type Text">
          Edit
        </button>
      )}
      {!element.locked && (
        <button onClick={onTriggerUpload} className="rounded-md px-2 py-1 transition hover:bg-white/10 hover:text-white" title="Upload Image">
          Image
        </button>
      )}
      {onToggleLock && (
        <button
          onClick={onToggleLock}
          className={`rounded-md px-2 py-1 transition hover:bg-white/10 ${element.locked ? "text-[#e6ab52]" : "hover:text-white"}`}
          title={element.locked ? "Unlock" : "Lock"}
        >
          {element.locked ? "🔒 Unlock" : "🔓 Lock"}
        </button>
      )}
      <span className="mx-0.5 h-3.5 w-px bg-white/10" />
      <button onClick={() => reorderLayer(element.id, "top")} className="rounded-md px-2 py-1 transition hover:bg-white/10 hover:text-white" title="Bring to Front">
        Front
      </button>
      <button onClick={() => reorderLayer(element.id, "bottom")} className="rounded-md px-2 py-1 transition hover:bg-white/10 hover:text-white" title="Send to Back">
        Back
      </button>
    </div>
  );
}

function AlignmentGuidesOverlay({ guides }: { guides: AlignmentGuide[] }) {
  if (guides.length === 0) return null;

  return (
    <svg className="pointer-events-none absolute inset-0 z-50 h-full w-full overflow-visible">
      {guides.map((guide) => {
        if (guide.type === "v") {
          return (
            <g key={guide.id}>
              <line x1={guide.x} y1={guide.y1} x2={guide.x} y2={guide.y2} stroke="#7c5cff" strokeWidth="1.5" strokeDasharray="5 3" />
              {guide.label && (
                <text x={guide.x + 6} y={(guide.y1 + guide.y2) / 2} fill="#7c5cff" fontSize="11" fontWeight="600" className="select-none">
                  {guide.label}
                </text>
              )}
            </g>
          );
        }
        if (guide.type === "h") {
          return (
            <g key={guide.id}>
              <line x1={guide.x1} y1={guide.y} x2={guide.x2} y2={guide.y} stroke="#7c5cff" strokeWidth="1.5" strokeDasharray="5 3" />
              {guide.label && (
                <text x={(guide.x1 + guide.x2) / 2} y={guide.y - 6} fill="#7c5cff" fontSize="11" fontWeight="600" textAnchor="middle" className="select-none">
                  {guide.label}
                </text>
              )}
            </g>
          );
        }
        if (guide.type === "gap-h") {
          const midX = (guide.x1 + guide.x2) / 2;
          return (
            <g key={guide.id}>
              <line x1={guide.x1} y1={guide.y} x2={guide.x2} y2={guide.y} stroke="#22d3ee" strokeWidth="1.5" />
              <line x1={guide.x1} y1={guide.y - 4} x2={guide.x1} y2={guide.y + 4} stroke="#22d3ee" strokeWidth="1.5" />
              <line x1={guide.x2} y1={guide.y - 4} x2={guide.x2} y2={guide.y + 4} stroke="#22d3ee" strokeWidth="1.5" />
              <rect x={midX - 20} y={guide.y - 9} width="40" height="18" rx="4" fill="#22d3ee" />
              <text x={midX} y={guide.y + 4} fill="#0a0a0b" fontSize="10" fontWeight="700" textAnchor="middle">
                {guide.gap}px
              </text>
            </g>
          );
        }
        if (guide.type === "gap-v") {
          const midY = (guide.y1 + guide.y2) / 2;
          return (
            <g key={guide.id}>
              <line x1={guide.x} y1={guide.y1} x2={guide.x} y2={guide.y2} stroke="#22d3ee" strokeWidth="1.5" />
              <line x1={guide.x - 4} y1={guide.y1} x2={guide.x + 4} y2={guide.y1} stroke="#22d3ee" strokeWidth="1.5" />
              <line x1={guide.x - 4} y1={guide.y2} x2={guide.x + 4} y2={guide.y2} stroke="#22d3ee" strokeWidth="1.5" />
              <rect x={guide.x - 20} y={midY - 9} width="40" height="18" rx="4" fill="#22d3ee" />
              <text x={guide.x} y={midY + 4} fill="#0a0a0b" fontSize="10" fontWeight="700" textAnchor="middle">
                {guide.gap}px
              </text>
            </g>
          );
        }
        return null;
      })}
    </svg>
  );
}

function RightPanel({
  selected,
  elements,
  updateElement,
  updateImage,
  duplicateElement,
  reorderLayer,
  selectElement,
  alignSelected,
  snapEnabled,
  setSnapEnabled,
  theme,
  onReplaceImage,
}: {
  selected?: BoardElement;
  elements: BoardElement[];
  updateElement: (id: string, patch: Partial<BoardElement>) => void;
  updateImage: (id: string, patch: Partial<ImageState>) => void;
  duplicateElement: (element: BoardElement) => void;
  reorderLayer: (id: string, direction: "up" | "down" | "top" | "bottom") => void;
  selectElement: (id: string) => void;
  alignSelected: (alignment: "left" | "center" | "right" | "top" | "middle" | "bottom") => void;
  snapEnabled: boolean;
  setSnapEnabled: (enabled: boolean) => void;
  theme: "dark" | "light";
  onReplaceImage: () => void;
}) {
  const panelClass = theme === "dark" ? "border-white/8 bg-[#0d0d0e] text-white" : "border-black/10 bg-[#f7f1e8] text-[#171412]";
  return (
    <aside className={`min-h-0 overflow-y-auto border-l ${panelClass}`}>
      <div className="custom-scroll space-y-7 p-4">
        <PanelSection title="Properties" caption={selected ? selected.name : "Select any element on canvas"}>
          {selected ? (
            <div className="space-y-3">
              <TextInput label="Name" value={selected.name} onChange={(value) => updateElement(selected.id, { name: value })} />
              {selected.kind === "text" ? (
                <TextArea label="Text" value={selected.text ?? ""} onChange={(value) => updateElement(selected.id, { text: value })} />
              ) : null}
              <div className="grid grid-cols-2 gap-1.5">
                <NumberInput label="X" value={Math.round(selected.x)} onChange={(value) => updateElement(selected.id, { x: value })} />
                <NumberInput label="Y" value={Math.round(selected.y)} onChange={(value) => updateElement(selected.id, { y: value })} />
                <NumberInput label="W" value={Math.round(selected.width)} onChange={(value) => updateElement(selected.id, { width: value })} />
                <NumberInput label="H" value={Math.round(selected.height)} onChange={(value) => updateElement(selected.id, { height: value })} />
              </div>
              <RangeInput label="Rotation" value={selected.rotation} min={-180} max={180} onChange={(value) => updateElement(selected.id, { rotation: value })} />
              {selected.kind === "shape" ? <RangeInput label="Radius" value={selected.radius} min={0} max={120} onChange={(value) => updateElement(selected.id, { radius: value })} /> : null}
              {selected.kind === "text" ? (
                <>
                  <RangeInput label="Font Size" value={selected.fontSize ?? 32} min={8} max={120} onChange={(value) => updateElement(selected.id, { fontSize: value })} />
                  <RangeInput label="Weight" value={selected.fontWeight ?? 700} min={100} max={900} step={100} onChange={(value) => updateElement(selected.id, { fontWeight: value })} />
                  <RangeInput label="Letter Spacing" value={selected.letterSpacing ?? 0} min={-4} max={12} onChange={(value) => updateElement(selected.id, { letterSpacing: value })} />
                </>
              ) : null}
              <ColorInput label={selected.kind === "text" ? "Text Color" : "Fill"} value={selected.kind === "text" ? selected.stroke : selected.fill} onChange={(value) => updateElement(selected.id, selected.kind === "text" ? { stroke: value } : { fill: value })} />
              {selected.kind === "shape" ? (
                <>
                  <ColorInput label="Stroke" value={selected.stroke} onChange={(value) => updateElement(selected.id, { stroke: value })} />
                  <RangeInput label="Stroke Width" value={selected.strokeWidth} min={0} max={16} onChange={(value) => updateElement(selected.id, { strokeWidth: value })} />
                  <RangeInput label="Shadow" value={selected.shadow} min={0} max={40} onChange={(value) => updateElement(selected.id, { shadow: value })} />
                </>
              ) : null}
              <RangeInput label="Opacity" value={selected.opacity} min={0} max={100} onChange={(value) => updateElement(selected.id, { opacity: value })} />
              <div className="grid grid-cols-3 gap-1.5 pt-1">
                {(["left", "center", "right", "top", "middle", "bottom"] as const).map((alignment) => (
                  <button key={alignment} onClick={() => alignSelected(alignment)} className="rounded-lg border border-white/6 bg-white/[0.03] px-2 py-2 text-[11px] capitalize text-white/60 transition hover:border-white/12 hover:bg-white/8 hover:text-white">
                    {alignment}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button onClick={() => duplicateElement(selected)} className="rounded-lg border border-white/6 bg-white/[0.03] px-3 py-2 text-[12px] text-white/65 transition hover:border-white/12 hover:bg-white/8 hover:text-white">
                  Duplicate
                </button>
                <button onClick={() => updateElement(selected.id, { locked: !selected.locked })} className="rounded-lg border border-white/6 bg-white/[0.03] px-3 py-2 text-[12px] text-white/65 transition hover:border-white/12 hover:bg-white/8 hover:text-white">
                  {selected.locked ? "Unlock" : "Lock"}
                </button>
              </div>
            </div>
          ) : (
            <p className="text-[13px] leading-6 opacity-40">Click anywhere on the infinite canvas to edit or place objects.</p>
          )}
        </PanelSection>

        {selected?.image ? (
          <PanelSection title="Image" caption={selected.image.name}>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  onClick={onReplaceImage}
                  className="rounded-lg border border-white/6 bg-white/[0.03] px-3 py-2 text-[11px] font-medium text-white/70 transition hover:border-white/12 hover:bg-white/8 hover:text-white"
                >
                  ⇄ Replace image
                </button>
                <button
                  onClick={() => updateElement(selected.id, { image: undefined })}
                  className="rounded-lg border border-white/6 bg-white/[0.03] px-3 py-2 text-[11px] font-medium text-white/70 transition hover:border-red-400/30 hover:bg-red-500/10 hover:text-red-300"
                >
                  ✕ Remove image
                </button>
              </div>

              <div>
                <p className="mb-1.5 text-[11px] text-white/35">Fit mode</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {(["contain", "cover", "fill"] as ImageFit[]).map((fit) => (
                    <button
                      key={fit}
                      onClick={() => updateImage(selected.id, { fit })}
                      className={`rounded-lg border px-2 py-2 text-[11px] capitalize transition ${
                        (selected.image?.fit ?? "contain") === fit
                          ? "border-white/25 bg-white/12 text-white"
                          : "border-white/6 bg-white/[0.03] text-white/55 hover:border-white/12 hover:bg-white/8 hover:text-white"
                      }`}
                      title={fit === "contain" ? "Fit — show full image, no cropping" : fit === "cover" ? "Fill — crop to fill shape" : "Stretch — distort to fill shape"}
                    >
                      {fit === "contain" ? "Fit" : fit === "cover" ? "Fill" : "Stretch"}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-[11px] text-white/35">Flip</p>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    onClick={() => updateImage(selected.id, { flipH: !selected.image?.flipH })}
                    className={`rounded-lg border px-3 py-2 text-[11px] transition ${
                      selected.image?.flipH ? "border-white/25 bg-white/12 text-white" : "border-white/6 bg-white/[0.03] text-white/60 hover:border-white/12 hover:bg-white/8 hover:text-white"
                    }`}
                  >
                    ↔ Horizontal
                  </button>
                  <button
                    onClick={() => updateImage(selected.id, { flipV: !selected.image?.flipV })}
                    className={`rounded-lg border px-3 py-2 text-[11px] transition ${
                      selected.image?.flipV ? "border-white/25 bg-white/12 text-white" : "border-white/6 bg-white/[0.03] text-white/60 hover:border-white/12 hover:bg-white/8 hover:text-white"
                    }`}
                  >
                    ↕ Vertical
                  </button>
                </div>
              </div>

              <RangeInput label="Image Scale" value={selected.image.scale} min={0.2} max={4} step={0.05} onChange={(value) => updateImage(selected.id, { scale: value })} />
              <RangeInput label="Image X" value={selected.image.x} min={-300} max={300} onChange={(value) => updateImage(selected.id, { x: value })} />
              <RangeInput label="Image Y" value={selected.image.y} min={-300} max={300} onChange={(value) => updateImage(selected.id, { y: value })} />
              <RangeInput label="Image Rotate" value={selected.image.rotate} min={-180} max={180} onChange={(value) => updateImage(selected.id, { rotate: value })} />
              <RangeInput label="Brightness" value={selected.image.brightness} min={20} max={180} onChange={(value) => updateImage(selected.id, { brightness: value })} />
              <RangeInput label="Contrast" value={selected.image.contrast} min={20} max={180} onChange={(value) => updateImage(selected.id, { contrast: value })} />
              <RangeInput label="Saturation" value={selected.image.saturation} min={0} max={220} onChange={(value) => updateImage(selected.id, { saturation: value })} />
              <RangeInput label="Blur" value={selected.image.blur} min={0} max={12} onChange={(value) => updateImage(selected.id, { blur: value })} />
              <button
                onClick={() => updateImage(selected.id, { scale: 1, x: 0, y: 0, rotate: 0, flipH: false, flipV: false, fit: "contain" })}
                className="w-full rounded-lg border border-white/6 bg-white/[0.03] px-3 py-2 text-[11px] text-white/60 transition hover:border-white/12 hover:bg-white/8 hover:text-white"
              >
                Reset all image adjustments
              </button>
            </div>
          </PanelSection>
        ) : null}

        <PanelSection title="Smart Alignment" caption="Snap guides while dragging or resizing">
          <label className="flex items-center justify-between rounded-lg border border-white/6 bg-white/[0.03] px-4 py-3 text-[13px] text-white/70">
            Alignment guides
            <input type="checkbox" checked={snapEnabled} onChange={(event) => setSnapEnabled(event.target.checked)} />
          </label>
        </PanelSection>

        <PanelSection title="Layers" caption="Reorder, lock, hide, and select">
          <div className="space-y-1">
            {[...elements].reverse().map((element) => (
              <button
                key={element.id}
                onClick={() => selectElement(element.id)}
                className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2.5 text-left text-[13px] transition ${
                  selected?.id === element.id ? "bg-white/10 text-white" : "text-white/55 hover:bg-white/5 hover:text-white/85"
                }`}
              >
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-white/6 text-white/60">
                  {element.kind === "text" ? "T" : <ShapeIcon shape={element.shape} small />}
                </span>
                <span className="min-w-0 flex-1 truncate">
                  {element.isFrame ? "▧ " : ""}
                  {element.name}
                </span>
                <span
                  className={`rounded-md px-1.5 py-1 text-[13px] hover:bg-white/10 ${element.locked ? "opacity-90" : "opacity-30"}`}
                  title={element.locked ? "Unlock layer" : "Lock layer"}
                  onClick={(event) => {
                    event.stopPropagation();
                    updateElement(element.id, { locked: !element.locked });
                  }}
                >
                  {element.locked ? "🔒" : "🔓"}
                </span>
                <span
                  className="rounded-md px-1.5 py-1 text-[11px] opacity-40 hover:bg-white/10 hover:opacity-90"
                  onClick={(event) => {
                    event.stopPropagation();
                    reorderLayer(element.id, "up");
                  }}
                >
                  ↑
                </span>
                <span
                  className="rounded-md px-1.5 py-1 text-[11px] opacity-40 hover:bg-white/10 hover:opacity-90"
                  onClick={(event) => {
                    event.stopPropagation();
                    updateElement(element.id, { hidden: !element.hidden });
                  }}
                >
                  {element.hidden ? "Show" : "Hide"}
                </span>
              </button>
            ))}
          </div>
        </PanelSection>
      </div>
    </aside>
  );
}

function NumberInput({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <label className="block rounded-lg border border-white/6 bg-white/[0.03] px-3 py-2 text-[11px]">
      <span className="mb-1 block text-white/35">{label}</span>
      <input className="w-full bg-transparent text-[13px] font-medium text-white/90 outline-none" type="number" value={value} onChange={(event) => onChange(Number(event.target.value))} />
    </label>
  );
}

function TextInput({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block rounded-lg border border-white/6 bg-white/[0.03] px-3 py-2 text-[11px]">
      <span className="mb-1 block text-white/35">{label}</span>
      <input className="w-full bg-transparent text-[13px] font-medium text-white/90 outline-none" value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

function TextArea({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block rounded-lg border border-white/6 bg-white/[0.03] px-3 py-2 text-[11px]">
      <span className="mb-1 block text-white/35">{label}</span>
      <textarea className="min-h-20 w-full resize-none bg-transparent text-[13px] font-medium text-white/90 outline-none" value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

function ColorInput({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const isColor = value.startsWith("#") && value.length <= 9;
  return (
    <label className="flex items-center gap-3 rounded-lg border border-white/6 bg-white/[0.03] px-3 py-2.5 text-[11px]">
      <span className="min-w-16 text-white/35">{label}</span>
      {isColor ? <input type="color" value={value} onChange={(event) => onChange(event.target.value)} className="h-7 w-9 rounded-md border border-white/10 bg-transparent" /> : null}
      <input className="min-w-0 flex-1 bg-transparent text-[13px] font-medium text-white/90 outline-none" value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

function RangeInput({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block rounded-lg border border-white/6 bg-white/[0.03] px-3 py-2.5 text-[11px]">
      <span className="mb-2 flex items-center justify-between text-white/45">
        {label}
        <span className="text-white/70">{Number(value).toFixed(step < 1 ? 2 : 0)}</span>
      </span>
      <input className="accent-white/80" type="range" min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} />
    </label>
  );
}

function MiniMap({ elements, selectedId }: { elements: BoardElement[]; selectedId: string }) {
  return (
    <div className="absolute bottom-4 right-4 z-20 h-28 w-44 overflow-hidden rounded-xl border border-white/8 bg-[#111113]/85 p-2 shadow-[0_20px_60px_rgba(0,0,0,0.45)] backdrop-blur-xl">
      <div className="relative h-full w-full rounded-md bg-white/[0.03]">
        {elements.map((element) => (
          <span
            key={element.id}
            className={`absolute rounded-sm ${element.id === selectedId ? "bg-white" : "bg-white/25"}`}
            style={{
              left: `${(element.x / boardWidth) * 100}%`,
              top: `${(element.y / boardHeight) * 100}%`,
              width: `${Math.max(2, (element.width / boardWidth) * 100)}%`,
              height: `${Math.max(2, (element.height / boardHeight) * 100)}%`,
            }}
          />
        ))}
      </div>
    </div>
  );
}

function BottomStatusBar({
  status,
  zoom,
  elements,
  snapEnabled,
  setSnapEnabled,
  onShowShortcuts,
}: {
  status: string;
  zoom: number;
  elements: BoardElement[];
  snapEnabled: boolean;
  setSnapEnabled: (snap: boolean) => void;
  onShowShortcuts: () => void;
}) {
  return (
    <footer className="flex h-8 shrink-0 items-center justify-between border-t border-white/8 bg-[#0d0d0e] px-4 text-[11px] text-white/35">
      <span>{status}</span>
      <div className="flex items-center gap-4">
        <button onClick={onShowShortcuts} className="rounded px-1.5 py-0.5 font-medium transition hover:bg-white/8 hover:text-white/80">
          <span className="mr-1 opacity-60">?</span>Shortcuts
        </button>
        <button onClick={() => setSnapEnabled(!snapEnabled)} className="transition hover:text-white/80">
          Snap <strong className={snapEnabled ? "text-white/70" : "text-white/25"}>{snapEnabled ? "on" : "off"}</strong>
        </button>
        <span>{elements.length} layers</span>
        <span>{Math.round(zoom * 100)}%</span>
      </div>
    </footer>
  );
}

type ContextMenuProps = {
  x: number;
  y: number;
  element?: BoardElement;
  hasClipboard: boolean;
  copiedName?: string;
  onClose: () => void;
  onSelect: (id: string) => void;
  onCopy: (id: string) => void;
  onPaste: (x: number, y: number) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onToggleLock: (id: string) => void;
  onToggleHide: (id: string) => void;
  onBringForward: (id: string) => void;
  onSendBackward: (id: string) => void;
  onBringToFront: (id: string) => void;
  onSendToBack: (id: string) => void;
  onAddText?: () => void;
  onAddFrame?: () => void;
};

function ContextMenu(props: ContextMenuProps) {
  const { x, y, element, hasClipboard, onClose } = props;
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const close = () => onClose();
    window.addEventListener("click", close);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    window.addEventListener("blur", close);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("click", close);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
      window.removeEventListener("blur", close);
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  // Clamp the menu inside the viewport
  const MENU_W = 220;
  const MENU_H = 420;
  const left = Math.min(x, (typeof window !== "undefined" ? window.innerWidth : 9999) - MENU_W - 12);
  const top = Math.min(y, (typeof window !== "undefined" ? window.innerHeight : 9999) - MENU_H - 12);

  const Item = ({ label, onClick, shortcut, danger }: { label: string; onClick: () => void; shortcut?: string; danger?: boolean }) => (
    <button
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-[13px] transition ${
        danger ? "text-red-300 hover:bg-red-500/15" : "text-white/80 hover:bg-white/8"
      }`}
    >
      <span>{label}</span>
      {shortcut && <span className="text-[11px] text-white/30">{shortcut}</span>}
    </button>
  );

  return (
    <div
      ref={menuRef}
      onClick={(e) => e.stopPropagation()}
      className="fixed z-[120] w-[220px] overflow-hidden rounded-xl border border-white/10 bg-[#161617] p-1.5 shadow-[0_30px_80px_rgba(0,0,0,0.6)]"
      style={{ left, top }}
    >
      {element ? (
        <>
          <div className="px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-white/35">{element.name}</div>
          <Item label="Copy" shortcut="⌘C" onClick={() => props.onCopy(element.id)} />
          <Item label="Duplicate" shortcut="⌘D" onClick={() => props.onDuplicate(element.id)} />
          <Item label={element.locked ? "Unlock" : "Lock"} onClick={() => props.onToggleLock(element.id)} />
          <Item label={element.hidden ? "Show" : "Hide"} onClick={() => props.onToggleHide(element.id)} />
          <div className="my-1 h-px bg-white/8" />
          <Item label="Bring Forward" shortcut="]" onClick={() => props.onBringForward(element.id)} />
          <Item label="Send Backward" shortcut="[" onClick={() => props.onSendBackward(element.id)} />
          <Item label="Bring to Front" shortcut="⇧]" onClick={() => props.onBringToFront(element.id)} />
          <Item label="Send to Back" shortcut="⇧[" onClick={() => props.onSendToBack(element.id)} />
          <div className="my-1 h-px bg-white/8" />
          <Item label="Delete" shortcut="⌫" danger onClick={() => props.onDelete(element.id)} />
        </>
      ) : (
        <>
          <div className="px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-white/35">Canvas</div>
          {hasClipboard ? (
            <Item label={`Paste${props.copiedName ? ` "${props.copiedName}"` : ""}`} shortcut="⌘V" onClick={() => props.onPaste(x, y)} />
          ) : (
            <div className="px-3 py-2 text-[12px] text-white/30">Nothing copied yet</div>
          )}
          <Item label="Add Text" shortcut="T" onClick={() => { props.onAddText?.(); props.onClose(); }} />
          <Item label="Add Frame" shortcut="F" onClick={() => { props.onAddFrame?.(); props.onClose(); }} />
        </>
      )}
    </div>
  );
}

function ShapeIcon({ shape, small = false }: { shape: ShapeKind; small?: boolean }) {
  const size = small ? "h-4 w-4" : "h-8 w-8";
  const common = `${size} border border-current bg-current/20 text-current`;
  if (shape === "circle") return <span className={`${common} rounded-full`} />;
  if (shape === "ellipse") return <span className={`${common} rounded-[50%]`} />;
  if (shape === "rounded" || shape === "frame") return <span className={`${common} rounded-xl`} />;
  if (shape === "pill" || shape === "line") return <span className={`${shape === "line" ? "h-1 w-8" : size} rounded-full border border-current bg-current/20`} />;
  if (shape === "triangle") return <span className={`${size} bg-current/30`} style={{ clipPath: "polygon(50% 0%, 100% 100%, 0% 100%)" }} />;
  if (shape === "hexagon") return <span className={`${size} bg-current/30`} style={{ clipPath: "polygon(25% 4%, 75% 4%, 100% 50%, 75% 96%, 25% 96%, 0% 50%)" }} />;
  if (shape === "diamond") return <span className={`${size} rotate-45 border border-current bg-current/20`} />;
  if (shape === "blob") return <span className={`${size} rounded-[40%_60%_55%_45%] border border-current bg-current/20`} />;
  return <span className={`${common} rounded-sm`} />;
}

function buildSvg(
  elements: BoardElement[],
  selectedId: string,
  includeBackground: boolean,
  crop?: { x: number; y: number; width: number; height: number },
) {
  const region = crop ?? { x: 0, y: 0, width: boardWidth, height: boardHeight };
  const defs: string[] = [];
  const body: string[] = [];
  if (includeBackground) body.push(`<rect x="${region.x}" y="${region.y}" width="${region.width}" height="${region.height}" fill="#ffffff"/>`);

  elements.forEach((element) => {
    const clipId = `clip-${element.id}`;
    const transform = `translate(${element.x + element.width / 2} ${element.y + element.height / 2}) rotate(${element.rotation}) translate(${-element.width / 2} ${-element.height / 2})`;
    const opacity = element.opacity / 100;
    const fill = element.fill.startsWith("linear-gradient") ? "#c99b6b" : element.fill;
    const stroke = element.strokeWidth ? `stroke="${element.stroke}" stroke-width="${element.strokeWidth}"` : "";
    const common = `opacity="${opacity}" transform="${transform}"`;

    if (element.kind === "text") {
      const lines = (element.text ?? "").split("\n");
      body.push(
        `<text x="${element.x}" y="${element.y + (element.fontSize ?? 32)}" fill="${element.stroke}" font-size="${element.fontSize ?? 32}" font-weight="${element.fontWeight ?? 700}" letter-spacing="${element.letterSpacing ?? 0}" opacity="${opacity}">${lines
          .map((line, index) => `<tspan x="${element.x}" dy="${index === 0 ? 0 : (element.fontSize ?? 32) * 1.1}">${escapeXml(line)}</tspan>`)
          .join("")}</text>`,
      );
      return;
    }

    if (element.shape === "circle" || element.shape === "ellipse") {
      defs.push(`<clipPath id="${clipId}"><ellipse cx="${element.width / 2}" cy="${element.height / 2}" rx="${element.width / 2}" ry="${element.height / 2}"/></clipPath>`);
      body.push(`<g ${common}><ellipse cx="${element.width / 2}" cy="${element.height / 2}" rx="${element.width / 2}" ry="${element.height / 2}" fill="${fill}" ${stroke}/>${imageSvg(element, clipId)}</g>`);
    } else if (["triangle", "hexagon", "diamond"].includes(element.shape)) {
      const points = svgClipPoints(element.shape)
        .split(" ")
        .map((point) => point.split(",").map(Number))
        .map(([x, y]) => `${(x / 100) * element.width},${(y / 100) * element.height}`)
        .join(" ");
      defs.push(`<clipPath id="${clipId}"><polygon points="${points}"/></clipPath>`);
      body.push(`<g ${common}><polygon points="${points}" fill="${fill}" ${stroke}/>${imageSvg(element, clipId)}</g>`);
    } else {
      const radius = element.shape === "pill" || element.shape === "line" ? Math.min(element.width, element.height) / 2 : element.radius;
      defs.push(`<clipPath id="${clipId}"><rect width="${element.width}" height="${element.height}" rx="${radius}"/></clipPath>`);
      body.push(`<g ${common}><rect width="${element.width}" height="${element.height}" rx="${radius}" fill="${fill}" ${stroke}/>${imageSvg(element, clipId)}</g>`);
    }

    if (element.id === selectedId) {
      body.push(`<rect x="${element.x - 4}" y="${element.y - 4}" width="${element.width + 8}" height="${element.height + 8}" fill="none" stroke="#ff007a" stroke-width="2" stroke-dasharray="8 8"/>`);
    }
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${region.width}" height="${region.height}" viewBox="${region.x} ${region.y} ${region.width} ${region.height}"><defs>${defs.join("")}</defs>${body.join("")}</svg>`;
}

function imageSvg(element: BoardElement, clipId: string) {
  if (!element.image) return "";
  const image = element.image;
  const width = element.width * image.scale;
  const height = element.height * image.scale;
  const x = (element.width - width) / 2 + image.x;
  const y = (element.height - height) / 2 + image.y;
  const preserve = image.fit === "cover" ? "xMidYMid slice" : image.fit === "fill" ? "none" : "xMidYMid meet";
  const flip = `scale(${image.flipH ? -1 : 1}, ${image.flipV ? -1 : 1})`;
  const cx = element.width / 2;
  const cy = element.height / 2;
  return `<image href="${image.src}" x="${x}" y="${y}" width="${width}" height="${height}" preserveAspectRatio="${preserve}" clip-path="url(#${clipId})" transform="translate(${cx} ${cy}) rotate(${image.rotate}) ${flip} translate(${-cx} ${-cy})"/>`;
}

function escapeXml(value: string) {
  return value.replace(/[<>&"']/g, (char) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[char] ?? char);
}

// ─────────────────────────────────────────────────
// Shortcuts Guide Overlay
// ─────────────────────────────────────────────────

const shortcutSections: { title: string; shortcuts: [string, string][] }[] = [
  {
    title: "General",
    shortcuts: [
      ["?  or  Ctrl /", "Toggle this shortcuts guide"],
      ["Escape", "Deselect / close panel"],
      ["Tab", "Cycle to next layer"],
      ["Shift Tab", "Cycle to previous layer"],
      ["Ctrl Shift T", "Toggle dark / light theme"],
    ],
  },
  {
    title: "Canvas & Zoom",
    shortcuts: [
      ["Scroll wheel", "Zoom in / out"],
      ["Shift + drag", "Pan canvas"],
      ["Middle-mouse drag", "Pan canvas"],
      ["Ctrl +", "Zoom in"],
      ["Ctrl −", "Zoom out"],
      ["Ctrl 0", "Zoom to 100%"],
      ["Ctrl 1", "Zoom to fit all content"],
      ["Ctrl '  or  Ctrl G", "Toggle smart alignment guides"],
    ],
  },
  {
    title: "Quick Create",
    shortcuts: [
      ["R", "Add rounded rectangle"],
      ["O", "Add circle"],
      ["L", "Add line"],
      ["T", "Add text box"],
      ["F", "Add new frame (1200×800)"],
      ["Double-click canvas", "Add text at cursor"],
    ],
  },
  {
    title: "Selection & Editing",
    shortcuts: [
      ["Click", "Select element"],
      ["Enter", "Edit selected text inline"],
      ["Double-click shape", "Upload image mask"],
      ["Arrow keys", "Nudge 1px"],
      ["Shift + Arrow", "Nudge 10px"],
      ["Ctrl C", "Copy selected"],
      ["Ctrl V", "Paste"],
      ["Ctrl D", "Duplicate"],
      ["Delete / Backspace", "Delete selected (unless locked)"],
      ["Ctrl V (image)", "Paste image from clipboard into shape"],
    ],
  },
  {
    title: "Layers & Locking",
    shortcuts: [
      ["Ctrl L", "Lock / unlock selected layer"],
      ["Ctrl H", "Hide / show selected layer"],
      ["]", "Move layer up"],
      ["[", "Move layer down"],
      ["Shift ]  or  Ctrl ]", "Bring to front"],
      ["Shift [  or  Ctrl [", "Send to back"],
    ],
  },
  {
    title: "Export",
    shortcuts: [
      ["Export menu (toolbar)", "Export whole board or individual frame"],
      ["Frame label → Export", "Quick-export single frame as PNG @2x"],
    ],
  },
];

function ShortcutsGuide({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center" onClick={onClose}>
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

      {/* Modal */}
      <div
        className="relative z-10 mx-4 max-h-[88vh] w-full max-w-4xl overflow-hidden rounded-2xl border border-white/8 bg-[#0d0d0e] shadow-[0_40px_120px_rgba(0,0,0,0.6)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-8 py-5">
          <div>
            <h2 className="text-xl font-bold text-white">Keyboard Shortcuts</h2>
            <p className="mt-1 text-sm text-white/50">Master BentoBrand with shortcuts for every action</p>
          </div>
          <button
            onClick={onClose}
            className="grid h-10 w-10 place-items-center rounded-xl bg-white/8 text-white/60 transition hover:bg-white/15 hover:text-white"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="custom-scroll overflow-y-auto p-8" style={{ maxHeight: "calc(88vh - 80px)" }}>
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {shortcutSections.map((section) => (
              <div key={section.title}>
                <h3 className="mb-3 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-[#a493ff]">
                  <span className="h-px flex-1 bg-white/10" />
                  {section.title}
                  <span className="h-px flex-1 bg-white/10" />
                </h3>
                <div className="space-y-1.5">
                  {section.shortcuts.map(([keys, desc]) => (
                    <div key={keys + desc} className="flex items-start gap-3 rounded-xl px-3 py-2 transition hover:bg-white/5">
                      <kbd className="shortcut-keys mt-0.5 shrink-0">
                        {keys.split(/\s{2,}/).map((group, gi) => (
                          <span key={gi}>
                            {gi > 0 && <span className="mx-1 text-white/25">or</span>}
                            {group.split(/\s?\+\s?|\s/).map((k, ki) => (
                              <span key={ki}>
                                {ki > 0 && k.toLowerCase() !== "or" && <span className="mx-0.5 text-white/25">+</span>}
                                {k.toLowerCase() === "or" ? (
                                  <span className="mx-1 text-white/25">or</span>
                                ) : (
                                  <span className="inline-block min-w-[1.4rem] rounded-md border border-white/15 bg-white/8 px-1.5 py-0.5 text-center text-[11px] font-semibold text-white/80 shadow-[0_1px_2px_rgba(0,0,0,0.4)]">
                                    {k}
                                  </span>
                                )}
                              </span>
                            ))}
                          </span>
                        ))}
                      </kbd>
                      <span className="text-sm leading-snug text-white/65">{desc}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Footer hint */}
          <div className="mt-8 flex items-center justify-center gap-2 rounded-2xl bg-white/5 px-6 py-4 text-center text-sm text-white/40">
            <span className="inline-block rounded-md border border-white/15 bg-white/8 px-2 py-0.5 text-xs font-semibold text-white/70">?</span>
            Press <strong className="text-white/70">?</strong> or <strong className="text-white/70">Escape</strong> to close this guide
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
