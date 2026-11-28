import { useEffect, useState } from "react";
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
    <div className="wrap">
      <header className="topbar">
        <a href="/" className="brand" onClick={(e) => navigate(e, "/")}>
          Rumichaca
        </a>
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
      </header>
      <main>{isJurado ? <JuradoPage /> : <PreflightPage />}</main>
    </div>
  );
}
