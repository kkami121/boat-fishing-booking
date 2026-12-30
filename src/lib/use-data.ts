"use client";

import { useEffect, useState } from "react";
import { onChange } from "./api";

/** key가 바뀌거나 예약이 바뀔 때마다 다시 읽는다. 읽는 중이면 data와 error가 모두 비어 있다. */
export function useData<T>(key: string, load: () => Promise<T>) {
  const [result, setResult] = useState<{ key: string; data?: T; error?: unknown }>();

  useEffect(() => {
    let live = true;
    const run = () =>
      load().then(
        (data) => live && setResult({ key, data }),
        (error) => live && setResult({ key, error }),
      );
    run();
    const stop = onChange(run);
    return () => {
      live = false;
      stop();
    };
    // load는 key로만 달라진다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return result?.key === key ? result : { data: undefined, error: undefined };
}
