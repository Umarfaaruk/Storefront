"use client";

import { useEffect } from "react";
import Notice from "@/components/Notice";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Notice title="Something went wrong">
      <p className="text-ink/70">We couldn&apos;t load this page. Please try again.</p>
      <button onClick={retry} className="label-caps bg-ink px-6 py-3 text-paper hover:bg-moss">
        Try again
      </button>
    </Notice>
  );
}
