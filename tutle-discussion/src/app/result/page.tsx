
"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import ChatLog from "../../components/ChatLog";
import { startNewGameLog } from "../../game/game-log";
import { useGameLog } from "../../game/use-game-log";

type Skill = {
    name: string;
    score: number;
};

type Role = {
    name: string;
    skills: string[];
    description: string;
};

type PlayerResult = {
    skills: Skill[];
    roleName: string;
    roleScore: number;
    roleSkills: Skill[];
};

const problemId = "problem001";

// sessionStorageの変更を購読する
function subscribeToPlayerCount(callback: () => void) {
    window.addEventListener("playerCountChanged", callback);

    return () => {
        window.removeEventListener("playerCountChanged", callback);
    };
}

// ブラウザで保存されたプレイヤー人数を取得する
function getPlayerCountSnapshot() {
    const savedCount = sessionStorage.getItem("playerCount");
    const count = Number(savedCount);

    return Number.isInteger(count) && count >= 2 && count <= 8
        ? count
        : 3;
}

// サーバー側では初期値を3人とする
function getPlayerCountServerSnapshot() {
    return 3;
}

// デモ用の仮スコア。実際の分析結果ではありません。
const demoSkills: Skill[] = [
    { name: "主体性", score: 4 },
    { name: "働きかけ力", score: 3 },
    { name: "実行力", score: 4 },
    { name: "課題発見力", score: 4 },
    { name: "計画力", score: 4 },
    { name: "創造力", score: 3 },
    { name: "発信力", score: 3 },
    { name: "傾聴力", score: 3 },
    { name: "柔軟性", score: 3 },
    { name: "状況把握力", score: 3 },
    { name: "規律性", score: 4 },
    { name: "ストレスコントロール力", score: 4 },
];

// ○が付いているスキルを役職ごとに定義
const roles: Role[] = [
    {
        name: "リーダー",
        skills: ["主体性", "働きかけ力", "実行力"],
        description:
            "チームの目標を明確にし、メンバーを引っ張る役割です。積極的に行動し、話し合いを前に進めます。",
    },
    {
        name: "ファシリテーター",
        skills: ["傾聴力", "柔軟性", "状況把握力"],
        description:
            "全員の意見を聞き、話し合いを円滑に進める役割です。意見の偏りを防ぎ、メンバーが参加しやすい雰囲気を作ります。",
    },
    {
        name: "探求者",
        skills: ["課題発見力", "創造力", "傾聴力"],
        description:
            "疑問点を見つけ、さまざまな視点から問題を深く考える役割です。人の意見も参考にしながら、謎を解く手掛かりを探します。",
    },
    {
        name: "アイデアマン",
        skills: ["主体性", "創造力", "状況把握力"],
        description:
            "自由な発想で新しい考えや解決策を提案する役割です。状況を見ながら、行き詰まった話し合いに新たな視点を加えます。",
    },
    {
        name: "アナリスト",
        skills: ["課題発見力", "計画力", "規律性"],
        description:
            "情報を整理し、根拠に基づいて論理的に考える役割です。問題の条件や発言を分析し、推理の矛盾を見つけます。",
    },
    {
        name: "オーガナイザー",
        skills: ["計画力", "発信力", "状況把握力"],
        description:
            "話し合いの進行状況を把握し、情報や意見を整理する役割です。次に考えるべきことを明確にし、議論をまとめます。",
    },
    {
        name: "スポークスパーソン",
        skills: ["働きかけ力", "発信力", "柔軟性"],
        description:
            "チームの考えを分かりやすく伝え、他のメンバーとの意見交換を促す役割です。相手に合わせた伝え方で、議論を活発にします。",
    },
    {
        name: "サポーター",
        skills: ["傾聴力", "規律性", "ストレスコントロール力"],
        description:
            "メンバーの意見を受け止め、安心して話し合える環境を支える役割です。冷静さを保ちながら、チームの協力を促します。",
    },
];

// プレイヤーごとに異なるデモスコアを生成
function createPlayerSkills(playerIndex: number): Skill[] {
    return demoSkills.map((skill, skillIndex) => {
        const variation =
            ((playerIndex * 7 + skillIndex * 3) % 5) - 2;

        const score = Math.max(
            1,
            Math.min(5, skill.score + variation)
        );

        return {
            ...skill,
            score,
        };
    });
}

// 役職とスキルの相性を計算する
function calculateRoleScore(
    skills: Skill[],
    roleSkills: string[]
): number {
    const matchedSkills = skills.filter((skill) =>
        roleSkills.includes(skill.name)
    );

    if (matchedSkills.length === 0) {
        return 0;
    }

    const total = matchedSkills.reduce(
        (sum, skill) => sum + skill.score,
        0
    );

    return total / matchedSkills.length;
}

