"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { startNewGameLog } from "../game/game-log";

const problemId = "problem001";

export default function Home() {
    const [playerCount, setPlayerCount] = useState(3);
    const [isHowToOpen, setIsHowToOpen] = useState(false);
    const router = useRouter();

    function handleStartGame() {
        sessionStorage.setItem("playerCount", String(playerCount));
        startNewGameLog(problemId);
        router.push("/game");
    }

    return (
        <main className="min-h-screen bg-slate-100 px-4 py-8 text-slate-900">
            <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-5xl flex-col">
                <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <p className="text-xs font-bold tracking-widest text-teal-700">PBL2-HC / TURTLE DISCUSSION</p>
                        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">TURTLE DISCUSSION</h1>
                        <p className="mt-2 text-sm text-slate-600">みんなで話し合い、謎を解き明かそう</p>
                    </div>
                    <button
                        type="button"
                        onClick={() => setIsHowToOpen(true)}
                        className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-teal-500 hover:text-teal-700"
                    >
                        遊び方
                    </button>
                </header>

                <section className="mx-auto my-auto w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                    <div className="mb-6 text-center">
                        <p className="text-xs font-bold tracking-widest text-teal-700">LET'S SOLVE THE MYSTERY</p>
                        <h2 className="mt-2 text-2xl font-bold">ゲームを始める</h2>
                        <p className="mt-2 text-sm leading-6 text-slate-600">
                            プレイヤー人数を選択して、みんなで推理を始めましょう。
                        </p>
                    </div>

                    <div className="space-y-3">
                        <label htmlFor="playerCount" className="block text-sm font-semibold text-slate-700">
                            プレイヤー人数
                        </label>
                        <select
                            id="playerCount"
                            value={playerCount}
                            onChange={(event) => setPlayerCount(Number(event.target.value))}
                            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-200"
                        >
                            {[2, 3, 4, 5, 6, 7, 8].map((count) => (
                                <option key={count} value={count}>{count}人</option>
                            ))}
                        </select>
                        <button
                            type="button"
                            onClick={handleStartGame}
                            className="w-full rounded-xl bg-teal-700 px-5 py-3 font-bold text-white shadow-sm transition hover:bg-teal-800 active:scale-[0.99]"
                        >
                            ゲーム開始
                        </button>
                        <Link
                            href="/analysis"
                            className="block rounded-xl border border-slate-200 px-5 py-3 text-center text-sm font-semibold text-teal-700 transition hover:border-teal-300 hover:bg-teal-50"
                        >
                            プレイヤー分析（Excelインポート）
                        </Link>
                    </div>
                </section>

                <footer className="pt-8 text-center text-xs text-slate-400">
                    PBL2-HC · TURTLE DISCUSSION
                </footer>
            </div>

            {isHowToOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
                    onClick={() => setIsHowToOpen(false)}
                >
                    <div
                        className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl sm:p-8"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="howto-title"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="mb-6 flex items-center justify-between gap-4">
                            <div>
                                <p className="text-xs font-bold tracking-widest text-teal-700">HOW TO PLAY</p>
                                <h2 id="howto-title" className="mt-1 text-2xl font-bold">遊び方</h2>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsHowToOpen(false)}
                                aria-label="閉じる"
                                className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 text-xl text-slate-500 transition hover:bg-slate-100"
                            >
                                ×
                            </button>
                        </div>

                        <section className="mb-4 rounded-xl border border-slate-200 bg-slate-50 p-5">
                            <h3 className="font-bold">01　ゲームについて</h3>
                            <p className="mt-3 text-sm leading-7 text-slate-700">
                                AIゲームマスターに質問しながら、不思議な問題の真相を推理するゲームです。
                                みんなで意見を出し合い、答えを見つけましょう。
                            </p>
                        </section>

                        <section className="rounded-xl border border-slate-200 bg-white p-5">
                            <h3 className="font-bold">02　ゲームの流れ</h3>
                            <ol className="mt-4 space-y-3">
                                <li className="flex gap-3 rounded-lg bg-slate-50 p-4">
                                    <span className="font-bold text-teal-700">01</span>
                                    <div>
                                        <p className="font-semibold">問題文を確認する</p>
                                        <p className="mt-1 text-sm leading-6 text-slate-600">みんなで問題の内容を読みます。</p>
                                    </div>
                                </li>
                                <li className="flex gap-3 rounded-lg bg-slate-50 p-4">
                                    <span className="font-bold text-teal-700">02</span>
                                    <div>
                                        <p className="font-semibold">AIに質問する</p>
                                        <p className="mt-1 text-sm leading-6 text-slate-600">「はい」「いいえ」などの回答を手掛かりに推理します。</p>
                                    </div>
                                </li>
                                <li className="flex gap-3 rounded-lg bg-slate-50 p-4">
                                    <span className="font-bold text-teal-700">03</span>
                                    <div>
                                        <p className="font-semibold">結果を確認する</p>
                                        <p className="mt-1 text-sm leading-6 text-slate-600">問題の真相と、プレイヤー分析画面を確認します。</p>
                                    </div>
                                </li>
                            </ol>
                        </section>
                    </div>
                </div>
            )}
        </main>
    );
}