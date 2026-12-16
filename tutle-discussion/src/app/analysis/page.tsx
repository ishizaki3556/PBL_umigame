"use client";

import { useState, type ChangeEvent } from "react";
import Link from "next/link";

type Preview = { fileName: string; speakerIds: string[]; sheetNames: string[]; transcriptRows: number; attributedRows: number };
type Skill = { name: string; score: number | null; reason: string; confidence: string; evidence: { quote: string; startSec: number | null }[] };
type Player = {
  speakerId: string; playerName: string; summary: string; skills: Skill[];
  individualScore: number | null; evaluatedSkillCount: number;
  recommendedRoles: { name: string; score: number; reason: string; description: string }[];
  growthAdvice: string[];
  dataQuality: { asrSegmentCount: number; totalDurationMsec: number; status: "ok" | "sparse" | "check"; warning: string | null };
};
type GroupScore = {
  total: number | null;
  evaluatedDimensionCount: number;
  dimensions: { name: string; score: number | null; reason: string }[];
};
type Result = { model: string; groupScore: GroupScore; players: Player[]; overallNotes: string[]; disclaimer: string };

export default function AnalysisPage() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function selectFile(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0] ?? null;
    setFile(selected); setPreview(null); setResult(null); setError("");
    if (!selected) return;
    const form = new FormData(); form.append("file", selected);
    try {
      setBusy(true);
      const response = await fetch("/api/analysis/preview", { method: "POST", body: form });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Excelを読み込めませんでした。");
      setPreview(data);
      setMapping(Object.fromEntries(data.speakerIds.map((id: string, index: number) => [id, "プレイヤー " + (index + 1)])));
    } catch (e) { setError(e instanceof Error ? e.message : "Excelの読み込みに失敗しました。"); }
    finally { setBusy(false); }
  }

  async function analyze() {
    if (!file || !preview) return;
    if (preview.speakerIds.some((id) => !mapping[id]?.trim())) { setError("すべての話者にプレイヤー名を設定してください。"); return; }
    const form = new FormData(); form.append("file", file); form.append("mapping", JSON.stringify(mapping));
    try {
      setBusy(true); setError(""); setResult(null);
      const response = await fetch("/api/analysis", { method: "POST", body: form });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "分析に失敗しました。");
      setResult(data);
    } catch (e) { setError(e instanceof Error ? e.message : "分析に失敗しました。"); }
    finally { setBusy(false); }
  }

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-8 text-slate-900">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div><p className="text-xs font-bold tracking-widest text-teal-700">PBL2-HC / PLAYER ANALYSIS</p><h1 className="mt-2 text-3xl font-bold">プレイヤー行動分析</h1><p className="mt-2 text-sm text-slate-600">HylableのExcelレポートから社会人基礎力とロール適性を振り返ります。</p></div>
          <Link href="/" className="rounded-xl border bg-white px-4 py-2 text-sm">トップへ戻る</Link>
        </header>

        <section className="rounded-2xl border bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold">1. Excelレポートをインポート</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">.xlsx / .xls に対応。ファイルはサーバー側で解析し、APIキーをブラウザに渡しません。</p>
          <input type="file" accept=".xlsx,.xls" onChange={selectFile} className="mt-4 block w-full rounded-xl border p-3 text-sm" />
          {busy && !result && <p className="mt-3 text-sm text-teal-700">処理しています...</p>}
          {preview && <div className="mt-4 rounded-xl bg-slate-50 p-4 text-sm"><strong>{preview.fileName}</strong><p className="mt-1 text-slate-600">話者 {preview.speakerIds.length}人 / ASR {preview.transcriptRows}行 / 話者割当済み {preview.attributedRows}行</p><p className="mt-2 text-xs text-slate-500">シート: {preview.sheetNames.join("、")}</p></div>}
        </section>

        {preview && <section className="mt-5 rounded-2xl border bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold">2. 話者とプレイヤーを対応付け</h2>
          <p className="mt-2 text-sm text-slate-600">ExcelのSpeaker IDと参加者名を正しく対応させてください。</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {preview.speakerIds.map((id) => <label key={id} className="rounded-xl border p-3"><span className="mb-2 block text-xs font-bold text-slate-500">{id}</span><input value={mapping[id] ?? ""} onChange={(e) => setMapping((current) => ({ ...current, [id]: e.target.value }))} maxLength={30} className="w-full rounded-lg border px-3 py-2" /></label>)}
          </div>
          <button onClick={analyze} disabled={busy} className="mt-5 w-full rounded-xl bg-teal-700 px-5 py-3 font-bold text-white disabled:opacity-50">{busy ? "GPT-6.2 Astraで分析中..." : "社会人基礎力・おすすめロールを分析"}</button>
          {busy && <p className="mt-2 text-center text-xs text-slate-500">発言内容と会話指標を照合しています。</p>}
        </section>}

        {error && <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</p>}

        {result && <section className="mt-8">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold tracking-widest text-teal-700">ANALYSIS RESULT</p><h2 className="mt-1 text-2xl font-bold">分析結果</h2></div><span className="rounded-full bg-slate-200 px-3 py-1 text-xs">{result.model}</span></div>
          <p className="mb-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">{result.disclaimer}</p>
          <p className="mb-5 text-xs leading-5 text-slate-500">社会人基礎力は1〜5点で評価します。証拠不足は「保留」とし、1点とは区別します。ロールの適性指標は今回の会話での行動との適合度であり、確率や能力の百分率ではありません。</p>
          <div className="mb-5 rounded-2xl border bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div><p className="text-xs font-bold tracking-widest text-teal-700">GROUP SCORE</p><h3 className="mt-1 text-xl font-bold">グループスコア</h3></div>
              <div className="text-right">{result.groupScore.total === null ? <p className="text-sm font-semibold text-amber-700">総合点は算出できません</p> : <p className="text-3xl font-bold text-teal-700">{result.groupScore.total}<span className="text-base text-slate-500"> / 100</span></p>}<p className="text-xs text-slate-500">評価項目 {result.groupScore.evaluatedDimensionCount}/4</p></div>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {result.groupScore.dimensions.map((dimension) => <div key={dimension.name} className="rounded-xl border p-3">
                <div className="flex items-center justify-between gap-2"><h4 className="font-semibold">{dimension.name}</h4><b>{dimension.score === null ? "保留" : dimension.score + " / 25"}</b></div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full bg-teal-600" style={{ width: (dimension.score === null ? 0 : dimension.score / 25 * 100) + "%" }} /></div>
                <p className="mt-2 text-xs leading-5 text-slate-600">{dimension.reason}</p>
              </div>)}
            </div>
            <p className="mt-3 text-xs text-slate-500">協調性・議論の活発さ・議論の発展性・議論の整理力を各25点満点で評価します。根拠不足の項目は保留とし、4項目すべて評価できた場合のみ合計点を表示します。</p>
          </div>
          {result.overallNotes.length > 0 && <div className="mb-5 rounded-2xl border bg-white p-5"><h3 className="font-bold">グループ全体へのメモ</h3><ul className="mt-2 list-disc pl-5 text-sm">{result.overallNotes.map((note, i) => <li key={i}>{note}</li>)}</ul></div>}
          <div className="space-y-5">
            {result.players.map((player) => <article key={player.speakerId} className="rounded-2xl border bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b pb-4"><div><p className="text-xs font-bold text-slate-500">{player.speakerId}</p><h3 className="mt-1 text-xl font-bold">{player.playerName}</h3><p className="mt-2 max-w-3xl text-sm leading-6 text-slate-700">{player.summary}</p></div><div className="text-right"><p className="text-xs text-slate-500">個人スコア</p><p className="text-3xl font-bold text-blue-700">{player.individualScore === null ? "算出不可" : <>{player.individualScore}<span className="text-sm text-slate-500"> / 100</span></>}</p><p className="text-xs text-slate-500">評価済み {player.evaluatedSkillCount}/12項目</p><p className="mt-2 text-xs text-slate-500">ASR紐づけ {player.dataQuality.asrSegmentCount}件</p><p className="mt-1 text-xs text-slate-500">Hylable発話時間集計 {((player.dataQuality.totalDurationMsec || 0) / 1000).toFixed(1)}秒</p><p className="mt-1 text-xs text-slate-500">データ状態: {player.dataQuality.status === "check" ? "要確認" : player.dataQuality.status === "sparse" ? "発言データ少" : "通常"}</p></div></div>
              {player.dataQuality.warning && <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-900">{player.dataQuality.warning}</p>}
              <div className="mt-5"><h4 className="font-bold">おすすめロール（最大3件）</h4><p className="mt-1 text-xs text-slate-500">今回の会話で観察できた行動との適合度を示す参考指標です。</p>{player.recommendedRoles.length ? <div className="mt-3 grid gap-3 md:grid-cols-3">{player.recommendedRoles.map((role, i) => <div key={role.name} className="rounded-xl border border-teal-100 bg-teal-50 p-4"><p className="text-xs font-bold text-teal-800">第{i + 1}候補 · 適性指標 {role.score}/100</p><h5 className="mt-1 text-lg font-bold">{role.name}</h5><p className="mt-2 text-xs leading-5 text-slate-700">{role.reason}</p></div>)}</div> : <p className="mt-2 text-sm text-slate-500">根拠不足のため判定できません。</p>}</div>
              <div className="mt-6"><h4 className="font-bold">社会人基礎力 12項目</h4><div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{player.skills.map((skill) => <div key={skill.name} className="rounded-xl border p-3"><div className="flex items-center justify-between gap-2"><span className="text-sm font-semibold">{skill.name}</span><b className="text-sm">{skill.score === null ? "保留" : skill.score.toFixed(1) + "/5"}</b></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full bg-teal-600" style={{ width: (skill.score === null ? 0 : skill.score / 5 * 100) + "%" }} /></div><p className="mt-2 text-xs leading-5 text-slate-600">{skill.reason}</p><p className="mt-1 text-[11px] text-slate-400">確信度: {skill.confidence === "high" ? "高" : skill.confidence === "medium" ? "中" : "低"}</p>{skill.evidence.map((ev, i) => <blockquote key={i} className="mt-2 border-l-2 border-teal-300 pl-2 text-xs leading-5 text-slate-700">「{ev.quote}」{ev.startSec !== null && <span className="ml-1 text-slate-400">({ev.startSec.toFixed(1)}秒)</span>}</blockquote>)}</div>)}</div></div>
              {player.growthAdvice.length > 0 && <div className="mt-5 rounded-xl bg-slate-50 p-4"><h4 className="text-sm font-bold">次回に試せること</h4><ul className="mt-2 list-disc pl-5 text-sm text-slate-700">{player.growthAdvice.map((advice, i) => <li key={i}>{advice}</li>)}</ul></div>}
            </article>)}
          </div>
        </section>}
        <footer className="py-8 text-center text-xs text-slate-400">PBL2-HC · 会話中の観察に基づく振り返り支援</footer>
      </div>
    </main>
  );
}
