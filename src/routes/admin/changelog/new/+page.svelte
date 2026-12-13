<script lang="ts">
	import { enhance } from '$app/forms';
	import { marked } from 'marked';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import AnimatedButton from '$lib/components/ui/AnimatedButton.svelte';
	import MarkdownRenderer from '$lib/components/changelog/MarkdownRenderer.svelte';
	import { toastStore } from '$lib/stores/toast.svelte';
	import { Eye, Edit3 } from 'lucide-svelte';

	let loading = $state(false);
	let version = $state('');
	let title = $state('');
	let shortDescription = $state('');
	let content = $state('');
	let category = $state('feature');
	let icon = $state('');
	let status = $state('draft');
	let featured = $state(false);
	let notifyUsers = $state(false);
	let showPopup = $state(false);
	let previewMode = $state<'edit' | 'preview'>('edit');

	let renderedContent = $derived(
		content
			? (marked.parse(content) as string)
			: '<p class="text-text-muted">Még nincs tartalom...</p>'
	);

	const CATEGORIES = [
		{ value: 'feature', label: 'Jellemző' },
		{ value: 'improvement', label: 'Fejlesztés' },
		{ value: 'fix', label: 'Javítás' },
		{ value: 'security', label: 'Biztonság' },
		{ value: 'performance', label: 'Teljesítmény' },
		{ value: 'ui', label: 'Felület' },
		{ value: 'mobile', label: 'Mobil' },
		{ value: 'infrastructure', label: 'Infrastruktúra' }
	];

	const ICONS = ['✨', '🚀', '🐛', '🔒', '⚡', '🎨', '📱', '🏗️', '🎉', '🔧', '📝', '♻️'];
</script>

<svelte:head>
	<title>Új naplóbejegyzés — Admin — Togetherly</title>
</svelte:head>

