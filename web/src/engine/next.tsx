'use client';
// Next.js App Router adapter. Render <Engine setup={…} /> once, as the LAST child of <body> in the
// root layout (React runs child effects first, so page components register before the engine boots).
// `setup` (global motion: transition, loader, background, driver) must come from a client module.
// Internal links (plain <a> or next/link) get the leave → push → enter transition automatically.
// Opt a link out with data-no-transition. Back/forward re-inits the page without the curtain.
import { useEffect, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { boot, cleanup, enter, leave, onPage, scrollToTarget, type PageFn } from './index';

export function Engine({ setup }: { setup?: () => void }) {
  const router = useRouter();
  const pathname = usePathname();
  const mode = useRef<'idle' | 'push' | 'pop'>('idle');
  const first = useRef(true);
  const shown = useRef(pathname);
  const watchdog = useRef<ReturnType<typeof setTimeout> | null>(null);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { boot(setup); }, []);

  useEffect(() => {
    const onClick = async (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element).closest('a');
      if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download') || a.hasAttribute('data-no-transition')) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || (url.pathname === location.pathname && url.hash)) return; // external or hash
      if (url.pathname === location.pathname) { // already on this page: glide back to the top
        e.preventDefault();
        if (mode.current !== 'idle') return;
        if (location.hash) history.pushState(null, '', url.pathname + url.search);
        scrollToTarget(0);
        return;
      }
      e.preventDefault(); // next/link sees defaultPrevented and stands down
      if (mode.current !== 'idle') return;
      mode.current = 'push';
      const href = url.pathname + url.search + url.hash;
      router.prefetch(href);
      await leave();
      cleanup();
      // Safety net: if the new page never arrives (slow or failed fetch), uncover the old one and give scroll and links back.
      watchdog.current = setTimeout(() => {
        if (mode.current !== 'push') return;
        mode.current = 'idle';
        enter({ transition: true, scrollTop: false });
      }, 5000);
      router.push(href, { scroll: false });
    };
    // A jump to a #hash also fires popstate. Same page = nothing to tear down, or it would never be rebuilt.
    const onPop = () => {
      if (location.pathname === shown.current) return;
      mode.current = 'pop';
      cleanup();
    };
    document.addEventListener('click', onClick, true);
    addEventListener('popstate', onPop);
    return () => {
      document.removeEventListener('click', onClick, true);
      removeEventListener('popstate', onPop);
    };
  }, [router]);

  useEffect(() => {
    shown.current = pathname;
    if (first.current) { first.current = false; return; }
    if (watchdog.current) clearTimeout(watchdog.current);
    const pop = mode.current === 'pop';
    mode.current = 'idle';
    enter({ transition: !pop, scrollTop: !pop });
  }, [pathname]);

  return null;
}

/** Component-level page code: runs when the page is ready (after the loader), reverted on leave. */
export function usePage(fn: PageFn) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => onPage(fn), []);
}
