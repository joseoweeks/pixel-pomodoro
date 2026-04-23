import { useEffect, useRef } from 'react';
import { getItemThumb, NATIVE_ITEM_H, NATIVE_TILE_W } from '@/render/sprites';

export function SpritePreview({ itemId, scale = 2 }: { itemId: string; scale?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const dst = ref.current;
    if (!dst) return;
    const src = getItemThumb(itemId);
    const ctx = dst.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    dst.width = src.width;
    dst.height = src.height;
    ctx.clearRect(0, 0, dst.width, dst.height);
    ctx.drawImage(src, 0, 0);
  }, [itemId]);

  return (
    <canvas
      ref={ref}
      width={NATIVE_TILE_W}
      height={NATIVE_ITEM_H}
      style={{
        width: `${NATIVE_TILE_W * scale}px`,
        height: `${NATIVE_ITEM_H * scale}px`,
        imageRendering: 'pixelated',
      }}
      aria-hidden
    />
  );
}
