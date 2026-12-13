import "../public-site.css";
import "../(lp)/landing-page.css";
import "./lsf-connect.css";

/**
 * Casca do LSF Connect. Sem cabeçalho, rodapé, botões flutuantes nem aviso
 * de cookies do site: a contagem e o portal ocupam o ecrã inteiro, e os
 * tablets do evento só devem deixar fazer a estimativa.
 */
export default function LsfConnectLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
