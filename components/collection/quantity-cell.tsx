"use client";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useUpdateQuantityMutation } from "@/hooks/use-collection";

export function QuantityCell({ entryId, quantity }: { entryId: string; quantity: number }) {
  const [value, setValue] = useState(quantity);
  const mutation = useUpdateQuantityMutation();

  function update(next: number) {
    if (next < 1) return;
    setValue(next);
    mutation.mutate({ entryId, quantity: next });
  }

  return (
    <div className="flex items-center gap-1">
      <Button variant="ghost" size="icon-sm" onClick={() => update(value - 1)} disabled={value <= 1}>
        <Minus className="size-3.5" />
      </Button>
      <span className="w-6 text-center text-sm tabular-nums">{value}</span>
      <Button variant="ghost" size="icon-sm" onClick={() => update(value + 1)}>
        <Plus className="size-3.5" />
      </Button>
    </div>
  );
}
