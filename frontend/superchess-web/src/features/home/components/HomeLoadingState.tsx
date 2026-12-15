export function HomeLoadingState() {
  return (
    <main id="main" className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-8 lg:px-10 lg:py-12" aria-label="Loading">
      <div className="skeleton h-10 w-72" />
      <div className="grid gap-3 sm:grid-cols-3">
        {[0, 1, 2].map((tile) => (
          <div key={tile} className="skeleton h-28 rounded-panel" />
        ))}
      </div>
      <div className="skeleton h-64 rounded-panel" />
    </main>
  );
}
