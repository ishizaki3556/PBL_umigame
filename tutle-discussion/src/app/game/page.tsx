"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { appendQuestionLog, ensureGameLog } from "../../game/game-log";
import { useGameLog } from "../../game/use-game-log";

const problemId = "problem001";

export default function GamePage() {
    const [title, setTitle] = useState("");
    const [problem, setProblem] = useState("");
    const [question, setQuestion] = useState("");
    const gameLog = useGameLog();
    const history = gameLog?.questions ?? [];
    const [loadingProblem, setLoadingProblem] = useState(true);
    const [loadingQuestion, setLoadingQuestion] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        ensureGameLog(problemId);
    }, []);

    useEffect(() => {
        async function loadProblem() {
            try {
                setLoadingProblem(true);
                setError("");
                const response = await fetch(
                    "/api/problems/" + encodeURIComponent(problemId),
                    { cache: "no-store" }
                );
                const data = await response.json();
                if (!response.ok) {
                    throw new Error(data.detail || data.error || "問題の読み込みに失敗しました。");
                }
                setTitle(data.title);
                setProblem(data.question);
            } catch (caughtError) {
                console.error("問題読み込みエラー:", caughtError);
                setError(caughtError instanceof Error ? caughtError.message : "問題の読み込みに失敗しました。");
            } finally {
                setLoadingProblem(false);
            }
        }
        loadProblem();
    }, []);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const trimmedQuestion = question.trim();
        if (!trimmedQuestion || loadingQuestion || loadingProblem) return;

        try {
            setLoadingQuestion(true);
            setError("");
            const response = await fetch("/api/ask", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ problemId, question: trimmedQuestion }),
            });
            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.error || "AIとの通信に失敗しました。");
            }
            appendQuestionLog(problemId, {
                question: trimmedQuestion,
                answer: data.answer,
            });
            setQuestion("");
        } catch (caughtError) {
            console.error("質問処理エラー:", caughtError);
            setError(caughtError instanceof Error ? caughtError.message : "AIとの通信に失敗しました。");
        } finally {
            setLoadingQuestion(false);
        }
    }

    return (
        <main className="min-h-screen bg-slate-100 px-4 py-8 text-slate-900">
            <div className="mx-auto max-w-5xl">
                <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <p className="text-xs font-bold tracking-widest text-teal-700">PBL2-HC / YES-NO MYSTERY</p>
                        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">TURTLE DISCUSSION</h1>
                        <p className="mt-2 text-sm text-slate-600">AIゲームマスターに質問して、謎を解き明かそう</p>
                    </div>
                    <Link href="/" className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-teal-500 hover:text-teal-700">
                        トップへ戻る
                    </Link>
                </header>

                <section className="mb-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
                    <div className="mb-5 flex items-center gap-3">
                        <span className="text-xs font-bold tracking-widest text-teal-700">01</span>
                        <h2 className="text-xl font-bold">{loadingProblem ? "読み込み中..." : title}</h2>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-5 text-sm leading-7 text-slate-800 sm:p-6">
                        {loadingProblem ? "問題を読み込んでいます..." : problem}
                    </div>
                </section>

                <section className="mb-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
                    <div className="mb-5 flex items-center gap-3">
                        <span className="text-xs font-bold tracking-widest text-teal-700">02</span>
                        <h2 className="text-xl font-bold">質問する</h2>
                    </div>
                    <form onSubmit={handleSubmit}>
                        <div className="flex flex-col gap-3 sm:flex-row">
                            <input
                                type="text"
                                value={question}
                                onChange={(event) => setQuestion(event.target.value)}
                                placeholder="質問を入力してください"
                                disabled={loadingProblem || loadingQuestion}
                                className="min-w-0 flex-1 rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-200 disabled:bg-slate-100"
                            />
                            <button
                                type="submit"
                                disabled={loadingProblem || loadingQuestion || !question.trim()}
                                className="rounded-xl bg-teal-700 px-6 py-3 font-bold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50 sm:min-w-32"
                            >
                                {loadingQuestion ? "確認中..." : "質問する"}
                            </button>
                        </div>
                    </form>

                    {error && (
                        <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                            {error}
                        </p>
                    )}

                    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-600">
                        <span>回答：</span>
                        <span className="font-semibold text-teal-700">はい</span>
                        <span className="font-semibold text-rose-700">いいえ</span>
                        <span className="font-semibold text-slate-500">関係ありません</span>
                    </div>
                </section>

                <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
                    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <span className="text-xs font-bold tracking-widest text-teal-700">03</span>
                            <h2 className="text-xl font-bold">質問履歴</h2>
                        </div>
                        <span className="text-xs font-semibold tracking-wider text-slate-500">
                            {history.length} QUESTIONS
                        </span>
                    </div>

                    {history.length === 0 ? (
                        <div className="rounded-xl bg-slate-50 px-5 py-10 text-center">
                            <div className="mx-auto mb-3 grid h-11 w-11 place-items-center rounded-full bg-white text-xl font-semibold text-teal-700 shadow-sm">?</div>
                            <p className="font-semibold text-slate-800">まだ質問がありません</p>
                            <span className="mt-1 block text-sm text-slate-500">問題について質問してみましょう</span>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {history.map((item, index) => (
                                <div
                                    className="flex gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4"
                                    key={String(item.timestamp) + "-" + index}
                                >
                                    <div className="text-xs font-bold text-teal-700">
                                        {String(index + 1).padStart(2, "0")}
                                    </div>
                                    <div className="min-w-0">
                                        <p className="break-words font-semibold text-slate-900">{item.question}</p>
                                        <p className="mt-2 text-sm font-semibold text-teal-700">{item.answer}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
                    <Link href="/" className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-center text-sm font-semibold text-slate-700 transition hover:border-teal-500 hover:text-teal-700">
                        トップへ戻る
                    </Link>
                    <Link href="/result" className="rounded-xl bg-teal-700 px-5 py-3 text-center text-sm font-bold text-white transition hover:bg-teal-800">
                        結果画面へ進む
                    </Link>
                </div>
                <footer className="py-8 text-center text-xs text-slate-400">PBL2-HC · TURTLE DISCUSSION</footer>
            </div>
        </main>
    );
}
