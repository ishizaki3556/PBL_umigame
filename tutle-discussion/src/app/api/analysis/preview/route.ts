import { NextRequest, NextResponse } from "next/server";
import { parseWorkbook } from "../../../../lib/analysis/excel";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return NextResponse.json({ error: "Excelファイルを選択してください。" }, { status: 400 });
    if (!/\.(xlsx|xls)$/i.test(file.name)) return NextResponse.json({ error: "対応形式は .xlsx / .xls です。" }, { status: 400 });
    if (file.size > 15 * 1024 * 1024) return NextResponse.json({ error: "ファイルサイズは15MB以下にしてください。" }, { status: 413 });
    const parsed = parseWorkbook(Buffer.from(await file.arrayBuffer()));
    const asrName = Object.keys(parsed.sheets).find((name) => /asr/i.test(name));
    const rows = asrName ? parsed.sheets[asrName] : [];
    return NextResponse.json({
      fileName: file.name,
      speakerIds: parsed.speakerIds,
      sheetNames: Object.keys(parsed.sheets),
      transcriptRows: rows.length,
      attributedRows: rows.filter((row) => String(row.actor ?? "").trim()).length,
    });
  } catch (error) {
    console.error("Excel preview error:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Excelファイルを読み込めませんでした。" }, { status: 400 });
  }
}
