import { NextRequest, NextResponse } from "next/server";
import { makeConversationMetrics, makeSpeakerMetrics, parseWorkbook } from "../../../lib/analysis/excel";

export const maxDuration = 120;

const ROLES = [
  { name: "リーダー", skills: ["主体性", "働きかけ力", "実行力"], description: "チームの目標を明確にし、話し合いを前に進める。" },
  { name: "ファシリテーター", skills: ["傾聴力", "柔軟性", "状況把握力"], description: "全員の意見を聞き、話し合いを円滑に進める。" },
  { name: "探求者", skills: ["課題発見力", "創造力", "傾聴力"], description: "疑問点を見つけ、多角的に問題を深く考える。" },
  { name: "アイデアマン", skills: ["主体性", "創造力", "状況把握力"], description: "新しい視点や仮説を提案する。" },
  { name: "アナリスト", skills: ["課題発見力", "計画力", "規律性"], description: "情報を整理し、根拠に基づいて論理的に考える。" },
  { name: "オーガナイザー", skills: ["計画力", "発信力", "状況把握力"], description: "議論の状況と情報を整理し、次の行動を明確にする。" },
  { name: "スポークスパーソン", skills: ["働きかけ力", "発信力", "柔軟性"], description: "チームの考えを伝え、意見交換を促す。" },
  { name: "サポーター", skills: ["傾聴力", "規律性", "ストレスコントロール力"], description: "他者の意見を受け止め、協力しやすい環境を支える。" },
];
const SKILLS = [
  "主体性", "働きかけ力", "実行力", "課題発見力", "計画力", "創造力",
  "発信力", "傾聴力", "柔軟性", "状況把握力", "規律性", "ストレスコントロール力",
];

function getOutputText(data: Record<string, unknown>): string {
  if (typeof data.output_text === "string") return data.output_text;
  const output = Array.isArray(data.output) ? data.output : [];
  for (const item of output) {
    if (!item || typeof item !== "object") continue;
    const content = (item as { content?: unknown }).content;
    if (!Array.isArray(content)) continue;
    for (const part of content) {
      if (part && typeof part === "object" && typeof (part as { text?: unknown }).text === "string") return (part as { text: string }).text;
    }
  }
  throw new Error("AIの応答から分析結果を読み取れませんでした。");
}

function clamp(value: unknown, min: number, max: number): number {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(min, Math.min(max, number)) : min;
}

