import { PEOPLE } from "@/lib/people";
import { Portrait } from "./Portrait";

/** Shows how to sit: bare face, facing forward, paper beside one cheek. */
export function SetupDrawing({ compact = false }: { compact?: boolean }) {
  return (
    // The drawing runs on below the shoulders, so a tall mirror shows more of it
    // and never cuts off the paper. A small mirror moves down to the face.
    <div
      className={`relative w-full overflow-hidden ${compact ? "h-60 min-[52rem]:aspect-3/4 min-[52rem]:h-auto min-[52rem]:min-h-full" : "aspect-3/4 min-h-full"}`}
    >
      <Portrait
        posing
        coloring={PEOPLE["Light Summer"]}
        drape="#FDF8EC"
        lips="#D49A92"
        blush="#F3B9C4"
        label="Drawing: a woman with no makeup looks straight ahead and holds a sheet of white paper beside one cheek."
        className={`absolute inset-x-0 top-0 w-full ${compact ? "-mt-[36%] h-auto min-[52rem]:mt-0 min-[52rem]:h-full" : "h-full"}`}
      />
    </div>
  );
}
