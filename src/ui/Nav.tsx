import { NavLink } from 'react-router-dom';

const LINKS: Array<{ to: string; label: string; key: string }> = [
  { to: '/', label: 'Room', key: '1' },
  { to: '/timer', label: 'Timer', key: '2' },
  { to: '/shop', label: 'Shop', key: '3' },
];

export function Nav() {
  return (
    <nav className="border-t border-lab-line bg-lab-panel/80 backdrop-blur md:border-t-0 md:border-r md:w-40 md:shrink-0">
      <ul className="flex md:flex-col md:py-4">
        {LINKS.map((l) => (
          <li key={l.to} className="flex-1">
            <NavLink
              to={l.to}
              end={l.to === '/'}
              className={({ isActive }) =>
                `block px-4 py-3 text-center md:text-left text-sm font-medium transition-colors ${
                  isActive
                    ? 'text-lab-accent border-t-2 md:border-t-0 md:border-l-2 border-lab-accent bg-lab-bg/60'
                    : 'text-lab-muted hover:text-lab-text'
                }`
              }
            >
              <span className="mr-2 text-xs text-lab-muted">{l.key}</span>
              {l.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
