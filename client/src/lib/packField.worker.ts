import {
  packField,
  type FieldOptions,
  type PackItem,
  type PackResult,
} from "./packField";

type PackRequest = {
  requestId: number;
  items: PackItem[];
  options: FieldOptions;
};
type PackResponse = { requestId: number; result?: PackResult; error?: string };
type WorkerScope = {
  onmessage: ((event: MessageEvent<PackRequest>) => void) | null;
  postMessage: (message: PackResponse) => void;
};

const workerScope = self as unknown as WorkerScope;
workerScope.onmessage = event => {
  const { requestId, items, options } = event.data;
  try {
    workerScope.postMessage({ requestId, result: packField(items, options) });
  } catch (error) {
    workerScope.postMessage({
      requestId,
      error:
        error instanceof Error ? error.message : "Could not arrange the field.",
    });
  }
};

export {};