function normalize(raw: Record<string, unknown>, speakers: ReturnType<typeof makeSpeakerMetrics>) {
  const rawPlayers = Array.isArray(raw.players) ? raw.players : [];
  const players = speakers.map((speaker) => {
    const player = rawPlayers.find((item) => item && typeof item === "object" && (item as { speakerId?: string }).speakerId === speaker.speakerId) as Record<string, unknown> | undefined;
    const rawSkills = Array.isArray(player?.skills) ? player.skills : [];
    const skills = SKILLS.map((name) => {
      const item = rawSkills.find((entry) => entry && typeof entry === "object" && (entry as { name?: string }).name === name) as Record<string, unknown> | undefined;
      const insufficient = item?.status === "insufficient" || item?.score === null || item?.score === undefined;
      return {
        name,
        score: insufficient ? null : Math.round(clamp(item?.score, 1, 5) * 10) / 10,
        status: insufficient ? "insufficient" : "evaluated",
        reason: String(item?.reason ?? "評価根拠が十分に得られませんでした。"),
        evidence: (Array.isArray(item?.evidence) ? item.evidence : []).slice(0, 3).map((entry) => {
          const evidence = entry as Record<string, unknown>;
          return { quote: String(evidence.quote ?? ""), startSec: evidence.startSec == null ? null : clamp(evidence.startSec, 0, 100000) };
        }).filter((entry) => entry.quote),
        confidence: ["high", "medium", "low"].includes(String(item?.confidence)) ? String(item?.confidence) : "low",
      };
    });
    const roles = (Array.isArray(player?.recommendedRoles) ? player.recommendedRoles : [])
      .filter((item) => item && typeof item === "object")
      .map((item) => item as Record<string, unknown>)
      .filter((item) => ROLES.some((role) => role.name === item.name))
      .slice(0, 3)
      .map((item) => ({
        name: String(item.name),
        score: Math.round(clamp(item.score, 0, 100)),
        reason: String(item.reason ?? ""),
        description: ROLES.find((role) => role.name === item.name)?.description ?? "",
      }));
    const evaluatedSkills = skills.filter((skill) => skill.score !== null);
    const individualScore = evaluatedSkills.length
      ? Math.round((evaluatedSkills.reduce((sum, skill) => sum + (skill.score as number), 0) / evaluatedSkills.length) * 20)
      : null;
    return {
      speakerId: speaker.speakerId,
      playerName: speaker.playerName,
      summary: String(player?.summary ?? "今回のデータから十分な特徴を抽出できませんでした。"),
      skills,
      individualScore,
      evaluatedSkillCount: evaluatedSkills.length,
      recommendedRoles: roles,
      growthAdvice: Array.isArray(player?.growthAdvice) ? player.growthAdvice.map(String).slice(0, 3) : [],
      dataQuality: (() => {
        const durationMsec = Number(speaker.totalDurationMsec) || 0;
        const hasDurationMismatch = durationMsec >= 10000 && speaker.asrSegmentCount < 3;
        const isSparse = speaker.asrSegmentCount < 3;
        return {
          asrSegmentCount: speaker.asrSegmentCount,
          totalDurationMsec: durationMsec,
          status: hasDurationMismatch ? "check" : isSparse ? "sparse" : "ok",
          warning: hasDurationMismatch
            ? "Hylableの発話時間集計値に対してASRの話者割当が少ないため、話者認識または文字起こしの不整合の可能性があります。音声や元データで確認してください。"
            : isSparse
              ? "話者に紐づく文字起こしが少ないため、発言内容に基づく評価は参考値です。"
              : null,
        };
      })(),
    };
  });
  const rawGroupScore = raw.groupScore && typeof raw.groupScore === "object" ? raw.groupScore as Record<string, unknown> : {};
  const dimensionNames = ["協調性", "議論の活発さ", "議論の発展性", "議論の整理力"];
  const groupDimensions = dimensionNames.map((name) => {
    const item = rawGroupScore[name] && typeof rawGroupScore[name] === "object" ? rawGroupScore[name] as Record<string, unknown> : {};
    const score = item.score === null || item.score === undefined || item.score === "" ? null : Math.round(clamp(item.score, 0, 25));
    return { name, score, reason: String(item.reason ?? "評価根拠が十分に得られませんでした。") };
  });
  const groupScore = {
    dimensions: groupDimensions,
    total: groupDimensions.every((item) => item.score !== null)
      ? groupDimensions.reduce((sum, item) => sum + (item.score as number), 0)
      : null,
    evaluatedDimensionCount: groupDimensions.filter((item) => item.score !== null).length,
  };
  return {
    model: process.env.OPENAI_MODEL || "gpt-6.2-astra",
    groupScore,
    players,
    overallNotes: Array.isArray(raw.overallNotes) ? raw.overallNotes.map(String).slice(0, 5) : [],
    disclaimer: "これは1回のゲーム中の行動に基づく振り返りであり、本人の性格や恒常的な能力を断定するものではありません。",
  };
}

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) return NextResponse.json({ error: "OPENAI_API_KEY が設定されていません。.env.local を確認してください。" }, { status: 500 });

    const form = await request.formData();
    const file = form.get("file");
    const mappingValue = form.get("mapping");
    if (!(file instanceof File) || typeof mappingValue !== "string") return NextResponse.json({ error: "Excelファイルと話者の対応付けが必要です。" }, { status: 400 });
    if (!/\.(xlsx|xls)$/i.test(file.name) || file.size > 15 * 1024 * 1024) return NextResponse.json({ error: "15MB以下の .xlsx / .xls ファイルを指定してください。" }, { status: 400 });

    const mapping = JSON.parse(mappingValue) as Record<string, string>;
    const parsed = parseWorkbook(Buffer.from(await file.arrayBuffer()));
    for (const id of parsed.speakerIds) if (!mapping[id]?.trim()) return NextResponse.json({ error: id + " のプレイヤー名が未設定です。" }, { status: 400 });

    const speakers = makeSpeakerMetrics(parsed.sheets, parsed.speakerIds, mapping);
    const conversationMetrics = makeConversationMetrics(parsed.sheets);
    const transcript = Object.entries(parsed.sheets)
      .filter(([name]) => /asr/i.test(name))
      .flatMap(([, rows]) => rows)
      .map((row) => ({ startSec: row["begin[sec]"] ?? row.begin ?? null, endSec: row["end[sec]"] ?? row.end ?? null, speaker: row.actor ?? null, text: String(row.text ?? "").trim() }))
      .filter((row) => row.text);

    const evaluation = {
      task: "ウミガメのスープのグループ会話を分析し、グループ全体のスコア、各プレイヤーの社会人基礎力12項目とおすすめロールを評価する。",
      rules: [
        "今回のゲーム中に観察できる行動だけを評価し、性格や普段の能力を断定しない。",
        "グループスコアは協調性・議論の活発さ・議論の発展性・議論の整理力の4項目を各0〜25点で評価する。各項目は独立して採点し、合計100点。会話内容と会話指標の両方を参照し、発話量だけを活発さや協調性の高さとみなさない。",
        "グループスコアは個人の能力評価ではなく、今回のグループの話し合いの進め方を評価する。十分なデータがない項目はscore:nullとし、合計点も4項目すべて評価できた場合だけ算出できるようにする。",
        "グループ評価の理由は、具体的な会話の特徴やExcel指標に基づいて簡潔に説明する。根拠がない数値や行動を作らない。",
        "発言時間や発言回数が多いだけで高得点にしない。短い発言でも有効な質問、他者の意見の発展、論理的な指摘を評価する。",
        "話者IDに紐づいた発言だけを個人の根拠にする。話者不明の発言を誰かに帰属させない。",
        "根拠発言を短く正確に引用し、元データに存在する開始秒を使う。引用や時刻を創作しない。",
        "根拠不足は score:null、status:insufficient とする。証拠が少ないことを1点に置き換えない。1〜5点は今回の会話で観察できた行動の強さを表す。1点=該当行動がほぼ確認できない、2点=限定的または曖昧に確認できる、3点=明確に確認できる、4点=複数回または効果的に確認できる、5点=特に顕著で議論への貢献が明確。評価対象の行動を観察できない場合は点数を付けずnullにする。",
        "規律性、ストレスコントロール力、計画力など直接観察しにくい項目は慎重に扱う。",
        "おすすめロールは重複可。チーム内で役割を無理に一人ずつ割り当てない。根拠が薄いロールは返さず、最大3件まで根拠の強い順に返す。ロールスコア0〜100は今回の会話で観察できた行動との相対的な適合度を示す参考指標であり、確率・百分率・本人の絶対的な能力評価ではない。",
      ],
      skills: {
        "前に踏み出す力": { "主体性": "自分から考え、発言や行動を始める", "働きかけ力": "他者に質問・提案し、参加や協力を促す", "実行力": "仮説を具体的な質問や検証に移す" },
        "考え抜く力": { "課題発見力": "矛盾、未確認情報、重要な疑問点を見つける", "計画力": "情報や推理の順序を整理し、次の進め方を示す", "創造力": "新しい視点や仮説を生み出す" },
        "チームで働く力": { "発信力": "考えや根拠を分かりやすく伝える", "傾聴力": "他者の発言を受け止め、内容を踏まえて応答する", "柔軟性": "新しい情報に応じて仮説や考えを修正する", "状況把握力": "議論全体や他者の参加状況を捉えて発言する", "規律性": "共有した進め方やルールを守る行動が観察できる", "ストレスコントロール力": "行き詰まりや意見の違いに落ち着いて対応する様子が観察できる" },
      },
      roles: ROLES,
      players: speakers,
      conversationMetrics,
      transcript,
      outputShape: {
        groupScore: {
          "協調性": { score: "0〜25またはnull", reason: "根拠" },
          "議論の活発さ": { score: "0〜25またはnull", reason: "根拠" },
          "議論の発展性": { score: "0〜25またはnull", reason: "根拠" },
          "議論の整理力": { score: "0〜25またはnull", reason: "根拠" },
        },
        overallNotes: ["グループ全体へのメモ最大5件"],
        players: [{ speakerId: "入力にあるSpeaker ID", summary: "今回の行動要約", skills: [{ name: "項目名", score: "1〜5またはnull", status: "evaluatedまたはinsufficient", reason: "評価理由", evidence: [{ quote: "実際の発言", startSec: "開始秒またはnull" }], confidence: "high/medium/low" }], recommendedRoles: [{ name: "定義済みロール", score: "0〜100", reason: "根拠" }], growthAdvice: ["次回試せる行動最大3件"] }],
      },
    };

    const model = process.env.OPENAI_MODEL || "gpt-6.2-astra";
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        reasoning: { effort: "medium" },
        input: [
          { role: "system", content: [{ type: "input_text", text: "あなたは会話行動の評価者です。指定されたJSONだけを返し、観察できないことを推測で補わないでください。" }] },
          { role: "user", content: [{ type: "input_text", text: JSON.stringify(evaluation) }] },
        ],
        text: { format: { type: "json_object" } },
        max_output_tokens: 9000,
      }),
    });
    const data = await response.json() as Record<string, unknown>;
    if (!response.ok) {
      console.error("OpenAI API error:", data);
      const apiError = data.error && typeof data.error === "object" ? String((data.error as { message?: unknown }).message ?? "OpenAI API request failed") : "OpenAI API request failed";
      return NextResponse.json({ error: apiError }, { status: response.status });
    }
    return NextResponse.json(normalize(JSON.parse(getOutputText(data)), speakers));
  } catch (error) {
    console.error("Player analysis error:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "分析中にエラーが発生しました。" }, { status: 500 });
  }
}
