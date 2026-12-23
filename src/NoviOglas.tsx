
import { useRef, useState } from "react";

const kategorije = [
  ["racunari", "Рачунари"],
  ["telefoni", "Телефони"],
  ["kuca", "Кућа и двориште"],
  ["odeca", "Одећа и обућа"],
  ["sport", "Спорт и бицикли"],
  ["vozila", "Возила и делови"],
  ["ostalo", "Остало"],
];

const mesta = [
  "Ада", "Александровац", "Алексинац", "Аранђеловац",
  "Београд", "Бор", "Ваљево", "Врање", "Вршац",
  "Зрењанин", "Јагодина", "Крагујевац", "Краљево",
  "Крушевац", "Лазаревац", "Лесковац", "Ниш",
  "Нови Београд", "Нови Сад", "Обреновац", "Панчево",
  "Пожаревац", "Рума", "Смедерево", "Сомбор",
  "Сремска Митровица", "Стублине", "Суботица",
  "Уб", "Ужице", "Чачак", "Шабац",
];

function smanjiSliku(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onerror = () => reject(new Error("Слика није могла да се учита."));

    reader.onload = () => {
      const img = new Image();

      img.onerror = () => reject(new Error("Неисправна слика."));

      img.onload = () => {
        const maxWidth = 900;
        const ratio = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement("canvas");

        canvas.width = Math.round(img.width * ratio);
        canvas.height = Math.round(img.height * ratio);

        const ctx = canvas.getContext("2d");

        if (!ctx) {
          reject(new Error("Грешка при обради слике."));
          return;
        }

        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.78));
      };

      img.src = String(reader.result);
    };

    reader.readAsDataURL(file);
  });
}

