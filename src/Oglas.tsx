
import { useEffect, useState } from "react";

type OglasPodaci = {
  id: number;
  naslov: string;
  cena: number | string;
  valuta: string;
  kategorija?: string;
  opis?: string;
  slika_url?: string | string[];
  mesto?: string;
  korisnik_mesto?: string;
  korisnik_id: number;
  ime?: string;
  prezime?: string;
  username?: string;
  telefon?: string;
  status?: string;
  kreiran_u?: string;
  clan_od?: string;
};

type Korisnik = {
  id: number;
  ime?: string;
  prezime?: string;
  username?: string;
  slika_url?: string;
};

function slikeIzPodataka(vrednost?: string | string[]): string[] {
  if (!vrednost) return [];
  if (Array.isArray(vrednost)) return vrednost.flatMap(slikeIzPodataka);
  if (typeof vrednost !== "string") return [];

  const tekst = vrednost.trim();
  if (!tekst) return [];

  if (tekst.startsWith("[") || tekst.startsWith('"')) {
    try {
      const parsirano = JSON.parse(tekst);
      if (parsirano !== tekst) return slikeIzPodataka(parsirano);
    } catch {}
  }

  return [tekst];
}

function datum(vrednost?: string) {
  if (!vrednost) return "Непознато";
  const d = new Date(vrednost);
  return Number.isNaN(d.getTime())
    ? "Непознато"
    : d.toLocaleDateString("sr-RS");
}

function procitajKorisnika(): Korisnik | null {
  try {
    const k = JSON.parse(localStorage.getItem("prijavljen_korisnik") || "null");
    return k?.id ? k : null;
  } catch {
    return null;
  }
}

// Bezbedno čuvanje dozvoljenog HTML formatiranja opisa.
function sanitizujOpis(html: string): string {
  const dozvoljeniTagovi = new Set([
    "P", "BR", "STRONG", "B", "EM", "I", "U", "S",
    "UL", "OL", "LI", "H2", "H3", "BLOCKQUOTE",
    "A", "IMG", "VIDEO", "SOURCE"
  ]);

  const dozvoljeniAtributi = new Set([
    "href", "target", "rel", "src", "alt",
    "controls", "playsinline", "preload"
  ]);

  const dozvoljenUrl = (vrednost: string) => {
    const url = vrednost.trim();
    return /^(https?:|data:image\/(png|jpeg|jpg|gif|webp);base64,)/i.test(url);
  };

  const parser = new DOMParser();
  const dokument = parser.parseFromString(html, "text/html");

  function ocisti(cvor: Node): Node[] {
    const rezultat: Node[] = [];

    cvor.childNodes.forEach((dete) => {
      if (dete.nodeType === Node.TEXT_NODE) {
        rezultat.push(document.createTextNode(dete.textContent || ""));
        return;
      }

      if (dete.nodeType !== Node.ELEMENT_NODE) return;

      const element = dete as HTMLElement;

      if (!dozvoljeniTagovi.has(element.tagName)) {
        rezultat.push(...ocisti(element));
        return;
      }

      const novi = document.createElement(element.tagName.toLowerCase());

      Array.from(element.attributes).forEach((atribut) => {
        const ime = atribut.name.toLowerCase();
        const vrednost = atribut.value;

        if (!dozvoljeniAtributi.has(ime)) return;

        if ((ime === "href" || ime === "src") && !dozvoljenUrl(vrednost)) return;

        if (ime === "target" && vrednost !== "_blank" && vrednost !== "_self") return;

        novi.setAttribute(ime, vrednost);
      });

      if (novi.tagName === "A" && novi.getAttribute("target") === "_blank") {
        novi.setAttribute("rel", "noopener noreferrer");
      }

      novi.append(...ocisti(element));
      rezultat.push(novi);
    });

    return rezultat;
  }

  const izlaz = document.createElement("div");
  izlaz.append(...ocisti(dokument.body));
  return izlaz.innerHTML;
}