<div class="space-y-6">
	<a href="/admin/changelog" class="text-sm text-text-muted hover:text-text-secondary"
		>← Vissza a listához</a
	>

	<h1 class="font-serif text-3xl text-text-primary">Új naplóbejegyzés</h1>

	<AnimatedCard padding="lg">
		<form
			method="POST"
			action="?/create"
			use:enhance={() => {
				loading = true;
				return async ({ result, update }) => {
					loading = false;
					if (result.type === 'failure') {
						toastStore.error(
							typeof result.data?.error === 'string'
								? result.data.error
								: 'Nem sikerült létrehozni a bejegyzést.'
						);
					} else if (result.type === 'success' || result.type === 'redirect') {
						toastStore.success('A naplóbejegyzés létrejött.');
					}
					await update();
				};
			}}
			class="space-y-5"
		>
			<div class="grid grid-cols-2 gap-4">
				<div class="field">
					<label for="version" class="label">Verzió *</label>
					<input
						type="text"
						id="version"
						name="version"
						bind:value={version}
						placeholder="1.0.0"
						required
						class="input"
					/>
				</div>
				<div class="field">
					<label for="category" class="label">Kategória</label>
					<select id="category" name="category" bind:value={category} class="input">
						{#each CATEGORIES as cat (cat.value)}
							<option value={cat.value}>{cat.label}</option>
						{/each}
					</select>
				</div>
			</div>

			<div class="field">
				<label for="title" class="label">Cím *</label>
				<input
					type="text"
					id="title"
					name="title"
					bind:value={title}
					placeholder="Mi a legfontosabb változás?"
					required
					maxlength={200}
					class="input"
				/>
			</div>

			<div class="field">
				<label for="shortDescription" class="label">Rövid leírás</label>
				<input
					type="text"
					id="shortDescription"
					name="shortDescription"
					bind:value={shortDescription}
					placeholder="Egy mondatban összefoglalva..."
					maxlength={300}
					class="input"
				/>
			</div>

			<div class="field">
				<label for="icon" class="label">Ikon</label>
				<div class="flex flex-wrap gap-2">
					<button
						type="button"
						class="icon-option"
						class:selected={icon === ''}
						onclick={() => (icon = '')}
					>
						Nincs
					</button>
					{#each ICONS as emoji (emoji)}
						<button
							type="button"
							class="icon-option"
							class:selected={icon === emoji}
							onclick={() => (icon = emoji)}
						>
							{emoji}
						</button>
					{/each}
				</div>
				<input type="hidden" name="icon" value={icon} />
			</div>

			<div class="field">
				<div class="flex items-center justify-between">
					<label for="content" class="label">Tartalom (Markdown)</label>
					<div class="flex gap-1">
						<button
							type="button"
							class="tab-btn"
							class:active={previewMode === 'edit'}
							onclick={() => (previewMode = 'edit')}
						>
							<Edit3 class="h-3.5 w-3.5" />
							Szerkesztés
						</button>
						<button
							type="button"
							class="tab-btn"
							class:active={previewMode === 'preview'}
							onclick={() => (previewMode = 'preview')}
						>
							<Eye class="h-3.5 w-3.5" />
							Előnézet
						</button>
					</div>
				</div>
				<textarea
					id="content"
					name="content"
					bind:value={content}
					rows="15"
					placeholder="## Mi változott&#10;&#10;- Első pont&#10;- Második pont&#10;&#10;**Fontos megjegyzés:** ..."
					class="input textarea-mono"
					class:hidden={previewMode === 'preview'}></textarea>
				<div class="preview-pane" class:hidden={previewMode === 'edit'}>
					<MarkdownRenderer content={renderedContent} />
				</div>
			</div>

			<div class="field">
				<label for="status" class="label">Státusz</label>
				<select id="status" name="status" bind:value={status} class="input">
					<option value="draft">Piszkozat</option>
					<option value="published">Publikus</option>
				</select>
			</div>

			<div class="toggle-group">
				<label class="toggle-label">
					<input
						type="checkbox"
						name="featured"
						bind:checked={featured}
						class="accent-status-planned"
					/>
					<span>Kiemelt bejegyzés</span>
				</label>
				<label class="toggle-label">
					<input
						type="checkbox"
						name="notifyUsers"
						bind:checked={notifyUsers}
						class="accent-status-planned"
					/>
					<span>Értesítés a felhasználóknak</span>
				</label>
				<label class="toggle-label">
					<input
						type="checkbox"
						name="showPopup"
						bind:checked={showPopup}
						class="accent-status-planned"
					/>
					<span>Megjelenítés popupként</span>
				</label>
			</div>

			<div class="flex gap-3">
				<AnimatedButton href="/admin/changelog" variant="secondary" fullWidth>
					Mégsem
				</AnimatedButton>
				<AnimatedButton type="submit" variant="primary" fullWidth {loading}>
					{status === 'published' ? 'Publikálás' : 'Mentés piszkozatként'}
				</AnimatedButton>
			</div>
		</form>
	</AnimatedCard>
</div>

<style>
	.field {
		display: flex;
		flex-direction: column;
		gap: 0.375rem;
	}

	.label {
		font-size: 0.85rem;
		font-weight: 500;
		color: var(--text-secondary);
	}

	.input {
		width: 100%;
		padding: 0.625rem 0.875rem;
		border: 1.5px solid var(--border);
		border-radius: 0.75rem;
		font-size: 0.95rem;
		background: var(--surface);
		color: var(--text-primary);
		outline: none;
		transition:
			border-color 0.2s,
			box-shadow 0.2s;
		box-sizing: border-box;
	}

	.input:focus {
		border-color: var(--accent);
		box-shadow: 0 0 0 3px rgba(var(--accent), 0.15);
	}

	.textarea-mono {
		font-family: 'Geist Mono', monospace;
		font-size: 0.85rem;
		line-height: 1.6;
		resize: vertical;
		min-height: 300px;
	}

	.preview-pane {
		min-height: 300px;
		padding: 1rem;
		border: 1.5px solid var(--border);
		border-radius: 0.75rem;
		background: var(--surface);
		overflow-y: auto;
	}

	.icon-option {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 2.25rem;
		height: 2.25rem;
		border: 1.5px solid var(--border);
		border-radius: 0.5rem;
		background: var(--surface);
		cursor: pointer;
		transition: all 0.15s;
		font-size: 1rem;
	}

	.icon-option:hover {
		border-color: var(--color-blush-300);
		background: var(--color-blush-50);
	}

	.icon-option.selected {
		border-color: var(--color-blush-500);
		background: var(--color-blush-100);
		box-shadow: 0 0 0 2px rgba(232, 116, 158, 0.2);
	}

	.tab-btn {
		display: inline-flex;
		align-items: center;
		gap: 0.25rem;
		padding: 0.375rem 0.75rem;
		border: 1px solid var(--border);
		border-radius: 0.5rem;
		background: var(--surface);
		color: var(--text-secondary);
		font-size: 0.8rem;
		font-weight: 500;
		cursor: pointer;
		transition: all 0.15s;
	}

	.tab-btn:hover {
		background: var(--border-muted);
	}

	.tab-btn.active {
		background: var(--color-blush-50);
		border-color: var(--color-blush-300);
		color: var(--color-blush-700);
	}

	.toggle-group {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.toggle-label {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-size: 0.9rem;
		color: var(--text-secondary);
		cursor: pointer;
	}
</style>
