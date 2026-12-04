// Shared throttled image fetch & serialized pixel-processing queue for HD sprite sheets.
// Prevents mobile browser/WebView OOM crashes caused by simultaneous decoding & BFS slicing
// of dozens of 1024x1024 sprite sheets and releases temporary offscreen canvas buffers immediately.

const MAX_CONCURRENT_IMAGE_FETCHES = 2;
const INTER_JOB_YIELD_MS = 12;

interface QueuedImageJob {
  url: string;
  onImageReady: (img: HTMLImageElement) => void;
  onError: () => void;
}

const imageQueue: QueuedImageJob[] = [];
let activeImageFetches = 0;

const pixelWorkQueue: Array<() => void> = [];
let isProcessingPixelWork = false;

export function disposeCanvas(canvas: HTMLCanvasElement | null | undefined): void {
  if (!canvas) return;
  try {
    canvas.width = 0;
    canvas.height = 0;
  } catch {
    // ignore disposal errors on detached elements
  }
}

export function createCoalescedNotifier(listeners: Set<() => void>): () => void {
  let scheduled = false;
  const flush = () => {
    scheduled = false;
    for (const cb of listeners) {
      try {
        cb();
      } catch {
        // ignore listener errors
      }
    }
  };
  return () => {
    if (scheduled || listeners.size === 0) return;
    scheduled = true;
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(flush);
    } else {
      setTimeout(flush, 16);
    }
  };
}

function schedulePixelWorkDrain(): void {
  if (isProcessingPixelWork || pixelWorkQueue.length === 0) return;
  isProcessingPixelWork = true;

  const runNext = () => {
    const task = pixelWorkQueue.shift();
    if (!task) {
      isProcessingPixelWork = false;
      return;
    }
    try {
      task();
    } catch {
      // task handles its own fallback cleanup
    }
    if (pixelWorkQueue.length > 0) {
      setTimeout(runNext, INTER_JOB_YIELD_MS);
    } else {
      isProcessingPixelWork = false;
    }
  };

  setTimeout(runNext, 0);
}

export function enqueuePixelWork(task: () => void): void {
  pixelWorkQueue.push(task);
  schedulePixelWorkDrain();
}

function pumpImageQueue(): void {
  if (typeof Image === 'undefined') return;
  while (activeImageFetches < MAX_CONCURRENT_IMAGE_FETCHES && imageQueue.length > 0) {
    const job = imageQueue.shift();
    if (!job) break;
    activeImageFetches++;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      activeImageFetches = Math.max(0, activeImageFetches - 1);
      pumpImageQueue();
      enqueuePixelWork(() => {
        try {
          job.onImageReady(img);
        } finally {
          // Drop image reference after slicing so browser bitmap decode cache can reclaim it
          img.onload = null;
          img.onerror = null;
        }
      });
    };
    img.onerror = () => {
      activeImageFetches = Math.max(0, activeImageFetches - 1);
      pumpImageQueue();
      try {
        job.onError();
      } finally {
        img.onload = null;
        img.onerror = null;
      }
    };
    img.src = job.url;
  }
}

export function enqueueImageLoad(
  url: string,
  onImageReady: (img: HTMLImageElement) => void,
  onError: () => void
): void {
  imageQueue.push({ url, onImageReady, onError });
  pumpImageQueue();
}
