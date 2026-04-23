import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ITEMS, getItem } from '@/game/catalog';
import { useGame } from '@/game/store';
import { CoinIcon } from '@/ui/CoinIcon';
import { SpritePreview } from '@/ui/SpritePreview';
import { RoomCanvas } from '@/render/RoomCanvas';

export function RoomPage() {
  const coins = useGame((s) => s.coins);
  const inventory = useGame((s) => s.inventory);
  const placeItem = useGame((s) => s.placeItem);
  const removePlaced = useGame((s) => s.removePlaced);
  const currentRoom = useGame((s) => s.currentRoom);
  const placedCount = useGame((s) => s.placed[currentRoom]?.length ?? 0);

  const [mode, setMode] = useState<'view' | 'place' | 'remove'>('view');
  const [pendingItemId, setPendingItemId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Keyboard: R toggles placement mode, Esc exits
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tgt = e.target as HTMLElement | null;
      if (tgt && ['INPUT', 'TEXTAREA'].includes(tgt.tagName)) return;
      if (e.key === 'r' || e.key === 'R') {
        setMode((m) => (m === 'place' ? 'view' : 'place'));
      } else if (e.key === 'Escape') {
        setMode('view');
        setPendingItemId(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const ownedEntries = useMemo(
    () =>
      Object.entries(inventory)
        .map(([id, count]) => ({ item: getItem(id), count }))
        .filter((e): e is { item: NonNullable<ReturnType<typeof getItem>>; count: number } =>
          Boolean(e.item) && e.count > 0,
        ),
    [inventory],
  );

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 1400);
  };

  const onPlace = (tileX: number, tileY: number) => {
    if (!pendingItemId) return;
    const r = placeItem(pendingItemId, tileX, tileY);
    if (!r.ok) {
      showToast(r.reason ?? 'Placement failed');
      return;
    }
    const owned = (inventory[pendingItemId] ?? 0) - 1;
    if (owned <= 0) {
      setPendingItemId(null);
      setMode('view');
    }
  };

  const onRemove = (placedId: string) => {
    removePlaced(placedId);
    showToast('Returned to inventory.');
  };

  const pendingItem = pendingItemId ? getItem(pendingItemId) : null;

  return (
    <div className="flex flex-col md:flex-row gap-4 p-4 w-full">
      <div className="flex-1 flex flex-col gap-3">
        <RoomCanvas
          mode={mode}
          pendingItemId={pendingItemId}
          onPlace={onPlace}
          onRemove={onRemove}
        />

        <div className="flex flex-wrap items-center gap-2 justify-between">
          <div className="flex items-center gap-2">
            <button
              className={`pp-btn ${mode === 'place' ? 'pp-btn-primary' : ''}`}
              onClick={() => {
                setMode(mode === 'place' ? 'view' : 'place');
              }}
              disabled={ownedEntries.length === 0}
              aria-pressed={mode === 'place'}
            >
              {mode === 'place' ? 'Done placing' : 'Place items (R)'}
            </button>
            <button
              className={`pp-btn pp-btn-danger ${mode === 'remove' ? 'bg-red-900/40' : ''}`}
              onClick={() => {
                setMode(mode === 'remove' ? 'view' : 'remove');
              }}
              disabled={placedCount === 0}
              aria-pressed={mode === 'remove'}
            >
              {mode === 'remove' ? 'Done' : 'Remove items'}
            </button>
          </div>
          <div className="text-xs text-lab-muted flex items-center gap-2">
            <span>{placedCount} placed</span>
            <span>·</span>
            <span>
              {ownedEntries.reduce((n, e) => n + e.count, 0)} in inventory
            </span>
          </div>
        </div>

        {toast && (
          <div className="pp-panel px-3 py-2 text-sm text-lab-muted self-start" role="status">
            {toast}
          </div>
        )}
      </div>

      <aside className="md:w-72 flex flex-col gap-3">
        <div className="pp-panel p-3">
          <h2 className="text-xs uppercase tracking-widest text-lab-muted mb-2">Inventory</h2>
          {ownedEntries.length === 0 && (
            <div className="text-sm text-lab-muted">
              Nothing here yet.
              <br />
              <Link to="/shop" className="text-lab-accent underline">
                Visit the shop
              </Link>{' '}
              to fill up your room.
            </div>
          )}
          <ul className="flex flex-col gap-2 max-h-[60vh] overflow-auto pr-1">
            {ownedEntries.map(({ item, count }) => {
              const selected = pendingItemId === item.id && mode === 'place';
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setPendingItemId(item.id);
                      setMode('place');
                    }}
                    className={`w-full flex items-center gap-3 p-2 rounded border transition-colors ${
                      selected
                        ? 'border-lab-accent bg-lab-bg'
                        : 'border-lab-line bg-lab-bg hover:border-lab-accent/60'
                    }`}
                    aria-pressed={selected}
                  >
                    <div className="w-10 h-14 flex items-center justify-center bg-lab-panel rounded overflow-hidden">
                      <SpritePreview itemId={item.id} scale={0.5} />
                    </div>
                    <div className="flex-1 text-left">
                      <div className="text-sm font-bold">{item.name}</div>
                      <div className="text-xs text-lab-muted">x{count}</div>
                    </div>
                    {selected && (
                      <span className="pp-chip border border-lab-accent text-lab-accent">ACTIVE</span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {mode === 'place' && pendingItem && (
          <div className="pp-panel p-3">
            <h3 className="text-xs uppercase tracking-widest text-lab-muted mb-2">Placing</h3>
            <div className="flex items-center gap-2">
              <div className="w-12 h-16 flex items-center justify-center bg-lab-bg rounded">
                <SpritePreview itemId={pendingItem.id} scale={0.75} />
              </div>
              <div className="flex-1">
                <div className="font-bold text-sm">{pendingItem.name}</div>
                <div className="text-xs text-lab-muted">Click a floor tile to place.</div>
              </div>
            </div>
          </div>
        )}

        <div className="pp-panel p-3 text-xs text-lab-muted flex items-center gap-2">
          <CoinIcon size={12} />
          <span>
            Coins: <span className="text-lab-coin font-bold tabular-nums">{coins}</span>
          </span>
          <span className="ml-auto">{ITEMS.length} items total</span>
        </div>
      </aside>
    </div>
  );
}
