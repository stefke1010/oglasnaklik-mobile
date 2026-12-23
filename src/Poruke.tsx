
import { useCallback, useEffect, useRef, useState } from "react";

type Razgovor = {
  oglas_id: number;
  oglas_naslov: string;
  oglas_slika?: string;
  sagovornik_id: number;
  sagovornik_ime: string;
  sagovornik_username?: string;
  sagovornik_slika?: string;
  poslednja_poruka?: string;
  neprocitano?: boolean;
  broj_neprocitanih?: number;
};

type Poruka = {
  id: number;
  posiljalac_id: number;
  primalac_id: number;
  tekst: string;
  poslato_u?: string;
  prilozi?: string;
};

type Oglas = {
  id: number;
  naslov: string;
  cena: number | string;
  valuta: string;
  mesto: string;
  slika_url?: string;
};

type Sagovornik = {
  id: number;
  ime?: string;
  prezime?: string;
  username?: string;
  kreiran_u?: string;
};

function izvuciSliku(vrednost?: string): string {
  if (!vrednost) return "/favicon.png";

  try {
    const parsed = JSON.parse(vrednost);
    if (Array.isArray(parsed)) return izvuciSliku(parsed[0]);
    if (typeof parsed === "string") return parsed;
  } catch {
    // Вредност може већ бити URL или data URI.
  }

  return vrednost;
}

