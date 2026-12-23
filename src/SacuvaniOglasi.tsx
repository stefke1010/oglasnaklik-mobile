
import { useCallback, useEffect, useState } from "react";

type Oglas = {
  id: number;
  naslov?: string;
  cena?: number | string;
  valuta?: string;
  mesto?: string;
  slika_url?: string | string[];
};

type Korisnik = {
  id: number;
};

function obradiSliku(vrednost?: string | string[]): string {
  if (!vrednost) return "";

  if (Array.isArray(vrednost)) {
    return obradiSliku(vrednost[0]);
  }

  if (typeof vrednost !== "string") return "";

  const tekst = vrednost.trim();
  if (!tekst) return "";

  try {
    const parsirano = JSON.parse(tekst);

    if (Array.isArray(parsirano)) {
      return obradiSliku(parsirano[0]);
    }

    if (typeof parsirano === "string") {
      return parsirano;
    }
  } catch {
    // Обична URL адреса или Base64 слика.
  }

  return tekst;
}

function formatCena(cena?: number | string, valuta?: string) {
  const broj = Number(cena);

  if (cena === undefined || cena === null || cena === "" || !Number.isFinite(broj)) {
    return "Цена није наведена";
  }

  return `${broj.toLocaleString("sr-RS")} ${valuta || "RSD"}`;
}

export default function SacuvaniOglasi() {
  const [korisnik, setKorisnik] = useState<Korisnik | null>(null);
  const [oglasi, setOglasi] = useState<Oglas[]>([]);
  const [ucitavanje, setUcitavanje] = useState(true);
  const [greska, setGreska] = useState("");
  const [uklanjanje, setUklanjanje] = useState<number | null>(null);

  useEffect(() => {
    try {
      const sacuvano = JSON.parse(
        localStorage.getItem("prijavljen_korisnik") || "null",
      );

      if (!sacuvano?.id) {
        window.location.href = "/prijava/";
        return;
      }

      setKorisnik(sacuvano);
    } catch {
      window.location.href = "/prijava/";
    }
  }, []);

  const ucitajOglase = useCallback(async () => {
    if (!korisnik?.id) return;

    setUcitavanje(true);
    setGreska("");

    try {
      const odgovor = await fetch(
        `/api/sacuvani-oglasi?korisnik_id=${encodeURIComponent(korisnik.id)}`,
        { cache: "no-store" },
      );

      const tekst = await odgovor.text();
      let podaci;

      try {
        podaci = JSON.parse(tekst);
      } catch {
        throw new Error("Сервер није вратио исправан одговор.");
      }

      if (!odgovor.ok) {
        throw new Error(
          podaci.greska || "Грешка при учитавању сачуваних огласа.",
        );
      }

      setOglasi(Array.isArray(podaci.oglasi) ? podaci.oglasi : []);
    } catch (error) {
      setGreska(
        error instanceof Error
          ? error.message
          : "Грешка при учитавању сачуваних огласа.",
      );
    } finally {
      setUcitavanje(false);
    }
  }, [korisnik]);

  useEffect(() => {
    void ucitajOglase();
  }, [ucitajOglase]);

  async function ukloniSacuvaniOglas(id: number) {
    if (!korisnik?.id) return;

    setUklanjanje(id);

    try {
      const odgovor = await fetch("/api/sacuvani-oglasi", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          akcija: "ukloni",
          korisnik_id: korisnik.id,
          oglas_id: id,
        }),
      });

      const podaci = await odgovor.json();

      if (!odgovor.ok || !podaci.uspeh) {
        throw new Error(
          podaci.greska || "Оглас није могао бити уклоњен.",
        );
      }

      setOglasi((prethodni) =>
        prethodni.filter((oglas) => Number(oglas.id) !== Number(id)),
      );
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "Грешка при уклањању огласа.",
      );
    } finally {
      setUklanjanje(null);
    }
  }

  return (
    <main className="desni-sadrzaj moji-oglasi-stranica">
      <div className="moji-oglasi-naslov">
        <div>
          <h1>Сачувани огласи</h1>
          <p>Овде можете пронаћи све огласе које сте сачували.</p>
        </div>
      </div>

      <section className="moji-oglasi-glavna">
        <div id="sacuvani-oglasi-lista" className="moji-oglasi-lista">
          {ucitavanje ? (
            <div className="moji-oglasi-ucitavanje">
              Учитавање сачуваних огласа...
            </div>
          ) : greska ? (
            <div className="moji-oglasi-prazno">
              <strong>Није могуће учитати сачуване огласе.</strong>
              <p>{greska}</p>
              <button
                type="button"
                className="moji-pokusaj-btn"
                onClick={() => void ucitajOglase()}
              >
                Покушајте поново
              </button>
            </div>
          ) : oglasi.length === 0 ? (
            <div className="moji-oglasi-prazno">
              <div className="moji-prazno-ikona">♡</div>
              <h3>Немате сачуваних огласа</h3>
              <p>
                Када сачувате неки оглас кликом на срце,
                он ће се појавити овде.
              </p>
              <a href="/oglasi/" className="moji-dodaj-oglas">
                Погледајте огласе
              </a>
            </div>
          ) : (
            oglasi.map((oglas) => {
              const slika = obradiSliku(oglas.slika_url);

              return (
                <article className="moji-oglas-kartica" key={oglas.id}>
                  <div className="moji-oglas-slika-okvir">
                    {slika ? (
                      <img
                        src={slika}
                        alt={oglas.naslov || "Слика огласа"}
                        className="moji-oglas-slika"
                        loading="lazy"
                        onError={(event) => {
                          event.currentTarget.style.display = "none";
                          const okvir = event.currentTarget.parentElement;
                          if (okvir) {
                            const poruka = document.createElement("span");
                            poruka.textContent = "Нема слике";
                            okvir.appendChild(poruka);
                          }
                        }}
                      />
                    ) : (
                      <span>Нема слике</span>
                    )}
                  </div>

                  <div className="moji-oglas-podaci">
                    <h3 className="moji-oglas-naslov">
                      {oglas.naslov || "Оглас без наслова"}
                    </h3>

                    <div className="moji-oglas-detalji">
                      <p className="moji-oglas-mesto">
                        📍 {oglas.mesto || "Место није наведено"}
                      </p>

                      <strong className="moji-oglas-cena">
                        {formatCena(oglas.cena, oglas.valuta)}
                      </strong>
                    </div>
                  </div>

                  <div className="moji-oglas-akcije">
                    <a
                      href={`/oglas/?id=${encodeURIComponent(oglas.id)}`}
                      className="moji-akcija izmeni"
                    >
                      Погледај оглас
                    </a>

                    <button
                      type="button"
                      className="moji-akcija obrisi"
                      disabled={uklanjanje === oglas.id}
                      onClick={() => void ukloniSacuvaniOglas(oglas.id)}
                    >
                      {uklanjanje === oglas.id
                        ? "Уклањање..."
                        : "Уклони из сачуваних"}
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </section>
    </main>
  );
}
