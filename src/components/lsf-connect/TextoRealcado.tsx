import { partesRealcadas } from "@/lib/lsf-connect";

/** Um título do painel em que o texto entre *asteriscos* sai a laranja. */
export function TextoRealcado({ texto }: { texto: string }) {
  return (
    <>
      {partesRealcadas(texto).map((parte, i) =>
        parte.realce ? (
          <span key={i} className="text-[#ff6a13]">
            {parte.texto}
          </span>
        ) : (
          <span key={i}>{parte.texto}</span>
        ),
      )}
    </>
  );
}
