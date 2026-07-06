import { contentPages } from "../content/registry";
import type { Navigate } from "../content/types";
import { LogoMark } from "./LogoMark";
import { SiteFooter } from "./SiteFooter";

export function ContentPage({ slug, navigate, onStartEditor }: { slug: string; navigate: Navigate; onStartEditor: () => void }) {
  const page = contentPages[slug] ?? contentPages.guides;

  return (
    <main className="min-h-screen overflow-x-hidden bg-[#f4efe7] text-[#171412]">
      {/* Nav */}
      <nav className="fixed left-5 right-5 top-5 z-30 flex items-center justify-between rounded-full border border-black/10 bg-[#f9f5ee]/85 px-4 py-3 text-sm shadow-[0_20px_70px_rgba(39,31,24,0.12)] backdrop-blur-xl sm:left-8 sm:right-8 lg:left-12 lg:right-12">
        <button className="flex items-center gap-3" onClick={() => navigate("home")} aria-label="BentoBrand home">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-[#171412] text-white">
            <LogoMark />
          </span>
          <span className="font-semibold tracking-tight">BentoBrand</span>
        </button>
        <button
          onClick={onStartEditor}
          className="rounded-full bg-[#171412] px-5 py-2.5 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-[#2a241f]"
        >
          Open Editor
        </button>
      </nav>

      {/* Breadcrumb + header */}
      <header className="mx-auto max-w-3xl px-5 pb-10 pt-32 sm:px-8">
        <button onClick={() => navigate("home")} className="mb-8 inline-flex items-center gap-2 text-sm text-[#8b5e3c] transition hover:text-[#171412]">
          <span className="text-base">←</span> Back to home
        </button>
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#8b5e3c]">BentoBrand</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-[-0.04em] sm:text-6xl">{page.title}</h1>
        <p className="mt-5 text-lg leading-8 text-[#5f5850]">{page.tagline}</p>
      </header>

      {/* Body */}
      <article className="mx-auto max-w-3xl px-5 pb-20 sm:px-8">
        <div className="space-y-12">
          {page.sections.map((section, i) => (
            <section key={i}>
              <h2 className="text-2xl font-semibold tracking-[-0.02em] text-[#171412]">{section.heading}</h2>
              {section.paragraphs?.map((p, pi) => (
                <p key={pi} className="mt-4 text-[15px] leading-8 text-[#54504a]">
                  {p}
                </p>
              ))}
              {section.list && (
                <ul className="mt-4 space-y-2.5">
                  {section.list.map((item, li) => (
                    <li key={li} className="flex items-start gap-3 text-[15px] leading-7 text-[#54504a]">
                      <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#8b5e3c]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>

        {/* CTA */}
        <div className="mt-16 flex flex-col items-start justify-between gap-4 rounded-3xl border border-[#171412]/10 bg-white/60 p-8 sm:flex-row sm:items-center">
          <div>
            <p className="text-lg font-semibold">Ready to build your brand board?</p>
            <p className="mt-1 text-sm text-[#5f5850]">Open the editor and start designing in seconds.</p>
          </div>
          <button
            onClick={onStartEditor}
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#171412] px-6 py-3 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-[#2a241f]"
          >
            Open Editor →
          </button>
        </div>
      </article>

      <SiteFooter navigate={navigate} />
    </main>
  );
}
