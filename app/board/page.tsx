import { Board } from "@/components/board/board";
import { createMetadata } from "@/lib/metadata";

export const metadata = createMetadata({
  title: "Board",
  description:
    "Fourteen small app widgets that fade in one after another, then change together, each with its own motion.",
});

export default function BoardPage() {
  return <Board />;
}
