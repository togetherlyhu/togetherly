<script lang="ts">
	import { enhance } from '$app/forms';
	import { goto } from '$app/navigation';
	import { page } from '$app/stores';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import Dialog from '$lib/components/ui/Dialog.svelte';
	import SearchInput from '$lib/components/ui/SearchInput.svelte';
	import { getRoleLabel, isStaffRole } from '$lib/shared/roles';
	import { toastStore } from '$lib/stores/toast.svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import type { PageData } from './$types';

	let { data, form }: { data: PageData; form: import('./$types').ActionData } = $props();

	// svelte-ignore state_referenced_locally
	let searchValue = $state(data.filters.search ?? '');
	let selected = new SvelteSet<string>();
	let confirmOpen = $state(false);
	let lastFormResult: typeof form | undefined;

	$effect(() => {
		if (!form || form === lastFormResult) return;
		lastFormResult = form;
		if (form?.error) {
			toastStore.error(form.error);
			return;
		}
		if (!form?.success) return;
		selected.clear();
		confirmOpen = false;
		toastStore.success(
			typeof form.deleted === 'number'
				? `${form.deleted} felhasználó törölve.`
				: 'A felhasználók törölve.'
		);
	});

	const allSelected = $derived(
		data.participants.length > 0 && selected.size === data.participants.length
	);

	function toggle(id: string) {
		if (selected.has(id)) selected.delete(id);
		else selected.add(id);
	}

	function toggleAll() {
		if (allSelected) {
			selected.clear();
		} else {
			selected.clear();
			for (const p of data.participants) selected.add(p.id);
		}
	}

	function updateFilter(key: string, value: string) {
		const url = new URL($page.url);
		if (value) url.searchParams.set(key, value);
		else url.searchParams.delete(key);
		url.searchParams.delete('page');
		goto(url.toString());
	}

	function handleSearch() {
		updateFilter('search', searchValue);
	}

	function goPage(p: number) {
		const url = new URL($page.url);
		url.searchParams.set('page', String(p));
		goto(url.toString());
	}
</script>

<svelte:head>
	<title>Felhasználók — Admin — Togetherly</title>
</svelte:head>

