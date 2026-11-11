<script lang="ts">
	import { onMount } from 'svelte';
	import { invalidateAll } from '$app/navigation';
	import { page } from '$app/stores';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import AnimatedButton from '$lib/components/ui/AnimatedButton.svelte';
	import PageHeader from '$lib/components/ui/PageHeader.svelte';
	import Breadcrumb from '$lib/components/ui/Breadcrumb.svelte';
	import SegmentedToggle from '$lib/components/ui/SegmentedToggle.svelte';
	import { PLUS_PRICING, formatHuf, SAVINGS_PERCENT } from '$lib/config/pricing';
	import type { BillingInterval } from '$lib/config/pricing';
	import { Sparkles, CreditCard, Calendar, User, ExternalLink, Loader2, CheckCircle2, XCircle } from 'lucide-svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let billing = $state<BillingInterval>('monthly');
	let loadingCheckout = $state(false);
	let loadingPortal = $state(false);

	let message = $state<string | null>(null);
	let messageType = $state<'success' | 'error' | null>(null);

	const plusPrice = $derived(billing === 'monthly' ? PLUS_PRICING.monthly : PLUS_PRICING.yearly);

	onMount(() => {
		const params = new URLSearchParams(window.location.search);
		if (params.get('checkout') === 'success') {
			message = 'Köszönjük! Az előfizetés aktiválása folyamatban van. Néhány másodperc múlva frissül az állapot.';
			messageType = 'success';
			// refresh after delay to allow webhook
			setTimeout(() => invalidateAll(), 3000);
		} else if (params.get('checkout') === 'canceled') {
			message = 'A fizetés megszakítva.';
			messageType = 'error';
		}
	});

	async function startCheckout() {
		loadingCheckout = true;
		message = null;
		try {
			const res = await fetch('/api/billing/checkout', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ plan: billing })
			});
			const json = await res.json();
			if (!res.ok) throw new Error(json.error || 'Hiba történt');
			window.location.href = json.url;
		} catch (e) {
			message = e instanceof Error ? e.message : 'Hiba történt';
			messageType = 'error';
		} finally {
			loadingCheckout = false;
		}
	}

	async function openPortal() {
		loadingPortal = true;
		message = null;
		try {
			const res = await fetch('/api/billing/portal', { method: 'POST' });
			const json = await res.json();
			if (!res.ok) throw new Error(json.error || 'Hiba történt');
			window.location.href = json.url;
		} catch (e) {
			message = e instanceof Error ? e.message : 'Hiba történt';
			messageType = 'error';
		} finally {
			loadingPortal = false;
		}
	}

	const statusLabel: Record<string, string> = {
		active: 'Aktív',
		trialing: 'Próbaidőszak',
		past_due: 'Fizetés késésben',
		canceled: 'Lemondva',
		unpaid: 'Kiegyenlítetlen',
		incomplete: 'Befejezetlen',
		'incomplete_expired': 'Lejárt',
		paused: 'Szüneteltetve'
	};
</script>

<svelte:head>
	<title>Togetherly Plus — Előfizetés</title>
</svelte:head>

