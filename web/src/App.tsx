import { useEffect, useRef, useState } from "react";
import { BrandMark } from "./components/BrandMark";
import { JuradoPage } from "./pages/JuradoPage";
import { PreflightPage } from "./pages/PreflightPage";

export function App() {
  const [pathname, setPathname] = useState(() => window.location.pathname);
  const mobileMenuRef = useRef<HTMLDetailsElement | null>(null);

  useEffect(() => {
    const onPop = () => setPathname(window.location.pathname);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  function navigate(e: React.MouseEvent<HTMLAnchorElement>, to: string) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    if (mobileMenuRef.current) {
      mobileMenuRef.current.open = false;
    }
    if (window.location.pathname !== to) {
      window.history.pushState(null, "", to);
      setPathname(to);
    }
  }

  const isJurado = pathname === "/jurado" || pathname.startsWith("/jurado/");

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="topbar-left">
            <a href="/" className="brand-link" onClick={(e) => navigate(e, "/")}>
              <BrandMark />
            </a>
            <span className="badge badge-sim topbar-sim-badge">Demo · datos simulados</span>
          </div>

          <nav className="nav nav-desktop" aria-label="Navegación principal">
            <a
              href="/"
              aria-current={!isJurado ? "page" : undefined}
              onClick={(e) => navigate(e, "/")}
            >
              Pre-vuelo
            </a>
            <a
              href="/jurado"
              aria-current={isJurado ? "page" : undefined}
              onClick={(e) => navigate(e, "/jurado")}
            >
              Jurado
            </a>
            <a href="/deck/">Deck</a>
            <a href="/arquitectura">Arquitectura</a>
          </nav>

          <details ref={mobileMenuRef} className="mobile-nav-menu">
            <summary aria-label="Abrir menú de navegación">
              <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <path
                  d="M3 5.5H17M3 10H17M3 14.5H17"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
              <span>{isJurado ? "Jurado" : "Menú"}</span>
            </summary>
            <nav className="mobile-nav-dropdown" aria-label="Menú móvil">
              <a
                href="/"
                aria-current={!isJurado ? "page" : undefined}
                onClick={(e) => navigate(e, "/")}
              >
                Pre-vuelo
              </a>
              <a
                href="/jurado"
                aria-current={isJurado ? "page" : undefined}
                onClick={(e) => navigate(e, "/jurado")}
              >
                Jurado
              </a>
              <a href="/deck/">Deck</a>
              <a href="/arquitectura">Arquitectura</a>
            </nav>
          </details>
        </div>
      </header>

      <main className="main-wrap">
        {isJurado ? <JuradoPage /> : <PreflightPage />}
      </main>

      <footer className="app-footer">
        <div className="app-footer-inner">
          <span>Esta aplicación nunca mueve dinero.</span>
          <span>Empresas, NIT/RUC y facturas son datos simulados.</span>
          <span>
            Calculado sin exención (caso conservador). La exención de $1.446/quincena puede reducirlo; confírmalo con tu banco o contador.
          </span>
        </div>
      </footer>
    </div>
  );
}
