import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useAttendance } from '../../context/AttendanceContext';
import { useLeads } from '../../context/LeadContext';
import NotificationBell from './NotificationBell';
import LeadDetailModal from '../leads/LeadDetailModal';
import Logo from './Logo';
import LiveShiftDuration from '../attendance/LiveShiftDuration';
import {
  Clock,
  LogOut,
  PhoneCall,
  Search,
  Menu,
  X,
  Phone,
  Building,
  ArrowRight,
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const Navbar = ({ onOpenPunchModal, onToggleMobileSidebar }) => {
  const { currentUser, logout, isAdmin, isCaller } = useAuth();
  const { hasPunchedIn, hasPunchedOut, isOnLeave } = useAttendance();
  const { accessibleLeads } = useLeads();

  const [showUserMenu, setShowUserMenu] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [selectedLeadModal, setSelectedLeadModal] = useState(null);

  const userMenuRef = useRef(null);
  const searchRef = useRef(null);

  // Close menus on outside click or Escape
  useEffect(() => {
    const handleOutside = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setShowUserMenu(false);
      }
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowSearchDropdown(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        setShowUserMenu(false);
        setShowSearchDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return accessibleLeads
      .filter(
        (l) =>
          l.name?.toLowerCase().includes(q) ||
          l.phone?.toLowerCase().includes(q) ||
          l.company?.toLowerCase().includes(q) ||
          l.city?.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [searchQuery, accessibleLeads]);

  return (
    <>
      <header className="h-16 bg-white border-b border-slate-200 sticky top-0 z-30 px-3 sm:px-4 lg:px-8 flex items-center justify-between shadow-sm">
        {/* Left: Mobile Menu Trigger + Search or Brand */}
        <div className="flex items-center gap-2 sm:gap-4 flex-1 max-w-md">
          {/* Mobile Hamburger Drawer Trigger */}
          <button
            type="button"
            onClick={onToggleMobileSidebar}
            className="p-2 -ml-1 rounded-xl text-slate-700 hover:bg-slate-100 lg:hidden flex items-center justify-center shrink-0 active:scale-95 transition-all"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5 text-brand-navy" />
          </button>

          {/* Mobile Logo Mark */}
          <div className="lg:hidden shrink-0">
            <Link to="/" className="flex items-center">
              <Logo variant="light" size="sm" showSubtitle={false} />
            </Link>
          </div>

          {/* Desktop Live Lead Search */}
          <div className="relative w-full hidden sm:block" ref={searchRef}>
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setShowSearchDropdown(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setShowSearchDropdown(true);
              }}
              placeholder="Search leads, phone number, client..."
              className="w-full pl-9 pr-8 py-1.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-accent/30 focus:border-brand-accent focus:bg-white transition-all placeholder:text-slate-400"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            {/* Live Search Dropdown */}
            {showSearchDropdown && searchQuery.trim() && (
              <div className="absolute left-0 right-0 mt-2 bg-white rounded-2xl shadow-brand-lg border border-slate-200 overflow-hidden z-50 modal-slide-up">
                <div className="px-3.5 py-2 bg-slate-50 border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center justify-between">
                  <span>Quick Lead Lookup</span>
                  <span>{searchResults.length} found</span>
                </div>
                {searchResults.length > 0 ? (
                  <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                    {searchResults.map((lead) => (
                      <button
                        key={lead._id}
                        type="button"
                        onClick={() => {
                          setSelectedLeadModal(lead);
                          setShowSearchDropdown(false);
                        }}
                        className="w-full px-3.5 py-2.5 text-left hover:bg-blue-50/60 flex items-center justify-between gap-2 transition-colors group"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-800 truncate">{lead.name}</p>
                          <p className="text-[11px] text-slate-500 flex items-center gap-2 truncate">
                            <span className="font-mono text-brand-accent font-semibold flex items-center gap-1">
                              <Phone className="w-2.5 h-2.5" />
                              {lead.phone}
                            </span>
                            {lead.company && (
                              <span className="flex items-center gap-1 truncate">
                                <Building className="w-2.5 h-2.5" />
                                {lead.company}
                              </span>
                            )}
                          </p>
                        </div>
                        <span className="text-[10px] font-bold text-brand-accent flex items-center gap-0.5 shrink-0 opacity-80 group-hover:opacity-100">
                          History
                          <ArrowRight className="w-3 h-3" />
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 text-center text-xs text-slate-400">
                    No leads matching &ldquo;{searchQuery}&rdquo;
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Rapid Calling Shortcut for Callers & Admins */}
          {(isAdmin || isCaller) && (
            <Link
              to="/calling"
              className="hidden md:inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold bg-blue-50 text-brand-accent border border-blue-200 hover:bg-blue-100 transition-colors shadow-sm"
            >
              <PhoneCall className="w-3.5 h-3.5 text-brand-accent animate-pulse" />
              <span>Telecaller Mode</span>
            </Link>
          )}

          {/* Live Attendance Status Widget */}
          <div className="flex items-center gap-2 pl-2 sm:pl-3 border-l border-slate-200">
            <button
              type="button"
              onClick={onOpenPunchModal}
              className={`flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-medium border transition-all ${
                isOnLeave
                  ? 'bg-purple-50 text-purple-800 border-purple-200 hover:bg-purple-100 shadow-sm'
                  : hasPunchedOut
                  ? 'bg-slate-100 text-slate-700 border-slate-200'
                  : hasPunchedIn
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100 shadow-sm'
                  : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100 animate-pulse'
              }`}
              title="Click to manage Punch-in / Punch-out / Leave"
            >
              <div
                className={`w-2 h-2 rounded-full shrink-0 ${
                  isOnLeave
                    ? 'bg-purple-500'
                    : hasPunchedOut
                    ? 'bg-slate-400'
                    : hasPunchedIn
                    ? 'bg-emerald-500'
                    : 'bg-amber-500'
                }`}
              />
              <Clock className="w-3.5 h-3.5 shrink-0 hidden sm:inline" />
              <span className="font-semibold truncate max-w-[90px] sm:max-w-none">
                {isOnLeave ? (
                  'On Leave'
                ) : hasPunchedOut ? (
                  'Checked Out'
                ) : hasPunchedIn ? (
                  <>
                    In (<LiveShiftDuration format="hm" />)
                  </>
                ) : (
                  'Punch In'
                )}
              </span>
            </button>
          </div>

          {/* Notification Bell Icon + Dropdown */}
          <NotificationBell onOpenLeadModal={(lead) => setSelectedLeadModal(lead)} />

          {/* User Profile Pill */}
          <div className="relative" ref={userMenuRef}>
            <button
              type="button"
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="flex items-center gap-2 p-1 pl-1.5 sm:pl-2 rounded-xl hover:bg-slate-100 transition-colors"
            >
              <div className="text-right hidden lg:block">
                <p className="text-xs font-bold text-slate-800 leading-tight">{currentUser?.name}</p>
                <p className="text-[10px] text-brand-accent font-medium leading-none">
                  {currentUser?.role}
                </p>
              </div>
              <img
                src={currentUser?.avatar}
                alt={currentUser?.name}
                className="w-8 h-8 rounded-lg object-cover ring-2 ring-slate-100"
              />
            </button>

            {showUserMenu && (
              <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-brand-lg border border-slate-200 py-1.5 z-50 modal-slide-up">
                <div className="px-4 py-2.5 border-b border-slate-100">
                  <p className="text-xs font-bold text-slate-800">{currentUser?.name}</p>
                  <p className="text-[11px] text-slate-500 truncate">{currentUser?.email}</p>
                  <div className="mt-1.5 inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-brand-navy text-white">
                    {currentUser?.role}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setShowUserMenu(false);
                  }}
                  className="w-full text-left px-4 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 flex items-center gap-2 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Global Quick Unified Lead History Modal from Search / Notifications */}
      {selectedLeadModal && (
        <LeadDetailModal
          lead={selectedLeadModal}
          isOpen={!!selectedLeadModal}
          onClose={() => setSelectedLeadModal(null)}
        />
      )}
    </>
  );
};

export default Navbar;
