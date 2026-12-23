"use client";
export default function Failure({ reset }: { reset: () => void }) {
  return (
    <main>
      <h1>This view could not load.</h1>
      <button onClick={reset}>Try again</button>
    </main>
  );
}
