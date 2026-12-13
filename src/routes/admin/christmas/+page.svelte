<script lang="ts">
	import { enhance } from '$app/forms';
	import type { SubmitFunction } from '@sveltejs/kit';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import AnimatedButton from '$lib/components/ui/AnimatedButton.svelte';
	import PageHeader from '$lib/components/ui/PageHeader.svelte';
	import { toastStore } from '$lib/stores/toast.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const enhanceChallenge: SubmitFunction =
		() =>
		async ({ result, update }) => {
			if (result.type === 'failure') {
				toastStore.error(
					typeof result.data?.error === 'string'
						? result.data.error
						: 'Nem sikerült menteni a kihívást.'
				);
			} else if (result.type === 'success' || result.type === 'redirect') {
				toastStore.success('A kihívás mentése sikerült.');
			}
			await update({ reset: false });
		};
</script>

<svelte:head>
	<title>Karácsony tartalom — Admin — Togetherly</title>
</svelte:head>

<div class="space-y-6">
	<PageHeader
		title="Karácsony tartalom"
		subtitle="Magyar ünnepi üzenetek és szezonális tartalmak kezelése"
	/>

	<AnimatedCard>
		<h2>Napi párkihívások</h2>
		<p class="section-description">
			Aktív kihívásokból kapnak napi feladatot a párok. Új kihívás hozzáadása után az megjelenhet a
			következő napi választásokban.
		</p>
		<form
			method="POST"
			action="?/saveChallenge"
			use:enhance={enhanceChallenge}
			class="challenge-editor"
		>
			<label>
				<span>Kategória</span>
				<input name="category" class="input" maxlength="80" required />
			</label>
			<label>
				<span>Cím</span>
				<input name="title" class="input" maxlength="160" required />
			</label>
			<label>
				<span>Leírás</span>
				<textarea name="description" class="input" rows="3" maxlength="5000" required></textarea>
			</label>
			<input type="hidden" name="active" value="active" />
			<AnimatedButton type="submit" variant="primary">Kihívás hozzáadása</AnimatedButton>
		</form>
		<div class="content-list">
			{#each data.challenges as challenge (challenge.id)}
				<article>
					<form
						method="POST"
						action="?/saveChallenge"
						use:enhance={enhanceChallenge}
						class="challenge-editor"
					>
						<input type="hidden" name="id" value={challenge.id} />
						<label>
							<span>Kategória</span>
							<input
								name="category"
								class="input"
								maxlength="80"
								value={challenge.category}
								required
							/>
						</label>
						<label>
							<span>Cím</span>
							<input name="title" class="input" maxlength="160" value={challenge.title} required />
						</label>
						<label>
							<span>Leírás</span>
							<textarea name="description" class="input" rows="3" maxlength="5000" required
								>{challenge.description}</textarea
							>
						</label>
						<label>
							<span>Állapot</span>
							<select name="active" class="input">
								<option value="active" selected={challenge.active}>Aktív</option>
								<option value="inactive" selected={!challenge.active}>Inaktív</option>
							</select>
						</label>
						<AnimatedButton type="submit" variant="secondary">Mentés</AnimatedButton>
					</form>
				</article>
			{:else}
				<p>Még nincs kihívás a könyvtárban.</p>
			{/each}
		</div>
	</AnimatedCard>

	<AnimatedCard>
		<form method="POST" action="?/save" use:enhance class="grid gap-3">
			<label>
				<span>Típus</span>
				<select name="type" class="input">
					<option value="advent">Adventi üzenet</option>
					<option value="challenge">Párkihívás</option>
					<option value="surprise">Rejtett meglepetés</option>
					<option value="gift">Ajándéktartalom</option>
				</select>
			</label>
			<label>
				<span>Cím</span>
				<input name="title" class="input" maxlength="160" />
			</label>
			<label>
				<span>Tartalom</span>
				<textarea name="body" class="input" rows="5" maxlength="5000" required></textarea>
			</label>
			<label>
				<span>Állapot</span>
				<select name="status" class="input">
					<option value="draft">Piszkozat</option>
					<option value="published">Publikálva</option>
				</select>
			</label>
			<AnimatedButton type="submit" variant="primary">Mentés</AnimatedButton>
		</form>
	</AnimatedCard>

	<AnimatedCard>
		<h2>Meglévő tartalmak</h2>
		{#if data.content.length === 0}
			<p>Nincs karácsonyi tartalom.</p>
		{:else}
			<div class="content-list">
				{#each data.content as item (item.id)}
					<article>
						<strong>{item.title ?? item.type}</strong>
						<span>{item.status} · {item.locale}</span>
						<p>{item.body}</p>
					</article>
				{/each}
			</div>
		{/if}
	</AnimatedCard>
</div>

<style>
	.grid {
		display: grid;
		gap: 0.75rem;
	}
	.challenge-editor {
		display: grid;
		gap: 0.75rem;
		padding-block: 0.75rem;
	}
	.section-description {
		margin-block: 0.5rem 1rem;
		color: var(--text-secondary);
	}
	label {
		display: grid;
		gap: 0.35rem;
		color: var(--text-secondary);
		font-size: 0.85rem;
	}
	.input {
		width: 100%;
		padding: 0.65rem 0.75rem;
		border: 1px solid var(--border);
		border-radius: 0.55rem;
		background: var(--surface);
		color: var(--text-primary);
	}
	.content-list {
		display: grid;
		gap: 0.75rem;
	}
	article {
		border-top: 1px solid var(--border);
		padding-top: 0.75rem;
	}
	article span {
		float: right;
		color: var(--text-muted);
		font-size: 0.75rem;
	}
	article p {
		color: var(--text-secondary);
		white-space: pre-wrap;
	}
</style>
