export function getEmbedStreamUrl(rawUrl?: string): { type: 'iframe' | 'video'; src: string } | null {
  if (!rawUrl) return null;
  const url = rawUrl.trim();
  if (!url) return null;

  // Direct MP4 / HLS stream
  if (url.endsWith('.m3u8') || url.endsWith('.mp4')) {
    return { type: 'video', src: url };
  }

  // YouTube formats: watch?v=, youtu.be/, /live/, /embed/
  const ytMatch = url.match(
    /(?:youtube\.com\/(?:watch\?v=|live\/|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  if (ytMatch?.[1]) {
    return {
      type: 'iframe',
      src: `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1&rel=0`,
    };
  }

  return { type: 'iframe', src: url };
}
