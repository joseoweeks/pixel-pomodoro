import { useEffect } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { TopBar } from './ui/TopBar';
import { Nav } from './ui/Nav';
import { RoomPage } from './pages/RoomPage';
import { TimerPage } from './pages/TimerPage';
import { ShopPage } from './pages/ShopPage';
import { useTimerDriver } from './game/useTimerDriver';

export default function App() {
  useTimerDriver();

  const navigate = useNavigate();

  // Global number-key shortcuts for nav.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tgt = e.target as HTMLElement | null;
      if (tgt && ['INPUT', 'TEXTAREA'].includes(tgt.tagName)) return;
      if (e.key === '1') navigate('/');
      else if (e.key === '2') navigate('/timer');
      else if (e.key === '3') navigate('/shop');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate]);

  return (
    <div className="flex flex-col h-full min-h-screen">
      <TopBar />
      <div className="flex-1 flex flex-col md:flex-row-reverse min-h-0">
        <main className="flex-1 min-h-0 overflow-auto">
          <Routes>
            <Route path="/" element={<RoomPage />} />
            <Route path="/timer" element={<TimerPage />} />
            <Route path="/shop" element={<ShopPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <Nav />
      </div>
    </div>
  );
}
