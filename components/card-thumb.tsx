import Image from "next/image";
import { ImageOff } from "lucide-react";
import { cn } from "@/lib/utils";

export function CardThumb({
  src,
  alt,
  className,
  sizes = "120px",
}: {
  src?: string | null;
  alt: string;
  className?: string;
  sizes?: string;
}) {
  if (!src) {
    return (
      <div
        className={cn(
          "flex aspect-[59/86] items-center justify-center rounded-md bg-muted text-muted-foreground",
          className,
        )}
      >
        <ImageOff className="size-5" />
      </div>
    );
  }

  return (
    <div className={cn("relative aspect-[59/86] overflow-hidden rounded-md bg-muted", className)}>
      <Image src={src} alt={alt} fill sizes={sizes} className="object-cover" />
    </div>
  );
}