<div class="page">
	<div class="container">
		<Breadcrumb items={[{ label: 'Kezelőpult', href: '/dashboard' }, { label: 'Togetherly Plus' }]} />
		<PageHeader title="Togetherly Plus" subtitle="Előfizetés és számlázás" />

		{#if !data.plusEnabled}
			<div class="message error">
				<XCircle class="h-5 w-5" />
				<span>A Togetherly Plus jelenleg nem elérhető.</span>
			</div>
		{/if}

		{#if message}
			<div class="message {messageType}">
				{#if messageType === 'success'}<CheckCircle2 class="h-5 w-5" />{:else}<XCircle class="h-5 w-5" />{/if}
				<span>{message}</span>
			</div>
		{/if}

		<div class="card-stack">
		<!-- Status card -->
		<AnimatedCard>
			<div class="section-header">
				<Sparkles class="h-5 w-5 text-blush-500" />
				<h2 class="section-title">Jelenlegi állapot</h2>
			</div>

			{#if data.hasPlus}
				<div class="status-grid">
					<div class="status-item">
						<span class="label">Csomag</span>
						<span class="value">{data.subscription?.plan === 'yearly' ? 'Éves' : 'Havi'}</span>
					</div>
					<div class="status-item">
						<span class="label">Állapot</span>
						<span class="value">{statusLabel[data.subscription?.status ?? ''] ?? data.subscription?.status}</span>
					</div>
					{#if data.subscription?.createdAt}
						<div class="status-item">
							<span class="label">Előfizetés kezdete</span>
							<span class="value">{new Date(data.subscription.createdAt).toLocaleDateString('hu-HU')}</span>
						</div>
					{/if}
					<div class="status-item">
						<span class="label">Számlázási tulajdonos</span>
						<span class="value">{data.billingOwnerName ?? '—'}</span>
					</div>
					{#if data.subscription?.currentPeriodEnd}
						<div class="status-item">
							<span class="label">Következő számlázás / lejárat</span>
							<span class="value">{new Date(data.subscription.currentPeriodEnd).toLocaleDateString('hu-HU')}</span>
						</div>
					{/if}
					{#if data.subscription?.cancelAtPeriodEnd}
						<div class="status-item">
							<span class="label">Lemondás</span>
							<span class="value">A időszak végén lemondva</span>
						</div>
					{/if}
				</div>

				{#if data.isBillingOwner}
					<div class="actions">
						<AnimatedButton onclick={openPortal} disabled={!data.plusEnabled || loadingPortal} variant="primary">
							{#if loadingPortal}<Loader2 class="h-4 w-4 animate-spin" />{:else}<CreditCard class="h-4 w-4" />{/if}
							<span>Számlázás kezelése (Stripe)</span>
						</AnimatedButton>
					</div>
				{:else}
					<p class="hint">
						A párotok Plus előfizetését {data.billingOwnerName ?? 'a másik résztvevő'} kezeli. Te élvezheted az előnyöket, de a fizetési adatokat nem módosíthatod.
					</p>
				{/if}
			{:else if data.subscription}
				<p class="hint">
					Az előfizetésed jelenleg nem aktív (állapot: {statusLabel[data.subscription?.status ?? ''] ?? data.subscription?.status}).
					{#if data.subscription?.currentPeriodEnd}
						Lejárat: {new Date(data.subscription.currentPeriodEnd).toLocaleDateString('hu-HU')}.
					{/if}
				</p>
			{:else}
				<p class="hint">Jelenleg nincs aktív Togetherly Plus előfizetésetek. Válassz csomagot és támogasd a Togetherly fejlesztését.</p>
			{/if}
		</AnimatedCard>

		<!-- Pricing / checkout -->
		{#if !data.hasPlus}
			<AnimatedCard>
				<div class="section-header">
					<Sparkles class="h-5 w-5 text-blush-500" />
					<h2 class="section-title">Csomag választása</h2>
				</div>

				<div class="toggle-wrap">
					<SegmentedToggle
						options={[
							{ value: 'monthly', label: 'Havi' },
							{ value: 'yearly', label: 'Éves (ajánlott)' }
						]}
						value={billing}
						onselect={(v) => (billing = v as BillingInterval)}
					/>
				</div>

				<div class="price-block">
					<p class="price">{formatHuf(plusPrice)}</p>
					<p class="interval">{billing === 'monthly' ? '/ hó · Havi számlázás' : '/ év · Évente kerül felszámításra'}</p>
					{#if billing === 'yearly'}
						<p class="savings">{SAVINGS_PERCENT}%-kal olcsóbb, mint a havi fizetés</p>
					{/if}
				</div>

				<ul class="benefits">
					<li>5 GB tárhely</li>
					<li>Elsőbbségi támogatás</li>
					<li>Plus jelvény</li>
					<li>Fejlesztés támogatása</li>
					<li>Korai hozzáférés</li>
					<li>Profil és szezonális díszítések</li>
					<li>Évfordulós exportok</li>
					<li>AI randi generálás</li>
				</ul>

				<div class="actions">
					<AnimatedButton onclick={startCheckout} disabled={!data.plusEnabled || loadingCheckout} variant="primary">
						{#if loadingCheckout}<Loader2 class="h-4 w-4 animate-spin" />{:else}<Sparkles class="h-4 w-4" />{/if}
						<span>{data.subscription ? 'Újraaktiválás' : 'Togetherly Plus előfizetése'}</span>
					</AnimatedButton>
				</div>
				<p class="fineprint">Az előfizetés automatikusan megújul, bármikor lemondható. A fizetést a Stripe biztonságosan kezeli.</p>
				<p class="fineprint">Az AI randi generálás a Google Gemini Flash API-t használja; a Google a beküldött adatokat a modelljei tanítására felhasználhatja.</p>
			</AnimatedCard>
		{/if}

		<!-- Upgrade another couple? no -->
		</div>
	</div>
</div>

<style>
	.card-stack { display: flex; flex-direction: column; gap: 1rem; }
	.page { position: relative; min-height: 100vh; background: var(--page-gradient); padding: 4rem 1rem 6rem; }
	.container { position: relative; z-index: 10; max-width: 640px; margin: 0 auto; }
	.section-header { display: flex; align-items: center; gap: 0.5rem; margin-bottom: 1rem; }
	.section-title { font-size: 1rem; font-weight: 600; color: var(--text-primary); margin: 0; }
	.status-grid { display: grid; gap: 0.75rem; margin-bottom: 1rem; }
	.status-item { display: flex; justify-content: space-between; gap: 1rem; padding: 0.5rem 0; border-bottom: 1px solid var(--border-subtle, rgba(0,0,0,0.06)); }
	.status-item .label { color: var(--text-muted); font-size: 0.85rem; }
	.status-item .value { color: var(--text-primary); font-weight: 600; font-size: 0.9rem; }
	.hint { color: var(--text-muted); font-size: 0.9rem; margin: 0.5rem 0 0; }
	.toggle-wrap { display: flex; justify-content: center; margin-bottom: 1.5rem; }
	.price-block { text-align: center; margin-bottom: 1.5rem; }
	.price { font-family: var(--font-serif); font-size: 2.5rem; color: var(--text-primary); margin: 0; }
	.interval { color: var(--text-muted); font-size: 0.9rem; margin: 0.25rem 0 0; }
	.savings { color: var(--accent); font-weight: 600; font-size: 0.9rem; margin: 0.5rem 0 0; }
	.benefits { list-style: none; padding: 0; margin: 0 0 1.5rem; display: grid; gap: 0.4rem; }
	.benefits li { color: var(--text-secondary); font-size: 0.9rem; padding-left: 1.25rem; position: relative; }
	.benefits li::before { content: '♥'; position: absolute; left: 0; color: var(--accent); }
	.actions { display: flex; gap: 0.75rem; justify-content: center; }
	.plan-change { display: flex; flex-direction: column; gap: 0.75rem; align-items: center; margin-bottom: 1rem; }
	.fineprint { color: var(--text-muted); font-size: 0.75rem; text-align: center; margin-top: 1rem; }
	.message { display: flex; align-items: center; gap: 0.5rem; padding: 0.75rem 1rem; border-radius: 0.75rem; margin-bottom: 1rem; font-size: 0.9rem; }
	.message.success { background: rgba(34,197,94,0.1); color: #166534; }
	.message.error { background: rgba(239,68,68,0.1); color: #991b1b; }
</style>