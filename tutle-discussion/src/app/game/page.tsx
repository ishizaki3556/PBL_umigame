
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

    // 質問履歴は結果画面へ引き継ぐため、sessionStorageに保存して読み取る
    const gameLog = useGameLog();
    const history = gameLog?.questions ?? [];

    const [loadingProblem, setLoadingProblem] = useState(true);
    const [loadingQuestion, setLoadingQuestion] = useState(false);
    const [error, setError] = useState("");

    // ゲームログを用意する（再読み込みしても履歴が残る）
    useEffect(() => {
        ensureGameLog(problemId);
    }, []);

    // 問題を読み込む
    useEffect(() => {
        async function loadProblem() {
            try {
                setLoadingProblem(true);
                setError("");

                const response = await fetch(
                    `/api/problems/${encodeURIComponent(problemId)}`,
                    { cache: "no-store" }
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.detail ||
                            data.error ||
                            "問題の読み込みに失敗しました。"
                    );
                }

                setTitle(data.title);
                setProblem(data.question);
            } catch (caughtError) {
                console.error("問題読み込みエラー:", caughtError);

                setError(
                    caughtError instanceof Error
                        ? caughtError.message
                        : "問題の読み込みに失敗しました。"
                );
            } finally {
                setLoadingProblem(false);
            }
        }

        loadProblem();
    }, []);

    // 質問を送信する
    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        const trimmedQuestion = question.trim();

        if (!trimmedQuestion || loadingQuestion || loadingProblem) {
            return;
        }

        try {
            setLoadingQuestion(true);
            setError("");

            const response = await fetch("/api/ask", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    problemId,
                    question: trimmedQuestion,
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.error || "AIとの通信に失敗しました。"
                );
            }

            appendQuestionLog(problemId, {
                question: trimmedQuestion,
                answer: data.answer,
            });

            setQuestion("");
        } catch (caughtError) {
            console.error("質問処理エラー:", caughtError);

            setError(
                caughtError instanceof Error
                    ? caughtError.message
                    : "AIとの通信に失敗しました。"
            );
        } finally {
            setLoadingQuestion(false);
        }
    }

    return (
        <main className="page">
            <section className="game-container">
                <header className="header">
                    <div>
                        <p className="eyebrow">YES / NO MYSTERY</p>
                        <h1>TURTLE DISCUSSION</h1>
                        <p className="subtitle">
                            AIゲームマスターに質問して、謎を解き明かそう
                        </p>
                    </div>

                </header>

                {/* 問題文 */}
                <section className="problem-card">
                    <div className="section-heading">
                        <span className="section-number">01</span>
                        <h2>{loadingProblem ? "読み込み中..." : title}</h2>
                    </div>

                    <div className="problem-text">
                        {loadingProblem
                            ? "問題を読み込んでいます..."
                            : problem}
                    </div>
                </section>

                {/* 質問入力 */}
                <section className="question-card">
                    <div className="section-heading">
                        <span className="section-number">02</span>
                        <h2>質問する</h2>
                    </div>

                    <form onSubmit={handleSubmit}>
                        <div className="question-row">
                            <input
                                className="question-input"
                                type="text"
                                value={question}
                                onChange={(event) =>
                                    setQuestion(event.target.value)
                                }
                                placeholder="質問を入力してください"
                                disabled={loadingProblem || loadingQuestion}
                            />

                            <button
                                className="ask-button"
                                type="submit"
                                disabled={
                                    loadingProblem ||
                                    loadingQuestion ||
                                    !question.trim()
                                }
                            >
                                {loadingQuestion ? "確認中..." : "質問する"}
                            </button>
                        </div>
                    </form>

                    {error && (
                        <p className="error-message">{error}</p>
                    )}

                    <div className="answer-guide">
                        回答：
                        <span className="guide-item yes">はい</span>
                        <span className="guide-item no">いいえ</span>
                        <span className="guide-item other">
                            関係ありません
                        </span>
                    </div>
                </section>

                {/* 質問履歴 */}
                <section className="history-card">
                    <div className="section-heading history-heading">
                        <div className="heading-title">
                            <span className="section-number">03</span>
                            <h2>質問履歴</h2>
                        </div>

                        <span className="question-count">
                            {history.length} QUESTIONS
                        </span>
                    </div>

                    {history.length === 0 ? (
                        <div className="empty-history">
                            <div className="empty-icon">?</div>
                            <p>まだ質問がありません</p>
                            <span>問題について質問してみましょう</span>
                        </div>
                    ) : (
                        <div className="history-list">
                            {history.map((item, index) => (
                                <div
                                    className="history-item"
                                    key={`${item.timestamp}-${index}`}
                                >
                                    <div className="history-index">
                                        {String(index + 1).padStart(2, "0")}
                                    </div>

                                    <div className="history-content">
                                        <p className="history-question">
                                            {item.question}
                                        </p>
                                        <p className="history-answer">
                                            {item.answer}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                {/* 画面遷移 */}
                <div className="action-area">
                    <Link href="/" className="secondary-button">
                        トップへ戻る
                    </Link>

                    <Link href="/result" className="show-answer-button">
                        結果画面へ進む
                    </Link>
                </div>
            </section>
        </main>
    );
}
