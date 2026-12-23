
import { useState, type FormEvent } from "react";
import "./auth.css";

const API_URL = "https://www.oglasnaklik.iz.rs/api/auth";

export default function Prijava() {
  const [username, setUsername] = useState("");
  const [lozinka, setLozinka] = useState("");
  const [greska, setGreska] = useState("");
  const [ucitavanje, setUcitavanje] = useState(false);

  async function prijavi(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setGreska("");
    setUcitavanje(true);

    try {
      const odgovor = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          akcija: "login",
          username: username.trim(),
          lozinka,
        }),
      });

      const tekst = await odgovor.text();

      let podaci;

      try {
        podaci = JSON.parse(tekst);
      } catch {
        throw new Error(
          "Server nije vratio JSON odgovor. Proveri API adresu i podešavanja servera."
        );
      }

      if (!odgovor.ok || !podaci.uspeh) {
        throw new Error(podaci.greska || "Prijava nije uspela.");
      }

      localStorage.setItem(
        "prijavljen_korisnik",
        JSON.stringify(podaci.korisnik)
      );

      window.location.href = "/";
    } catch (error) {
      setGreska(
        error instanceof Error
          ? error.message
          : "Došlo je do greške."
      );
    } finally {
      setUcitavanje(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-card">
        <a href="/" className="auth-logo">
          Оглас <span>на клик</span>
        </a>

        <h1>Dobro došli nazad</h1>

        <p className="auth-description">
          Prijavite se na svoj nalog i nastavite tamo gde ste stali.
        </p>

        <form className="auth-form" onSubmit={prijavi}>
          <label htmlFor="username">Korisničko ime</label>

          <input
            id="username"
            type="text"
            autoComplete="username"
            placeholder="Unesite korisničko ime"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />

          <label htmlFor="lozinka">Lozinka</label>

          <input
            id="lozinka"
            type="password"
            autoComplete="current-password"
            placeholder="Unesite lozinku"
            value={lozinka}
            onChange={(e) => setLozinka(e.target.value)}
            required
          />

          {greska && (
            <div className="auth-error">{greska}</div>
          )}

          <button type="submit" disabled={ucitavanje}>
            {ucitavanje ? "Prijavljivanje..." : "Prijavite se"}
          </button>
        </form>

        <p className="auth-switch">
          Nemate nalog? <a href="/registracija/">Registrujte se</a>
        </p>

        <a href="/" className="auth-back">
          ← Nazad na početnu
        </a>
      </div>
    </main>
  );
}
