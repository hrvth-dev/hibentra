# Hibentra

**Intézményi hibabejelentő és karbantartás-kezelő webalkalmazás**

A **Hibentra** egy olyan webes rendszer, amelyben az intézmény felhasználói helyiséghez és kategóriához rendelve jelenthetnek be meghibásodásokat. Az adminisztrátor a bejelentéseket karbantartóknak oszthatja ki, a karbantartók pedig nyomon követhetik és frissíthetik a javítások állapotát.

A projekt két részből áll: **Angular frontendből** és **Node.js / Express backendből**, amely **Sequelize ORM** segítségével **MySQL**-adatbázist használ.


## Tartalom

- [Fő funkciók](#fő-funkciók)
- [Technológiák](#technológiák)
- [Felhasználói szerepkörök](#felhasználói-szerepkörök)
- [Működés röviden](#működés-röviden)
- [Gyors telepítés](#gyors-telepítés)
- [QR-kódos hibabejelentés – lényeg](#qr-kódos-hibabejelentés--lényeg)

## Fő funkciók

| Modul | Funkciók |
| --- | --- |
| Hitelesítés | Regisztráció, bejelentkezés, JWT-alapú azonosítás, kijelentkezés |
| Hibajegyek | Új bejelentés, jogosultság szerinti listázás, részletek, meghatározott állapotban szerkesztés |
| Feladatkiosztás | Karbantartó hozzárendelése és hibajegyprioritás beállítása adminisztrátorként |
| Karbantartás | Kiosztott feladatok megtekintése, javítás megkezdése és megoldottnak jelölése |
| Helyiségek | Helyiségek listázása, létrehozása, szerkesztése, deaktiválása |
| Kategóriák | Hibakategóriák listázása, létrehozása, szerkesztése, deaktiválása |
| Felhasználók | Adminisztrátori felhasználókezelés és szerepkör-hozzárendelés |
| Profil és dashboard | Saját adatok, jogosultságfüggő navigáció, áttekintő adatok |
| QR-kódos helyiségazonosítás | ADMIN: generálás, PNG és nyomtatás; USER: telefonos beolvasás és automatikus helyiségazonosítás |
| Beépített QR-olvasó | Kamera / képfeltöltés / link felismerése; a böngészős kamerához HTTPS kell, a sikeres élő teszt még hátravan |

A helyiségek és kategóriák **adatbázisból érkező törzsadatok**, nem az Angularba beégetett konstansok. A felhasználó ezek közül választ új hibajegy rögzítésekor.

## Technológiák

| Réteg | Technológia |
| --- | --- |
| Frontend | Angular, TypeScript, HTML, CSS, Angular Router, Reactive Forms, Signals, RxJS |
| Backend | Node.js, Express, CommonJS |
| Adatelérés | Sequelize ORM, Sequelize CLI, MySQL |
| Azonosítás | JWT, jelszóhash-elés `bcryptjs` segítségével |
| Fejlesztői környezet | npm, helyi MySQL (például XAMPP), Angular CLI |

A használt csomagok pontos verziói a frontend és backend `package.json` fájljaiban találhatók.

## Felhasználói szerepkörök

| Szerepkör | Megnevezés | Fő jogosultság |
| --- | --- | --- |
| `USER` | Felhasználó | Hibajegy létrehozása, saját bejelentések megtekintése |
| `TECHNICIAN` | Karbantartó | Saját és kiosztott hibajegyek, megengedett javítási állapotváltások |
| `ADMIN` | Adminisztrátor | Összes hibajegy, kiosztás, prioritás, lezárás, helyiség-, kategória- és felhasználókezelés |

**A jogosultságokat a backend is ellenőrzi**; a frontend menüpontjainak és gombjainak elrejtése önmagában nem biztonsági védelem.

## Működés röviden

![A rendszer működése: felhasználó, Angular frontend, Express API, Sequelize, MySQL](docs/mermaid-diagram.png)


A jellemző hibajegyfolyamat:

1. Az adminisztrátor rögzíti a helyiségeket és hibakategóriákat, valamint létrehozza a karbantartói fiókokat.
2. A felhasználó a **Hibajegyek → Új hibabejelentés** menüpontban kézzel választ helyiséget, **vagy** a terem kihelyezett QR-kódjával előre kitöltött helyiségű űrlapot nyit meg.
3. Az adminisztrátor a hibajegyet egy karbantartóhoz rendeli.
4. A karbantartó a **Kiosztott feladatok** oldalon elindítja, majd megoldottnak jelöli a javítást.
5. Az adminisztrátor lezárhatja a megoldott hibajegyet.

Az állapotok: `NEW` (Új) → `ASSIGNED` (Kiosztva) → `IN_PROGRESS` (Folyamatban) → `RESOLVED` (Megoldva) → `CLOSED` (Lezárva).

## Gyors telepítés

### Előfeltételek

- Node.js és npm (a fejlesztés során Node.js 24.x került használatba)
- Elindított MySQL-adatbázis (például XAMPP)
- A projekt forráskódja

### 1. Backend

A repository gyökeréből:

```bash
cd backend
npm install
```

Hozz létre egy **`backend/.env`** fájlt a saját helyi adatbázisod adataival. Példa:

```dotenv
DB_HOST=localhost
DB_PORT=3306
DB_NAME=hibentra
DB_USER=root
DB_PASSWORD=
JWT_SECRET=IDE_EGY_HOSSZU_VELETLENSZERU_TITOK_KERUL
PORT=5000
# QR-kódok cél URL-je; helyi telefonos tesztnél a számítógép LAN IP-je
FRONTEND_URL=http://192.168.1.100:4200
```

> A `root` / üres jelszó csak egyes helyi XAMPP-konfigurációkban működhet. Éles környezetben használj külön, korlátozott jogosultságú adatbázis-felhasználót és erős jelszavakat. A `.env` fájlt **ne commitold**.

Hozd létre a `DB_NAME` értékének megfelelő adatbázist, majd futtasd a meglévő Sequelize-migrációkat:

```bash
npx sequelize-cli db:migrate
```

Ezután indítsd el a backend alkalmazást a **`backend/package.json` fájlban ténylegesen beállított** script segítségével (például `npm run dev`, ha létezik). A fejlesztői proxy példája a `http://localhost:5000` címen futó backenddel számol.

### 2. Frontend

Nyiss egy másik terminált:

```bash
cd frontend/hibentra
npm install
npx ng serve --host 0.0.0.0 --proxy-config proxy.conf.json
```

A fejlesztői frontend címe általában: **http://localhost:4200**.

A `frontend/hibentra/proxy.conf.json` javasolt tartalma:

```json
{
  "/api/**": {
    "target": "http://localhost:5000",
    "secure": false,
    "changeOrigin": true
  }
}
```

Telefonos teszteléskor a számítógép és a telefon legyen ugyanazon a megbízható hálózaton. A `192.168.1.100` csak példa, a saját IPv4-címet kell használni.

A proxyt az Angular `angular.json` `serve.options.proxyConfig` mezőjén keresztül vagy a `npx ng serve --proxy-config proxy.conf.json` paranccsal aktiválhatod. Módosítás után indítsd újra az Angular fejlesztői szervert.


## QR-kódos hibabejelentés – lényeg

**ADMIN:** aktív helyiség → „QR-kód” → PNG/nyomtatás → kód kihelyezése a teremre. **USER:** telefon Kamera alkalmazásával beolvasás → `/report/room/:roomId` → helyiség automatikus azonosítása → kategória, cím, leírás → hibajegy létrehozása. A kód nem tartalmaz jelszót, és nem azonosítja a felhasználót.

---

**Hibentra** · Intézményi hibabejelentő és karbantartás-kezelő rendszer
