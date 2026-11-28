import { useEffect, useState } from "react";
import { BrandMark } from "./components/BrandMark";
import { JuradoPage } from "./pages/JuradoPage";
import { PreflightPage } from "./pages/PreflightPage";

export function App() {
  const [pathname, setPathname] = useState(() => window.location.pathname);

  useEffect(() => {
    const onPop = () => setPathname(window.location.pathname);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  function navigate(e: React.MouseEvent<HTMLAnchorElement>, to: string) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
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
          <nav className="nav" aria-label="Navegación principal">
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
          </nav>
        </div>
      </header>

      <main className="main-wrap">
        {isJurado ? <JuradoPage /> : <PreflightPage />}
      </main>

      <footer className="app-footer">
        <div className="app-footer-inner">
          <span>Esta aplicación nunca mueve dinero.</span>
          <span>Empresas, NIT/RUC y facturas son datos simulados.</span>
          <span>ISD calculado sin exención de $1.446/quincena (no verificado con contador).</span>
        </div>
      </footer>
    </div>
  );
}
