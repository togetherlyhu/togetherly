<script lang="ts">
	import { ArrowLeft } from 'lucide-svelte';
	import Footer from '$lib/components/layout/Footer.svelte';
</script>

<svelte:head>
	<title>Adatvédelmi szabályzat — Togetherly</title>
	<meta
		name="description"
		content="A Togetherly adatvédelmi szabályzata és adatkezelési tájékoztatója."
	/>
</svelte:head>

<div class="legal-page">
	<div class="legal-container">
		<a href="/" class="back-link">
			<ArrowLeft class="h-4 w-4" />
			<span>Vissza a főoldalra</span>
		</a>

		<header class="legal-header">
			<h1 class="legal-title">Adatvédelmi szabályzat</h1>
			<p class="legal-meta">Utolsó frissítés: 2026. július 13.</p>
		</header>

		<article class="legal-card">
			<section>
				<h2>1. Adatkezelő</h2>
				<p>
					A Togetherly üzemeltetője (a továbbiakban: „Adatkezelő") felelős a személyes adatok
					kezeléséért. Adatainkért és elérhetőségünkért keresd fel a „Kapcsolat" részt az oldal
					alján.
				</p>
			</section>

			<section>
				<h2>2. Gyűjtött adatok</h2>
				<p>A Szolgáltatás igénybevétele során az alábbi személyes adatokat gyűjtjük:</p>
				<ul>
					<li>
						<strong>Regisztrációkor:</strong> név, email cím
					</li>
					<li>
						<strong>Használat során:</strong> randikkal kapcsolatos adatok (dátum, helyszín, leírás, státusz),
						emlékek (értékelés, jegyzetek), preferenciák (kedvenc randi típusok, érdeklődési körök)
					</li>
					<li>
						<strong>Technikai adatok:</strong> session cookie, bejelentkezési időpont, IP-cím
					</li>
				</ul>
			</section>

			<section>
				<h2>3. Adatok felhasználása</h2>
				<p>A gyűjtött adatokat kizárólag az alábbi célokra használjuk:</p>
				<ul>
					<li>A Szolgáltatás nyújtása és működtetése</li>
					<li>A pár tagjainak azonosítása és a közös tér elérhetővé tétele</li>
					<li>Meghívó és értesítő email küldése</li>
					<li>A Szolgáltatás fejlesztése és hibaelhárítás</li>
					<li>Visszaélések megelőzése és biztonság fenntartása</li>
				</ul>
				<p>
					Nem értékesítjük, nem adjuk bérbe és nem osztjuk meg harmadik féllel a személyes adataidat
					kereskedelmi célból.
				</p>
			</section>

			<section>
				<h2>4. Sütik (cookies)</h2>
				<p>A Szolgáltatás az alábbi sütiket használja:</p>
				<ul>
					<li>
						<strong>Session cookie</strong> — A bejelentkezés fenntartásához szükséges. HttpOnly, Secure,
						30 napig érvényes. Elengedhetetlen a Szolgáltatás működéséhez.
					</li>
					<li>
						<strong>Toast cookie</strong> — Ideiglenes (30 másodperc), azonnali üzenetek (pl. „Sikeres
						mentés") megjelenítéséhez használjuk átmeneti átirányítások után. Nem követ nyomon.
					</li>
				</ul>
				<p>Nem használunk analitikai, hirdetési vagy nyomkövető sütiket.</p>
			</section>

			<section>
				<h2>5. Adatok megőrzése</h2>
				<p>
					Adataidat a fiókod fennállásának ideje alatt őrizzük meg. A fiókod törlésével valamennyi
					személyes adataidat véglegesen töröljük, kivéve, ha jogszabály kötelez minket azok további
					megőrzésére.
				</p>
				<p>
					A session cookie-k automatikusan törlődnek 30 nap inaktivitás után. A verification code-ok
					10 perc elteltével automatikusan érvényüket vesztik.
				</p>
			</section>

			<section>
				<h2>6. Felhasználói jogok</h2>
				<p>Az alábbi jogokkal rendelkezel a személyes adataidat illetően:</p>
				<ul>
					<li>
						<strong>Hozzáférés:</strong> Jogod van megkapni, milyen személyes adataidat kezeljük
					</li>
					<li>
						<strong>Helyesbítés:</strong> Jogod van kérni a pontatlan adatok kijavítását
					</li>
					<li>
						<strong>Törlés:</strong> Jogod van kérni személyes adataid törlését („elfelejtetés hozzájárulása")
					</li>
					<li>
						<strong>Adathordozhatóság:</strong> Jogod van kérelmezni adataid strukturált, gép által olvasható
						formátumban történő kiadását
					</li>
					<li>
						<strong>Tiltakozás:</strong> Jogod van tiltakozni adataid bizonyos célú kezelése ellen
					</li>
				</ul>
				<p>
					Jogaid gyakorlásához keresd fel a „Kapcsolat" részt. A kérelmeket 30 napon belül
					teljesítjük.
				</p>
			</section>

			<section>
				<h2>7. Adatbiztonság</h2>
				<p>
					Megfelelő technikai és szervezési intézkedéseket alkalmazunk adataid védelme érdekében,
					beleértve a titkosítást, a hozzáférés-ellenőrzést és a biztonságos szállítást. A jelszó
					nélküli bejelentkezési rendszer minimalizálja a fiókfeltörés kockázatát.
				</p>
			</section>

			<section>
				<h2>8. Harmadik felek</h2>
				<p>A Szolgáltatás nem oszt meg személyes adatokat harmadik felekkel, kivéve:</p>
				<ul>
					<li>
						<strong>Email szállító</strong> — A hitelesítő kódok és meghívók küldéséhez megbízható email-szolgáltatót
						használunk. A szolgáltató csak a küldéshez szükséges adatokhoz fér hozzá.
					</li>
					<li>
						<strong>Jogi kötelezettség</strong> — Amennyiben jogszabály, bírósági végzés vagy hatósági
						megkeresés kötelez minket az adatok kiadására.
					</li>
				</ul>
			</section>

			<section>
				<h2>9. Gyermekek védelme</h2>
				<p>
					A Szolgáltatás nem 14 éven aluli gyermekek számára készült. Tudatosan nem gyűjtünk
					személyes adatokat 14 éven aluli személyektől.
				</p>
			</section>

			<section>
				<h2>10. A szabályzat módosítása</h2>
				<p>
					Fenntartjuk a jogot jelen Adatvédelmi Szabályzat módosítására. A módosításokról a
					weboldalon értesítünk, és a frissített szabályzat „Utolsó frissítés" dátumát frissítjük.
				</p>
			</section>

			<section>
				<h2>11. Kapcsolat</h2>
				<p>Az adatvédelemmel vagy adataid kezelésével kapcsolatos kérdéseiddel fordulj hozzánk:</p>
				<p>
					<strong>Email:</strong> hello@togetherly.hu
				</p>
			</section>
		</article>
	</div>
</div>

<Footer />

<style>
	.legal-page {
		min-height: 100svh;
		background: transparent;
		padding: 2rem 1.5rem 2rem;
	}

	.legal-container {
		max-width: 760px;
		margin: 0 auto;
	}

	.back-link {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.5rem 0.875rem;
		font-size: 0.9rem;
		font-weight: 500;
		color: var(--text-secondary);
		text-decoration: none;
		background: var(--surface);
		border: 1px solid var(--border-subtle);
		border-radius: var(--radius-md);
		transition:
			color var(--duration-base) var(--ease-out-soft),
			border-color var(--duration-base) var(--ease-out-soft),
			background-color var(--duration-base) var(--ease-out-soft),
			transform var(--duration-base) var(--ease-out-soft);
	}

	.back-link:hover {
		color: var(--accent);
		border-color: var(--border-strong);
		background: var(--surface-2);
		transform: translateX(-2px);
	}

	.back-link :global(svg) {
		transition: transform var(--duration-base) var(--ease-out-soft);
	}

	.back-link:hover :global(svg) {
		transform: translateX(-2px);
	}

	.legal-header {
		margin: 2rem 0 2.5rem;
	}

	.legal-title {
		font-family: var(--font-serif);
		font-size: 2.5rem;
		font-weight: 700;
		line-height: 1.15;
		color: var(--text-primary);
		margin: 0;
	}

	.legal-meta {
		margin: 0.75rem 0 0;
		font-size: 0.85rem;
		color: var(--text-muted);
	}

	.legal-card {
		background: var(--surface);
		border-radius: var(--radius-xl);
		border: 1px solid var(--border-subtle);
		padding: 2.5rem 2rem;
		box-shadow: var(--shadow-soft);
	}

	.legal-card :global(section) {
		padding: 1.75rem 0;
		border-bottom: 1px solid var(--border-muted);
	}

	.legal-card :global(section:last-child) {
		border-bottom: none;
		padding-bottom: 0;
	}

	.legal-card :global(section:first-child) {
		padding-top: 0;
	}

	.legal-card :global(h2) {
		font-family: var(--font-serif);
		font-size: 1.25rem;
		font-weight: 600;
		color: var(--text-primary);
		margin: 0 0 0.75rem;
	}

	.legal-card :global(p) {
		font-size: 0.95rem;
		line-height: 1.75;
		color: var(--text-secondary);
		margin: 0 0 0.75rem;
	}

	.legal-card :global(p:last-child) {
		margin-bottom: 0;
	}

	.legal-card :global(ul) {
		margin: 0.5rem 0 0.75rem;
		padding-left: 1.25rem;
	}

	.legal-card :global(li) {
		font-size: 0.95rem;
		line-height: 1.75;
		color: var(--text-secondary);
		margin-bottom: 0.4rem;
	}

	.legal-card :global(strong) {
		color: var(--text-primary);
		font-weight: 600;
	}

	@media (max-width: 640px) {
		.legal-title {
			font-size: 2rem;
		}

		.legal-card {
			padding: 1.75rem 1.25rem;
			border-radius: var(--radius-lg);
		}
	}
</style>
