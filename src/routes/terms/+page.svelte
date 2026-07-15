<script lang="ts">
	import { Heart } from 'lucide-svelte';
	import Footer from '$lib/components/layout/Footer.svelte';
</script>

<svelte:head>
	<title>Felhasználási feltételek — Togetherly</title>
	<meta name="description" content="A Togetherly felhasználási feltételei." />
</svelte:head>

<div class="page">
	<div class="container">
		<header class="header">
			<a href="/" class="back-link">
				<Heart class="h-4 w-4" />
				Togetherly
			</a>
			<h1 class="title">Felhasználási feltételek</h1>
			<p class="updated">Utolsó frissítés: 2026. július 13.</p>
		</header>

		<article class="content">
			<section>
				<h2>1. Általános tudnivalók</h2>
				<p>
					A Togetherly (a továbbiakban: „Szolgáltatás") egy ingyenes, privát online felület párok
					részére, amelynek célja a közös randitervezés és az emlékek megőrzése. A Szolgáltatás
					használatával elfogadod jelen Felhasználási Feltételeket (a továbbiakban: „Feltételek").
				</p>
				<p>
					A Szolgáltatást a Togetherly üzemelteti. A Feltételek bármikor módosulhatnak — a
					változásokról a weboldalon értesítünk.
				</p>
			</section>

			<section>
				<h2>2. A szolgáltatás leírása</h2>
				<p>A Togetherly az alábbi funkciókat nyújtja:</p>
				<ul>
					<li>Privát közös tér létrehozása egy pár számára</li>
					<li>Randik tervezése és szervezése</li>
					<li>Emlékek rögzítése (értékelés, jegyzetek)</li>
					<li>Naptár exportálás (ICS formátum)</li>
					<li>Jelszó nélküli bejelentkezés email-alapú hitelesítéssel</li>
				</ul>
				<p>
					A Szolgáltatás jelenleg ingyenes, és nem minősül kereskedelmi szolgáltatásnak.
					Fenntartjuk a jogot a Szolgáltatás módosítására, bővítésére vagy megszüntetésére
					értesítés nélkül.
				</p>
			</section>

			<section>
				<h2>3. Felhasználói kötelezettségek</h2>
				<p>A Szolgáltatás használatával vállalod, hogy:</p>
				<ul>
					<li>
						Csak valós és naprakész adatokat adsz meg (név, email cím)
					</li>
					<li>
						Nem használod a Szolgáltatást jogellenes vagy káros tevékenységre
					</li>
					<li>
						Nem próbálod meg jogosulatlanul hozzáférni más felhasználók adataihoz
					</li>
					<li>
						Nem terjesztesz rosszindulatú szoftvert vagy spamet a Szolgáltatáson keresztül
					</li>
					<li>
						Felelősséggel tartozol a fiókod biztonságáért és az email címed védelméért
					</li>
				</ul>
			</section>

			<section>
				<h2>4. Szellemi tulajdon</h2>
				<p>
					A Szolgáltatás designja, logója, szöveges tartalmai és technikai megoldásai a
					Togetherly szellemi tulajdonát képezik. Ezek bármilyen formában történő
					másolása, terjesztése vagy felhasználása előzetes írásos engedélyünk nélkül tilos.
				</p>
				<p>
					A felhasználók által feltöltött tartalmak (szöveges jegyzetek, emlékek) a felhasználók
					saját tulajdonát képezik. A Szolgáltatás kizárólag ezen tartalmak kezelésére
					használja fel őket.
				</p>
			</section>

			<section>
				<h2>5. Felelősség korlátozása</h2>
				<p>
					A Szolgáltatást „olyan állapotban" biztosítjuk, és nem vállalunk garanciát arra, hogy
					az mindenkor hibamentesen, megszakítás nélkül vagy hibátlanul működik.
				</p>
				<p>
					A Togetherly nem vonható felelősségre semmilyen közvetett, véletlenszerű vagy különleges
					kárért, amely a Szolgáltatás használatából vagy használhatóságának hiányából ered,
					beleértve, de nem kizárólagosan az adatvesztést vagy üzleti kimaradást.
				</p>
			</section>

			<section>
				<h2>6. A szolgáltatás módosítása és megszüntetése</h2>
				<p>
					Fenntartjuk a jogot a Szolgáltatás bármilyen részének módosítására vagy
					megszüntetésére, előzetes értesítés nélkül. Nem vállalunk felelősséget a
					Szolgáltatás módosításából vagy megszüntetéséből eredő károkért.
				</p>
				<p>
					Ha a Feltételek bármelyike érvényét veszti, a többi rendelkezés továbbra is
					érvényben marad.
				</p>
			</section>

			<section>
				<h2>7. Alkalmazandó jog</h2>
				<p>
					Jelen Feltételekre a Magyarország törvényei az irányadók. A Feltételekből eredő
					vagy azokkal kapcsolatos vitás kérdéseket a magyar bíróságok elé terjeszthetik.
				</p>
			</section>

			<section>
				<h2>8. Kapcsolat</h2>
				<p>
					A Feltételekkel vagy a Szolgáltatással kapcsolatos kérdéseiddel fordulj hozzánk:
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
