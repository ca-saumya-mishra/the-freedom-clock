/**
 * Renders the personal share card entirely in the browser on a <canvas>, so a
 * user's numbers never touch a server. Returns a PNG blob for download or the
 * Web Share API.
 */

export interface ShareCardData {
  headline: string;
  subhead: string;
  caption: string;
}

const WIDTH = 1200;
const HEIGHT = 630;
const SANS = '"Segoe UI", Roboto, Helvetica, Arial, sans-serif';
const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';

export function renderShareCard(data: ShareCardData): Promise<Blob | null> {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return Promise.resolve(null);

  ctx.fillStyle = '#0a0b0d';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const glow = ctx.createRadialGradient(WIDTH / 2, 300, 60, WIDTH / 2, 300, 560);
  glow.addColorStop(0, 'rgba(52, 211, 153, 0.18)');
  glow.addColorStop(1, 'rgba(52, 211, 153, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.fillStyle = '#1f242b';
  ctx.fillRect(80, 96, 1040, 2);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#9aa3af';
  ctx.font = `600 26px ${SANS}`;
  ctx.fillText('THE FREEDOM CLOCK', 80, 72);

  ctx.textAlign = 'center';

  ctx.fillStyle = '#34d399';
  ctx.font = `700 30px ${SANS}`;
  ctx.fillText(data.subhead.toUpperCase(), WIDTH / 2, 250);

  ctx.fillStyle = '#e8eaed';
  ctx.font = `700 200px ${MONO}`;
  ctx.fillText(data.headline, WIDTH / 2, 430);

  ctx.fillStyle = '#c7ccd4';
  ctx.font = `500 40px ${SANS}`;
  ctx.fillText(data.caption, WIDTH / 2, 520);

  ctx.fillStyle = '#6b7280';
  ctx.font = `500 26px ${SANS}`;
  ctx.fillText('Find yours - free, private, no signup.', WIDTH / 2, 584);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png');
  });
}
