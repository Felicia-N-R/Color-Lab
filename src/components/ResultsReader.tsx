"use client";

import { useState, type ReactNode } from "react";
import { APP_NAME } from "@/lib/brand";
import { parseReport, type Report } from "@/lib/report";
import { SiteHeader } from "./SiteHeader";
import { summarize, type Count, type Summary } from "@/lib/summary";

const outOf = ({ yes, of }: Count) => (of ? `${yes} of ${of}` : "No data yet");
const share = ({ yes, of }: Count) => (of >= 10 ? ` (${Math.round((100 * yes) / of)}%)` : "");
const number = (value: number | null, unit = "") => (value === null ? "No data yet" : `${value.toFixed(1)}${unit}`);

function Figure({ label, value, children }: { label: string; value: string; children: ReactNode }) {
  return (
    <div className="grid gap-x-8 border-t-2 border-ink/25 py-4 md:grid-cols-[16rem_1fr]">
      <dt className="font-medium">{label}</dt>
      <dd>
        <span className="font-display text-2xl">{value}</span>
        <p className="max-w-prose">{children}</p>
      </dd>
    </div>
  );
}

function Results({ summary }: { summary: Summary }) {
  const { quiz, feelsRight, againstConsultant, samePersonAgain, devices, lights, acrossDevices } = summary;
  return (
    <div className="space-y-12">
      <p role="status">
        {summary.tests} {summary.tests === 1 ? "test" : "tests"} from {summary.people}{" "}
        {summary.people === 1 ? "person" : "people"}.
        {summary.ignoredCopies > 0 && ` Left out ${summary.ignoredCopies} sent more than once.`}
        {summary.tests < 20 && " With fewer than 20 tests, treat every figure as a hint."}
      </p>

      <section aria-labelledby="quiz">
        <h2 id="quiz" className="mb-4">
          Can people judge the drapes?
        </h2>
        <dl>
          <Figure
            label="Same answer when a pair came back"
            value={outOf(quiz.sameAnswerTwice) + share(quiz.sameAnswerTwice)}
          >
            Guessing gives about half.
            {quiz.reliability !== null &&
              ` Here each pick matches the person's usual choice about ${Math.round(quiz.reliability * 100)}% of the time, and our estimate assumed 70 to 82%.`}{" "}
            Steady picks can still be wrong, since people may just like a color. The consultant
            figure below checks that.
          </Figure>
          <Figure label="Answered “I can't tell”" value={outOf(quiz.unsure) + share(quiz.unsure)}>
            If this is high, the drapes are too alike or too small on the screen.
          </Figure>
          <Figure label="Time per pair" value={number(quiz.medianSeconds, " seconds")}>
            The middle value. Under a second means people are clicking through.
          </Figure>
        </dl>
      </section>

      <section aria-labelledby="season">
        <h2 id="season" className="mb-4">
          Is the season right?
        </h2>
        <dl>
          <Figure
            label="Matches a consultant's main season"
            value={outOf(againstConsultant.afterQuiz) + share(againstConsultant.afterQuiz)}
          >
            {againstConsultant.afterQuiz.of
              ? `After the quiz. From photos alone it was ${outOf(againstConsultant.photosOnly)}. The consultant's exact season was in the top 3 for ${outOf(againstConsultant.inTopThree)} (target 85%).`
              : "This needs testers who already know their season from a consultant."}
          </Figure>
          <Figure
            label="Same main season on a second test"
            value={outOf(samePersonAgain.afterQuiz) + share(samePersonAgain.afterQuiz)}
          >
            {samePersonAgain.afterQuiz.of
              ? `Compares tests with the same tester code (target 85%). From photos alone it was ${outOf(samePersonAgain.photosOnly)}.`
              : "This needs people who test twice with the same tester code."}
          </Figure>
          <Figure
            label="Feels right"
            value={
              feelsRight.yes + feelsRight.partly + feelsRight.no
                ? `${feelsRight.yes} yes, ${feelsRight.partly} partly, ${feelsRight.no} no`
                : "No data yet"
            }
          >
            Target: 75% yes.
          </Figure>
        </dl>
      </section>

      <section aria-labelledby="phones" className="space-y-4">
        <h2 id="phones">Do phones change the reading?</h2>
        <p className="max-w-prose">
          Color strength is 1.00 for typical photographed skin. A phone well above the others makes
          people look warmer than they are. People differ by about 0.3 on any phone, so look for
          phones with several tests.
        </p>
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Results by phone">
          <table className="w-full min-w-[34rem] text-left">
            <thead>
              <tr className="border-b-2 border-ink">
                <th className="py-2 pr-4">Phone or computer</th>
                <th className="py-2 pr-4">Tests</th>
                <th className="py-2 pr-4">Color strength</th>
                <th className="py-2 pr-4">Used paper</th>
                <th className="py-2">Gap between photos</th>
              </tr>
            </thead>
            <tbody>
              {devices.map((device) => (
                <tr key={device.name} className="border-b border-ink/25">
                  <td className="py-2 pr-4">{device.name}</td>
                  <td className="py-2 pr-4">{device.tests}</td>
                  <td className="py-2 pr-4">{device.skinStrength.toFixed(2)}</td>
                  <td className="py-2 pr-4">{outOf(device.withPaper)}</td>
                  <td className="py-2">
                    {device.photoDifference === null ? "One photo" : device.photoDifference.toFixed(1)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {lights.length > 1 && (
          <p className="max-w-prose">
            By light: {lights.map((l) => `${l.light.toLowerCase()} ${l.skinStrength.toFixed(2)} (${l.tests})`).join(", ")}.
            If the white paper does its job, these stay close together.
          </p>
        )}
        <h3>The same person on two phones</h3>
        {acrossDevices.length ? (
          <ul className="space-y-2">
            {acrossDevices.map((pair, i) => (
              <li key={i}>
                {pair.code}, {pair.devices.join(" and ")}: skin color {pair.skinDifference.toFixed(1)} apart
                (target under 3), {pair.sameSeason ? "same" : "different"} main season.
              </li>
            ))}
          </ul>
        ) : (
          <p>
            None yet. Ask a few testers to repeat the test on another phone with the same tester
            code. It is the clearest check on phones.
          </p>
        )}
      </section>
    </div>
  );
}

/** Opens testers' files in the browser and sums them up. */
export function ResultsReader() {
  const [reports, setReports] = useState<Report[]>([]);
  const [rejected, setRejected] = useState<string[]>([]);

  const open = async (files: FileList | null) => {
    if (!files?.length) return;
    const read = await Promise.all(
      [...files].map(async (file) => ({ name: file.name, report: parseReport(await file.text()) })),
    );
    setReports([...reports, ...read.flatMap(({ report }) => (report ? [report] : []))]);
    setRejected(read.filter(({ report }) => !report).map(({ name }) => name));
  };

  return (
    <div className="page">
      <SiteHeader
        focused
        action={reports.length > 0 && (
          <button
            type="button"
            className="button-text"
            onClick={() => {
              setReports([]);
              setRejected([]);
            }}
          >
            Clear the files
          </button>
        )}
      />
      <main id="main" className="wrap page-main space-y-10">
        <div className="max-w-2xl space-y-4">
          <h1>Tester results</h1>
          <p>Open all the files your testers sent. They are read in this browser and not uploaded.</p>
          <label className="block">
            <span className="mb-2 block font-medium">{reports.length ? "Add more files" : "Results files"}</span>
            <input
              type="file"
              multiple
              accept=".json,.txt,application/json,text/plain"
              className="block w-full rounded-xl border-2 border-current bg-white p-3 file:mr-4 file:rounded-lg file:border-0 file:bg-(--action) file:px-4 file:py-2 file:font-bold file:text-white"
              onChange={(event) => {
                void open(event.target.files);
              }}
            />
          </label>
          <p role="alert" className="font-medium empty:hidden">
            {rejected.length > 0 && `Not a results file from ${APP_NAME}: ${rejected.join(", ")}.`}
          </p>
        </div>
        {reports.length ? (
          <Results summary={summarize(reports)} />
        ) : (
          <p className="max-w-2xl">
            No files open yet. Testers make them on the <a href="/test" className="underline">test page</a>. If
            someone sent text instead, save it as a .txt file and open that.
          </p>
        )}
      </main>
    </div>
  );
}
