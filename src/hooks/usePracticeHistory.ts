import { useState, useEffect } from "react";
import { api } from "../services/api";
export function usePracticeHistory(path: string, refresh: number) {
  const [rows, setRows] = useState<{ state: string }[]>();
  useEffect(() => {
    const c = new AbortController();
    setRows(undefined);
    api<{ state: string }[]>(path, { signal: c.signal })
      .then((result) => {
        if (!c.signal.aborted) setRows(result);
      })
      .catch(() => {
        if (!c.signal.aborted) setRows(undefined);
      });
    return () => c.abort();
  }, [path, refresh]);
  return rows;
}
