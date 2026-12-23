
import { useCallback, useEffect, useMemo, useState } from "react";
import "./style.css";
import NoviOglas from "./NoviOglas";
import Prijava from "./Prijava";
import Registracija from "./Registracija";
import Podesavanja from "./Podesavanja";
import MojiOglasi from "./MojiOglasi";
import SacuvaniOglasi from "./SacuvaniOglasi";
import Poruke from "./Poruke";

type Oglas = {
  id: number;
  naslov: string;
  cena: number | string;
  valuta: string;
  kategorija?: string;
  mesto: string;
  slika_url?: string | string[];
};

type Korisnik = {
  id: number;
  ime?: string;
  prezime?: string;
  username?: string;
  slika_url?: string;
};

const kategorije = [
  { id: "racunari", naziv: "Рачунари", slika: "https://cdn-icons-png.flaticon.com/512/4703/4703650.png" },
  { id: "telefoni", naziv: "Телефони", slika: "https://cdn-icons-png.flaticon.com/512/4477/4477610.png" },
  { id: "kuca", naziv: "Кућа и двориште", slika: "https://cdn-icons-png.flaticon.com/512/6831/6831963.png" },
  { id: "odeca", naziv: "Одећа и обућа", slika: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS_yj44ea1oyyXqfoG7zfdFjz2y7mfoF02sxXoVXONGCA&s=10" },
  { id: "sport", naziv: "Спорт и бицикли", slika: "https://cdn-icons-png.flaticon.com/512/5351/5351478.png" },
  { id: "ostalo", naziv: "Остало", slika: "https://w7.pngwing.com/pngs/267/532/png-transparent-computer-icons-icon-design-others-miscellaneous-blue-text.png" },
];

const naziviKategorija: Record<string, string> = {
  sve: "Сви огласи",
  racunari: "Рачунари",
  telefoni: "Телефони",
  kuca: "Кућа и двориште",
  odeca: "Одећа и обућа",
  sport: "Спорт и бицикли",
  vozila: "Возила и делови",
  tehnika: "Техника и телефони",
  ostalo: "Остало",
};

function izvuciSlike(vrednost?: string | string[]): string[] {
  if (!vrednost) return [];
  if (Array.isArray(vrednost)) return vrednost.flatMap(izvuciSlike);
  if (typeof vrednost !== "string") return [];

  const tekst = vrednost.trim();
  if (!tekst) return [];

  if (tekst.startsWith("[") || tekst.startsWith('"')) {
    try {
      const parsirano = JSON.parse(tekst);
      if (parsirano !== tekst) return izvuciSlike(parsirano);
    } catch {
      // Nije JSON.
    }
  }

  return [tekst];
}

function procitajKorisnika(): Korisnik | null {
  try {
    const korisnik = JSON.parse(
      localStorage.getItem("prijavljen_korisnik") || "null",
    );
    return korisnik?.id ? korisnik : null;
  } catch {
    return null;
  }
}

function formatirajBrojOglasa(broj: number) {
  if (broj === 1) return "1 активан оглас";
  if (broj >= 2 && broj <= 4) return `${broj} активна огласа`;
  return `${broj} активних огласа`;
}

function App() {
  const putanja = window.location.pathname.replace(/\/$/, "");

  const jeStranicaOglasa = putanja.endsWith("/oglasi");
  const jeStranicaPostavljanja = putanja === "/novi-oglas";
  const jeStranicaPrijave = putanja === "/prijava";
  const jeStranicaRegistracije = putanja === "/registracija";
  const jeStranicaPodesavanja = putanja === "/podesavanja-naloga";
  const jeStranicaMojihOglasa = putanja === "/moji-oglasi";
  const jeStranicaSacuvanihOglasa = putanja === "/sacuvani-oglasi";
  const jeStranicaPoruka = putanja === "/poruke";

  const jeAuthStranica = jeStranicaPrijave || jeStranicaRegistracije;

  const jePosebnaStranica =
    jeStranicaPostavljanja ||
    jeAuthStranica ||
    jeStranicaPodesavanja ||
    jeStranicaMojihOglasa ||
    jeStranicaSacuvanihOglasa ||
    jeStranicaPoruka;

  const parametri = useMemo(
    () => new URLSearchParams(window.location.search),
    [],
  );

  const kategorija = parametri.get("kategorija") || "";
  const pretragaIzUrl = parametri.get("pretraga") || "";
  const korisnikFilter = parametri.get("korisnik") || "";

  const [oglasi, setOglasi] = useState<Oglas[]>([]);
  const [ucitavanje, setUcitavanje] = useState(true);
  const [greska, setGreska] = useState("");
  const [sortiranje, setSortiranje] = useState("najnoviji");
  const [pretraga, setPretraga] = useState(pretragaIzUrl);
  const [brojeviKategorija, setBrojeviKategorija] = useState<Record<string, number>>({});
  const [korisnik, setKorisnik] = useState<Korisnik | null>(procitajKorisnika);
  const [sacuvaniOglasi, setSacuvaniOglasi] = useState<Set<number>>(new Set());

  const [dropdownOtvoren, setDropdownOtvoren] = useState(false);
  const [sidebarOtvoren, setSidebarOtvoren] = useState(false);

  const naslovRezultata = pretragaIzUrl
    ? `Резултати претраге за: "${pretragaIzUrl}"`
    : kategorija && naziviKategorija[kategorija]
      ? naziviKategorija[kategorija]
      : "Сви огласи";

  useEffect(() => {
    if (document.getElementById("font-awesome-css")) return;

    const link = document.createElement("link");
    link.id = "font-awesome-css";
    link.rel = "stylesheet";
    link.href = "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css";
    document.head.appendChild(link);
  }, []);

  useEffect(() => {
    const styleId = "mojoglas-kartice-fix";
    if (document.getElementById(styleId)) return;

    const style = document.createElement("style");
    style.id = styleId;
    style.textContent = `
      .mreza-oglasa {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }

      .oglas-kartica {
        min-width: 0;
        height: 100%;
      }

      .oglas-slika-omotac {
        position: relative;
        width: 100%;
        height: 180px;
        min-height: 180px;
        overflow: hidden;
        flex: 0 0 180px;
        background: #eceef1;
      }

      .oglas-slika-link {
        display: flex;
        width: 100%;
        height: 100%;
        align-items: center;
        justify-content: center;
        overflow: hidden;
      }

      .oglas-slika {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: contain !important;
        object-position: center;
        background: #eceef1;
      }

      .oglas-slika-prazna {
        height: 100%;
        min-height: 100%;
      }

      .oglas-link-sadrzaj {
        display: flex;
        flex: 1;
        min-width: 0;
      }

      .oglas-telo {
        width: 100%;
        min-width: 0;
        overflow: hidden;
      }

      .oglas-naslov {
        overflow-wrap: anywhere;
        word-break: break-word;
      }

      .oglas-mesto {
        overflow-wrap: anywhere;
      }

      @media (max-width: 960px) {
        .mreza-oglasa {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }

      @media (max-width: 480px) {
        .mreza-oglasa {
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 10px;
        }

        .oglas-slika-omotac {
          height: 155px;
          min-height: 155px;
          flex-basis: 155px;
        }

        .oglas-telo {
          padding: 10px;
        }

        .oglas-naslov {
          font-size: 14px;
        }

        .oglas-cena {
          font-size: 15px;
        }
      }

      .header-back-arrow {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 42px;
        height: 42px;
        border: 1px solid rgba(0,0,0,.12);
        border-radius: 9px;
        color: inherit;
        text-decoration: none;
        font-size: 23px;
        line-height: 1;
        flex-shrink: 0;
      }

      .header-back-arrow:hover {
        background: rgba(0,0,0,.06);
      }

      .logo-grupa {
        display: flex;
        align-items: center;
        gap: 10px;
      }
    `;

    document.head.appendChild(style);
  }, []);

  useEffect(() => {
    document.body.classList.toggle("sidebar-mobile-open", sidebarOtvoren);

    return () => {
      document.body.classList.remove("sidebar-mobile-open");
    };
  }, [sidebarOtvoren]);

  useEffect(() => {
    function obradiKlik(event: MouseEvent) {
      const cilj = event.target as HTMLElement;
      if (!cilj.closest(".zaglavlje-red")) {
        setDropdownOtvoren(false);
      }
    }

    function obradiTaster(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setDropdownOtvoren(false);
        setSidebarOtvoren(false);
      }
    }

    document.addEventListener("click", obradiKlik);
    document.addEventListener("keydown", obradiTaster);

    return () => {
      document.removeEventListener("click", obradiKlik);
      document.removeEventListener("keydown", obradiTaster);
    };
  }, []);

  const ucitajSacuvane = useCallback(async () => {
    if (!korisnik?.id) {
      setSacuvaniOglasi(new Set());
      return;
    }

    try {
      const odgovor = await fetch(
        `/api/sacuvani-oglasi?korisnik_id=${encodeURIComponent(korisnik.id)}`,
        { cache: "no-store" },
      );

      if (!odgovor.ok) return;

      const podaci = await odgovor.json();
      setSacuvaniOglasi(new Set((podaci.ids || []).map(Number)));
    } catch (error) {
      console.error("Greška pri učitavanju sačuvanih oglasa:", error);
    }
  }, [korisnik]);

  const ucitajOglase = useCallback(async () => {
    if (jePosebnaStranica) return;

    setUcitavanje(true);
    setGreska("");

    const query = new URLSearchParams();

    if (kategorija) query.set("kategorija", kategorija);
    if (pretragaIzUrl) query.set("pretraga", pretragaIzUrl);
    if (korisnikFilter) query.set("korisnik", korisnikFilter);

    query.set("sortiranje", sortiranje);

    try {
      const odgovor = await fetch(`/api/oglasi?${query.toString()}`);

      if (!odgovor.ok) {
        throw new Error("Greška pri učitavanju oglasa.");
      }

      const podaci = await odgovor.json();
      setOglasi(Array.isArray(podaci.oglasi) ? podaci.oglasi : []);
    } catch (error) {
      console.error(error);
      setGreska("Грешка при повезивању са базом података.");
      setOglasi([]);
    } finally {
      setUcitavanje(false);
    }
  }, [
    kategorija,
    pretragaIzUrl,
    korisnikFilter,
    sortiranje,
    jePosebnaStranica,
  ]);

  useEffect(() => {
    void ucitajOglase();
  }, [ucitajOglase]);

  useEffect(() => {
    if (jePosebnaStranica) return;
    void ucitajSacuvane();
  }, [ucitajSacuvane, jePosebnaStranica]);

  useEffect(() => {
    if (jeStranicaOglasa || jePosebnaStranica) return;

    async function ucitajBrojeve() {
      try {
        const odgovor = await fetch("/api/oglasi?brojaci=1");
        if (!odgovor.ok) return;

        const podaci = await odgovor.json();
        setBrojeviKategorija(podaci.brojevi || {});
      } catch (error) {
        console.error("Greška pri učitavanju broja oglasa:", error);
      }
    }

    void ucitajBrojeve();
  }, [jeStranicaOglasa, jePosebnaStranica]);

  function pretraziOglase(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    window.location.href = `/oglasi/?pretraga=${encodeURIComponent(pretraga.trim())}`;
  }

  async function promeniSacuvaniOglas(idOglasa: number) {
    if (!korisnik?.id) {
      window.location.href = "/prijava/";
      return;
    }

    const vecSacuvan = sacuvaniOglasi.has(Number(idOglasa));
    const akcija = vecSacuvan ? "ukloni" : "sacuvaj";

    try {
      const odgovor = await fetch("/api/sacuvani-oglasi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          akcija,
          korisnik_id: korisnik.id,
          oglas_id: Number(idOglasa),
        }),
      });

      const podaci = await odgovor.json();

      if (!odgovor.ok || !podaci.uspeh) {
        throw new Error(podaci.greska || "Грешка при чувању огласа.");
      }

      setSacuvaniOglasi((prethodni) => {
        const novi = new Set(prethodni);

        if (podaci.sacuvan) novi.add(Number(idOglasa));
        else novi.delete(Number(idOglasa));

        return novi;
      });
    } catch (error) {
      console.error(error);
      alert(error instanceof Error ? error.message : "Грешка при чувању огласа.");
    }
  }

  function odjaviSe() {
    localStorage.removeItem("prijavljen_korisnik");
    setKorisnik(null);
    window.location.href = "/";
  }

  function renderOglas(oglas: Oglas) {
    const slika = izvuciSlike(oglas.slika_url)[0] || "";
    const sacuvan = sacuvaniOglasi.has(Number(oglas.id));

    return (
      <article className="oglas-kartica" key={oglas.id}>
        <div className="oglas-slika-omotac">
          <a href={`/oglas/?id=${oglas.id}`} className="oglas-slika-link">
            {slika ? (
              <img
                src={slika}
                alt={oglas.naslov}
                className="oglas-slika"
                loading="lazy"
                onError={(event) => {
                  event.currentTarget.style.display = "none";
                  const prazna = event.currentTarget.parentElement?.querySelector(
                    ".oglas-slika-prazna",
                  ) as HTMLElement | null;

                  if (prazna) prazna.style.display = "flex";
                }}
              />
            ) : null}

            <div
              className="oglas-slika-prazna"
              aria-label="Oglas nema fotografiju"
              style={{ display: slika ? "none" : "flex" }}
            >
              <svg viewBox="0 0 64 64" aria-hidden="true">
                <path
                  d="M8 20a4 4 0 0 1 4-4h9l4-6h14l4 6h9a4 4 0 0 1 4 4v28a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4V20Z"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3.5"
                  strokeLinejoin="round"
                />
                <circle
                  cx="32"
                  cy="33"
                  r="9"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3.5"
                />
                <path
                  d="M8 8 56 56"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </a>

          <button
            type="button"
            className={`dugme-srce ${sacuvan ? "srce-sacuvano" : ""}`}
            aria-label={sacuvan ? "Уклони из сачуваних огласа" : "Сачувај оглас"}
            aria-pressed={sacuvan}
            title={sacuvan ? "Уклони из сачуваних" : "Сачувај оглас"}
            onClick={() => void promeniSacuvaniOglas(oglas.id)}
          >
            {sacuvan ? "♥" : "♡"}
          </button>
        </div>

        <a href={`/oglas/?id=${oglas.id}`} className="oglas-link-sadrzaj">
          <div className="oglas-telo">
            <div className="oglas-naslov">{oglas.naslov}</div>
            <div className="oglas-mesto">{oglas.mesto}</div>
            <div className="oglas-cena">
              {oglas.cena} {oglas.valuta}
            </div>
          </div>
        </a>
      </article>
    );
  }

  if (jeStranicaPrijave) return <Prijava />;
  if (jeStranicaRegistracije) return <Registracija />;

  return (
    <>
    <header className="zaglavlje">
  <div className="kontejner zaglavlje-red">
    <div className="logo-grupa">
      {putanja !== "" && (
        <a
          href="/"
          className="header-back-arrow"
          aria-label="Назад на почетну"
          title="Назад на почетну"
        >
          ←
        </a>
      )}

           <a href="/" className="naziv-sajta">
  <span className="logo-oglas">Оглас</span>{" "}
  <span className="logo-na">на</span>{" "}
  <span className="logo-klik">клик</span>
</a>
          </div>

          <button
            type="button"
            className={`header-dropdown-toggle ${dropdownOtvoren ? "aktivan" : ""}`}
            aria-label="Otvori opcije zaglavlja"
            aria-expanded={dropdownOtvoren}
            onClick={(event) => {
              event.stopPropagation();
              setDropdownOtvoren((prethodno) => !prethodno);
              setSidebarOtvoren(false);
            }}
          >
            <i className="fa-solid fa-ellipsis" aria-hidden="true" />
            <span>Opcije</span>
          </button>

          <button
            type="button"
            className={`header-hamburger ${sidebarOtvoren ? "aktivan" : ""}`}
            aria-label="Otvori meni"
            aria-expanded={sidebarOtvoren}
            onClick={() => {
              setSidebarOtvoren((prethodno) => !prethodno);
              setDropdownOtvoren(false);
            }}
          >
            <span />
            <span />
            <span />
          </button>

          <div className={`header-dropdown ${dropdownOtvoren ? "otvoren" : ""}`}>
            <div className="pretraga-grupa">
              <a href="/oglasi/?kategorija=sve" className="dugme-kategorije">
                Све категорије
              </a>

              <form
                id="forma-pretraga"
                className="pretraga-forma"
                onSubmit={pretraziOglase}
              >
                <input
                  type="text"
                  id="polje-pretraga"
                  placeholder="Претражите огласе..."
                  value={pretraga}
                  onChange={(event) => setPretraga(event.target.value)}
                />

                <button type="submit" className="dugme-lupa" aria-label="Претражи">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                </button>
              </form>
            </div>

            <div className="akcija-grupa">
              {!korisnik ? (
                <div id="header-gost-akcije" className="header-gost">
                  <a href="/prijava/" className="header-link-prijava">Пријава</a>
                  <a href="/registracija/" className="header-dugme-registracija">Регистрација</a>
                </div>
              ) : (
                <a href="/novi-oglas/" id="dugme-postavi-oglas" className="dugme-postavi">
                  + Поставите оглас
                </a>
              )}
            </div>
          </div>
        </div>
      </header>

      <aside className="mojoglas-sidebar">
        <div className="sidebar-brand">
          <a href="/" className="sidebar-logo">
            <span className="sidebar-logo-mark">О</span>
            <span className="sidebar-logo-full">
              <span className="logo-oglas">ОГЛАС</span>{" "}
              <span className="logo-na">НА</span>{" "}
              <span className="logo-klik">КЛИК</span>
            </span>
          </a>

          <button
            type="button"
            className="sidebar-collapse"
            aria-label="Skupi meni"
            title="Skupi meni"
            onClick={() => {
              const suzen = document.body.classList.toggle("sidebar-suzен");
              localStorage.setItem("mojoglas_sidebar_suzen", suzen ? "1" : "0");
            }}
          >
            <i className="fa-solid fa-angles-left" />
          </button>
        </div>

        {korisnik && (
          <div className="sidebar-user">
            <div className="sidebar-profile">
              <img
                className="sidebar-avatar"
                src={
                  korisnik.slika_url && korisnik.slika_url !== "/default-avatar.png"
                    ? korisnik.slika_url
                    : "https://cdn-icons-png.flaticon.com/512/149/149071.png"
                }
                alt="Профилна слика"
              />

              <div className="sidebar-user-info">
                <strong>{[korisnik.ime, korisnik.prezime].filter(Boolean).join(" ") || "Мој налог"}</strong>
                <span>{korisnik.username ? `@${korisnik.username}` : "Пријављени корисник"}</span>
              </div>
            </div>
          </div>
        )}

        <nav className="sidebar-nav" aria-label="Glavna navigacija">
          <a href="/" className="sidebar-link">
            <i className="fa-solid fa-house" />
            <span>Почетна</span>
          </a>

          <a href="/oglasi/?kategorija=sve" className="sidebar-link">
            <i className="fa-solid fa-layer-group" />
            <span>Сви огласи</span>
          </a>

          {korisnik ? (
            <>
              <div className="sidebar-section-label">МОЈ НАЛОГ</div>

              <a href="/novi-oglas/" className={`sidebar-link sidebar-primary-link ${jeStranicaPostavljanja ? "aktivna" : ""}`}>
                <i className="fa-solid fa-circle-plus" />
                <span>Поставите оглас</span>
              </a>

              <a
                href="/moji-oglasi/"
                className={`sidebar-link ${jeStranicaMojihOglasa ? "aktivna" : ""}`}
              >
                <i className="fa-regular fa-rectangle-list" />
                <span>Моји огласи</span>
              </a>

              <a
                href="/sacuvani-oglasi/"
                className={`sidebar-link ${jeStranicaSacuvanihOglasa ? "aktivna" : ""}`}
              >
                <i className="fa-regular fa-heart" />
                <span>Сачувани огласи</span>
              </a>

              <a
                href="/poruke/"
                className={`sidebar-link ${jeStranicaPoruka ? "aktivna" : ""}`}
              >
                <i className="fa-regular fa-envelope" />
                <span>Поруке</span>
              </a>

              <a
                href="/podesavanja-naloga/"
                className={`sidebar-link ${jeStranicaPodesavanja ? "aktivna" : ""}`}
              >
                <i className="fa-solid fa-gear" />
                <span>Подешавања налога</span>
              </a>

              <button type="button" className="sidebar-link sidebar-logout" onClick={odjaviSe}>
                <i className="fa-solid fa-right-from-bracket" />
                <span>Одјави се</span>
              </button>
            </>
          ) : (
            <div className="sidebar-auth-actions">
              <a href="/prijava/" className="sidebar-login">
                <i className="fa-solid fa-right-to-bracket" aria-hidden="true" />
                <span>Пријавите се</span>
              </a>

              <a href="/registracija/" className="sidebar-register">
                <i className="fa-solid fa-user-plus" aria-hidden="true" />
                <span>Направите налог</span>
              </a>
            </div>
          )}
        </nav>

        <div className="sidebar-footer">
          <i className="fa-solid fa-shield-halved" />
          <span>Оглас на клик</span>
        </div>
      </aside>

      <div
        className="sidebar-overlay"
        onClick={() => setSidebarOtvoren(false)}
      />

      <div className="kontejner glavni-raspored">
        <aside className="leva-traka">
          {!korisnik ? (
            <div id="gost-blok" className="korisnik-kartica">
              <p className="gost-tekst">
                Тренутно прегледате огласе као гост. Пријавите се да бисте постављали огласе и слали поруке.
              </p>

              <a href="/prijava/" className="dugme-prijava-puno">Пријавите се</a>
              <a href="/registracija/" className="dugme-registracija-puno">Регистрација</a>
            </div>
          ) : (
            <div id="korisnik-blok" className="korisnik-kartica">
              <div className="korisnik-zaglavlje">
                <img
                  id="korisnik-slika"
                  src={korisnik.slika_url || "https://cdn-icons-png.flaticon.com/512/149/149071.png"}
                  alt="Профил"
                  className="profilna-slika-krug"
                />

                <div className="korisnik-info">
                  <strong id="korisnik-ime-prezime">{korisnik.ime} {korisnik.prezime}</strong>
                  <span id="korisnik-username">@{korisnik.username}</span>
                </div>
              </div>

              <nav className="bocni-meni">
                <a href="/moji-oglasi/" className="bocni-link">Моји огласи</a>
                <a href="/poruke/" className="bocni-link">Поруке</a>
                <a href="/sacuvani-oglasi/" className="bocni-link">Сачувани огласи</a>
                <hr className="linija-razdvajanja" />
                <a href="/podesavanja-naloga/" className="bocni-link">Подешавања налога</a>
                <button type="button" className="bocni-link dugme-tekst" onClick={odjaviSe}>Одјави се</button>
              </nav>
            </div>
          )}

          {jeStranicaOglasa ? (
            <div className="korisnik-kartica">
              <strong style={{ display: "block", marginBottom: "10px", fontSize: "15px" }}>Категорије</strong>
              <nav className="bocni-meni">
                <a href="/oglasi/?kategorija=sve" className="bocni-link">Сви огласи</a>
                <a href="/oglasi/?kategorija=racunari" className="bocni-link">Рачунари</a>
                <a href="/oglasi/?kategorija=telefoni" className="bocni-link">Телефони</a>
                <a href="/oglasi/?kategorija=kuca" className="bocni-link">Кућа и двориште</a>
                <a href="/oglasi/?kategorija=odeca" className="bocni-link">Одећа и обућа</a>
                <a href="/oglasi/?kategorija=sport" className="bocni-link">Спорт и бицикли</a>
                <a href="/oglasi/?kategorija=vozila" className="bocni-link">Возила и делови</a>
                <a href="/oglasi/?kategorija=ostalo" className="bocni-link">Остало</a>
              </nav>
            </div>
          ) : (
            <div className="info-kartica">
              <strong>Огласи без истека</strong>
              <p>Сваки оглас је бесплатан и остаје активан заувек док га не паркирате или обришете.</p>
            </div>
          )}
        </aside>

        {jeStranicaPostavljanja ? (
          <NoviOglas />
        ) : jeStranicaPodesavanja ? (
          <Podesavanja />
        ) : jeStranicaMojihOglasa ? (
          <MojiOglasi />
        ) : jeStranicaSacuvanihOglasa ? (
          <SacuvaniOglasi />
        ) : jeStranicaPoruka ? (
          <Poruke />
        ) : (
          <main className="desni-sadrzaj">
            {!jeStranicaOglasa && (
              <section className="popularno-sekcija">
                <h1 style={{ fontSize: "20px", marginBottom: "6px" }}>
                  Бесплатни огласи у Србији
                </h1>

                <p style={{ fontSize: "13px", color: "#666", marginBottom: "16px" }}>
                  На једном месту прегледајте понуду и поставите бесплатан оглас за робу и услуге. Изаберите категорију и пронађите оно што тражите.
                </p>

                <h2>Категорије</h2>

                <div className="kategorije-red" id="lista-kategorija">
                  {kategorije.map((stavka) => {
                    const broj = Number(brojeviKategorija[stavka.id] || 0);
                    const opis = formatirajBrojOglasa(broj);

                    return (
                      <a
                        href={`/oglasi/?kategorija=${stavka.id}`}
                        className="kat-stavka"
                        key={stavka.id}
                        data-tooltip={`${stavka.naziv}: ${opis}`}
                        aria-label={`${stavka.naziv}, ${opis}`}
                      >
                        <div className="kat-krug">
                          <img src={stavka.slika} alt={stavka.naziv} className="kat-ikona" />
                        </div>
                        <span>{stavka.naziv}</span>
                      </a>
                    );
                  })}
                </div>
              </section>
            )}

            <section className="oglasi-sekcija">
              <div className="sekcija-zaglavlje">
                <h2 id="naslov-rezultata">
                  {jeStranicaOglasa ? naslovRezultata : "Најновији огласи"}
                  {!ucitavanje && !greska && ` (${oglasi.length})`}
                </h2>

                <select
                  id="sortiranje"
                  value={sortiranje}
                  onChange={(event) => setSortiranje(event.target.value)}
                >
                  <option value="najnoviji">Најновији прво</option>
                  <option value="jeftiniji">Цена: нижа ка вишој</option>
                  <option value="skuplji">Цена: виша ка нижој</option>
                </select>
              </div>

              <div id="lista-oglasa" className="mreza-oglasa">
                {ucitavanje ? (
                  <p id="status-poruka">Учитавање огласа...</p>
                ) : greska ? (
                  <p id="status-poruka">{greska}</p>
                ) : oglasi.length === 0 ? (
                  <p id="status-poruka">Тренутно нема активних огласа за овај приказ.</p>
                ) : (
                  oglasi.map(renderOglas)
                )}
              </div>
            </section>
          </main>
        )}
      </div>
    </>
  );
}

export default App;
