import {
    buildTimeline,
    formatElapsed,
    type GameLogSession,
} from "../game/game-log";

type ChatLogProps = {
    session: GameLogSession | null;
};

// AIの回答に応じて色を変える
function answerClassName(answer: string) {
    if (answer === "はい") return "log-answer yes";
    if (answer === "いいえ") return "log-answer no";

    return "log-answer other";
}

// ゲーム中の質問・会話を時系列で表示する
export default function ChatLog({ session }: ChatLogProps) {
    const timeline = session ? buildTimeline(session) : [];

    if (!session || timeline.length === 0) {
        return (
            <div className="empty-history">
                <div className="empty-icon">?</div>
                <p>ログがありません</p>
                <span>ゲーム中の質問や会話がここに表示されます</span>
            </div>
        );
    }

    return (
        <div className="history-list">
            {timeline.map((entry, index) => {
                const speaker = entry.playerId ?? "プレイヤー";
                const elapsed = formatElapsed(
                    session.startTime,
                    entry.timestamp,
                );

                return (
                    <div
                        className={
                            entry.kind === "conversation"
                                ? "history-item history-item--conversation"
                                : "history-item"
                        }
                        key={`${entry.kind}-${entry.timestamp}-${index}`}
                    >
                        <div className="history-index">
                            {String(index + 1).padStart(2, "0")}
                        </div>

                        <div className="history-content">
                            <p className="log-meta">
                                <span className="log-kind">
                                    {entry.kind === "question"
                                        ? "質問"
                                        : "会話"}
                                </span>
                                <span>{speaker}</span>
                                <span className="log-time">{elapsed}</span>
                            </p>

                            {entry.kind === "question" ? (
                                <>
                                    <p className="history-question">
                                        {entry.question}
                                    </p>
                                    <p className="history-answer">
                                        AIの回答：
                                        <strong
                                            className={answerClassName(
                                                entry.answer,
                                            )}
                                        >
                                            {entry.answer}
                                        </strong>
                                    </p>
                                </>
                            ) : (
                                <p className="history-question log-conversation-text">
                                    {entry.text}
                                </p>
                            )}
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
