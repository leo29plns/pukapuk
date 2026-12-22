export interface ProcessingPaths {
  displayPath: string;
  thumbnailPath: string;
  workDir: string;
}

export interface ProcessedMedia {
  width: number;
  height: number;
  durationMs: number | null;
  takenAt: string;
}

export interface MediaProcessor {
  process(sourcePath: string, paths: ProcessingPaths): Promise<ProcessedMedia>;
}

export const PHOTO_MEDIA_PROCESSOR = Symbol("PHOTO_MEDIA_PROCESSOR");
export const VIDEO_MEDIA_PROCESSOR = Symbol("VIDEO_MEDIA_PROCESSOR");
