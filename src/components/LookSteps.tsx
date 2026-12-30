import type { Step } from "@/lib/looks";

/** A look as numbered steps, matching the numbers on the face. */
export function LookSteps({ steps }: { steps: Step[] }) {
  return (
    <ol className="mt-3 space-y-4">
      {steps.map((step, i) => (
        <li key={step.id} className="grid grid-cols-[2rem_1fr] gap-x-3">
          <span className="flex size-8 items-center justify-center rounded-full bg-ink font-medium text-white">
            {i + 1}
          </span>
          <div>
            <h3>
              {step.title} <span className="font-body text-base">({step.amount.toLowerCase()})</span>
            </h3>
            <p>{step.where}</p>
            <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-base">
              {step.shades.map((shade) => (
                <li key={shade.name} className="flex items-center gap-2">
                  <span
                    className="size-5 rounded-sm border border-ink/40"
                    style={{ background: shade.hex }}
                  />
                  {shade.name}
                </li>
              ))}
            </ul>
          </div>
        </li>
      ))}
    </ol>
  );
}