// プレイヤー全員におすすめ役職を割り当てる
function assignRoles(playerCount: number): PlayerResult[] {
    const players = Array.from(
        { length: playerCount },
        (_, index) => ({
            skills: createPlayerSkills(index),
        })
    );

    const candidates = players.flatMap((player, playerIndex) =>
        roles.map((role, roleIndex) => ({
            playerIndex,
            roleIndex,
            score: calculateRoleScore(
                player.skills,
                role.skills
            ),
        }))
    );

    // 相性が高い組み合わせから順番に割り当てる
    candidates.sort((a, b) => b.score - a.score);

    const assignedPlayers = new Set<number>();
    const assignedRoles = new Set<number>();

    const results: PlayerResult[] = players.map((player) => ({
        skills: player.skills,
        roleName: "",
        roleScore: 0,
        roleSkills: [],
    }));

    for (const candidate of candidates) {
        if (
            assignedPlayers.has(candidate.playerIndex) ||
            assignedRoles.has(candidate.roleIndex)
        ) {
            continue;
        }

        const selectedRole = roles[candidate.roleIndex];
        const playerSkills = players[candidate.playerIndex].skills;

        results[candidate.playerIndex] = {
            ...results[candidate.playerIndex],
            roleName: selectedRole.name,
            roleScore: candidate.score,
            roleSkills: playerSkills.filter((skill) =>
                selectedRole.skills.includes(skill.name)
            ),
        };

        assignedPlayers.add(candidate.playerIndex);
        assignedRoles.add(candidate.roleIndex);

        if (assignedPlayers.size === playerCount) {
            break;
        }
    }

    return results;
}

