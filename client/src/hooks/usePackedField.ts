import { useEffect, useRef, useState } from "react";
import {
  packField,
  packTimeline,
  type FieldOptions,
  type PackItem,
  type PackResult,
  type TimelineItem,
  type TimelineOptions,
  type TimelineResult,
} from "@/lib/packField";

type PackMode = "field" | "timeline";
type PackResponse = {
  requestId: number;
  result?: PackResult | TimelineResult;
  error?: string;
};

function usePackedResult<Item, Options, Result>(
  mode: PackMode,
  items: Item[],
  options: Options,
  enabled: boolean,
  sourceKey: string,
  pack: (items: Item[], options: Options) => Result
) {
  const [result, setResult] = useState<Result | null>(null);
  const [resultKey, setResultKey] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  useEffect(() => {
    if (!enabled) return;
    const currentRequest = ++requestId.current;
    setError(null);

    if (items.length <= 120) {
      setResult(pack(items, options));
      setResultKey(sourceKey);
      setPending(false);
      return;
    }

    setPending(true);
    const worker = new Worker(
      new URL("../lib/packField.worker.ts", import.meta.url),
      { type: "module" }
    );
    worker.onmessage = (event: MessageEvent<PackResponse>) => {
      if (event.data.requestId !== currentRequest) return;
      if (event.data.result) {
        setResult(event.data.result as Result);
        setResultKey(sourceKey);
      }
      if (event.data.error) {
        setError(event.data.error);
        setResult(pack(items, options));
        setResultKey(sourceKey);
      }
      setPending(false);
      worker.terminate();
    };
    worker.onerror = () => {
      if (currentRequest !== requestId.current) return;
      setError("Could not arrange the field in the background.");
      setResult(pack(items, options));
      setResultKey(sourceKey);
      setPending(false);
      worker.terminate();
    };
    worker.postMessage({ requestId: currentRequest, mode, items, options });

    return () => worker.terminate();
  }, [enabled, items, mode, options, pack, sourceKey]);

  return { result, resultKey, pending, error };
}

export function usePackedField(
  items: PackItem[],
  options: FieldOptions,
  enabled: boolean,
  sourceKey: string
) {
  return usePackedResult(
    "field",
    items,
    options,
    enabled,
    sourceKey,
    packField
  );
}

export function usePackedTimeline(
  items: TimelineItem[],
  options: TimelineOptions,
  enabled: boolean,
  sourceKey: string
) {
  return usePackedResult(
    "timeline",
    items,
    options,
    enabled,
    sourceKey,
    packTimeline
  );
}
