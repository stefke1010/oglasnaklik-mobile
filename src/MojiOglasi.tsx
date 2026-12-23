
import { useCallback, useEffect, useState } from "react";

type Oglas = {
  id: number;
  naslov?: string;
  cena: number | string;
  valuta?: string;
  mesto?: string;
  slika_url?: string | string[];
  status: "aktivan" | "parkiran";
};

type Korisnik = {
  id: number;
};

type Filter = "svi" | "aktivan" | "parkiran";

function obradiSliku(vrednost?: string | string[]): string {
  if (!vrednost) return "";

  if (Array.isArray(vrednost)) {
    return obradiSliku(vrednost[0]);
  }

  if (typeof vrednost !== "string") return "";

  try {
    const parsirano = JSON.parse(vrednost);

    if (Array.isArray(parsirano)) {
      return obradiSliku(parsirano[0]);
    }

    if (typeof parsirano === "string") {
      return parsirano;
    }
  } catch {
    // Vrednost je običan URL ili data URI.
  }

  return vrednost;
}

function formatCena(cena: number | string, valuta?: string) {
  const broj = Number(cena);

  if (!Number.isFinite(broj)) return "Цена није наведена";

  return `${broj.toLocaleString("sr-RS")} ${valuta || "RSD"}`;
}

export default function MojiOglasi() {
  const [oglasi, setOglasi] = useState<Oglas[]>([]);
  const [filter, setFilter] = useState<Filter>("svi");
  const [ucitavanje, setUcitavanje] = useState(true);
  const [greska, setGreska] = useState("");
  const [korisnik, setKorisnik] = useState<Korisnik | null>(null);
  const [obrada, setObrada] = useState<number | null>(null);

  useEffect(() => {
    try {
      const sacuvan = JSON.parse(
        localStorage.getItem("prijavljen_korisnik") || "null",
      );

      if (!sacuvan?.id) {
        window.location.href = "/prijava/";
        return;
      }

      setKorisnik(sacuvan);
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
        `/api/oglasi?moji=1&korisnik_id=${encodeURIComponent(korisnik.id)}`,
        { cache: "no-store" },
      );

      const podaci = await odgovor.json();

      if (!odgovor.ok) {
        throw new Error(
          podaci.greska || "Грешка при учитавању огласа.",
        );
      }

      setOglasi(Array.isArray(podaci.oglasi) ? podaci.oglasi : []);
    } catch (error) {
      setGreska(
        error instanceof Error
          ? error.message
          : "Није могуће учитати огласе.",
      );
    } finally {
      setUcitavanje(false);
    }
  }, [korisnik]);

  useEffect(() => {
    if (korisnik?.id) {
      void ucitajOglase();
    }
  }, [korisnik, ucitajOglase]);

  async function promeniStatus(oglas: Oglas) {
    if (!korisnik) return;

    const akcija = oglas.status === "aktivan" ? "parkiraj" : "aktiviraj";

    const potvrda =
      akcija === "parkiraj"
        ? "Да ли желите да паркирате овај оглас?"
        : "Да ли желите поново да активирате овај оглас?";

    if (!window.confirm(potvrda)) return;

    setObrada(oglas.id);

    try {
      const odgovor = await fetch("/api/oglasi", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          akcija,
          oglas_id: oglas.id,
          korisnik_id: korisnik.id,
        }),
      });

      const podaci = await odgovor.json();

      if (!odgovor.ok) {
        throw new Error(podaci.greska || "Операција није успела.");
      }

      await ucitajOglase();
    } catch (error) {
      window.alert(
        error instanceof Error ? error.message : "Дошло је до грешке.",
      );
    } finally {
      setObrada(null);
    }
  }

  async function obrisiOglas(oglas: Oglas) {
    if (!korisnik) return;

    const potvrda = window.confirm(
      `Да ли сигурно желите да обришете оглас "${oglas.naslov || "Без наслова"}"?\n\nОва радња је трајна.`,
    );

    if (!potvrda) return;

    setObrada(oglas.id);

    try {
      const odgovor = await fetch("/api/oglasi", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          akcija: "obrisi",
          oglas_id: oglas.id,
          korisnik_id: korisnik.id,
        }),
      });

      const podaci = await odgovor.json();

      if (!odgovor.ok) {
        throw new Error(podaci.greska || "Брисање није успело.");
      }

      await ucitajOglase();
    } catch (error) {
      window.alert(
        error instanceof Error ? error.message : "Дошло је до грешке.",
      );
    } finally {
      setObrada(null);
    }
  }

  const aktivni = oglasi.filter(
    (oglas) => oglas.status === "aktivan",
  ).length;

  const parkirani = oglasi.filter(
    (oglas) => oglas.status === "parkiran",
  ).length;

  const filtriraniOglasi =
    filter === "svi"
      ? oglasi
      : oglasi.filter((oglas) => oglas.status === filter);

  function promeniFilter(noviFilter: Filter) {
    setFilter(noviFilter);
  }

  return (
    <main className="kontejner moji-oglasi-stranica">
      <div className="moji-oglasi-naslov">
        <div>
          <h1>Моји огласи</h1>
          <p>Управљајте огласима које сте објавили.</p>
        </div>
      </div>

      <section className="moji-statistika">
        <div className="moji-stat-kartica">
          <span>Укупно огласа</span>
          <strong>{oglasi.length}</strong>
        </div>

        <div className="moji-stat-kartica">
          <span>Активни огласи</span>
          <strong>{aktivni}</strong>
        </div>

        <div className="moji-stat-kartica">
          <span>Паркирани огласи</span>
          <strong>{parkirani}</strong>
        </div>
      </section>

      <section className="moji-oglasi-glavna">
        <div className="moji-oglasi-filteri">
          <button
            type="button"
            className={`moji-filter ${filter === "svi" ? "aktivan" : ""}`}
            onClick={() => promeniFilter("svi")}
          >
            Сви огласи
          </button>

          <button
            type="button"
            className={`moji-filter ${filter === "aktivan" ? "aktivan" : ""}`}
            onClick={() => promeniFilter("aktivan")}
          >
            Активни
          </button>

          <button
            type="button"
            className={`moji-filter ${filter === "parkiran" ? "aktivan" : ""}`}
            onClick={() => promeniFilter("parkiran")}
          >
            Паркирани
          </button>
        </div>

        <div className="moji-oglasi-lista">
          {ucitavanje ? (
            <div className="moji-oglasi-ucitavanje">
              Учитавање ваших огласа...
            </div>
          ) : greska ? (
            <div className="moji-oglasi-prazno">
              <strong>Није могуће учитати огласе.</strong>
              <p>{greska}</p>
              <button
                type="button"
                className="moji-pokusaj-btn"
                onClick={() => void ucitajOglase()}
              >
                Покушајте поново
              </button>
            </div>
          ) : filtriraniOglasi.length === 0 ? (
            <div className="moji-oglasi-prazno">
              <div className="moji-prazno-ikona">▤</div>
              <h3>Нема огласа</h3>
              <p>
                {filter === "parkiran"
                  ? "Немате паркираних огласа."
                  : filter === "aktivan"
                    ? "Тренутно немате активних огласа."
                    : "Још увек нисте објавили ниједан оглас."}
              </p>
              <a href="/novi-oglas/" className="moji-dodaj-oglas">
                + Поставите оглас
              </a>
            </div>
          ) : (
            filtriraniOglasi.map((oglas) => {
              const aktivanOglas = oglas.status === "aktivan";
              const slika = obradiSliku(oglas.slika_url);

              return (
                <article className="moji-oglas-kartica" key={oglas.id}>
                  <div className="moji-oglas-slika-okvir">
                    {slika ? (
                      <img
                        className="moji-oglas-slika"
                        src={slika}
                        alt={oglas.naslov || "Слика огласа"}
                        onError={(event) => {
                          event.currentTarget.style.display = "none";
                          const okvir = event.currentTarget.parentElement;
                          if (okvir) {
                            const tekst = document.createElement("span");
                            tekst.textContent = "Нема слике";
                            okvir.appendChild(tekst);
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

                      <span
                        className={`moji-oglas-status ${
                          aktivanOglas
                            ? "status-aktivan"
                            : "status-parkiran"
                        }`}
                      >
                        {aktivanOglas ? "Активан" : "Паркиран"}
                      </span>
                    </div>
                  </div>

                  <div className="moji-oglas-akcije">
                    <a
                      className="moji-akcija izmeni"
                      href={`/oglas/uredi?id=${encodeURIComponent(oglas.id)}`}
                    >
                      Измени
                    </a>

                    <button
                      type="button"
                      className="moji-akcija parkiraj"
                      disabled={obrada === oglas.id}
                      onClick={() => void promeniStatus(oglas)}
                    >
                      {obrada === oglas.id
                        ? "Сачекајте..."
                        : aktivanOglas
                          ? "Паркирај"
                          : "Врати оглас"}
                    </button>

                    <button
                      type="button"
                      className="moji-akcija obrisi"
                      disabled={obrada === oglas.id}
                      onClick={() => void obrisiOglas(oglas)}
                    >
                      Обриши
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
