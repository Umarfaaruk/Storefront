"use client";

import { useEffect, useRef } from "react";
import { formatPaise } from "@/lib/types";

// Stands in for the Razorpay window in demo mode. Nothing is charged or sent.
export default function DemoPaymentDialog({
  amountPaise,
  onPaid,
  onFailed,
  onClose,
}: {
  amountPaise: number;
  onPaid: () => void;
  onFailed: () => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="demo-payment-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="m-auto w-[min(24rem,calc(100vw-3rem))] bg-paper p-8 text-ink backdrop:bg-ink/50"
    >
      <h2 id="demo-payment-title" className="font-display text-2xl italic">Demo payment</h2>
      <p className="price-tag mt-2 text-xl">{formatPaise(amountPaise)}</p>
      <p className="mt-4 text-sm text-ink/70">
        The real store opens Razorpay here. This demo doesn&apos;t charge anything, so pick what
        should happen.
      </p>
      <div className="mt-6 flex flex-col gap-3">
        <button onClick={onPaid} className="label-caps bg-ink px-6 py-3 text-paper hover:bg-moss">
          Payment succeeds
        </button>
        <button onClick={onFailed} className="label-caps border hairline px-6 py-3 hover:text-clay">
          Payment fails
        </button>
        <button onClick={onClose} className="label-caps py-2 hover:text-clay">Cancel</button>
      </div>
    </dialog>
  );
}
