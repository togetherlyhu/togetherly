<script lang="ts">
	import { Heart } from 'lucide-svelte';
	import Footer from '$lib/components/layout/Footer.svelte';
</script>

<svelte:head>
	<title>Adatvédelmi szabályzat — Togetherly</title>
	<meta name="description" content="A Togetherly adatvédelmi szabályzata és adatkezelési tájékoztatója." />
</svelte:head>

<div class="page">
	<div class="container">
		<header class="header">
			<a href="/" class="back-link">
				<Heart class="h-4 w-4" />
				Togetherly
			</a>
			<h1 class="title">Adatvédelmi szabályzat</h1>
			<p class="updated">Utolsó frissítés: 2026. július 13.</p>
		</header>

		<article class="content">
			<section>
				<h2>1. Adatkezelő</h2>
				<p>
					A Togetherly üzemeltetője (a továbbiakban: „Adatkezelő") felelős a személyes adatok
					kezeléséért. Adatainkért és elérhetőségünkért keresd fel a „Kapcsolat" részt az
					oldal alján.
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
						<strong>Használat során:</strong> randikkal kapcsolatos adatok (dátum, helyszín,
						leírás, státusz), emlékek (értékelés, jegyzetek), preferenciák (kedvenc randi
						típusok, érdeklődési körök)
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
					Nem értékesítjük, nem adjuk bérbe és nem osztjuk meg harmadik féllel a személyes
					adataidat kereskedelmi célból.
				</p>
			</section>

			<section>
				<h2>4. Sütik (cookies)</h2>
				<p>A Szolgáltatás az alábbi sütiket használja:</p>
				<ul>
					<li>
						<strong>Session cookie</strong> — A bejelentkezés fenntartásához szükséges.
						HttpOnly, Secure, 30 napig érvényes. Elengedhetetlen a Szolgáltatás
						működéséhez.
					</li>
					<li>
						<strong>Toast cookie</strong> — Ideiglenes (30 másodperc), azonnali
						üzenetek (pl. „Sikeres mentés") megjelenítéséhez használjuk átmeneti
						átirányítások után. Nem követ nyomon.
					</li>
				</ul>
				<p>
					Nem használunk analitikai, hirdetési vagy nyomkövető sütiket.
				</p>
			</section>

			<section>
				<h2>5. Adatok megőrzése</h2>
				<p>
					Adataidat a fiókod fennállásának ideje alatt őrizzük meg. A fiókod törlésével
					valamennyi személyes adataidat véglegesen töröljük, kivéve, ha jogszabály
					kötelez minket azok további megőrzésére.
				</p>
				<p>
					A session cookie-k automatikusan törlődnek 30 nap inaktivitás után. A
					verification code-ok 10 perc elteltével automatikusan érvényüket vesztik.
				</p>
			</section>

			<section>
				<h2>6. Felhasználói jogok</h2>
				<p>Az alábbi jogokkal rendelkezel a személyes adataidat illetően:</p>
				<ul>
					<li>
						<strong>Hozzáférés:</strong> Jogod van megkapni, milyen személyes adataidat
						kezeljük
					</li>
					<li>
						<strong>Helyesbítés:</strong> Jogod van kérni a pontatlan adatok
						kijavítását
					</li>
					<li>
						<strong>Törlés:</strong> Jogod van kérni személyes adataid törlését („elfelejtetés
						hozzájárulása")
					</li>
					<li>
						<strong>Adathordozhatóság:</strong> Jogod van kérelmezni adataid
						strukturált, gép által olvasható formátumban történő kiadását
					</li>
					<li>
						<strong>Tiltakozás:</strong> Jogod van tiltakozni adataid bizonyos
						célú kezelése ellen
					</li>
				</ul>
				<p>
					Jogaid gyakorlásához keresd fel a „Kapcsolat" részt. A kérelmeket 30 napon
					belül teljesítjük.
				</p>
			</section>

			<section>
				<h2>7. Adatbiztonság</h2>
				<p>
					Megfelelő technikai és szervezési intézkedéseket alkalmazunk adataid védelme
					érdekében, beleértve a titkosítást, a hozzáférés-ellenőrzést és a
					biztonságos szállítást. A jelszó nélküli bejelentkezési rendszer minimalizálja
					a fiókfeltörés kockázatát.
				</p>
			</section>

			<section>
				<h2>8. Harmadik felek</h2>
				<p>
					A Szolgáltatás nem oszt meg személyes adatokat harmadik felekkel, kivéve:
				</p>
				<ul>
					<li>
						<strong>Email szállító</strong> — A hitelesítő kódok és meghívók küldéséhez
						megbízható email-szolgáltatót használunk. A szolgáltató csak a küldéshez
						szükséges adatokhoz fér hozzá.
					</li>
					<li>
						<strong>Jogi kötelezettség</strong> — Amennyiben jogszabály, bírósági
						végzés vagy hatósági megkeresés kötelez minket az adatok kiadására.
					</li>
				</ul>
			</section>

			<section>
				<h2>9. Gyermekek védelme</h2>
				<p>
					A Szolgáltatás nem 14 éven aluli gyermekek számára készült. Tudatosan nem
					gyűjtünk személyes adatokat 14 éven aluli személyektől.
				</p>
			</section>

			<section>
				<h2>10. A szabályzat módosítása</h2>
				<p>
					Fenntartjuk a jogot jelen Adatvédelmi Szabályzat módosítására. A
					módosításokról a weboldalon értesítünk, és a frissített szabályzat
					„Utolsó frissítés" dátumát frissítjük.
				</p>
			</section>

			<section>
				<h2>11. Kapcsolat</h2>
				<p>
					Az adatvédelemmel vagy adataid kezelésével kapcsolatos kérdéseiddel fordulj
					hozzánk:
				</p>
				<p>
					<strong>Email:</strong> hello@togetherly.hu
				</p>
			</section>
		</article>
	</div>
</div>

<Footer />

<style>
	.page {
		min-height: 100svh;
		background: linear-gradient(135deg, #fff 0%, #fff5f7 50%, #fce4ec 100%);
		padding: 3rem 1.5rem 2rem;
	}

	.container {
		max-width: 680px;
		margin: 0 auto;
	}

	.header {
		text-align: center;
		margin-bottom: 3rem;
	}

	.back-link {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		font-size: 0.85rem;
		color: #9c939c;
		text-decoration: none;
		transition: color 0.2s;
		margin-bottom: 1.5rem;
	}

	.back-link:hover {
		color: #e8749e;
	}

	.title {
		font-family: 'Playfair Display', Georgia, serif;
		font-size: 2rem;
		font-weight: 700;
		color: #2b2230;
		margin: 0 0 0.5rem;
	}

	.updated {
		font-size: 0.85rem;
		color: #9c939c;
		margin: 0;
	}

	.content {
		background: rgba(255, 255, 255, 0.8);
		backdrop-filter: blur(8px);
		border-radius: 1.25rem;
		border: 1px solid #ffe4ec;
		padding: 2.5rem;
		box-shadow: 0 2px 12px rgba(0, 0, 0, 0.04);
	}

	.content :global(h2) {
		font-family: 'Playfair Display', Georgia, serif;
		font-size: 1.15rem;
		font-weight: 600;
		color: #2b2230;
		margin: 2rem 0 0.75rem;
	}

	.content :global(h2):first-child {
		margin-top: 0;
	}

	.content :global(p) {
		font-size: 0.95rem;
		line-height: 1.7;
		color: #6e6570;
		margin: 0 0 0.75rem;
	}

	.content :global(ul) {
		margin: 0 0 0.75rem;
		padding-left: 1.5rem;
	}

	.content :global(li) {
		font-size: 0.95rem;
		line-height: 1.7;
		color: #6e6570;
		margin-bottom: 0.35rem;
	}

	.content :global(strong) {
		color: #2b2230;
	}
</style>
