import { useMemo, useSyncExternalStore } from "react";
import {
    getGameLogServerSnapshot,
    getGameLogSnapshot,
    parseGameLog,
    subscribeGameLog,
} from "./game-log";

// 保存されているゲームログを読み取る（ログがなければ null）
export function useGameLog() {
    const raw = useSyncExternalStore(
        subscribeGameLog,
        getGameLogSnapshot,
        getGameLogServerSnapshot,
    );

    return useMemo(() => parseGameLog(raw), [raw]);
}
