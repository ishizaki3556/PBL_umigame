import * as XLSX from "xlsx";

export type ExcelRow = Record<string, unknown>;
export type ParsedWorkbook = { sheets: Record<string, ExcelRow[]>; speakerIds: string[] };

const SPEAKER_PATTERN = /^Speaker\d+$/i;

export function parseWorkbook(buffer: Buffer): ParsedWorkbook {
  const workbook = XLSX.read(buffer, { type: "buffer", cellDates: false });
  const sheets: Record<string, ExcelRow[]> = {};
  for (const name of workbook.SheetNames) {
    sheets[name] = XLSX.utils.sheet_to_json<ExcelRow>(workbook.Sheets[name], { defval: null, raw: false });
  }
  const found = new Set<string>();
  for (const [name, rows] of Object.entries(sheets)) {
    for (const row of rows.slice(0, 3)) {
      for (const key of Object.keys(row)) if (SPEAKER_PATTERN.test(key)) found.add(key);
    }
    if (/asr/i.test(name)) {
      for (const row of rows) {
        const actor = String(row.actor ?? "").trim();
        if (SPEAKER_PATTERN.test(actor)) found.add(actor);
      }
    }
  }
  const speakerIds = [...found].sort((a, b) => Number(a.match(/\d+/)?.[0] ?? 0) - Number(b.match(/\d+/)?.[0] ?? 0));
  if (!speakerIds.length) throw new Error("Speaker1 などの話者IDを含むシートが見つかりません。");
  return { sheets, speakerIds };
}

function numeric(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const result = Number(String(value).replace(/,/g, ""));
  return Number.isFinite(result) ? result : null;
}

export function makeSpeakerMetrics(sheets: Record<string, ExcelRow[]>, speakerIds: string[], mapping: Record<string, string>) {
  const asrName = Object.keys(sheets).find((name) => /asr/i.test(name));
  const activityName = Object.keys(sheets).find((name) => /activity/i.test(name));
  const durationName = Object.keys(sheets).find((name) => /total duration/i.test(name));
  const asr = asrName ? sheets[asrName] : [];
  const activity = activityName ? sheets[activityName] : [];
  const durationRows = durationName ? sheets[durationName] : [];
  const duration = durationRows.find((row) => speakerIds.some((id) => row[id] !== null && row[id] !== undefined)) ?? durationRows[0] ?? {};

  return speakerIds.map((speakerId) => {
    const values = activity.map((row) => numeric(row[speakerId])).filter((value): value is number => value !== null);
    const utterances = asr.filter((row) => String(row.actor ?? "").trim() === speakerId).map((row) => ({
      startSec: numeric(row["begin[sec]"] ?? row.begin ?? row.start),
      endSec: numeric(row["end[sec]"] ?? row.end),
      text: String(row.text ?? "").trim(),
    })).filter((row) => row.text).slice(0, 100);
    return {
      speakerId,
      playerName: mapping[speakerId] || speakerId,
      totalDurationMsec: numeric(duration[speakerId]),
      asrSegmentCount: utterances.length,
      activity: {
        activityValueSum: Math.round(values.reduce((sum, value) => sum + value, 0) * 1000) / 1000,
        activeFrames: values.filter((value) => value > 0).length,
        activityRows: values.length,
      },
      utterances,
    };
  });
}

export function makeConversationMetrics(sheets: Record<string, ExcelRow[]>) {
  const names = ["Turntake", "Long-term turntake", "Long-term turntake of 3 people", "Overlap", "Enhancement"];
  const result: Record<string, ExcelRow[]> = {};
  for (const name of names) {
    const actual = Object.keys(sheets).find((key) => key.toLowerCase() === name.toLowerCase());
    if (actual) result[actual] = sheets[actual].slice(0, 30);
  }
  return result;
}
