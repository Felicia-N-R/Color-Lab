"use client";

import { useState, type FormEvent } from "react";
import type { Rgb } from "@/lib/color";
import type { FaceColors } from "@/lib/measure";
import {
  buildReport,
  FEELINGS,
  LIGHTS,
  reportFileName,
  type Round,
  type TesterAnswers,
} from "@/lib/report";
import { ranked, SEASONS, type AxisReading, type Odds, type Season } from "@/lib/seasons";

type Props = {
  shots: { from: "camera" | "upload"; colors: FaceColors; gains: Rgb | null; cheekGap: number }[];
  difference: number | null;
  reading: AxisReading;
  rounds: Round[];
  odds: Odds;
};

const EMPTY: TesterAnswers = { code: "", device: "", light: null, feelsRight: null, knownSeason: null };

function Choices<T extends string>({ legend, name, options, value, onChange }: {
  legend: string;
  name: string;
  options: readonly T[];
  value: T | null;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-1 font-bold">{legend}</legend>
      <div className="flex flex-wrap gap-x-6">
        {options.map((option) => (
          <label key={option} className="flex min-h-11 items-center gap-2">
            <input
              type="radio"
              name={name}
              checked={value === option}
              onChange={() => onChange(option)}
            />
            {option}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Collects a few answers and saves everything as a file of numbers. */
export function TesterForm({ shots, difference, reading, rounds, odds }: Props) {
  // One id per test, so a file that is sent twice counts once.
  const [test] = useState(() => ({ id: crypto.randomUUID(), date: new Date() }));
  const [tester, setTester] = useState(EMPTY);
  const [missing, setMissing] = useState(false);
  const [status, setStatus] = useState("");

  const report = buildReport({ ...test, tester, shots, difference, reading, rounds, odds });
  const text = JSON.stringify(report, null, 2);
  const complete = report.tester.code !== "" && report.tester.device !== "";
  const change = (answers: Partial<TesterAnswers>) => {
    setTester({ ...tester, ...answers });
    setStatus("");
  };

  const save = (event: FormEvent) => {
    event.preventDefault();
    setMissing(!complete);
    if (!complete) return setStatus("");
    const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = reportFileName(report);
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    setStatus(`Saved as ${link.download}. Send it to the person who invited you.`);
  };

  const copy = async () => {
    setMissing(!complete);
    if (!complete) return setStatus("");
    try {
      await navigator.clipboard.writeText(text);
      setStatus("Copied. Paste it into a message to the person who invited you.");
    } catch {
      setStatus("Your browser blocked copying. Use the download button instead.");
    }
  };

  return (
    <section aria-labelledby="send" className="mx-auto mt-12 max-w-[66rem] px-2">
      <form className="grid max-w-2xl gap-6" onSubmit={save} noValidate>
        <div>
          <h2 id="send">Send back your results</h2>
          <p className="mt-2">
            The file has the colors we measured, your drape picks and the answers below. It has no
            photos, and nothing leaves this page until you send it yourself.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="tester-code" className="font-bold">
              Tester code
            </label>
            <input
              id="tester-code"
              className="field"
              maxLength={20}
              autoComplete="off"
              value={tester.code}
              aria-describedby="tester-code-hint"
              aria-invalid={missing && !report.tester.code}
              onChange={(event) => change({ code: event.target.value })}
            />
            <p id="tester-code-hint" className="text-base">
              The code you were given, not your name.
            </p>
          </div>
          <div>
            <label htmlFor="tester-device" className="font-bold">
              Phone or computer
            </label>
            <input
              id="tester-device"
              className="field"
              maxLength={40}
              autoComplete="off"
              value={tester.device}
              aria-describedby="tester-device-hint"
              aria-invalid={missing && !report.tester.device}
              onChange={(event) => change({ device: event.target.value })}
            />
            <p id="tester-device-hint" className="text-base">
              The model, such as Galaxy A54 or iPhone 13.
            </p>
          </div>
        </div>

        <Choices
          legend="Your light"
          name="light"
          options={LIGHTS}
          value={tester.light}
          onChange={(light) => change({ light })}
        />
        <Choices
          legend={`Does ${ranked(odds)[0].season} feel right for you?`}
          name="feels-right"
          options={FEELINGS}
          value={tester.feelsRight}
          onChange={(feelsRight) => change({ feelsRight })}
        />

        <div>
          <label htmlFor="known-season" className="font-bold">
            Has a color consultant told you your season?
          </label>
          <select
            id="known-season"
            className="field"
            value={tester.knownSeason ?? ""}
            onChange={(event) => change({ knownSeason: (event.target.value || null) as Season | null })}
          >
            <option value="">No, or I don&apos;t know</option>
            {SEASONS.map((season) => (
              <option key={season}>{season}</option>
            ))}
          </select>
        </div>

        <details>
          <summary className="min-h-11 py-2 font-bold">Read the file before you save it</summary>
          <pre className="mt-2 max-h-80 overflow-auto rounded-lg bg-white p-4 text-sm" tabIndex={0}>
            {text}
          </pre>
        </details>

        <div className="flex flex-wrap gap-3">
          <button type="submit" className="button button-main">
            Download my results
          </button>
          <button type="button" className="button button-quiet" onClick={copy}>
            Copy as text
          </button>
        </div>
        <p role="status" className="font-bold empty:hidden">
          {missing && !complete ? "Fill in your tester code and your phone or computer first." : status}
        </p>
      </form>
    </section>
  );
}
