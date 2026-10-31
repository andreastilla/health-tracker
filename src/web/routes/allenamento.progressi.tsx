import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { WeekPicker, shortDate as fmt } from "@/web/components/WeekPicker";
import { addDays, mondayOf } from "@/shared/nutrition";
import { todayISO } from "@/web/lib/diary";
import { useTrainingStats } from "@/web/lib/training";

export const Route = createFileRoute("/allenamento/progressi")({
  component: Progress,
});

// One week of training: sessions, volume per muscle, cardio, then all-time records.
function Progress() {
  const [monday, setMonday] = useState(() => mondayOf(todayISO()));
  const { data } = useTrainingStats(monday, addDays(monday, 6));
  const muscles = Object.entries(data?.setsPerMuscle ?? {}).sort(
    (a, b) => b[1] - a[1],
  );
  const max = Math.max(1, ...muscles.map(([, n]) => n));

  return (
    <section className="space-y-4">
      <h1>Statistiche</h1>
      <WeekPicker monday={monday} onChange={setMonday} />
      {!data ? (
        <p className="text-sm text-neutral-500">Caricamento…</p>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-2xl bg-neutral-50 p-3">
              <p className="font-display text-4xl leading-none font-extrabold">{data.sessions}</p>
              <p className="text-xs text-neutral-500">sessioni</p>
            </div>
            <div className="rounded-2xl bg-neutral-50 p-3">
              <p className="font-display text-4xl leading-none font-extrabold">
                {data.km.toLocaleString("it-IT")}
              </p>
              <p className="text-xs text-neutral-500">km</p>
            </div>
            <div className="rounded-2xl bg-neutral-50 p-3">
              <p className="font-display text-4xl leading-none font-extrabold">
                {(data.tonnage / 1000).toLocaleString("it-IT", {
                  maximumFractionDigits: 1,
                })}
              </p>
              <p className="text-xs text-neutral-500">tonnellate sollevate</p>
            </div>
          </div>
          {muscles.length > 0 && (
            <div className="space-y-1">
              <p className="text-xs text-neutral-500">
                Serie per gruppo muscolare
              </p>
              {muscles.map(([m, n]) => (
                <div key={m} className="flex items-center gap-2 text-sm">
                  <span className="w-24 shrink-0 capitalize text-neutral-600">
                    {m}
                  </span>
                  <span className="h-3 flex-1 rounded bg-neutral-50">
                    <span
                      className="block h-full rounded bg-accent-600"
                      style={{ width: `${(n / max) * 100}%` }}
                    />
                  </span>
                  <span className="w-6 text-right tabular-nums">{n}</span>
                </div>
              ))}
            </div>
          )}
          {data.records.length > 0 && (
            <div>
              <p className="mb-1 text-xs text-neutral-500">
                Record (1RM stimato)
              </p>
              <ul className="divide-y divide-neutral-200 text-sm">
                {data.records.map((r) => (
                  <li
                    key={r.exerciseId}
                    className="flex justify-between gap-2 py-1.5"
                  >
                    <span className="truncate">{r.name}</span>
                    <span className="shrink-0 text-neutral-500">
                      {r.reps}×{r.loadKg} kg ·{" "}
                      <b className="text-neutral-800">
                        {r.e1rm.toLocaleString("it-IT")}
                      </b>{" "}
                      · {fmt(r.date)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </section>
  );
}
