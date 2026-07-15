<script lang="ts">
	import { goto } from '$app/navigation';
	import FloatingHeart from '$lib/components/animations/FloatingHeart.svelte';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import AnimatedButton from '$lib/components/ui/AnimatedButton.svelte';
	import { Shield, Heart } from 'lucide-svelte';
</script>

<svelte:head>
	<title>Hová tovább? — Togetherly</title>
</svelte:head>

<div class="page">
	<FloatingHeart />

	<div class="container">
		<header class="header">
			<h1 class="title">Szép, hogy itt vagy!</h1>
			<p class="subtitle">Mit szeretnél csinálni?</p>
		</header>

		<div class="choices">
			<AnimatedCard>
				<button class="choice" onclick={() => goto('/create')}>
					<div class="choice-icon">
						<Heart class="h-8 w-8" />
					</div>
					<h2 class="choice-title">Közös tér létrehozása</h2>
					<p class="choice-desc">
						Hívd meg a partnered, és hozzátok létre a közös tereteket a randik tervezéséhez.
					</p>
				</button>
			</AnimatedCard>

			<AnimatedCard>
				<button class="choice" onclick={() => goto('/admin')}>
					<div class="choice-icon choice-icon-admin">
						<Shield class="h-8 w-8" />
					</div>
					<h2 class="choice-title">Admin panel</h2>
					<p class="choice-desc">
						Kezeld a felhasználókat, párokat és beállításokat.
					</p>
				</button>
			</AnimatedCard>
		</div>
	</div>
</div>

<style>
	.page {
		min-height: 100vh;
		background: linear-gradient(135deg, #fff 0%, #fff5f7 50%, #fce4ec 100%);
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 2rem 1rem;
	}

	.container {
		width: 100%;
		max-width: 520px;
	}

	.header {
		text-align: center;
		margin-bottom: 2.5rem;
	}

	.title {
		font-family: 'Playfair Display', Georgia, serif;
		font-size: 2rem;
		font-weight: 700;
		color: #333;
		margin: 0 0 0.5rem;
	}

	.subtitle {
		font-size: 1rem;
		color: #666;
		margin: 0;
	}

	.choices {
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	.choice {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		width: 100%;
		padding: 1.5rem;
		background: none;
		border: none;
		cursor: pointer;
		text-align: left;
		gap: 0.75rem;
		border-radius: 16px;
		transition: background 0.2s;
	}

	.choice:hover {
		background: rgba(232, 135, 158, 0.06);
	}

	.choice-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 3rem;
		height: 3rem;
		border-radius: 12px;
		background: linear-gradient(135deg, #e8879e, #c98b8e);
		color: white;
	}

	.choice-icon-admin {
		background: linear-gradient(135deg, #9b8ec4, #7b6fa8);
	}

	.choice-title {
		font-family: 'Playfair Display', Georgia, serif;
		font-size: 1.25rem;
		color: #333;
		margin: 0;
	}

	.choice-desc {
		font-size: 0.9rem;
		color: #666;
		margin: 0;
		line-height: 1.5;
	}
</style>
