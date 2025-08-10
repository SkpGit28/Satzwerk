"use client";
import { useEffect, useState, useRef, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';

interface UserLite {
  email?: string | null;
  app_metadata?: any;
  user_metadata?: any;
}

export default function ProfileAvatarMenu() {
  const [user, setUser] = useState<UserLite | null>(null);
  const [passwordAction, setPasswordAction] = useState('Create Password');
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    let active = true;
    const run = async () => {
      const supabase = createClient();
      const { data } = await supabase.auth.getUser();
      const u = data?.user as any;
      if (!active) return;
      if (u) {
        setUser({ email: u.email, app_metadata: u.app_metadata, user_metadata: u.user_metadata });
        
        // Check profiles table for has_password field
        try {
          const { data: profile } = await supabase
            .from('profiles')
            .select('has_password')
            .eq('id', u.id)
            .single();
          
          const hasPassword = profile?.has_password || false;
          setPasswordAction(hasPassword ? 'Update Password' : 'Create Password');
        } catch (e) {
          // Fallback to Create Password if profile check fails
          setPasswordAction('Create Password');
        }
      }
    };
    run();
    return () => { active = false; };
  }, []);

  const close = useCallback(() => setOpen(false), []);

  // Close on outside click / Escape
  useEffect(() => {
    if (!open) return;
    const handleClick = (e: MouseEvent) => {
      if (!containerRef.current) return;
      if (!containerRef.current.contains(e.target as Node)) close();
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('mousedown', handleClick);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('mousedown', handleClick);
      window.removeEventListener('keydown', handleKey);
    };
  }, [open, close]);

  if (!user) return null;

  return (
    <div className="relative" ref={containerRef}>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="h-9 w-9 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-xs font-medium select-none outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-indigo-500"
        title={user.email || 'Account'}
      >
        {user.email?.[0]?.toUpperCase() || 'U'}
      </button>
      {open && (
        <div
          role="menu"
          aria-label="Account menu"
          className="absolute right-0 mt-2 w-52 rounded-md border bg-white shadow-md text-sm py-2 z-50 animate-in fade-in"
        >
          <div className="px-4 py-2 font-medium border-b text-xs text-gray-500">Account</div>
          <button
            type="button"
            role="menuitem"
            className="w-full text-left px-4 py-2 hover:bg-gray-50"
            onClick={() => { /* placeholder */ }}
          >
            Personal Information
          </button>
          <button
            type="button"
            role="menuitem"
            className="w-full text-left px-4 py-2 hover:bg-gray-50"
            onClick={() => { /* placeholder */ }}
          >
            {passwordAction}
          </button>
        </div>
      )}
    </div>
  );
}
