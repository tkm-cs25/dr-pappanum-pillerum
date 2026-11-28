export function ScrapbookLoadingSkeleton({ title = "Loading scrapbook..." }: { title?: string }) {
  return (
    <main className="collection-page">
      <header className="collection-top">
        <span className="collection-brand">KAHANNI · 2025 CSE</span>
      </header>
      <section className="collection-hero" style={{ maxWidth: 1080 }}>
        <span className="eyebrow">OPENING PAGE</span>
        <h1>{title}</h1>
        <div className="mt-8 grid w-full grid-cols-1 gap-4 md:grid-cols-3">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-44 animate-pulse rounded-xl border border-[#D9B98C]/60 bg-[#EFE4CC]/70"
            />
          ))}
        </div>
      </section>
    </main>
  );
}
