import { useEffect, useRef, useState } from "react";
import {
  packField,
  type FieldOptions,
  type PackItem,
  type PackResult,
} from "@/lib/packField";

type PackResponse = { requestId: number; result?: PackResult; error?: string };

export function usePackedField(
  items: PackItem[],
  options: FieldOptions,
  enabled: boolean,
  sourceKey: string
) {
  const [result, setResult] = useState<PackResult | null>(null);
  const [resultKey, setResultKey] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  useEffect(() => {
    if (!enabled) return;
    const currentRequest = ++requestId.current;
    setError(null);

    if (items.length <= 120) {
      setResult(packField(items, options));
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
        setResult(event.data.result);
        setResultKey(sourceKey);
      }
      if (event.data.error) {
        setError(event.data.error);
        setResult(packField(items, options));
        setResultKey(sourceKey);
      }
      setPending(false);
      worker.terminate();
    };
    worker.onerror = () => {
      if (currentRequest !== requestId.current) return;
      setError("Could not arrange the field in the background.");
      setResult(packField(items, options));
      setResultKey(sourceKey);
      setPending(false);
      worker.terminate();
    };
    worker.postMessage({ requestId: currentRequest, items, options });

    return () => worker.terminate();
  }, [enabled, items, options, sourceKey]);

  return { result, resultKey, pending, error };
}
