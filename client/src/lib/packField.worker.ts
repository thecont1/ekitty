import {
  packField,
  packTimeline,
  type FieldOptions,
  type PackItem,
  type PackResult,
  type TimelineItem,
  type TimelineOptions,
  type TimelineResult,
} from "./packField";

type PackRequest = {
  requestId: number;
  mode: "field" | "timeline";
  items: PackItem[] | TimelineItem[];
  options: FieldOptions | TimelineOptions;
};
type PackResponse = {
  requestId: number;
  result?: PackResult | TimelineResult;
  error?: string;
};
type WorkerScope = {
  onmessage: ((event: MessageEvent<PackRequest>) => void) | null;
  postMessage: (message: PackResponse) => void;
};

const workerScope = self as unknown as WorkerScope;
workerScope.onmessage = event => {
  const { requestId, mode, items, options } = event.data;
  try {
    const result =
      mode === "timeline"
        ? packTimeline(items as TimelineItem[], options as TimelineOptions)
        : packField(items as PackItem[], options as FieldOptions);
    workerScope.postMessage({ requestId, result });
  } catch (error) {
    workerScope.postMessage({
      requestId,
      error:
        error instanceof Error ? error.message : "Could not arrange the field.",
    });
  }
};

export {};
