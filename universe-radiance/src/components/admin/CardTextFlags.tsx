"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function CardTextFlags({
  productId,
  description,
  symbolism,
}: {
  productId: string;
  description: boolean;
  symbolism: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const set = async (key: "show_description_on_card" | "show_symbolism_on_card", value: boolean) => {
    setBusy(true);
    setFailed(false);
    const supabase = createClient();
    const { error } = await supabase.from("products").update({ [key]: value }).eq("id", productId);
    setBusy(false);
    if (error) {
      setFailed(true);
      return;
    }
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-1">
      <label className="flex cursor-pointer items-center gap-1.5 text-xs text-charcoal/70">
        <input
          type="checkbox"
          checked={description}
          disabled={busy}
          onChange={(e) => set("show_description_on_card", e.target.checked)}
          className="h-3.5 w-3.5 accent-plum"
        />
        Description
      </label>
      <label className="flex cursor-pointer items-center gap-1.5 text-xs text-charcoal/70">
        <input
          type="checkbox"
          checked={symbolism}
          disabled={busy}
          onChange={(e) => set("show_symbolism_on_card", e.target.checked)}
          className="h-3.5 w-3.5 accent-plum"
        />
        Symbolism
      </label>
      {failed && <span className="text-[10px] text-red-600">Could not save.</span>}
    </div>
  );
}
