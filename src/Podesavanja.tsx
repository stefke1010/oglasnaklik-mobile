
import { useEffect, useState } from "react";

type Korisnik = {
  id: number;
  username?: string;
  ime?: string;
  prezime?: string;
  telefon?: string;
  mesto?: string;
  slika_url?: string;
  adresa_ime?: string;
  adresa_mesto?: string;
  adresa_grad?: string;
  adresa_postanski?: string;
  adresa_telefon?: string;
};

const podrazumevanaSlika =
  "https://cdn-icons-png.flaticon.com/512/149/149071.png";

export default function Podesavanja() {
  const [korisnik, setKorisnik] = useState<Korisnik | null>(null);

  const [adresaIme, setAdresaIme] = useState("");
  const [adresaMesto, setAdresaMesto] = useState("");
  const [adresaGrad, setAdresaGrad] = useState("");
  const [adresaPostanski, setAdresaPostanski] = useState("");
  const [adresaTelefon, setAdresaTelefon] = useState("");

  const [ime, setIme] = useState("");
  const [prezime, setPrezime] = useState("");
  const [telefon, setTelefon] = useState("");
  const [mesto, setMesto] = useState("");
  const [slikaUrl, setSlikaUrl] = useState("");
  const [novaLozinka, setNovaLozinka] = useState("");

  const [ucitavanje, setUcitavanje] = useState(true);
  const [cuvanjeAdrese, setCuvanjeAdrese] = useState(false);
  const [cuvanjeProfila, setCuvanjeProfila] = useState(false);

  const [porukaAdrese, setPorukaAdrese] = useState("");
  const [greskaAdrese, setGreskaAdrese] = useState("");
  const [porukaProfila, setPorukaProfila] = useState("");
  const [greskaProfila, setGreskaProfila] = useState("");

  useEffect(() => {
    async function ucitajProfil() {
      try {
        const sacuvan = JSON.parse(
          localStorage.getItem("prijavljen_korisnik") || "null",
        );

        if (!sacuvan?.id) {
          window.location.href = "/prijava/";
          return;
        }

        const odgovor = await fetch(
          `/api/korisnik?id=${encodeURIComponent(sacuvan.id)}`,
          { cache: "no-store" },
        );

        const podaci = await odgovor.json();

        if (!odgovor.ok || !podaci.korisnik) {
          throw new Error(podaci.greska || "Профил није пронађен.");
        }

        const k = podaci.korisnik as Korisnik;

        setKorisnik(k);

        setAdresaIme(k.adresa_ime || "");
        setAdresaMesto(k.adresa_mesto || "");
        setAdresaGrad(k.adresa_grad || "");
        setAdresaPostanski(k.adresa_postanski || "");
        setAdresaTelefon(k.adresa_telefon || "");

        setIme(k.ime || "");
        setPrezime(k.prezime || "");
        setTelefon(k.telefon || "");
        setMesto(k.mesto || "");
        setSlikaUrl(k.slika_url || podrazumevanaSlika);
      } catch (error) {
        setGreskaProfila(
          error instanceof Error
            ? error.message
            : "Грешка при учитавању профила.",
        );
      } finally {
        setUcitavanje(false);
      }
    }

    void ucitajProfil();
  }, []);

  async function sacuvajAdresu(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPorukaAdrese("");
    setGreskaAdrese("");

    if (!korisnik) return;

    setCuvanjeAdrese(true);

    try {
      const odgovor = await fetch("/api/korisnik", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          akcija: "azuriraj_adresu",
          id: korisnik.id,
          adresa_ime: adresaIme,
          adresa_mesto: adresaMesto,
          adresa_grad: adresaGrad,
          adresa_postanski: adresaPostanski,
          adresa_telefon: adresaTelefon,
        }),
      });

      const podaci = await odgovor.json();

      if (!odgovor.ok || !podaci.uspeh) {
        throw new Error(podaci.greska || "Није могуће сачувати адресу.");
      }

      setPorukaAdrese("Адреса је успешно сачувана.");
    } catch (error) {
      setGreskaAdrese(
        error instanceof Error ? error.message : "Дошло је до грешке.",
      );
    } finally {
      setCuvanjeAdrese(false);
    }
  }

  async function sacuvajProfil(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPorukaProfila("");
    setGreskaProfila("");

    if (!korisnik) return;

    if (novaLozinka && novaLozinka.length < 6) {
      setGreskaProfila("Лозинка мора имати најмање 6 карактера.");
      return;
    }

    setCuvanjeProfila(true);

    try {
      const odgovor = await fetch("/api/korisnik", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          akcija: "azuriraj_profil",
          id: korisnik.id,
          ime,
          prezime,
          telefon,
          mesto,
          slika_url: slikaUrl,
          nova_lozinka: novaLozinka,
        }),
      });

      const podaci = await odgovor.json();

      if (!odgovor.ok || !podaci.uspeh) {
        throw new Error(podaci.greska || "Није могуће сачувати измене.");
      }

      const azurirani = {
        ...korisnik,
        ime,
        prezime,
        telefon,
        mesto,
        slika_url: slikaUrl,
      };

      localStorage.setItem(
        "prijavljen_korisnik",
        JSON.stringify(azurirani),
      );

      setKorisnik(azurirani);
      setNovaLozinka("");
      setPorukaProfila("Измене профила су успешно сачуване.");
    } catch (error) {
      setGreskaProfila(
        error instanceof Error ? error.message : "Дошло је до грешке.",
      );
    } finally {
      setCuvanjeProfila(false);
    }
  }

  if (ucitavanje) {
    return (
      <section className="podesavanja-stranica">
        <p>Учитавање подешавања...</p>
      </section>
    );
  }

  return (
    <section className="podesavanja-stranica">
      <div className="podesavanja-sadrzaj">
        <header className="podesavanja-glavno-zaglavlje">
          <h1>Подешавања налога</h1>
          <p>Управљајте својим подацима и подешавањима налога.</p>
        </header>

        <section className="podesavanja-kartica">
          <div className="podesavanja-naslov">
            <h2>Адреса за слање и пријем пакета</h2>
            <p>Сачувајте ове податке да бисте их једним кликом послали у порукама.</p>
          </div>

          {greskaAdrese && (
            <div className="podesavanja-poruka greska">{greskaAdrese}</div>
          )}

          {porukaAdrese && (
            <div className="podesavanja-poruka uspeh">{porukaAdrese}</div>
          )}

          <form onSubmit={sacuvajAdresu}>
            <div className="podesavanja-polja">
              <label>
                Име и презиме
                <input
                  value={adresaIme}
                  onChange={(event) => setAdresaIme(event.target.value)}
                  placeholder="Име и презиме"
                />
              </label>

              <label>
                Место
                <input
                  value={adresaMesto}
                  onChange={(event) => setAdresaMesto(event.target.value)}
                  placeholder="Насеље или место"
                />
              </label>

              <label>
                Град
                <input
                  value={adresaGrad}
                  onChange={(event) => setAdresaGrad(event.target.value)}
                  placeholder="Град"
                />
              </label>

              <label>
                Поштански број
                <input
                  value={adresaPostanski}
                  onChange={(event) => setAdresaPostanski(event.target.value)}
                  placeholder="Поштански број"
                />
              </label>

              <label>
                Број телефона
                <input
                  type="tel"
                  value={adresaTelefon}
                  onChange={(event) => setAdresaTelefon(event.target.value)}
                  placeholder="Број телефона"
                />
              </label>
            </div>

            <button type="submit" disabled={cuvanjeAdrese}>
              {cuvanjeAdrese ? "Чување..." : "Сачувај адресу"}
            </button>
          </form>
        </section>

        <section className="podesavanja-kartica">
          <div className="podesavanja-naslov">
            <h2>Основна подешавања налога</h2>
            <p>Измените податке профила или поставите нову лозинку.</p>
          </div>

          {greskaProfila && (
            <div className="podesavanja-poruka greska">{greskaProfila}</div>
          )}

          {porukaProfila && (
            <div className="podesavanja-poruka uspeh">{porukaProfila}</div>
          )}

          <form onSubmit={sacuvajProfil}>
            <div className="podesavanja-polja">
              <label>
                Име
                <input
                  value={ime}
                  onChange={(event) => setIme(event.target.value)}
                  required
                />
              </label>

              <label>
                Презиме
                <input
                  value={prezime}
                  onChange={(event) => setPrezime(event.target.value)}
                  required
                />
              </label>

              <label>
                Контакт телефон на огласима
                <input
                  type="tel"
                  value={telefon}
                  onChange={(event) => setTelefon(event.target.value)}
                />
              </label>

              <label>
                Место
                <input
                  value={mesto}
                  onChange={(event) => setMesto(event.target.value)}
                />
              </label>

              <label className="podesavanja-siroko">
                Линк до профилне слике
                <input
                  type="url"
                  value={slikaUrl}
                  onChange={(event) => setSlikaUrl(event.target.value)}
                  placeholder="https://..."
                />
              </label>

              <label className="podesavanja-siroko">
                Нова лозинка (оставите празно ако не мењате)
                <input
                  type="password"
                  autoComplete="new-password"
                  value={novaLozinka}
                  onChange={(event) => setNovaLozinka(event.target.value)}
                  placeholder="Нова лозинка"
                />
              </label>
            </div>

            <button type="submit" disabled={cuvanjeProfila}>
              {cuvanjeProfila ? "Чување..." : "Сачувај измене профила"}
            </button>
          </form>
        </section>
      </div>

      <style>{`
        .podesavanja-stranica {
          width: 100%;
          min-width: 0;
          padding: 22px;
        }

        .podesavanja-sadrzaj {
          width: 100%;
          max-width: 900px;
          margin: 0 auto;
        }

        .podesavanja-glavno-zaglavlje {
          margin-bottom: 22px;
        }

        .podesavanja-glavno-zaglavlje h1 {
          margin: 0 0 7px;
          font-size: 23px;
          font-weight: 700;
          color: #202938;
        }

        .podesavanja-glavno-zaglavlje p {
          margin: 0;
          color: #6b7280;
          font-size: 14px;
        }

        .podesavanja-kartica {
          background: #fff;
          border: 1px solid #e5e7eb;
          border-radius: 10px;
          padding: 23px;
          margin-bottom: 20px;
        }

        .podesavanja-naslov {
          margin-bottom: 22px;
        }

        .podesavanja-naslov h2 {
          margin: 0 0 8px;
          font-size: 18px;
          color: #202938;
        }

        .podesavanja-naslov p {
          margin: 0;
          color: #6b7280;
          font-size: 13px;
          line-height: 1.5;
        }

        .podesavanja-polja {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 17px;
        }

        .podesavanja-polja label {
          display: flex;
          flex-direction: column;
          gap: 8px;
          min-width: 0;
          color: #374151;
          font-size: 13px;
          font-weight: 600;
        }

        .podesavanja-polja input {
          width: 100%;
          min-width: 0;
          height: 42px;
          padding: 0 12px;
          border: 1px solid #d1d5db;
          border-radius: 6px;
          outline: none;
          background: #fff;
          color: #202938;
          font: inherit;
          font-weight: 400;
          transition: border-color .15s;
        }

        .podesavanja-polja input:focus {
          border-color: #174b83;
        }

        .podesavanja-siroko {
          grid-column: 1 / -1;
        }

        .podesavanja-kartica form > button {
          min-height: 42px;
          margin-top: 22px;
          padding: 0 19px;
          border: 0;
          border-radius: 6px;
          background: #174b83;
          color: #fff;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
        }

        .podesavanja-kartica form > button:hover {
          background: #123d6c;
        }

        .podesavanja-kartica form > button:disabled {
          opacity: .65;
          cursor: wait;
        }

        .podesavanja-poruka {
          padding: 11px 13px;
          margin-bottom: 16px;
          border-radius: 6px;
          font-size: 13px;
        }

        .podesavanja-poruka.greska {
          background: #fee2e2;
          color: #991b1b;
        }

        .podesavanja-poruka.uspeh {
          background: #dcfce7;
          color: #166534;
        }

        @media (max-width: 600px) {
          .podesavanja-stranica {
            padding: 14px 10px;
          }

          .podesavanja-kartica {
            padding: 17px 14px;
          }

          .podesavanja-glavno-zaglavlje h1 {
            font-size: 20px;
          }

          .podesavanja-naslov h2 {
            font-size: 16px;
          }

          .podesavanja-polja {
            grid-template-columns: 1fr;
            gap: 15px;
          }

          .podesavanja-siroko {
            grid-column: auto;
          }

          .podesavanja-kartica form > button {
            width: 100%;
          }
        }
      `}</style>
    </section>
  );
}
