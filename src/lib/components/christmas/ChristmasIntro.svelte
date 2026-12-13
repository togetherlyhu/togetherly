<script lang="ts">
	import { christmas } from '$lib/stores/christmas.svelte';

	let visible = $state(false);
	let mounted = $state(false);

	$effect(() => {
		if (christmas.active && !christmas.preferences.introSeen && !mounted) {
			mounted = true;
			visible = true;
		}
	});

	function close() {
		visible = false;
		christmas.set({ introSeen: true });
		void fetch('/api/christmas/preferences', {
			method: 'PUT',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ ...christmas.preferences, introSeen: true })
		}).catch(() => {});
	}
</script>

{#if visible}
	<div class="intro" role="dialog" aria-modal="true" aria-labelledby="christmas-welcome">
		<div class="winter">
			<div class="lights"></div>
			<div class="card">
				<p class="kicker">A ti közös téli mesétek</p>
				<h2 id="christmas-welcome">Kezdődjön a közös karácsonyi történetetek</h2>
				<p>Lépjetek be együtt a meghitt, aranyfényű ünnepi pillanatokba.</p>
				<button type="button" onclick={close}>Belépünk az ünnepbe</button>
				<button type="button" class="skip" onclick={close}>Kihagyjuk</button>
			</div>
		</div>
	</div>
{/if}

<style>
	.intro {
		position: fixed;
		inset: 0;
		z-index: 9999;
		display: grid;
		place-items: center;
		background: rgba(53, 37, 44, 0.72);
		padding: 1rem;
		backdrop-filter: blur(8px);
	}
	.winter {
		position: relative;
		width: min(520px, 100%);
		padding: 3.5rem 1.25rem 1.25rem;
		border-radius: 1.5rem;
		background:
			radial-gradient(circle at 50% 0, rgba(255, 216, 142, 0.32), transparent 13rem),
			linear-gradient(145deg, #fffaf7, #f8e7e9);
		box-shadow: 0 24px 70px rgba(45, 26, 34, 0.35);
		animation: reveal 700ms ease-out both;
	}
	.lights {
		position: absolute;
		top: 1.25rem;
		left: 12%;
		right: 12%;
		height: 12px;
		border-bottom: 2px dotted #d8ad64;
		filter: drop-shadow(0 0 5px #ffd978);
	}
	.card {
		text-align: center;
	}
	.kicker {
		color: #a83f54;
		font-size: 0.72rem;
		font-weight: 700;
		letter-spacing: 0.12em;
		text-transform: uppercase;
	}
	h2 {
		margin: 0.5rem 0;
		font-family: 'Lora', Georgia, serif;
		color: #6f3542;
	}
	.card p:not(.kicker) {
		color: #765c64;
	}
	button {
		border: 0;
		border-radius: 999px;
		background: linear-gradient(135deg, #b76e79, #e8749e);
		color: white;
		padding: 0.75rem 1.1rem;
		font-weight: 700;
		cursor: pointer;
	}
	.skip {
		display: block;
		margin: 0.65rem auto 0;
		background: transparent;
		color: #765c64;
		font-weight: 500;
		text-decoration: underline;
	}
	@keyframes reveal {
		from {
			opacity: 0;
			transform: translateY(18px) scale(0.96);
		}
		to {
			opacity: 1;
			transform: none;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.winter {
			animation: none;
		}
	}
</style>
