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
        // 選択したプレイヤー人数を保存
        sessionStorage.setItem("playerCount", String(playerCount));

        // 前回のゲームログを消して、新しいログを作る
        startNewGameLog(problemId);

        // ゲーム画面へ移動
        router.push("/game");
    }

    return (
        <main className="page home-page">
            {/* 右上の「遊び方」ボタン */}
            <button
                className="howto-button"
                type="button"
                onClick={() => setIsHowToOpen(true)}
            >
                遊び方
            </button>

            {/* 中央のメインエリア */}
            <section className="home-center">
                <p className="eyebrow">TURTLE DISCUSSION</p>

                <h1 className="home-title">TURTLE DISCUSSION</h1>

                <p className="subtitle">
                    みんなで話し合い、謎を解き明かそう
                </p>

                <div className="player-select">
                    <label className="player-label" htmlFor="playerCount">
                        プレイヤー人数
                    </label>

                    <select
                        id="playerCount"
                        className="question-input player-input"
                        value={playerCount}
                        onChange={(event) =>
                            setPlayerCount(Number(event.target.value))
                        }
                    >
                        {[2, 3, 4, 5, 6, 7, 8].map((count) => (
                            <option key={count} value={count}>
                                {count}人
                            </option>
                        ))}
                    </select>

                    <button
                        className="ask-button start-button"
                        type="button"
                        onClick={handleStartGame}
                    >
                        ゲーム開始
                    </button>
                    <Link href="/analysis" className="mt-2 block text-center text-sm font-semibold text-teal-700 underline underline-offset-4">
                        プレイヤー分析（Excelインポート）
                    </Link>
                </div>
            </section>

            {/* 「遊び方」モーダル */}
            {isHowToOpen && (
                <div
                    className="modal-overlay"
                    onClick={() => setIsHowToOpen(false)}
                >
                    <div
                        className="modal-content"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="howto-title"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="modal-header">
                            <h2 id="howto-title">遊び方</h2>
                            <button
                                className="modal-close"
                                type="button"
                                onClick={() => setIsHowToOpen(false)}
                                aria-label="閉じる"
                            >
                                ×
                            </button>
                        </div>

                        <section className="problem-card">
                            <div className="section-heading">
                                <span className="section-number">01</span>
                                <h2>ゲームについて</h2>
                            </div>

                            <div className="problem-text">
                                AIゲームマスターに質問しながら、
                                不思議な問題の真相を推理するゲームです。
                                みんなで意見を出し合い、答えを見つけましょう。
                            </div>
                        </section>

                        <section className="history-card">
                            <div className="section-heading">
                                <span className="section-number">02</span>
                                <h2>ゲームの流れ</h2>
                            </div>

                            <div className="history-list">
                                <div className="history-item">
                                    <div className="history-index">01</div>
                                    <div className="history-content">
                                        <p className="history-question">
                                            問題文を確認する
                                        </p>
                                        <p className="history-answer">
                                            みんなで問題の内容を読みます。
                                        </p>
                                    </div>
                                </div>

                                <div className="history-item">
                                    <div className="history-index">02</div>
                                    <div className="history-content">
                                        <p className="history-question">
                                            AIに質問する
                                        </p>
                                        <p className="history-answer">
                                            質問への「はい」「いいえ」などの回答を手掛かりに推理します。
                                        </p>
                                    </div>
                                </div>

                                <div className="history-item">
                                    <div className="history-index">03</div>
                                    <div className="history-content">
                                        <p className="history-question">
                                            結果を確認する
                                        </p>
                                        <p className="history-answer">
                                            問題の真相と、スキル評価のデモ画面を確認します。
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </section>
                    </div>
                </div>
            )}
        </main>
    );
}