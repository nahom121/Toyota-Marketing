"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle, XCircle } from "lucide-react";

function UnsubscribeContent() {
  const params = useSearchParams();
  const email = params.get("email") || "";
  const [status, setStatus] = useState<"loading" | "done" | "error">("loading");

  useEffect(() => {
    if (!email) { setStatus("error"); return; }
    fetch("/api/unsubscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    })
      .then((r) => r.json())
      .then((d) => setStatus(d.success ? "done" : "error"))
      .catch(() => setStatus("error"));
  }, [email]);

  return (
    <main className="min-h-screen bg-cream flex items-center justify-center px-4 py-16">
      <div className="max-w-md w-full text-center">
        <div className="w-20 h-20 rounded-full bg-crimson/10 border-2 border-crimson/20 flex items-center justify-center mx-auto mb-6">
          {status === "error" ? (
            <XCircle className="w-10 h-10 text-crimson" />
          ) : (
            <CheckCircle className="w-10 h-10 text-crimson" />
          )}
        </div>

        {status === "loading" && (
          <h1 className="font-display text-2xl text-charcoal">Updating your preferences…</h1>
        )}
        {status === "done" && (
          <>
            <h1 className="font-display text-3xl text-charcoal mb-3">You&apos;re unsubscribed</h1>
            <p className="text-ink-secondary">
              {email} won&apos;t receive any more emails from Houston Skate Project. If this was a mistake, email
              us at info@houstonskateproject.org and we&apos;ll add you back.
            </p>
          </>
        )}
        {status === "error" && (
          <>
            <h1 className="font-display text-3xl text-charcoal mb-3">Something went wrong</h1>
            <p className="text-ink-secondary">
              We couldn&apos;t process that request. Email us at info@houstonskateproject.org and we&apos;ll take
              care of it.
            </p>
          </>
        )}
      </div>
    </main>
  );
}

export default function Unsubscribe() {
  return (
    <Suspense fallback={null}>
      <UnsubscribeContent />
    </Suspense>
  );
}