function Oglas() {
  const id = new URLSearchParams(window.location.search).get("id");

  const [oglas, setOglas] = useState<OglasPodaci | null>(null);
  const [ucitavanje, setUcitavanje] = useState(true);
  const [greska, setGreska] = useState("");
  const [indeksSlike, setIndeksSlike] = useState(0);
  const [prikazanTelefon, setPrikazanTelefon] = useState(false);
  const [dropdownOtvoren, setDropdownOtvoren] = useState(false);
  const [sidebarOtvoren, setSidebarOtvoren] = useState(false);
  const [pretraga, setPretraga] = useState("");
  const [korisnik] = useState<Korisnik | null>(procitajKorisnika);

  const slike = slikeIzPodataka(oglas?.slika_url);
  const trenutnoMesto = oglas?.mesto || oglas?.korisnik_mesto || "";

  useEffect(() => {
    if (!id) {
      setGreska("Оглас није изабран.");
      setUcitavanje(false);
      return;
    }

    let aktivan = true;

    async function ucitaj() {
      try {
        const odgovor = await fetch(
          `/api/oglasi?id=${encodeURIComponent(id!)}`,
          { cache: "no-store" }
        );

        const podaci = await odgovor.json();

        if (!odgovor.ok || !podaci.oglas) {
          throw new Error("Оглас није пронађен или је обрисан.");
        }

        if (aktivan) {
          setOglas(podaci.oglas);
          document.title = `${podaci.oglas.naslov || "Оглас"} - Оглас на клик`;

          const opis = String(podaci.oglas.opis || "")
            .replace(/<[^>]*>/g, " ")
            .replace(/&nbsp;/gi, " ")
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, 160);

          document.querySelector('meta[name="description"]')
            ?.setAttribute("content", opis || "Детаљи огласа на сајту Оглас на клик.");

          document.querySelector('meta[name="robots"]')
            ?.setAttribute(
              "content",
              podaci.oglas.status === "aktivan"
                ? "index, follow, max-image-preview:large"
                : "noindex, nofollow"
            );

          const canonical =
            document.querySelector('link[rel="canonical"]') ||
            document.createElement("link");

          canonical.setAttribute("rel", "canonical");
          canonical.setAttribute(
            "href",
            `${window.location.origin}/oglas/?id=${encodeURIComponent(String(podaci.oglas.id))}`
          );

          if (!canonical.parentElement) document.head.appendChild(canonical);
        }
      } catch (error) {
        if (aktivan) {
          setGreska(
            error instanceof Error
              ? error.message
              : "Грешка при учитавању огласа."
          );
        }
      } finally {
        if (aktivan) setUcitavanje(false);
      }
    }

    void ucitaj();

    return () => {
      aktivan = false;
    };
  }, [id]);

  useEffect(() => {
    document.body.classList.toggle("sidebar-mobile-open", sidebarOtvoren);
    return () => document.body.classList.remove("sidebar-mobile-open");
  }, [sidebarOtvoren]);

  useEffect(() => {
    if (!document.getElementById("font-awesome-css")) {
      const link = document.createElement("link");
      link.id = "font-awesome-css";
      link.rel = "stylesheet";
      link.href = "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css";
      document.head.appendChild(link);
    }
  }, []);

  useEffect(() => {
    function klik(event: MouseEvent) {
      if (!(event.target as HTMLElement).closest(".zaglavlje-red")) {
        setDropdownOtvoren(false);
      }
    }

    function taster(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setDropdownOtvoren(false);
        setSidebarOtvoren(false);
      }

      if (event.key === "ArrowRight" && slike.length > 1) {
        setIndeksSlike((i) => (i + 1) % slike.length);
      }

      if (event.key === "ArrowLeft" && slike.length > 1) {
        setIndeksSlike((i) => (i - 1 + slike.length) % slike.length);
      }
    }

    document.addEventListener("click", klik);
    document.addEventListener("keydown", taster);

    return () => {
      document.removeEventListener("click", klik);
      document.removeEventListener("keydown", taster);
    };
  }, [slike.length]);

  function pretrazi(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    window.location.href = `/oglasi/?pretraga=${encodeURIComponent(pretraga.trim())}`;
  }

  function posaljiPoruku() {
    if (!korisnik?.id) {
      window.location.href = "/prijava/";
      return;
    }

    if (Number(korisnik.id) === Number(oglas?.korisnik_id)) {
      alert("Не можете послати поруку сами себи на сопствени оглас.");
      return;
    }

    window.location.href =
      `/poruke/?oglasId=${encodeURIComponent(String(oglas?.id))}` +
      `&userId=${encodeURIComponent(String(oglas?.korisnik_id))}`;
  }

  function odjaviSe() {
    localStorage.removeItem("prijavljen_korisnik");
    window.location.href = "/";
  }

  return (
    <>
      <header className="zaglavlje">
        <div className="kontejner zaglavlje-red">

          <div className="logo-grupa">
            <a href="/" className="naziv-sajta">
              Оглас <span className="naglasak">на клик</span>
            </a>
          </div>

          <div className="back-to-home">
            <a href="/" className="dugme-nazad">Назад на почетну</a>
          </div>

          <button
            type="button"
            className="header-dropdown-toggle"
            aria-expanded={dropdownOtvoren}
            onClick={(e) => {
              e.stopPropagation();
              setDropdownOtvoren((v) => !v);
              setSidebarOtvoren(false);
            }}
          >
            <i className="fa-solid fa-ellipsis" />
            <span>Opcije</span>
          </button>

          <button
            type="button"
            className="header-hamburger"
            aria-label="Otvori meni"
            aria-expanded={sidebarOtvoren}
            onClick={() => {
              setSidebarOtvoren((v) => !v);
              setDropdownOtvoren(false);
            }}
          >
            <span /><span /><span />
          </button>

          <div className={`header-dropdown ${dropdownOtvoren ? "otvoren" : ""}`}>
            <div className="pretraga-grupa">
              <a href="/oglasi/?kategorija=sve" className="dugme-kategorije">
                Све категорије
              </a>

              <form className="pretraga-forma" onSubmit={pretrazi}>
                <input
                  type="text"
                  placeholder="Претражите огласе..."
                  value={pretraga}
                  onChange={(e) => setPretraga(e.target.value)}
                />
                <button type="submit" className="dugme-lupa" aria-label="Претражи">
                  <i className="fa-solid fa-magnifying-glass" />
                </button>
              </form>
            </div>

            <div className="akcija-grupa">
              {!korisnik ? (
                <div className="header-gost">
                  <a href="/prijava/" className="header-link-prijava">Пријава</a>
                  <a href="/registracija/" className="header-dugme-registracija">
                    Регистрација
                  </a>
                </div>
              ) : (
                <a href="/novi-oglas/" className="dugme-postavi">
                  + Поставите оглас
                </a>
              )}
            </div>
          </div>
        </div>
      </header>

      <aside id="mojoglas-sidebar" className="mojoglas-sidebar">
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
                src={korisnik.slika_url || "https://cdn-icons-png.flaticon.com/512/149/149071.png"}
                alt="Профилна слика"
              />
              <div className="sidebar-user-info">
                <strong>{[korisnik.ime, korisnik.prezime].filter(Boolean).join(" ")}</strong>
                <span>{korisnik.username ? `@${korisnik.username}` : "Пријављени корисник"}</span>
              </div>
            </div>
          </div>
        )}

        <nav className="sidebar-nav">
          <a href="/" className="sidebar-link">
            <i className="fa-solid fa-house" /><span>Почетна</span>
          </a>
          <a href="/oglasi/?kategorija=sve" className="sidebar-link">
            <i className="fa-solid fa-layer-group" /><span>Сви огласи</span>
          </a>

          {korisnik ? (
            <>
              <div className="sidebar-section-label">МОЈ НАЛОГ</div>
              <a href="/novi-oglas/" className="sidebar-link sidebar-primary-link">
                <i className="fa-solid fa-circle-plus" /><span>Поставите оглас</span>
              </a>
              <a href="/moji-oglasi/" className="sidebar-link">
                <i className="fa-regular fa-rectangle-list" /><span>Моји огласи</span>
              </a>
              <a href="/sacuvani-oglasi/" className="sidebar-link">
                <i className="fa-regular fa-heart" /><span>Сачувани огласи</span>
              </a>
              <a href="/poruke/" className="sidebar-link">
                <i className="fa-regular fa-envelope" /><span>Поруке</span>
              </a>
              <a href="/podesavanja-naloga/" className="sidebar-link">
                <i className="fa-solid fa-gear" /><span>Подешавања налога</span>
              </a>
              <button type="button" className="sidebar-link sidebar-logout" onClick={odjaviSe}>
                <i className="fa-solid fa-right-from-bracket" /><span>Одјави се</span>
              </button>
            </>
          ) : (
            <div className="sidebar-auth-actions">
              <a href="/prijava/" className="sidebar-login">
                <i className="fa-solid fa-right-to-bracket" /><span>Пријавите се</span>
              </a>
              <a href="/registracija/" className="sidebar-register">
                <i className="fa-solid fa-user-plus" /><span>Направите налог</span>
              </a>
            </div>
          )}
        </nav>

        <div className="sidebar-footer">
          <i className="fa-solid fa-shield-halved" />
          <span>Оглас на клик</span>
        </div>
      </aside>

      <div className="sidebar-overlay" onClick={() => setSidebarOtvoren(false)} />

      <div className="kontejner glavni-raspored">
        <aside className="leva-traka">
          <div className="korisnik-kartica">
            <strong style={{ display: "block", marginBottom: 10, fontSize: 15 }}>
              Категорије
            </strong>
            <nav className="bocni-meni">
              <a href="/oglasi/?kategorija=sve" className="bocni-link">Сви огласи</a>
              <a href="/oglasi/?kategorija=racunari" className="bocni-link">Рачунари</a>
              <a href="/oglasi/?kategorija=telefoni" className="bocni-link">Телефони</a>
              <a href="/oglasi/?kategorija=kuca" className="bocni-link">Кућа и двориште</a>
              <a href="/oglasi/?kategorija=odeca" className="bocni-link">Одећа и обућа</a>
              <a href="/oglasi/?kategorija=sport" className="bocni-link">Спорт и бицикли</a>
              <a href="/oglasi/?kategorija=ostalo" className="bocni-link">Остало</a>
            </nav>
          </div>
        </aside>

        <main className="desni-sadrzaj" id="oglas-detalji-glavno">
          {ucitavanje ? (
            <p id="status-poruka">Учитавање огласа...</p>
          ) : greska || !oglas ? (
            <p id="status-poruka">{greska || "Оглас није пронађен."}</p>
          ) : (
            <>
              <div className="poruka-prodavcu-gornja">
                <button
                  type="button"
                  className="dugme-posalji-poruku"
                  onClick={posaljiPoruku}
                >
                  Пошаљите поруку продавцу
                </button>
              </div>

              <div className="oglas-pregled-mreza">
                <div className="oglas-leva-kolona">
                  <div className="galerija-kartica">
                    <div className="galerija-okvir">
                      <div className="galerija-traka-malih">
                        {slike.map((src, index) => (
                          <button
                            type="button"
                            className={`mala-slika-btn ${indeksSlike === index ? "aktivna" : ""}`}
                            key={`${src}-${index}`}
                            onClick={() => setIndeksSlike(index)}
                          >
                            <img src={src} alt={`Слика ${index + 1}`} />
                          </button>
                        ))}
                      </div>

                      <div className={`galerija-glavna-slika ${slike.length === 0 ? "nema-fotografiju" : ""}`}>
                        {slike.length > 0 ? (
                          <>
                            <button
                              type="button"
                              className="galerija-strelica levo"
                              aria-label="Претходна слика"
                              onClick={() => setIndeksSlike((i) => (i - 1 + slike.length) % slike.length)}
                              style={{ display: slike.length > 1 ? undefined : "none" }}
                            >&lt;</button>

                            <img
                              id="glavna-slika-prikaz"
                              src={slike[indeksSlike]}
                              alt={oglas.naslov}
                            />

                            <button
                              type="button"
                              className="galerija-strelica desno"
                              aria-label="Следећа слика"
                              onClick={() => setIndeksSlike((i) => (i + 1) % slike.length)}
                              style={{ display: slike.length > 1 ? undefined : "none" }}
                            >&gt;</button>

                            <div className="galerija-brojac">
                              {indeksSlike + 1} од {slike.length}
                            </div>
                          </>
                        ) : (
                          <div className="oglas-slika-prazna detalj-prazna-slika">
                            <span>Нема фотографије</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="opis-kartica">
                    <div className="oglas-zaglavlje-info">
                      <span className="oglas-kategorija-bedz">{oglas.kategorija || "Остало"}</span>
                      <span className="oglas-datum">
                        Објављено: {datum(oglas.kreiran_u)}
                      </span>
                    </div>

                    <h1 className="oglas-veliki-naslov">{oglas.naslov}</h1>

                    <div className="oglas-velika-cena">
                      {oglas.cena} {oglas.valuta}
                    </div>

                    <hr className="linija-razdvajanja" />

                    <h2>Опис огласа</h2>

                    <div
                      className="oglas-pun-opis"
                      id="oglas-pun-opis"
                      dangerouslySetInnerHTML={{
                        __html: sanitizujOpis(oglas.opis || "")
                      }}
                    />
                  </div>
                </div>

                <div className="oglas-desna-kolona">
                  <div className="prodavac-kartica">
                    <div className="prodavac-podaci">
                      <div className="prodavac-ime">
                        {[oglas.ime, oglas.prezime].filter(Boolean).join(" ") || "Продавац"}
                        {oglas.username && <span> (@{oglas.username})</span>}
                      </div>

                      <div className="prodavac-mesto">{trenutnoMesto}</div>
                      <div className="prodavac-clan">
                        Члан од {datum(oglas.clan_od)}
                      </div>
                    </div>

                    <hr className="linija-razdvajanja" />

                    <div className="prodavac-akcije">
                      <a
                        href={`/oglasi/?korisnik=${encodeURIComponent(String(oglas.korisnik_id))}`}
                        className="prodavac-link"
                      >
                        Сви огласи корисника
                      </a>

                      <button
                        type="button"
                        className="prodavac-link dugme-telefon"
                        onClick={() => setPrikazanTelefon(true)}
                      >
                        {prikazanTelefon
                          ? oglas.telefon?.trim() || "Није унет број"
                          : "Клик за број телефона"}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </main>
      </div>
    </>
  );
}

export default Oglas;
