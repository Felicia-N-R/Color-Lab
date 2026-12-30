type Props<T extends string> = {
  legend: string;
  options: Record<T, string>;
  value: T;
  onChange: (value: T) => void;
};

/** A row of color dots to choose from, with the chosen one named. */
export function SwatchChoice<T extends string>({ legend, options, value, onChange }: Props<T>) {
  return (
    <fieldset className="flex min-w-0 flex-wrap items-center justify-between gap-x-4">
      <legend className="sr-only">{legend}</legend>
      <span aria-hidden="true" className="w-32">
        {legend}: <span className="font-medium">{value.toLowerCase()}</span>
      </span>
      <span className="flex flex-wrap">
        {(Object.entries(options) as [T, string][]).map(([name, hex]) => (
          <label key={name} className="dot" title={name}>
            <input
              type="radio"
              name={legend}
              className="sr-only"
              checked={name === value}
              onChange={() => onChange(name)}
            />
            <span style={{ background: hex }} />
            <span className="sr-only">{name}</span>
          </label>
        ))}
      </span>
    </fieldset>
  );
}
