<script lang="ts">
	import { ArrowLeft } from 'lucide-svelte';
	import Footer from '$lib/components/layout/Footer.svelte';
</script>

<svelte:head>
	<title>Felhasználási feltételek — Togetherly</title>
	<meta name="description" content="A Togetherly felhasználási feltételei." />
</svelte:head>

<div class="legal-page">
	<div class="legal-container">
		<a href="/" class="back-link">
			<ArrowLeft class="h-4 w-4" />
			<span>Vissza a főoldalra</span>
		</a>

		<header class="legal-header">
			<h1 class="legal-title">Felhasználási feltételek</h1>
			<p class="legal-meta">Utolsó frissítés: 2026. július 13.</p>
		</header>

		<article class="legal-card">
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
					A Szolgáltatás jelenleg ingyenes, és nem minősül kereskedelmi szolgáltatásnak. Fenntartjuk
					a jogot a Szolgáltatás módosítására, bővítésére vagy megszüntetésére értesítés nélkül.
				</p>
			</section>

			<section>
				<h2>3. Felhasználói kötelezettségek</h2>
				<p>A Szolgáltatás használatával vállalod, hogy:</p>
				<ul>
					<li>Csak valós és naprakész adatokat adsz meg (név, email cím)</li>
					<li>Nem használod a Szolgáltatást jogellenes vagy káros tevékenységre</li>
					<li>Nem próbálod meg jogosulatlanul hozzáférni más felhasználók adataihoz</li>
					<li>Nem terjesztesz rosszindulatú szoftvert vagy spamet a Szolgáltatáson keresztül</li>
					<li>Felelősséggel tartozol a fiókod biztonságáért és az email címed védelméért</li>
				</ul>
			</section>

			<section>
				<h2>4. Szellemi tulajdon</h2>
				<p>
					A Szolgáltatás designja, logója, szöveges tartalmai és technikai megoldásai a Togetherly
					szellemi tulajdonát képezik. Ezek bármilyen formában történő másolása, terjesztése vagy
					felhasználása előzetes írásos engedélyünk nélkül tilos.
				</p>
				<p>
					A felhasználók által feltöltött tartalmak (szöveges jegyzetek, emlékek) a felhasználók
					saját tulajdonát képezik. A Szolgáltatás kizárólag ezen tartalmak kezelésére használja fel
					őket.
				</p>
			</section>

			<section>
				<h2>5. Felelősség korlátozása</h2>
				<p>
					A Szolgáltatást „olyan állapotban" biztosítjuk, és nem vállalunk garanciát arra, hogy az
					mindenkor hibamentesen, megszakítás nélkül vagy hibátlanul működik.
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
					Fenntartjuk a jogot a Szolgáltatás bármilyen részének módosítására vagy megszüntetésére,
					előzetes értesítés nélkül. Nem vállalunk felelősséget a Szolgáltatás módosításából vagy
					megszüntetéséből eredő károkért.
				</p>
				<p>
					Ha a Feltételek bármelyike érvényét veszti, a többi rendelkezés továbbra is érvényben
					marad.
				</p>
			</section>

			<section>
				<h2>7. Alkalmazandó jog</h2>
				<p>
					Jelen Feltételekre a Magyarország törvényei az irányadók. A Feltételekből eredő vagy
					azokkal kapcsolatos vitás kérdéseket a magyar bíróságok elé terjeszthetik.
				</p>
			</section>

			<section>
				<h2>8. Kapcsolat</h2>
				<p>A Feltételekkel vagy a Szolgáltatással kapcsolatos kérdéseiddel fordulj hozzánk:</p>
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
