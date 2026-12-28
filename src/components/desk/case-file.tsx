import { Block, Leaf, type Tone } from "@/components/app/page-band";

// The Working Desk's object on its band (docs/site-redesign/PLAN.md): a case file. One sheet for each thing the file
// holds, standing in a tray. A sheet that is in is green, the one in hand indigo, the rest paper; the file is stamped
// when it is closed. A picture of real data, aria-hidden by the band: every fact on it is in words beside it.

export interface FileSheet { code: string; tone: Tone }

/** `sheets` in order, front to back; `stamp` is the word struck across the file once it is closed. */
export function CaseFile({ sheets, stamp }: { sheets: FileSheet[]; stamp?: string }) {
  const n = Math.max(1, sheets.length);
    return (
    <>
      <Block x={0} z={-30} w={320} h={10} d={150} tone="blank" />
      {/* the file's back board */}
      <Leaf x={24} z={-96} y={10} w={250} h={150} tone="blank" lean={-4} />
      {/* drawn back to front, so the nearest sheet (the first) is painted last */}
      {sheets.map((_, j) => {
        const k = n - 1 - j; // 0 is the nearest sheet
        const sh = sheets[k];
        const step = Math.min(38, 150 / n);
        return (
          <Leaf key={`${sh.code}-${k}`} x={156 - k * step} z={34 - k * (130 / n)} y={10} w={112} h={132} tone={sh.tone} i={j + 1} lean={-5}>
            <span className="flex h-full flex-col gap-[7px] p-2.5">
              <span className="truncate font-mono text-[11px] font-semibold leading-none">{sh.code}</span>
              {[84, 62, 90, 54].map((w) => <span key={w} className="h-[5px] rounded-sm bg-current opacity-25" style={{ width: `${w}%` }} />)}
            </span>
          </Leaf>
        );
      })}
      {stamp && (
        <Leaf x={20} z={60} y={52} w={150} h={40} tone="green" i={n + 2} turn={0} lean={0}>
          <span className="grid h-full place-items-center font-mono text-[13px] font-semibold tracking-[0.04em]">{stamp}</span>
        </Leaf>
      )}
    </>
  );
}
