import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

/** Champ texte libellé (non contrôlé). */
export function Field({
  label,
  className,
  ...props
}: React.ComponentProps<typeof Input> & { label: string; name: string }) {
  const id = props.id ?? props.name;
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} {...props} />
    </div>
  );
}
