import Image from "next/image";
import { cardName, cardSrc, isHidden } from "@/lib/poker-ui";

// One playing card drawn from the open-source art in public/cards (see CREDITS.md there).
export default function Card({ code, size = "md", highlight = false }: { code: string; size?: "sm" | "md"; highlight?: boolean }) {
  const hidden = isHidden(code);
  return (
    <Image
      src={cardSrc(code)}
      alt={cardName(code)}
      title={hidden ? undefined : cardName(code)}
      width={240}
      height={349}
      unoptimized
      draggable={false}
      className={`card card-${size}${hidden ? " card-back" : ""}${highlight ? " card-win" : ""}`}
    />
  );
}

export function CardSlot({ size = "md" }: { size?: "sm" | "md" }) {
  return <span className={`card card-${size} card-slot`} aria-hidden="true" />;
}
