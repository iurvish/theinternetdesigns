import Image from "next/image";
import { cn } from "@/lib/utils";
import { iconSrc } from "./paths";
import { SCREEN_EDGE } from "./styles";

export function AppIcon({
  slug,
  className,
}: {
  slug: string;
  className?: string;
}) {
  return (
    <Image
      src={iconSrc(slug)}
      alt=""
      width={96}
      height={96}
      unoptimized
      className={cn("shrink-0 object-cover", SCREEN_EDGE, className)}
    />
  );
}
