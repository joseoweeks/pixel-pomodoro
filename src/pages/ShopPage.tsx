import { useMemo, useState } from 'react';
import { ITEMS } from '@/game/catalog';
import { useGame } from '@/game/store';
import { CoinIcon } from '@/ui/CoinIcon';
import { SpritePreview } from '@/ui/SpritePreview';

const RARITY_STYLE: Record<string, string> = {
  common: 'border-lab-line text-lab-muted',
  rare: 'border-blue-500 text-blue-300',
  epic: 'border-purple-500 text-purple-300',
  legendary: 'border-yellow-500 text-yellow-300',
};

export function ShopPage() {
  const coins = useGame((s) => s.coins);
  const inventory = useGame((s) => s.inventory);
  const buy = useGame((s) => s.buyItem);
  const [flash, setFlash] = useState<{ id: string; kind: 'ok' | 'fail' } | null>(null);

  const items = useMemo(() => ITEMS.filter((i) => i.themes.includes('lab')), []);

  const onBuy = (itemId: string) => {
    const r = buy(itemId);
    setFlash({ id: itemId, kind: r.ok ? 'ok' : 'fail' });
    setTimeout(() => setFlash(null), 600);
  };

  return (
    <div className="p-6 w-full max-w-6xl mx-auto">
      <header className="flex items-end justify-between mb-4">
        <div>
          <h1 className="text-xl font-bold tracking-wide">Shop</h1>
          <p className="text-xs text-lab-muted">
            Phase 1 catalog · 15 common items for the sci-fi lab.
          </p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 border border-lab-line rounded bg-lab-panel">
          <CoinIcon size={14} />
          <span className="font-bold text-lab-coin tabular-nums">{coins}</span>
        </div>
      </header>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
        {items.map((it) => {
          const owned = inventory[it.id] ?? 0;
          const canAfford = coins >= it.price;
          const isFlash = flash?.id === it.id;
          return (
            <article
              key={it.id}
              className={`pp-panel p-3 flex flex-col gap-2 transition-transform ${
                isFlash && flash?.kind === 'ok' ? 'scale-[0.98]' : ''
              } ${isFlash && flash?.kind === 'fail' ? 'animate-pulse' : ''}`}
            >
              <div className="flex items-center justify-center h-28 bg-lab-bg rounded border border-lab-line">
                <SpritePreview itemId={it.id} scale={1.25} />
              </div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold">{it.name}</h3>
                <span
                  className={`pp-chip border ${RARITY_STYLE[it.rarity] ?? RARITY_STYLE.common}`}
                  aria-label={`Rarity ${it.rarity}`}
                >
                  {it.rarity}
                </span>
              </div>
              <p className="text-xs text-lab-muted min-h-[2.5rem]">{it.description}</p>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1 text-lab-coin font-bold">
                  <CoinIcon size={14} />
                  <span className="tabular-nums">{it.price}</span>
                </div>
                <span className="text-xs text-lab-muted">
                  Own: <span className="text-lab-text tabular-nums">{owned}</span>
                </span>
              </div>
              <button
                className={`pp-btn ${canAfford ? 'pp-btn-primary' : ''}`}
                disabled={!canAfford}
                onClick={() => onBuy(it.id)}
                aria-label={`Buy ${it.name} for ${it.price} coins`}
              >
                {canAfford ? 'Buy' : 'Not enough'}
              </button>
            </article>
          );
        })}
      </div>
    </div>
  );
}