function vremePoruke(vrednost?: string) {
  if (!vrednost) return "";

  const datum = new Date(vrednost);
  if (Number.isNaN(datum.getTime())) return "";

  return datum.toLocaleTimeString("sr-RS", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function Poruke() {
  const [korisnik, setKorisnik] = useState<any>(null);
  const [razgovori, setRazgovori] = useState<Razgovor[]>([]);
  const [poruke, setPoruke] = useState<Poruka[]>([]);
  const [oglas, setOglas] = useState<Oglas | null>(null);
  const [sagovornik, setSagovornik] = useState<Sagovornik | null>(null);

  const [aktivniOglasId, setAktivniOglasId] = useState<number | null>(null);
  const [aktivniSagovornikId, setAktivniSagovornikId] = useState<number | null>(null);

  const [tekst, setTekst] = useState("");
  const [ucitavanje, setUcitavanje] = useState(true);
  const [slanje, setSlanje] = useState(false);
  const [greska, setGreska] = useState("");
  const [jaBlokirao, setJaBlokirao] = useState(false);
  const [meneBlokirao, setMeneBlokirao] = useState(false);

  const listaPorukaRef = useRef<HTMLDivElement>(null);
  const aktivniRef = useRef({ oglasId: 0, sagovornikId: 0 });

  useEffect(() => {
    try {
      const sacuvano = JSON.parse(
        localStorage.getItem("prijavljen_korisnik") || "null",
      );

      if (!sacuvano?.id) {
        window.location.replace("/prijava/");
        return;
      }

      setKorisnik(sacuvano);

      const params = new URLSearchParams(window.location.search);
      const oglasId = Number(params.get("oglasId"));
      const userId = Number(params.get("userId"));

      if (oglasId > 0 && userId > 0) {
        aktivniRef.current = {
          oglasId,
          sagovornikId: userId,
        };
        setAktivniOglasId(oglasId);
        setAktivniSagovornikId(userId);
      }
    } catch {
      window.location.replace("/prijava/");
    }
  }, []);

  const ucitajRazgovore = useCallback(async () => {
    if (!korisnik?.id) return;

    try {
      const odgovor = await fetch(
        `/api/poruke?korisnik_id=${encodeURIComponent(korisnik.id)}`,
        { cache: "no-store" },
      );

      const podaci = await odgovor.json();

      if (!odgovor.ok) {
        throw new Error(podaci.greska || "Грешка при учитавању разговора.");
      }

      setRazgovori(
        Array.isArray(podaci.razgovori) ? podaci.razgovori : [],
      );
      setGreska("");
    } catch (error) {
      setGreska(
        error instanceof Error ? error.message : "Грешка при учитавању.",
      );
    } finally {
      setUcitavanje(false);
    }
  }, [korisnik]);

  const ucitajPoruke = useCallback(async (
    oglasId: number,
    sagovornikId: number,
    tiho = false,
  ) => {
    if (!korisnik?.id) return;

    try {
      const odgovor = await fetch(
        `/api/poruke?korisnik_id=${encodeURIComponent(korisnik.id)}&oglas_id=${encodeURIComponent(oglasId)}&sagovornik_id=${encodeURIComponent(sagovornikId)}`,
        { cache: "no-store" },
      );

      const podaci = await odgovor.json();

      if (!odgovor.ok) {
        throw new Error(podaci.greska || "Грешка при учитавању порука.");
      }

      setPoruke(Array.isArray(podaci.poruke) ? podaci.poruke : []);
      setOglas(podaci.oglas || null);
      setSagovornik(podaci.sagovornik || null);
      setJaBlokirao(Boolean(podaci.ja_blokirao));
      setMeneBlokirao(Boolean(podaci.mene_blokirao));

      if (!tiho) {
        requestAnimationFrame(() => {
          const lista = listaPorukaRef.current;
          if (lista) lista.scrollTop = lista.scrollHeight;
        });
      }
    } catch (error) {
      if (!tiho) {
        setGreska(
          error instanceof Error ? error.message : "Грешка при учитавању.",
        );
      }
    }
  }, [korisnik]);

  useEffect(() => {
    if (!korisnik?.id) return;

    void ucitajRazgovore();

    const interval = window.setInterval(() => {
      void ucitajRazgovore();

      const aktivni = aktivniRef.current;
      if (aktivni.oglasId && aktivni.sagovornikId) {
        void ucitajPoruke(
          aktivni.oglasId,
          aktivni.sagovornikId,
          true,
        );
      }
    }, 5000);

    return () => window.clearInterval(interval);
  }, [korisnik, ucitajRazgovore, ucitajPoruke]);

  useEffect(() => {
    if (
      korisnik?.id &&
      aktivniOglasId &&
      aktivniSagovornikId
    ) {
      void ucitajPoruke(aktivniOglasId, aktivniSagovornikId);
    }
  }, [korisnik, aktivniOglasId, aktivniSagovornikId, ucitajPoruke]);

  function otvoriRazgovor(r: Razgovor) {
    const oglasId = Number(r.oglas_id);
    const userId = Number(r.sagovornik_id);

    aktivniRef.current = {
      oglasId,
      sagovornikId: userId,
    };

    setAktivniOglasId(oglasId);
    setAktivniSagovornikId(userId);

    setPoruke([]);
    setOglas(null);
    setSagovornik(null);
    setGreska("");

    window.history.replaceState(
      null,
      "",
      `/poruke/?oglasId=${oglasId}&userId=${userId}`,
    );

    void ucitajPoruke(oglasId, userId);
  }

  async function posaljiPoruku(event: React.FormEvent) {
    event.preventDefault();

    if (
      !tekst.trim() ||
      !aktivniOglasId ||
      !aktivniSagovornikId ||
      slanje ||
      jaBlokirao ||
      meneBlokirao
    ) return;

    const poslatiTekst = tekst.trim();
    setSlanje(true);
    setTekst("");

    try {
      const odgovor = await fetch("/api/poruke", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          oglas_id: aktivniOglasId,
          posiljalac_id: korisnik.id,
          primalac_id: aktivniSagovornikId,
          tekst: poslatiTekst,
        }),
      });

      const podaci = await odgovor.json();

      if (!odgovor.ok || !podaci.uspeh) {
        throw new Error(podaci.greska || "Порука није послата.");
      }

      await Promise.all([
        ucitajPoruke(aktivniOglasId, aktivniSagovornikId),
        ucitajRazgovore(),
      ]);
    } catch (error) {
      setTekst(poslatiTekst);
      setGreska(
        error instanceof Error ? error.message : "Грешка при слању поруке.",
      );
    } finally {
      setSlanje(false);
    }
  }

  async function obrisiPoruku(id: number) {
    if (!window.confirm("Да ли желите да обришете ову поруку?")) return;

    try {
      const odgovor = await fetch("/api/poruke", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          poruka_id: id,
          korisnik_id: korisnik.id,
        }),
      });

      const podaci = await odgovor.json();

      if (!odgovor.ok || !podaci.uspeh) {
        throw new Error(podaci.greska || "Брисање није успело.");
      }

      setPoruke((stare) => stare.filter((p) => p.id !== id));
      void ucitajRazgovore();
    } catch (error) {
      alert(error instanceof Error ? error.message : "Брисање није успело.");
    }
  }

  async function promeniBlokiranje() {
    if (!aktivniSagovornikId || !korisnik?.id) return;

    const akcija = jaBlokirao ? "odblokiraj" : "blokiraj";

    try {
      const odgovor = await fetch("/api/poruke", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          akcija,
          blokirao_id: korisnik.id,
          blokirani_id: aktivniSagovornikId,
        }),
      });

      const podaci = await odgovor.json();

      if (!odgovor.ok || !podaci.uspeh) {
        throw new Error(podaci.greska || "Акција није успела.");
      }

      await ucitajPoruke(
        aktivniOglasId!,
        aktivniSagovornikId,
      );
    } catch (error) {
      alert(error instanceof Error ? error.message : "Акција није успела.");
    }
  }

  function nazadNaRazgovore() {
    aktivniRef.current = { oglasId: 0, sagovornikId: 0 };
    setAktivniOglasId(null);
    setAktivniSagovornikId(null);
    setPoruke([]);
    setOglas(null);
    setSagovornik(null);
    window.history.replaceState(null, "", "/poruke/");
  }

  return (
    <main className="desni-sadrzaj">
      <div className={`cet-okvir ${aktivniOglasId ? "mobilni-otvoren-cet" : ""}`}>
        <section className="cet-lista-razgovora">
          <div className="cet-lista-zaglavlje">Разговори</div>

          <div className="razgovori-stavke">
            {ucitavanje ? (
              <p className="cet-prazno-tekst">Учитавање разговора...</p>
            ) : greska && razgovori.length === 0 ? (
              <p className="cet-prazno-tekst">{greska}</p>
            ) : razgovori.length === 0 ? (
              <p className="cet-prazno-tekst">
                Још увек немате порука.
              </p>
            ) : (
              razgovori.map((r) => {
                const aktivan =
                  Number(r.oglas_id) === aktivniOglasId &&
                  Number(r.sagovornik_id) === aktivniSagovornikId;

                return (
                  <button
                    type="button"
                    key={`${r.oglas_id}-${r.sagovornik_id}`}
                    className={`razgovor-stavka ${aktivan ? "aktivna" : ""} ${r.neprocitano ? "neprocitano" : ""}`}
                    onClick={() => otvoriRazgovor(r)}
                  >
                    <img
                      src={izvuciSliku(r.oglas_slika)}
                      alt="Оглас"
                      className="razgovor-slika"
                      onError={(e) => {
                        e.currentTarget.src = "/favicon.png";
                      }}
                    />

                    <span className="razgovor-tekstovi">
                      <span className="razgovor-ime">
                        {r.sagovornik_ime}
                      </span>
                      <span className="razgovor-oglas">
                        {r.oglas_naslov}
                      </span>
                      <span className="razgovor-poslednja">
                        {r.poslednja_poruka || " "}
                      </span>
                    </span>

                    {Number(r.broj_neprocitanih) > 0 && (
                      <span className="poruke-broj">
                        {r.broj_neprocitanih}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </section>

        <section className="cet-prozor">
          {!aktivniOglasId || !aktivniSagovornikId ? (
            <div className="cet-prazan-ekran">
              <p>
                Изаберите разговор са леве стране или пошаљите поруку
                са неког огласа.
              </p>
            </div>
          ) : (
            <div className="cet-aktivan-ekran">
              <div className="cet-sagovornik-traka">
                <button
                  type="button"
                  className="cet-nazad-btn"
                  onClick={nazadNaRazgovore}
                  aria-label="Назад"
                >
                  ←
                </button>

                <strong style={{ flex: 1 }}>
                  {sagovornik
                    ? `${sagovornik.ime || ""} ${sagovornik.prezime || ""} (@${sagovornik.username || ""})`
                    : "Разговор"}
                </strong>

                <button
                  type="button"
                  className={`dugme-blok-malo ${jaBlokirao ? "odblokiraj" : ""}`}
                  onClick={() => void promeniBlokiranje()}
                >
                  {jaBlokirao ? "Одблокирај" : "Блокирај"}
                </button>
              </div>

              {oglas && (
                <a
                  href={`/oglas/?id=${oglas.id}`}
                  className="cet-oglas-traka"
                >
                  <img
                    src={izvuciSliku(oglas.slika_url)}
                    alt={oglas.naslov}
                    onError={(e) => {
                      e.currentTarget.src = "/favicon.png";
                    }}
                  />
                  <div className="cet-oglas-info">
                    <div className="cet-oglas-naslov">
                      {oglas.naslov}
                    </div>
                    <div className="cet-oglas-meta">
                      <span className="cet-oglas-cena">
                        {oglas.cena} {oglas.valuta}
                      </span>
                      <span className="cet-oglas-mesto">
                        {oglas.mesto}
                      </span>
                    </div>
                  </div>
                </a>
              )}

              <div className="cet-poruke-lista" ref={listaPorukaRef}>
                {poruke.length === 0 ? (
                  <div className="cet-prazan-razgovor">
                    <p>Напишите прву поруку.</p>
                  </div>
                ) : (
                  poruke.map((p) => {
                    const moja =
                      Number(p.posiljalac_id) === Number(korisnik?.id);

                    return (
                      <div
                        key={p.id}
                        className={`poruka-red ${moja ? "moja" : "tudja"}`}
                      >
                        <div className="poruka-balon">
                          {p.tekst && (
                            <div className="poruka-tekst">{p.tekst}</div>
                          )}

                          <div className="poruka-donji-red">
                            {moja && (
                              <button
                                type="button"
                                className="obrisi-poruku-btn"
                                onClick={() => void obrisiPoruku(p.id)}
                              >
                                Обриши
                              </button>
                            )}

                            <span className="poruka-vreme">
                              {vremePoruke(p.poslato_u)}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {jaBlokirao || meneBlokirao ? (
                <div className="cet-blok-traka">
                  {jaBlokirao
                    ? "Блокирали сте овог корисника. Одблокирајте га да бисте поново слали поруке."
                    : "Овај корисник вас је блокирао. Не можете слати поруке."}
                </div>
              ) : (
                <form
                  className="cet-unos-traka"
                  onSubmit={(e) => void posaljiPoruku(e)}
                >
                  <textarea
                    rows={1}
                    value={tekst}
                    onChange={(e) => setTekst(e.target.value)}
                    placeholder="Унесите Вашу поруку..."
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        e.currentTarget.form?.requestSubmit();
                      }
                    }}
                  />

                  <button
                    type="submit"
                    className="dugme-posalji-cet"
                    disabled={slanje || !tekst.trim()}
                  >
                    {slanje ? "..." : "Пошаљи"}
                  </button>
                </form>
              )}
            </div>
          )}
        </section>
      </div>

      {greska && razgovori.length > 0 && (
        <p className="poruke-greska">{greska}</p>
      )}
    </main>
  );
}