<div class="space-y-6">
	<h1 class="font-serif text-3xl text-text-primary">Felhasználók</h1>

	<AnimatedCard>
		<div class="flex flex-wrap items-center gap-3">
			<div class="min-w-50 flex-1">
				<SearchInput
					bind:value={searchValue}
					onsearch={handleSearch}
					placeholder="Név vagy email keresése..."
				/>
			</div>
			<select
				class="filter-select"
				value={data.filters.role}
				onchange={(e) => updateFilter('role', (e.target as HTMLSelectElement).value)}
			>
				<option value="">Összes szerep</option>
				<option value="admin">Admin</option>
				<option value="owner">Tag</option>
				<option value="partner">Partner</option>
			</select>
			<select
				class="filter-select"
				value={data.filters.verified}
				onchange={(e) => updateFilter('verified', (e.target as HTMLSelectElement).value)}
			>
				<option value="">Összes státusz</option>
				<option value="true">Igazolt</option>
				<option value="false">Nem igazolt</option>
			</select>
		</div>
	</AnimatedCard>

	{#if data.participants.length === 0}
		<AnimatedCard>
			<p class="text-center text-text-muted">Még nincsenek regisztrált felhasználók.</p>
		</AnimatedCard>
	{:else}
		{#if selected.size > 0}
			<AnimatedCard>
				<div class="flex items-center justify-between gap-4">
					<span class="text-sm text-text-secondary">{selected.size} kiválasztva</span>
					<button
						type="button"
						class="rounded-lg bg-status-cancelled px-3 py-1.5 text-sm font-medium text-white"
						onclick={() => (confirmOpen = true)}
					>
						Kiválasztottak törlése
					</button>
				</div>
			</AnimatedCard>
		{/if}

		<div class="hidden overflow-x-auto md:block">
			<table class="admin-table">
				<thead>
					<tr>
						<th>
							<input
								type="checkbox"
								checked={allSelected}
								onchange={toggleAll}
								aria-label="Összes kiválasztása"
							/>
						</th>
						<th>Név</th>
						<th>Email</th>
						<th>Szerep</th>
						<th>Pár</th>
						<th>Létrehozva</th>
						<th></th>
					</tr>
				</thead>
				<tbody>
					{#each data.participants as p (p.id)}
						<tr>
							<td>
								<input
									type="checkbox"
									checked={selected.has(p.id)}
									onchange={() => toggle(p.id)}
									aria-label="{p.name} kiválasztása"
								/>
							</td>
							<td class="font-medium text-text-primary">{p.name}</td>
							<td>{p.email}</td>
							<td>
								<span class="role-badge" class:staff={isStaffRole(p.role)}>
									{getRoleLabel(p.role)}
								</span>
							</td>
							<td class="text-text-muted">{p.coupleName ?? '—'}</td>
							<td class="text-text-muted">
								{p.createdAt ? new Date(p.createdAt).toLocaleDateString('hu-HU') : '—'}
							</td>
							<td>
								<a href="/admin/participants/{p.id}" class="text-status-planned hover:underline"
									>Részletek</a
								>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>

		<div class="space-y-3 md:hidden">
			{#each data.participants as p (p.id)}
				<AnimatedCard>
					<div class="flex items-start justify-between gap-3">
						<div class="min-w-0">
							<p class="font-medium text-text-primary">{p.name}</p>
							<p class="text-xs text-text-muted">{p.email}</p>
							<p class="mt-1 text-xs text-text-muted">
								{p.coupleName ?? '—'} · {p.createdAt
									? new Date(p.createdAt).toLocaleDateString('hu-HU')
									: '—'}
							</p>
						</div>
						<a href="/admin/participants/{p.id}" class="text-sm text-status-planned">Részletek</a>
					</div>
				</AnimatedCard>
			{/each}
		</div>

		{#if data.pagination.totalPages > 1}
			<div class="flex items-center justify-between text-sm text-text-muted">
				<span
					>{data.pagination.total} felhasználó · {data.pagination.page}. oldal / {data.pagination
						.totalPages}</span
				>
				<div class="flex gap-2">
					<button
						class="rounded-lg border border-border-subtle px-3 py-1.5 disabled:opacity-50"
						disabled={data.pagination.page <= 1}
						onclick={() => goPage(data.pagination.page - 1)}
					>
						Előző
					</button>
					<button
						class="rounded-lg border border-border-subtle px-3 py-1.5 disabled:opacity-50"
						disabled={data.pagination.page >= data.pagination.totalPages}
						onclick={() => goPage(data.pagination.page + 1)}
					>
						Következő
					</button>
				</div>
			</div>
		{/if}
	{/if}

	<Dialog open={confirmOpen} title="Törlés megerősítése" onClose={() => (confirmOpen = false)}>
		<p class="text-sm text-text-secondary">
			Biztosan törlöd a kiválasztott {selected.size} felhasználót? Ez a művelet nem vonható vissza.
		</p>
		<form method="POST" action="?/bulkDelete" use:enhance class="mt-4">
			<input type="hidden" name="ids" value={[...selected].join(',')} />
			<div class="flex justify-end gap-2">
				<button
					type="button"
					class="rounded-lg px-3 py-1.5 text-sm"
					onclick={() => (confirmOpen = false)}
				>
					Mégse
				</button>
				<button
					type="submit"
					class="rounded-lg bg-status-cancelled px-3 py-1.5 text-sm font-medium text-white"
				>
					Törlés
				</button>
			</div>
		</form>
	</Dialog>
</div>

<style>
	.filter-select {
		padding: 0.5rem 0.75rem;
		border-radius: 10px;
		border: 1px solid var(--border-subtle);
		background: var(--surface-1);
		font-size: 0.8rem;
		color: var(--text-primary);
		cursor: pointer;
	}
	.filter-select:focus {
		border-color: var(--accent);
		outline: none;
	}

	.admin-table {
		width: 100%;
		border-collapse: separate;
		border-spacing: 0;
		background: var(--surface);
		backdrop-filter: blur(12px);
		border-radius: 16px;
		border: 1px solid var(--border);
		overflow: hidden;
		font-size: 0.9rem;
	}
	.admin-table th {
		padding: 0.75rem 1rem;
		text-align: left;
		font-size: 0.75rem;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: var(--accent);
		background: var(--bg-secondary);
		border-bottom: 1px solid var(--border);
	}
	.admin-table td {
		padding: 0.75rem 1rem;
		border-bottom: 1px solid var(--border);
		color: var(--text-secondary);
	}
	.admin-table tr:last-child td {
		border-bottom: none;
	}
	.admin-table tr:hover td {
		background: var(--border-muted);
	}
	.role-badge {
		display: inline-block;
		padding: 0.15rem 0.5rem;
		border-radius: 6px;
		font-size: 0.75rem;
		font-weight: 500;
		background: var(--border-muted);
		color: var(--text-secondary);
	}
	.role-badge.staff {
		background: linear-gradient(135deg, var(--color-blush-500), var(--color-rosegold-500));
		color: white;
	}
</style>
