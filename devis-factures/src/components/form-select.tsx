"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type Item = { value: string; label: string };

/** Select shadcn/Base UI utilisable dans un <form> (champ caché `name`). */
export function FormSelect({
  name,
  items,
  defaultValue,
  placeholder,
  id,
  value,
  onValueChange,
}: {
  name?: string;
  items: readonly Item[];
  defaultValue?: string;
  placeholder?: string;
  id?: string;
  value?: string;
  onValueChange?: (value: string) => void;
}) {
  return (
    <Select
      name={name}
      items={items}
      defaultValue={defaultValue}
      value={value}
      onValueChange={(v) => onValueChange?.(v as string)}
    >
      <SelectTrigger id={id} className="w-full">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {items.map((it) => (
          <SelectItem key={it.value} value={it.value}>
            {it.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
