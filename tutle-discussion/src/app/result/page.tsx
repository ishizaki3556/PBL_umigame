"use client";

import Link from "next/link";

export default function ResultPage() {
    return (
        <main className="page result-page">
            <div className="result-container">
                <header className="result-header">
                    <div>
                        <p className="eyebrow">TURTLE DISCUSSION</p>
                        <h1 className="result-title">分析結果</h1>
                    </div>
                </header>

                <section className="result-summary">
                    <p className="result-section-label">PLAYER ANALYSIS</p>
                    <h2>分析結果はまだありません</h2>
                    <p className="result-description">
                        現在、プレイヤー分析機能は一時停止しています。
                        HylableのExcelレポートをインポートする画面から、ファイルを選択できます。
                    </p>

                    <div className="result-actions">
                        <Link
                            href="/analysis"
                            className="ask-button result-retry-button"
                        >
                            Excelファイルをインポート
                        </Link>
                        <Link
                            href="/"
                            className="secondary-button result-home-button"
                        >
                            トップへ戻る
                        </Link>
                    </div>
                </section>

                <p className="result-footer">
                    TURTLE DISCUSSION
                </p>
            </div>
        </main>
    );
}
