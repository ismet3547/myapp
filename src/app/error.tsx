"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <main id="main" className="shell error-screen"><div className="eyebrow">Temporary error</div><h1>We couldn’t load this page.</h1><p>Try again in a moment.</p><button className="button primary" onClick={reset}>Try again</button></main>;
}