export default function NoviOglas() {
  const korisnik = (() => {
    try {
      return JSON.parse(localStorage.getItem("prijavljen_korisnik") || "null");
    } catch {
      return null;
    }
  })();

  const [naslov, setNaslov] = useState("");
  const [kategorija, setKategorija] = useState("");
  const [mesto, setMesto] = useState("");
  const [cena, setCena] = useState("");
  const [valuta, setValuta] = useState("RSD");
  const [opis, setOpis] = useState("");
  const [slike, setSlike] = useState<string[]>([]);
  const [greska, setGreska] = useState("");
  const [ucitavanje, setUcitavanje] = useState(false);
  const inputSlike = useRef<HTMLInputElement>(null);

  if (!korisnik?.id) {
    window.location.replace("/prijava/");
    return null;
  }

  async function dodajSlike(files: FileList | null) {
    if (!files) return;

    setGreska("");

    const preostalo = 10 - slike.length;

    if (preostalo <= 0) {
      setGreska("Можете додати највише 10 фотографија.");
      return;
    }

    const izabrane = Array.from(files).slice(0, preostalo);

    try {
      const nove = await Promise.all(
        izabrane
          .filter((file) => file.type.startsWith("image/"))
          .map(smanjiSliku),
      );

      setSlike((prethodne) => [...prethodne, ...nove].slice(0, 10));
    } catch {
      setGreska("Није могуће обрадити једну од фотографија.");
    }

    if (files.length > preostalo) {
      setGreska(`Можете додати највише 10 фотографија.`);
    }

    if (inputSlike.current) inputSlike.current.value = "";
  }

  async function objaviOglas(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setGreska("");

    if (!naslov.trim() || !kategorija || !mesto.trim() || cena === "") {
      setGreska("Попуните сва обавезна поља.");
      return;
    }

    setUcitavanje(true);

    try {
      const odgovor = await fetch("/api/oglasi", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          korisnik_id: korisnik.id,
          naslov: naslov.trim(),
          kategorija,
          cena,
          valuta,
          mesto: mesto.trim(),
          slika_url: slike.length ? JSON.stringify(slike) : "",
          opis,
        }),
      });

      const podaci = await odgovor.json();

      if (!odgovor.ok) {
        throw new Error(podaci.greska || "Грешка при објављивању огласа.");
      }

      window.location.href = "/";
    } catch (error) {
      setGreska(
        error instanceof Error
          ? error.message
          : "Грешка при повезивању са сервером.",
      );
      setUcitavanje(false);
    }
  }

  return (
    <main className="auth-kontejner siroka-forma">
      <div className="auth-kartica">
        <h1>Поставите бесплатан оглас</h1>

        <p className="auth-podnaslov">
          Ваш оглас остаје активан док га не паркирате или обришете.
        </p>

        {greska && (
          <div className="poruka-greska">{greska}</div>
        )}

        <form className="auth-forma" onSubmit={objaviOglas}>
          <div className="plutajuce-polje">
            <input
              id="oglas-naslov"
              type="text"
              placeholder=" "
              maxLength={80}
              required
              value={naslov}
              onChange={(e) => setNaslov(e.target.value)}
            />
            <label htmlFor="oglas-naslov">Наслов огласа</label>
          </div>

          <div className="forma-red-dva">
            <div className="plutajuce-polje">
              <select
                id="oglas-kategorija"
                required
                value={kategorija}
                onChange={(e) => setKategorija(e.target.value)}
              >
                <option value="" disabled hidden></option>
                {kategorije.map(([id, naziv]) => (
                  <option key={id} value={id}>{naziv}</option>
                ))}
              </select>
              <label htmlFor="oglas-kategorija">Категорија</label>
            </div>

            <div className="plutajuce-polje">
              <input
                id="oglas-mesto"
                list="lista-mesta"
                placeholder=" "
                required
                value={mesto}
                onChange={(e) => setMesto(e.target.value)}
              />
              <datalist id="lista-mesta">
                {mesta.map((naziv) => (
                  <option key={naziv} value={naziv} />
                ))}
              </datalist>
              <label htmlFor="oglas-mesto">Место / Град</label>
            </div>
          </div>

          <div className="forma-red-cena">
            <div className="plutajuce-polje">
              <input
                id="oglas-cena"
                type="number"
                min="0"
                step="any"
                placeholder=" "
                required
                value={cena}
                onChange={(e) => setCena(e.target.value)}
              />
              <label htmlFor="oglas-cena">Цена</label>
            </div>

            <div className="plutajuce-polje">
              <select
                id="oglas-valuta"
                value={valuta}
                onChange={(e) => setValuta(e.target.value)}
              >
                <option value="RSD">RSD</option>
                <option value="EUR">EUR</option>
              </select>
              <label htmlFor="oglas-valuta">Валута</label>
            </div>
          </div>

          <div className="upload-sekcija">
            <button
              type="button"
              className="upload-zona"
              onClick={() => inputSlike.current?.click()}
            >
              <span className="upload-naslov">
                Додајте фотографије (опционо)
              </span>
              <span className="upload-opis">
                Изаберите фотографије са уређаја (максимално 10).
              </span>
            </button>

            <input
              ref={inputSlike}
              type="file"
              accept="image/*"
              multiple
              className="skriveno"
              onChange={(e) => void dodajSlike(e.target.files)}
            />

            <div className="pregled-slika-mreza">
              {slike.map((src, index) => (
                <div className="pregled-stavka" key={index}>
                  <img src={src} alt={`Слика ${index + 1}`} />
                  <button
                    type="button"
                    className="ukloni-sliku-btn"
                    onClick={() =>
                      setSlike((prethodne) =>
                        prethodne.filter((_, i) => i !== index),
                      )
                    }
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>

          <section className="opis-editor">
            <div className="opis-editor-zaglavlje">
              <strong>Опис огласа</strong>
              <span>Детаљније опишите свој оглас.</span>
            </div>

            <textarea
              className="opis-editor-polje"
              placeholder="Опишите предмет, стање, карактеристике..."
              value={opis}
              onChange={(e) => setOpis(e.target.value)}
              rows={7}
            />
          </section>

          <button
            type="submit"
            className="dugme-postavi dugme-objavi-veliko"
            disabled={ucitavanje}
          >
            {ucitavanje ? "Објављивање..." : "Објави оглас"}
          </button>
        </form>
      </div>
    </main>
  );
}
