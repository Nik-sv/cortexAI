import { useCallback, useEffect, useState } from "react";
import { RouterContext, useRouter } from "./routerContext";

function normalizePath(pathname = "/") {
  if (!pathname || pathname === "/") return "/";
  return pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
}

export function RouterProvider({ children }) {
  const [path, setPath] = useState(() => normalizePath(window.location.pathname));

  useEffect(() => {
    const onPopState = () => {
      setPath(normalizePath(window.location.pathname));
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const navigate = useCallback((to, options = {}) => {
    if (!to) return;
    if (to.startsWith("#")) {
      const target = document.getElementById(to.slice(1));
      if (target) target.scrollIntoView({ behavior: "smooth" });
      return;
    }

    const [rawPath, hash] = to.split("#");
    const nextPath = normalizePath(rawPath || "/");
    const currentPath = normalizePath(window.location.pathname);

    if (nextPath !== currentPath) {
      if (options.replace) {
        window.history.replaceState({}, "", to);
      } else {
        window.history.pushState({}, "", to);
      }
      setPath(nextPath);
    }

    if (hash) {
      requestAnimationFrame(() => {
        const el = document.getElementById(hash);
        if (el) el.scrollIntoView({ behavior: "smooth" });
      });
    } else if (!options.preserveScroll) {
      window.scrollTo({ top: 0, behavior: "auto" });
    }
  }, []);

  return (
    <RouterContext.Provider value={{ path, navigate }}>
      {children}
    </RouterContext.Provider>
  );
}

export function AppLink({ to, onClick, children, ...props }) {
  const { navigate } = useRouter();
  return (
    <a
      href={to}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
          return;
        }
        e.preventDefault();
        onClick?.(e);
        navigate(to);
      }}
      {...props}
    >
      {children}
    </a>
  );
}
