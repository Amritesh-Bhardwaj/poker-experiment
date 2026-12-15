import type { CSSProperties } from "react";
import { chipStacks } from "@/lib/poker-ui";

// Stacks of play chips sized to the amount, drawn from the Kenney chip art in public/chips
// (CC0, see CREDITS.md there). Bigger amounts get taller and more stacks.
export default function ChipStack({ amount, bigBlind, max = 3 }: { amount: number; bigBlind: number; max?: number }) {
  const stacks = chipStacks(amount, bigBlind, max);
  return (
    <span className="chips" aria-hidden="true">
      {stacks.map((stack, i) => (
        <span key={i} className="chip-col" style={{ "--n": stack.length } as CSSProperties}>
          {stack.map((color, k) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={k} className="chip-img" src={`/chips/${color}-side.png`} alt="" width={64} height={38} draggable={false} style={{ "--k": k } as CSSProperties} />
          ))}
        </span>
      ))}
    </span>
  );
}
