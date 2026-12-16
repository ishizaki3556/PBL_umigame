"use client";

import Link from "next/link";

export default function ResultPage() {
    return (
        <main className="min-h-screen bg-slate-100 px-4 py-8 text-slate-900">
            <div className="mx-auto max-w-5xl">
                <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <p className="text-xs font-bold tracking-widest text-teal-700">PBL2-HC / PLAYER ANALYSIS</p>
                        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">分析結果</h1>
                        <p className="mt-2 text-sm text-slate-600">TURTLE DISCUSSION のプレイ結果</p>
                    </div>
                    <Link href="/" className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-teal-500 hover:text-teal-700">
                        トップへ戻る
                    </Link>
                </header>

                <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                    <p className="text-xs font-bold tracking-widest text-teal-700">PLAYER ANALYSIS</p>
                    <h2 className="mt-2 text-2xl font-bold">分析結果はまだありません</h2>
                    <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-600">
                        現在、プレイヤー分析機能は一時停止しています。
                        HylableのExcelレポートをインポートする画面から、ファイルを選択できます。
                    </p>

                    <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                        <Link href="/analysis" className="rounded-xl bg-teal-700 px-5 py-3 text-center text-sm font-bold text-white transition hover:bg-teal-800">
                            Excelファイルをインポート
                        </Link>
                        <Link href="/" className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-center text-sm font-semibold text-slate-700 transition hover:border-teal-500 hover:text-teal-700">
                            トップへ戻る
                        </Link>
                    </div>
                </section>

                <footer className="py-8 text-center text-xs text-slate-400">
                    PBL2-HC · TURTLE DISCUSSION
                </footer>
            </div>
        </main>
    );
}