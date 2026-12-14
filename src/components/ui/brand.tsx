import { cn } from "@/lib/utils";

export function BrandLogo({
  className,
  markClassName,
}: {
  className?: string;
  markClassName?: string;
}) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <img
        src="/icon-192.png"
        alt=""
        aria-hidden="true"
        className={cn("h-8 w-8 shrink-0 rounded-[9px]", markClassName)}
      />
      <span className="text-xl font-bold tracking-tight max-[379px]:hidden">Donely</span>
    </div>
  );
}
