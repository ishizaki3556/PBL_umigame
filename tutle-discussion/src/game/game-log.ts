import type { ConversationLog, QuestionLog } from "../types/game";

/**
 * ゲーム中のログを sessionStorage に保存し、
 * ゲーム画面 → 結果画面へ引き継ぐためのモジュール。
 *
 * - questions        : AIゲームマスターへの質問と回答
 * - conversationLogs : プレイヤー同士の会話（発言）
 */
export type GameLogSession = {
    problemId: string;
    startTime: number;
    questions: QuestionLog[];
    conversationLogs: ConversationLog[];
};

// 時系列で表示するための統合ログ
export type TimelineEntry =
    | {
          kind: "question";
          timestamp: number;
          playerId?: string;
          question: string;
          answer: string;
      }
    | {
          kind: "conversation";
          timestamp: number;
          playerId?: string;
          text: string;
      };

const STORAGE_KEY = "gameLog";

const listeners = new Set<() => void>();

function notify() {
    listeners.forEach((listener) => listener());
}

// ---------- useSyncExternalStore 用 ----------

export function subscribeGameLog(callback: () => void) {
    listeners.add(callback);

    return () => {
        listeners.delete(callback);
    };
}

// 保存されている文字列をそのまま返す（変更がなければ同じ値になる）
export function getGameLogSnapshot(): string | null {
    try {
        return sessionStorage.getItem(STORAGE_KEY);
    } catch {
        return null;
    }
}

export function getGameLogServerSnapshot(): string | null {
    return null;
}

// ---------- 読み込み ----------

function isOptionalString(value: unknown): value is string | undefined {
    return value === undefined || typeof value === "string";
}

function isQuestionLog(value: unknown): value is QuestionLog {
    if (typeof value !== "object" || value === null) return false;
    const item = value as Record<string, unknown>;

    return (
        typeof item.question === "string" &&
        typeof item.answer === "string" &&
        typeof item.timestamp === "number" &&
        isOptionalString(item.playerId)
    );
}

function isConversationLog(value: unknown): value is ConversationLog {
    if (typeof value !== "object" || value === null) return false;
    const item = value as Record<string, unknown>;

    return (
        typeof item.text === "string" &&
        typeof item.timestamp === "number" &&
        isOptionalString(item.playerId)
    );
}

// 保存された文字列を安全に読み取る。壊れている場合は null
export function parseGameLog(raw: string | null): GameLogSession | null {
    if (!raw) return null;

    try {
        const data = JSON.parse(raw) as Record<string, unknown>;

        if (
            typeof data.problemId !== "string" ||
            typeof data.startTime !== "number" ||
            !Array.isArray(data.questions) ||
            !Array.isArray(data.conversationLogs)
        ) {
            return null;
        }

        return {
            problemId: data.problemId,
            startTime: data.startTime,
            questions: data.questions.filter(isQuestionLog),
            conversationLogs: data.conversationLogs.filter(isConversationLog),
        };
    } catch {
        return null;
    }
}

function readSession(): GameLogSession | null {
    return parseGameLog(getGameLogSnapshot());
}

// ---------- 書き込み ----------

function writeSession(session: GameLogSession, shouldNotify = true) {
    try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    } catch (error) {
        console.error("ゲームログの保存に失敗しました:", error);
    }

    if (shouldNotify) {
        notify();
    }
}

function createSession(problemId: string): GameLogSession {
    return {
        problemId,
        startTime: Date.now(),
        questions: [],
        conversationLogs: [],
    };
}

// 新しいゲームを始める（前回のログを消して作り直す）
// 画面遷移の直前に呼ぶ想定なので、表示中の画面は再描画しない
// （結果画面で一瞬「ログなし」に切り替わるのを防ぐため）
export function startNewGameLog(problemId: string) {
    writeSession(createSession(problemId), false);
}

// ログがなければ作る（再読み込みしても続きから使える）
export function ensureGameLog(problemId: string) {
    const current = readSession();

    if (current && current.problemId === problemId) return;

    writeSession(createSession(problemId));
}

// AIへの質問と回答を記録する
export function appendQuestionLog(
    problemId: string,
    entry: { question: string; answer: string; playerId?: string },
) {
    const session = readSession() ?? createSession(problemId);

    writeSession({
        ...session,
        questions: [
            ...session.questions,
            { ...entry, timestamp: Date.now() },
        ],
    });
}

// プレイヤー同士の会話を記録する
export function appendConversationLog(
    problemId: string,
    entry: { text: string; playerId?: string },
) {
    const session = readSession() ?? createSession(problemId);

    writeSession({
        ...session,
        conversationLogs: [
            ...session.conversationLogs,
            { ...entry, timestamp: Date.now() },
        ],
    });
}

// ---------- 表示用 ----------

// 質問ログと会話ログを時系列に並べる
export function buildTimeline(session: GameLogSession): TimelineEntry[] {
    const entries: TimelineEntry[] = [
        ...session.questions.map(
            (item): TimelineEntry => ({ kind: "question", ...item }),
        ),
        ...session.conversationLogs.map(
            (item): TimelineEntry => ({ kind: "conversation", ...item }),
        ),
    ];

    return entries.sort((a, b) => a.timestamp - b.timestamp);
}

// ゲーム開始からの経過時間を mm:ss で返す
export function formatElapsed(startTime: number, timestamp: number): string {
    const totalSeconds = Math.max(
        0,
        Math.floor((timestamp - startTime) / 1000),
    );
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}
