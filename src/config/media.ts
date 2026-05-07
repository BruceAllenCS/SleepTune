const defaultMediaBaseUrl = 'https://raw.githubusercontent.com/BruceAllenCS/SleepTune/main/media/audio';

export const mediaBaseUrl =
  process.env.EXPO_PUBLIC_MEDIA_BASE_URL?.replace(/\/$/, '') ?? defaultMediaBaseUrl;

export function mediaUri(fileName: string): string {
  return `${mediaBaseUrl}/${encodeURIComponent(fileName)}`;
}
