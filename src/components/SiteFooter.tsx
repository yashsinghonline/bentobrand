import { footerLinks } from "../content/registry";
import type { Navigate } from "../content/types";
import { LogoMark } from "./LogoMark";

export function SiteFooter({ navigate }: { navigate: Navigate }) {
  return (
    <footer className="border-t border-[#171412]/10 bg-[#eee5d7] px-5 pb-10 pt-16 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-7xl">
        <div className="grid grid-cols-2 gap-10 sm:grid-cols-3 lg:grid-cols-6">
          <div className="col-span-2 sm:col-span-3 lg:col-span-2">
            <button className="flex items-center gap-3" onClick={() => navigate("home")} aria-label="BentoBrand home">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-[#171412] text-white">
                <LogoMark />
              </span>
              <span className="font-semibold tracking-tight">BentoBrand</span>
            </button>
            <p className="mt-4 max-w-xs text-sm leading-6 text-[#5f5850]">
              The Figma-inspired canvas for building bento-grid branding presentations, moodboards, and case studies.
            </p>
          </div>
          {footerLinks.map((group) => (
            <div key={group.title}>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8b7c6a]">{group.title}</p>
              <ul className="mt-4 space-y-3">
                {group.links.map((link) => (
                  <li key={link.to}>
                    <button onClick={() => navigate(link.to)} className="text-left text-sm text-[#5f5850] transition hover:text-[#171412]">
                      {link.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-[#171412]/10 pt-8 text-xs text-[#8b7c6a] sm:flex-row">
          <span>© {new Date().getFullYear()} BentoBrand. All rights reserved.</span>
          <div className="flex items-center gap-6">
            <a 
  href="https://github.com/yashsinghonline/bentobrand" 
  target="_blank" 
  rel="noopener noreferrer"
  className="transition hover:text-[#171412]"
>
  https://github.com/yashsinghonline/bentobrand
</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
