import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Building2, Calendar, ChevronDown, LogOut, ShieldCheck, User } from 'lucide-react';
import CustomDropdown from '../components/ui/CustomDropdown';
import { useAuth } from '../context/AuthContext';
import { useBranch } from '../context/BranchContext';

export default function Header() {
  const { branches, selectedBranchId, setSelectedBranchId } = useBranch();
  const { user, logout } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);

  const formattedDate = useMemo(() => {
    return new Intl.DateTimeFormat('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date());
  }, []);

  const branchOptions = useMemo(() => {
    return [
      { value: 'all', label: 'All Branches' },
      ...branches.map((branch) => ({
        value: String(branch.id),
        label: branch.name,
      })),
    ];
  }, [branches]);

  useEffect(() => {
    function handleOutsideClick(event) {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const initials = (user?.name || 'User')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-6">
      {/* Left: Global Branch Switcher */}
      <div className="flex items-center gap-3">
        <span className="text-xs font-medium text-slate-500">Branch</span>
        <CustomDropdown
          icon={Building2}
          options={branchOptions}
          value={selectedBranchId}
          onChange={setSelectedBranchId}
          placeholder="All Branches"
          className="w-52"
        />
      </div>

      {/* Right: Current Date & User Profile Menu */}
      <div className="flex items-center gap-4">
        <div className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 sm:flex">
          <Calendar className="h-3.5 w-3.5 text-slate-400" />
          <span className="tabular-nums">{formattedDate}</span>
        </div>

        <div ref={profileRef} className="relative">
          <button
            type="button"
            onClick={() => setProfileOpen((prev) => !prev)}
            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2 py-1 text-left transition-colors hover:border-slate-300 hover:bg-slate-50"
          >
            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-slate-900 text-[11px] font-semibold text-white">
              {initials}
            </div>
            <div className="hidden text-xs leading-tight md:block">
              <p className="font-medium text-slate-900">{user?.name || 'Guest User'}</p>
              <p className="text-[10px] text-slate-500 capitalize">
                {(user?.role || 'staff').replace('_', ' ')}
              </p>
            </div>
            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
          </button>

          <AnimatePresence>
            {profileOpen && (
              <motion.div
                initial={{ opacity: 0, y: -4, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.98 }}
                transition={{ duration: 0.14, ease: 'easeOut' }}
                className="absolute right-0 z-40 mt-1.5 w-56 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg shadow-slate-900/8"
              >
                <div className="border-b border-slate-100 px-2.5 py-2">
                  <p className="truncate text-xs font-semibold text-slate-900">
                    {user?.name || 'Guest User'}
                  </p>
                  <p className="truncate text-[11px] text-slate-500">
                    {user?.email || 'No email'}
                  </p>
                  <span className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-700 capitalize">
                    <ShieldCheck className="h-3 w-3 text-slate-500" />
                    {(user?.role || 'staff').replace('_', ' ')}
                  </span>
                </div>

                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setProfileOpen(false)}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
                  >
                    <User className="h-3.5 w-3.5" />
                    Profile Preferences
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      logout();
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-600 transition-colors hover:bg-rose-50"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign Out
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}