export default function ResultPage() {
    const playerCount = useSyncExternalStore(
        subscribeToPlayerCount,
        getPlayerCountSnapshot,
        getPlayerCountServerSnapshot
    );

    // ゲーム画面で記録した質問・会話ログ
    const gameLog = useGameLog();
    const logCount = gameLog
        ? gameLog.questions.length + gameLog.conversationLogs.length
        : 0;

    const [problemTitle, setProblemTitle] = useState("");
    const [problem, setProblem] = useState("");
    const [answer, setAnswer] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        async function loadResult() {
            try {
                setLoading(true);
                setError("");

                // 問題文と真相を既存のAPIから取得
                const [problemResponse, answerResponse] =
                    await Promise.all([
                        fetch(
                            `/api/problems/${encodeURIComponent(problemId)}`,
                            { cache: "no-store" }
                        ),
                        fetch(
                            `/api/problems/${encodeURIComponent(problemId)}/answer`,
                            { cache: "no-store" }
                        ),
                    ]);

                const problemData = await problemResponse.json();
                const answerData = await answerResponse.json();

                if (!problemResponse.ok) {
                    throw new Error(
                        problemData.error ||
                            problemData.detail ||
                            "問題の取得に失敗しました。"
                    );
                }

                if (!answerResponse.ok) {
                    throw new Error(
                        answerData.error ||
                            "問題の真相を取得できませんでした。"
                    );
                }

                setProblemTitle(problemData.title);
                setProblem(problemData.question);
                setAnswer(answerData.answer);
            } catch (caughtError) {
                console.error("結果読み込みエラー:", caughtError);

                setError(
                    caughtError instanceof Error
                        ? caughtError.message
                        : "結果の読み込みに失敗しました。"
                );
            } finally {
                setLoading(false);
            }
        }

        loadResult();
    }, []);

    // 各プレイヤーのスキルとおすすめ役職を計算
    const playerResults = assignRoles(playerCount);

    return (
        <main className="page result-page">
            <div className="result-container">
                {/* ヘッダー */}
                <header className="result-header">
                    <div>
                        <p className="eyebrow">TURTLE DISCUSSION</p>
                        <h1 className="result-title">ゲーム結果</h1>
                    </div>

                    <span className="result-demo-badge">DEMO</span>
                </header>

                {/* ゲーム情報 */}
                <section className="result-summary">
                    <p className="result-section-label">
                        GAME SUMMARY
                    </p>

                    <h2>お疲れさまでした！</h2>

                    <div className="result-info-grid">
                        <div className="result-info-item">
                            <span>参加人数</span>
                            <strong>{playerCount}人</strong>
                        </div>

                        <div className="result-info-item">
                            <span>問題</span>
                            <strong>
                                {loading ? "読み込み中..." : problemTitle}
                            </strong>
                        </div>
                    </div>
                </section>

                {/* 問題の真相 */}
                <section className="result-card">
                    <div className="section-heading">
                        <span className="section-number">01</span>
                        <h2>問題の真相</h2>
                    </div>

                    {loading ? (
                        <p className="result-muted">
                            問題の真相を読み込んでいます...
                        </p>
                    ) : error ? (
                        <p className="error-message">{error}</p>
                    ) : (
                        <>
                            <div className="result-problem">
                                <p className="result-small-label">
                                    QUESTION
                                </p>
                                <p>{problem}</p>
                            </div>

                            <div className="result-answer">
                                <p className="result-small-label">
                                    ANSWER
                                </p>
                                <p>{answer}</p>
                            </div>
                        </>
                    )}
                </section>

                {/* スキル評価とおすすめ役職 */}
                <section className="result-card">
                    <div className="section-heading">
                        <span className="section-number">02</span>
                        <h2>スキル評価</h2>
                    </div>

                    <p className="result-description">
                        各スキルを5段階で表示しています。
                        おすすめ役職は、役職に対応するスキルの平均点から計算しています。
                        現在のスコアはプレイヤーごとに変化させた仮の値であり、
                        実際のプレイヤーの行動を分析した結果ではありません。
                    </p>

                    <div className="result-player-heading">
                        <h3>プレイヤー別評価</h3>
                        <span>{playerCount} PLAYERS</span>
                    </div>

                    {playerResults.map((player, index) => (
                        <section
                            className="result-player-card"
                            key={index}
                        >
                            <div className="result-player-title">
                                <h3>プレイヤー {index + 1}</h3>
                                <span>デモ評価</span>
                            </div>

                            {/* おすすめ役職 */}
                            <div className="recommended-role">
                                <p className="result-small-label">
                                    RECOMMENDED ROLE
                                </p>

                                <h4>{player.roleName}</h4>

                                <p>
                                    役職との相性：
                                    {player.roleScore.toFixed(1)} / 5
                                </p>

                                <div className="role-reason">
                                    <h5>おすすめの理由</h5>
                                    <p>
                                        {player.roleSkills
                                            .map((skill) => `${skill.name}（${skill.score}/5）`)
                                            .join("、")}
                                        のスコアが、この役職の適性を示す指標となっています。
                                    </p>
                                </div>

                                <div className="role-description">
                                    <h5>この役職について</h5>
                                    <p>
                                        {roles.find((role) => role.name === player.roleName)?.description}
                                    </p>
                                </div>
                            </div>

                            {/* スキル一覧 */}
                            <div className="skill-grid">
                                {player.skills.map((skill) => (
                                    <div
                                        className="skill-item"
                                        key={skill.name}
                                    >
                                        <div className="skill-name-row">
                                            <span className="skill-name">
                                                {skill.name}
                                            </span>

                                            <span className="skill-score">
                                                {skill.score}/5
                                            </span>
                                        </div>

                                        <div
                                            className="skill-bars"
                                            aria-label={`${skill.name}: ${skill.score}/5`}
                                        >
                                            {[1, 2, 3, 4, 5].map((level) => (
                                                <span
                                                    key={level}
                                                    className={
                                                        level <= skill.score
                                                            ? "skill-bar filled"
                                                            : "skill-bar"
                                                    }
                                                />
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </section>
                    ))}
                </section>

                {/* 会話ログ */}
                <section className="result-card">
                    <div className="section-heading history-heading">
                        <div className="heading-title">
                            <span className="section-number">03</span>
                            <h2>会話ログ</h2>
                        </div>

                        <span className="question-count">
                            {logCount} LOGS
                        </span>
                    </div>

                    <p className="result-description">
                        {
                            "ゲーム中の質問とAIの回答、プレイヤー同士の会話を、時系列で表示しています。左の数字は順番、右の時刻はゲーム開始からの経過時間です。"
                        }
                    </p>

                    <ChatLog session={gameLog} />
                </section>

                {/* ボタン */}
                <div className="result-actions">
                    <Link
                        href="/"
                        className="secondary-button result-home-button"
                    >
                        トップへ戻る
                    </Link>

                    <Link
                        href="/game"
                        className="ask-button result-retry-button"
                        onClick={() => startNewGameLog(problemId)}
                    >
                        もう一度遊ぶ
                    </Link>
                </div>

                <p className="result-footer">
                    TURTLE DISCUSSION · DEMO EDITION
                </p>
            </div>
        </main>
    );
}

