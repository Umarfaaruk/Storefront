import type { ReactNode } from "react";

// Centered message used for empty, error and confirmation states.
export default function Notice({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center gap-4 px-6 py-24 text-center">
      <h1 className="font-display text-3xl italic">{title}</h1>
      {children}
    </div>
  );
}
