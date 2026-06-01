import { NavLink } from 'react-router-dom';
import { MessageSquare, Search, Zap, Shuffle } from 'lucide-react';

const links = [
  { to: '/', label: 'FAQ Chat', icon: MessageSquare },
  { to: '/top-similar', label: 'Top Similar', icon: Search },
  { to: '/resolve-chat', label: 'Resolve Chat', icon: Shuffle },
];

export default function Navbar() {
  return (
    <nav className="glass sticky top-0 z-50 flex items-center justify-between px-6 py-3 border-b border-white/[0.06]">
      {/* Brand */}
      <div className="flex items-center gap-3">
        <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 glow-sm">
          <Zap size={18} className="text-white" />
        </div>
        <div>
          <p className="font-bold text-white text-sm leading-tight tracking-wide">EC FAQ Bot</p>
          <p className="text-[10px] text-slate-400 leading-tight">AI-powered FAQ assistant</p>
        </div>
      </div>

      {/* Nav links */}
      <div className="flex items-center gap-1">
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ` +
              (isActive
                ? 'bg-brand-600/30 text-brand-300 border border-brand-500/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.05]')
            }
          >
            <Icon size={15} />
            {label}
          </NavLink>
        ))}
      </div>

      {/* Status indicator */}
      <div className="flex items-center gap-2 text-xs text-slate-400">
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
        </span>
        API Live · port 8002
      </div>
    </nav>
  );
}
