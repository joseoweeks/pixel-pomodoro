export function CoinIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden>
      <rect x="3" y="2" width="10" height="12" fill="#c28a20" />
      <rect x="4" y="3" width="8" height="10" fill="#ffcf4d" />
      <rect x="5" y="4" width="6" height="8" fill="#f5b836" />
      <rect x="7" y="5" width="2" height="1" fill="#9a6a10" />
      <rect x="7" y="6" width="2" height="4" fill="#9a6a10" />
      <rect x="7" y="10" width="2" height="1" fill="#9a6a10" />
    </svg>
  );
}
