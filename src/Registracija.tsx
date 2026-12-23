
import { useState, type FormEvent } from "react";
import "./auth.css";

export default function Registracija() {
  const [ime, setIme] = useState("");
  const [prezime, setPrezime] = useState("");
  const [username, setUsername] = useState("");
  const [telefon, setTelefon] = useState("");
  const [mesto, setMesto] = useState("");
  const [lozinka, setLozinka] = useState("");
  const [potvrda, setPotvrda] = useState("");
  const [greska, setGreska] = useState("");
  const [ucitavanje, setUcitavanje] = useState(false);

  async function registruj(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setGreska("");

    if (lozinka !== potvrda) {
      setGreska("Lozinke se ne podudaraju.");
      return;
    }

    setUcitavanje(true);

    try {
      const odgovor = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          akcija: "register",
          ime,
          prezime,
          username,
          telefon,
          mesto,
          lozinka,
        }),
      });

      const podaci = await odgovor.json();

      if (!odgovor.ok || !podaci.uspeh) {
        throw new Error(podaci.greska || "Registracija nije uspela.");
      }

      localStorage.setItem(
        "prijavljen_korisnik",
        JSON.stringify(podaci.korisnik)
      );

      window.location.href = "/";
    } catch (error) {
      setGreska(
        error instanceof Error ? error.message : "Došlo je do greške."
      );
    } finally {
      setUcitavanje(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-card auth-card-wide">
        <a href="/" className="auth-logo">
          Оглас <span>на клик</span>
        </a>

        <h1>Kreirajte nalog</h1>
        <p className="auth-description">
          Registrujte se i počnite da postavljate svoje oglase.
        </p>

        <form className="auth-form" onSubmit={registruj}>
          <div className="auth-fields-two">
            <div>
              <label htmlFor="ime">Ime</label>
              <input
                id="ime"
                type="text"
                autoComplete="given-name"
                placeholder="Vaše ime"
                value={ime}
                onChange={(e) => setIme(e.target.value)}
                required
              />
            </div>

            <div>
              <label htmlFor="prezime">Prezime</label>
              <input
                id="prezime"
                type="text"
                autoComplete="family-name"
                placeholder="Vaše prezime"
                value={prezime}
                onChange={(e) => setPrezime(e.target.value)}
                required
              />
            </div>
          </div>

          <label htmlFor="username">Korisničko ime</label>
          <input
            id="username"
            type="text"
            autoComplete="username"
            placeholder="Izaberite korisničko ime"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />

          <div className="auth-fields-two">
            <div>
              <label htmlFor="telefon">Telefon</label>
              <input
                id="telefon"
                type="tel"
                autoComplete="tel"
                placeholder="Opciono"
                value={telefon}
                onChange={(e) => setTelefon(e.target.value)}
              />
            </div>

            <div>
              <label htmlFor="mesto">Mesto</label>
              <input
                id="mesto"
                type="text"
                autoComplete="address-level2"
                placeholder="Opciono"
                value={mesto}
                onChange={(e) => setMesto(e.target.value)}
              />
            </div>
          </div>

          <label htmlFor="lozinka">Lozinka</label>
          <input
            id="lozinka"
            type="password"
            autoComplete="new-password"
            placeholder="Kreirajte lozinku"
            value={lozinka}
            onChange={(e) => setLozinka(e.target.value)}
            required
          />

          <label htmlFor="potvrda">Ponovite lozinku</label>
          <input
            id="potvrda"
            type="password"
            autoComplete="new-password"
            placeholder="Ponovite lozinku"
            value={potvrda}
            onChange={(e) => setPotvrda(e.target.value)}
            required
          />

          {greska && <div className="auth-error">{greska}</div>}

          <button type="submit" disabled={ucitavanje}>
            {ucitavanje ? "Kreiranje naloga..." : "Kreirajte nalog"}
          </button>
        </form>

        <p className="auth-switch">
          Već imate nalog? <a href="/prijava/">Prijavite se</a>
        </p>

        <a href="/" className="auth-back">
          ← Nazad na početnu
        </a>
      </div>
    </main>
  );
}
