<script lang="ts">
	import { onMount } from 'svelte';
	import {
		Candy,
		CalendarDays,
		Check,
		Clock3,
		Flower2,
		Gift,
		Heart,
		Image,
		Mail,
		PawPrint,
		Sparkles,
		TicketCheck,
		TreePine
	} from 'lucide-svelte';
	import ChristmasCountdown from './ChristmasCountdown.svelte';
	import SnowGlobe from './SnowGlobe.svelte';
	import Dialog from '$lib/components/ui/Dialog.svelte';
	import { toastStore } from '$lib/stores/toast.svelte';

	interface Participant {
		id: string;
		name: string | null;
	}

	interface AdventDay {
		dayNumber: number;
		title: string | null;
		body: string;
		unlocked: boolean;
		opened: boolean;
	}

	interface CoupleChallenge {
		id: string;
		title: string;
		description: string;
		category: string;
		dateKey: string;
		completedByA: boolean;
		completedByB: boolean;
		completedAt: string | null;
	}

	type Activity =
		'overview' | 'advent' | 'gifts' | 'challenges' | 'wishlist' | 'letters' | 'memories';

	let {
		participants,
		participantId,
		seasonal = true,
		seasonalAvailable = true
	}: {
		participants: Participant[];
		participantId: string;
		seasonal?: boolean;
		seasonalAvailable?: boolean;
	} = $props();
	const giftTypes: Array<{
		value: string;
		label: string;
		description: string;
		icon: typeof Gift;
	}> = [
		{
			value: 'love-note',
			label: 'Szerelmes üzenet',
			description: 'Néhány kedves sor',
			icon: Mail
		},
		{
			value: 'flowers',
			label: 'Virágcsokor',
			description: 'Egy csokor figyelmesség',
			icon: Flower2
		},
		{
			value: 'chocolate',
			label: 'Csokoládé',
			description: 'Egy édes meglepetés',
			icon: Candy
		},
		{
			value: 'teddy',
			label: 'Plüssmackó',
			description: 'Egy ölelés távolról',
			icon: PawPrint
		},
		{
			value: 'voucher',
			label: 'Ölelés-utalvány',
			description: 'Egy ölelés, amit beválthatsz',
			icon: TicketCheck
		},
		{
			value: 'custom',
			label: 'Saját meglepetés',
			description: 'Valami csak nektek',
			icon: Sparkles
		}
	];
	function giftDetails(value: string) {
		return (
			giftTypes.find((gift) => gift.value === value) ?? {
				value: 'custom',
				label: 'Kedves meglepetés',
				description: 'Egy apró figyelmesség',
				icon: Gift
			}
		);
	}
	let partner = $derived(participants.find((participant) => participant.id !== participantId));
	let challengeParticipants = $derived([...participants].sort((a, b) => a.id.localeCompare(b.id)));
	let active = $state<Activity>('overview');
	let loading = $state(true);
	let saving = $state(false);
	let christmasYear = $state(new Date().getFullYear());
	let adventDays = $state<AdventDay[]>([]);
	let adventPage = $state(0);
	let openedMessage = $state<
		| { kind: 'advent'; title: string | null; body: string; dayNumber: number }
		| { kind: 'gift'; title: string; body: string; giftType: string }
		| null
	>(null);
	let giftType = $state('love-note');
	let selectedGift = $derived(giftDetails(giftType));
	let SelectedGiftIcon = $derived(selectedGift.icon);
	let giftMessage = $state('');
	let plusDesign = $state(false);
	let plusAccess = $state(false);
	let wishlistTitle = $state('');
	let editingWishlistId = $state<string | null>(null);
	let editingWishlistTitle = $state('');
	let letterTitle = $state('');
	let letterBody = $state('');
	let letterDate = $state('');
	let gifts = $state<
		Array<{
			id: string;
			giftType: string;
			plusDesign: boolean;
			opened: boolean;
			direction: 'received' | 'sent';
			message: string | null;
		}>
	>([]);
	let wishlist = $state<
		Array<{
			id: string;
			ownerId: string;
			title: string;
			reserved?: boolean;
			reservedByMe?: boolean;
			purchasedByMe?: boolean;
			purchased?: boolean;
		}>
	>([]);
	let challenge = $state<CoupleChallenge | null>(null);
	let challengeHistory = $state<CoupleChallenge[]>([]);
	let letters = $state<
		Array<{
			id: string;
			title: string;
			direction: 'received' | 'sent';
			available: boolean;
			body: string | null;
			scheduledAt: string;
		}>
	>([]);
	let tree = $state<Record<string, unknown>>({});
	let surprise = $state<{ title: string | null; body: string } | null>(null);
	let achievements = $state<Array<{ title: string; unlockedAt: string | null; secret: boolean }>>(
		[]
	);

	const sections: Array<{ key: Activity; label: string; icon: typeof Gift }> = [
		{ key: 'overview', label: 'Áttekintés', icon: Sparkles },
		{ key: 'advent', label: 'Advent', icon: CalendarDays },
		{ key: 'gifts', label: 'Ajándékok', icon: Gift },
		{ key: 'challenges', label: 'Kihívás', icon: Heart },
		{ key: 'wishlist', label: 'Kívánságok', icon: TreePine },
		{ key: 'letters', label: 'Levelek', icon: Mail },
		{ key: 'memories', label: 'Emlékek', icon: Image }
	];
	const visibleSections = $derived(
		seasonal ? sections : sections.filter((section) => section.key !== 'advent')
	);

	const openedAdventCount = $derived(adventDays.filter((day) => day.opened).length);
	const progressPercent = $derived(Math.min(100, Math.round((openedAdventCount / 24) * 100)));
	const receivedGifts = $derived(gifts.filter((gift) => gift.direction === 'received'));
	const sentGifts = $derived(gifts.filter((gift) => gift.direction === 'sent'));
	const newGiftCount = $derived(receivedGifts.filter((gift) => !gift.opened).length);
	const challengeCompletedByMe = $derived(
		challenge !== null &&
			(challengeParticipants[0]?.id === participantId
				? challenge.completedByA
				: challenge.completedByB)
	);

	async function readJson<T>(url: string, init?: RequestInit): Promise<T> {
		const response = await fetch(url, init);
		if (!response.ok) {
			throw new Error(
				seasonal
					? 'Nem sikerült betölteni a karácsonyi élményeket.'
					: 'Nem sikerült betölteni a közös élményeket.'
			);
		}
		return (await response.json()) as T;
	}

	async function refresh(showLoading = true): Promise<boolean> {
		if (showLoading) loading = true;
		try {
			const [
				advent,
				giftsData,
				wishlistData,
				challengeData,
				lettersData,
				treeData,
				surpriseData,
				achievementsData
			] = await Promise.all([
				readJson<{ year: number; content: AdventDay[] }>('/api/christmas/advent', {
					cache: 'no-store'
				}),
				readJson<{ gifts: typeof gifts; plusAccess: boolean }>('/api/christmas/gifts'),
				readJson<{ items: typeof wishlist }>('/api/christmas/wishlists'),
				readJson<{ challenge: CoupleChallenge | null; history: CoupleChallenge[] }>(
					'/api/christmas/challenges'
				),
				readJson<{ letters: typeof letters }>('/api/christmas/letters'),
				readJson<{ state: typeof tree }>('/api/christmas/tree'),
				readJson<{ surprise: typeof surprise }>('/api/christmas/surprises'),
				readJson<{ achievements: typeof achievements }>('/api/christmas/achievements')
			]);
			christmasYear = advent.year;
			adventDays = advent.content;
			gifts = giftsData.gifts;
			plusAccess = giftsData.plusAccess;
			wishlist = wishlistData.items;
			challenge = challengeData.challenge;
			challengeHistory = challengeData.history;
			letters = lettersData.letters;
			tree = treeData.state;
			surprise = surpriseData.surprise;
			achievements = achievementsData.achievements;
			return true;
		} catch (error) {
			toastStore.error(
				error instanceof Error
					? error.message
					: seasonal
						? 'Nem sikerült betölteni a karácsonyi élményeket.'
						: 'Nem sikerült betölteni a közös élményeket.'
			);
			return false;
		} finally {
			if (showLoading) loading = false;
		}
	}

	async function refreshAdvent() {
		const advent = await readJson<{ year: number; content: AdventDay[] }>('/api/christmas/advent', {
			cache: 'no-store'
		});
		christmasYear = advent.year;
		adventDays = advent.content;
	}

	function getBudapestDateKey(date = new Date()): string {
		return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Budapest' }).format(date);
	}

	function getAdventPage(dateKey: string): number {
		const [, month, day] = dateKey.split('-');
		return month === '12' && Number(day) > 12 ? 1 : 0;
	}

	onMount(() => {
		void refresh();
		let observedDate = getBudapestDateKey();
		adventPage = getAdventPage(observedDate);
		const interval = window.setInterval(() => {
			const currentDate = getBudapestDateKey();
			if (currentDate === observedDate) return;
			observedDate = currentDate;
			adventPage = getAdventPage(currentDate);
			void refreshAdvent().catch((error) => {
				toastStore.error(
					error instanceof Error ? error.message : 'Nem sikerült frissíteni az adventi naptárt.'
				);
			});
		}, 60_000);
		return () => window.clearInterval(interval);
	});

	$effect(() => {
		if (!seasonal && active === 'advent') active = 'overview';
	});

	async function request(url: string, method: 'POST' | 'PUT' | 'PATCH' | 'DELETE', body?: unknown) {
		const response = await fetch(url, {
			method,
			headers: body ? { 'content-type': 'application/json' } : undefined,
			body: body ? JSON.stringify(body) : undefined
		});
		if (!response.ok) {
			const payload = (await response.json().catch(() => null)) as { error?: string } | null;
			throw new Error(payload?.error ?? 'A művelet nem sikerült. Próbáld újra.');
		}
		return response;
	}

	async function perform(action: () => Promise<string | void>, success: string) {
		saving = true;
		try {
			const warning = await action();
			if (!(await refresh(false))) return;
			if (warning) toastStore.push(warning, { variant: 'warning', duration: 6000 });
			else toastStore.success(success, 6000);
		} catch (error) {
			toastStore.error(error instanceof Error ? error.message : 'A művelet nem sikerült.');
		} finally {
			saving = false;
		}
	}

	async function openAdvent(day: AdventDay) {
		if (!day.unlocked) {
			toastStore.push(
				`A ${day.dayNumber}. adventi ablakot csak a ${day.dayNumber}. napon nyithatjátok ki. Addig még várnotok kell.`,
				{ variant: 'warning' }
			);
			return;
		}
		await perform(
			async () => {
				const response = await request(`/api/christmas/advent/${day.dayNumber}`, 'POST');
				const message = (await response.json()) as Pick<AdventDay, 'title' | 'body'>;
				openedMessage = { ...message, dayNumber: day.dayNumber, kind: 'advent' };
				if (!day.opened) {
					await request('/api/christmas/achievements', 'POST', { key: 'advent-opener' });
				}
			},
			day.opened
				? 'Újra megnézted ezt az adventi ablakot.'
				: 'Egy új közös pillanat került a naptárba.'
		);
	}

	async function sendGift() {
		if (!partner) return;
		if (giftType === 'love-note' && !giftMessage.trim()) {
			toastStore.error('A szerelmes üzenethez írj egy személyes üzenetet.');
			return;
		}
		await perform(async () => {
			const response = await request('/api/christmas/gifts', 'POST', {
				recipientId: partner.id,
				giftType,
				message: giftMessage,
				plusDesign
			});
			const result = (await response.json()) as { emailNotificationSent: boolean };
			await request('/api/christmas/achievements', 'POST', { key: 'gift-giver' });
			giftMessage = '';
			if (!result.emailNotificationSent) {
				return 'Az ajándékot elküldtük, de az e-mail értesítőt nem sikerült kézbesíteni.';
			}
		}, 'Az ajándék útnak indult.');
	}

	async function openGift(id: string, alreadyOpened = false) {
		await perform(
			async () => {
				const response = await request(`/api/christmas/gifts/${id}/open`, 'POST');
				const gift = (await response.json()) as { giftType: string; message: string | null };
				const details = giftDetails(gift.giftType);
				openedMessage = {
					kind: 'gift',
					title: details.label,
					body: gift.message?.trim() || details.description,
					giftType: gift.giftType
				};
			},
			alreadyOpened ? 'Újra megnézted az ajándékot.' : 'Kinyitottad az ajándékot.'
		);
	}

	async function addWishlist() {
		if (!wishlistTitle.trim()) return;
		await perform(async () => {
			await request('/api/christmas/wishlists', 'POST', {
				title: wishlistTitle,
				visibility: 'shared',
				priority: 2
			});
			wishlistTitle = '';
		}, 'Hozzáadtad a kívánságot a közös listához.');
	}

	async function saveWishlist(itemId: string) {
		if (!editingWishlistTitle.trim()) return;
		await perform(async () => {
			await request('/api/christmas/wishlists', 'PATCH', {
				id: itemId,
				title: editingWishlistTitle
			});
			editingWishlistId = null;
			editingWishlistTitle = '';
		}, 'Frissítetted a kívánságot.');
	}

	async function removeWishlist(itemId: string) {
		await perform(async () => {
			await request('/api/christmas/wishlists', 'DELETE', { id: itemId });
		}, 'Eltávolítottad a kívánságot.');
	}

	async function wishlistAction(itemId: string, action: 'reserve' | 'purchase') {
		await perform(
			async () => {
				await request(`/api/christmas/wishlists/${itemId}/${action}`, 'POST');
			},
			action === 'purchase' ? 'A titkos vásárlást elmentettük.' : 'Titokban lefoglaltad.'
		);
	}

	function formatChallengeDate(dateKey: string): string {
		const [year, month, day] = dateKey.split('-');
		return `${year}. ${month}. ${day}.`;
	}

	async function completeChallenge() {
		if (!challenge) return;
		const dateKey = challenge.dateKey;
		await perform(async () => {
			await request('/api/christmas/challenges', 'POST', { dateKey });
			await request('/api/christmas/achievements', 'POST', { key: 'challenge-complete' });
		}, 'A részvételedet elmentettük.');
	}

	async function sendLetter() {
		if (!partner) return;
		await perform(async () => {
			await request('/api/christmas/letters', 'POST', {
				recipientId: partner.id,
				title: letterTitle,
				body: letterBody,
				scheduledAt: letterDate ? new Date(letterDate).toISOString() : undefined
			});
			await request('/api/christmas/achievements', 'POST', { key: 'letter-sender' });
			letterBody = '';
			letterTitle = '';
		}, 'A leveledet elmentettük a megfelelő pillanatra.');
	}

	async function customizeTree() {
		await perform(async () => {
			const nextTree = {
				...tree,
				garland: !tree.garland,
				topper: 'star',
				lights: 'gold'
			};
			await request('/api/christmas/tree', 'PUT', { state: nextTree });
			tree = nextTree;
		}, 'A közös fa frissült.');
	}
</script>

<div class="christmas-experience">
	{#if seasonal}
		<section class="christmas-hero" aria-labelledby="christmas-title">
			<div class="hero-copy">
				<p class="eyebrow">Togetherly · Karácsony {christmasYear}</p>
				<h2 id="christmas-title">A legszebb ajándék: az együtt töltött idő.</h2>
				<p class="hero-description">
					Készítsetek apró, közös emlékeket az ünnepekig — egy ablak, egy kihívás, egy kedves
					gesztus egyszerre.
				</p>
				<div class="hero-actions">
					<button type="button" class="primary-action" onclick={() => (active = 'advent')}>
						<CalendarDays size={17} />
						Folytatjuk együtt
					</button>
					<div class="countdown-wrap"><ChristmasCountdown /></div>
					<a class="primary-action seasonal-link" href="/dashboard/together/archive">
						Korábbi ünnepek
					</a>
				</div>
			</div>
			<div class="hero-art">
				<SnowGlobe garland={Boolean(tree.garland)} />
				<button type="button" class="tree-action" disabled={saving} onclick={customizeTree}>
					<Sparkles size={13} />
					Fényfüzér {tree.garland ? 'kikapcsolása' : 'bekapcsolása'}
				</button>
			</div>
			<div class="progress-panel">
				<div class="progress-copy">
					<div>
						<strong>Adventi naptár · {christmasYear}</strong><span
							>Saját haladás · {openedAdventCount}/24 ablak</span
						>
					</div>
					<strong class="progress-percent">{progressPercent}%</strong>
				</div>
				<div
					class="progress-track"
					role="progressbar"
					aria-label="Adventi naptár előrehaladása"
					aria-valuemin="0"
					aria-valuemax="100"
					aria-valuenow={progressPercent}
				>
					<span style={`width:${progressPercent}%`}></span>
				</div>
			</div>
		</section>
	{:else}
		<section class="christmas-hero together-hero" aria-labelledby="together-title">
			<div class="hero-copy">
				<p class="eyebrow">Togetherly · Közös pillanatok</p>
				<h2 id="together-title">A mindennapokból lesznek a közös történetek.</h2>
				<p class="hero-description">
					Küldjetek egymásnak apró meglepetéseket, írjatok üzeneteket, és próbáljátok ki a mai
					kihívást.
				</p>
				<div class="hero-actions">
					<button type="button" class="primary-action" onclick={() => (active = 'challenges')}>
						<Heart size={17} />
						Mai kihívás
					</button>
					{#if seasonalAvailable}
						<a class="primary-action seasonal-link" href="/dashboard/together">
							<TreePine size={17} />
							Karácsonyi élmények
						</a>
					{/if}
					<a class="primary-action seasonal-link" href="/dashboard/together/archive">
						Korábbi ünnepek
					</a>
				</div>
			</div>
		</section>
	{/if}

	<nav class="experience-nav" aria-label={seasonal ? 'Karácsonyi élmények' : 'Együtt'}>
		{#each visibleSections as section (section.key)}
			<button
				type="button"
				class:active={active === section.key}
				aria-current={active === section.key ? 'page' : undefined}
				aria-label={section.key === 'gifts' && newGiftCount > 0
					? `${section.label}, ${newGiftCount} új ajándék`
					: undefined}
				onclick={() => {
					active = section.key;
					openedMessage = null;
				}}
			>
				<section.icon size={16} aria-hidden="true" />
				<span>{section.label}</span>
				{#if section.key === 'gifts' && newGiftCount > 0}
					<span class="nav-badge" aria-hidden="true">{newGiftCount}</span>
				{/if}
			</button>
		{/each}
	</nav>

	{#if loading}
		<div class="loading-panel" role="status">
			{seasonal ? 'A közös ünnepi pillanatok betöltése…' : 'A közös élmények betöltése…'}
		</div>
	{:else if active === 'overview'}
		<div class="overview-grid">
			{#if seasonal}
				<section class="feature-card advent-feature">
					<div class="feature-heading">
						<div>
							<span class="feature-icon"><CalendarDays size={18} /></span>
							<div>
								<p>01 · Közös hagyomány</p>
								<h3>Adventi naptár</h3>
							</div>
						</div>
						<span class="count-pill"
							>{adventDays.filter((day) => day.opened).length}/24 megnyitva</span
						>
					</div>
					<p class="feature-description">
						Nyissátok ki a már elérhető ablakokat, amikor csak van egy közös percetek.
					</p>
					<nav class="advent-pagination" aria-label="Adventi naptároldalak">
						<button
							type="button"
							aria-current={adventPage === 0 ? 'page' : undefined}
							onclick={() => (adventPage = 0)}>1–12. nap</button
						>
						<button
							type="button"
							aria-current={adventPage === 1 ? 'page' : undefined}
							onclick={() => (adventPage = 1)}>13–24. nap</button
						>
					</nav>
					<div class="advent-preview">
						{#each adventDays.filter((day) => day.dayNumber > adventPage * 12 && day.dayNumber <= (adventPage + 1) * 12) as day (day.dayNumber)}
							<button
								type="button"
								class:opened={day.opened}
								class:locked={!day.unlocked}
								disabled={saving}
								aria-disabled={!day.unlocked}
								aria-label={`${day.dayNumber}. adventi ablak${day.opened ? ', már megnyitva' : day.unlocked ? ', megnyitható' : ', még zárva'}`}
								onclick={() => openAdvent(day)}>{day.dayNumber}</button
							>
						{/each}
					</div>
					<button type="button" class="text-action" onclick={() => (active = 'advent')}
						>A teljes naptár megnyitása <span aria-hidden="true">→</span></button
					>
				</section>
			{:else}
				{#if seasonalAvailable}
					<a class="activity-shortcut seasonal-shortcut" href="/dashboard/together">
						<span class="shortcut-icon"><TreePine size={20} /></span>
						<span>
							<strong>Karácsonyi élmények</strong>
							<small>Adventi naptár, közös fa és ünnepi emlékek</small>
						</span>
						<span class="shortcut-arrow">→</span>
					</a>
				{/if}
			{/if}

			<section class="feature-card challenge-feature">
				<div class="feature-heading">
					<div>
						<span class="feature-icon rose"><Heart size={18} /></span>
						<div>
							<p>02 · Ma ketten</p>
							<h3>Napi kihívás</h3>
						</div>
					</div>
					{#if challenge?.completedAt}<span class="status-pill">Teljesítve</span>{/if}
				</div>
				{#if challenge}
					<p class="challenge-category">{challenge.category}</p>
					<h4>{challenge.title}</h4>
					<p class="feature-description">{challenge.description}</p>
					<div class="partner-progress">
						<span class:done={challenge.completedByA}
							>{challengeParticipants[0]?.name ?? '1. társ'}</span
						><span class:done={challenge.completedByB}
							>{challengeParticipants[1]?.name ?? '2. társ'}</span
						>
					</div>
					<button
						type="button"
						class="primary-action"
						disabled={saving || challengeCompletedByMe}
						onclick={completeChallenge}
					>
						{challengeCompletedByMe ? 'Már teljesítetted' : 'Én is teljesítettem'}
					</button>
				{:else}
					<p class="feature-description">Ma még nem érhető el új kihívás.</p>
				{/if}
				<button
					type="button"
					class="text-action challenge-open-action"
					onclick={() => (active = 'challenges')}
					>A kihívások megnyitása <span aria-hidden="true">→</span></button
				>
			</section>

			<button
				type="button"
				class="activity-shortcut gift-shortcut"
				onclick={() => (active = 'gifts')}
			>
				<span class="shortcut-icon"><Gift size={20} /></span><span
					><strong>Küldj meglepetést</strong><small
						>{gifts.length
							? `${gifts.length} ajándék a történetetekben`
							: 'Egy apró gesztus is sokat jelent'}</small
					></span
				><span class="shortcut-arrow">→</span>
			</button>
			<button
				type="button"
				class="activity-shortcut wish-shortcut"
				onclick={() => (active = 'wishlist')}
			>
				<span class="shortcut-icon"><TreePine size={20} /></span><span
					><strong>Közös kívánságlista</strong><small
						>{wishlist.length
							? `${wishlist.length} kívánság`
							: 'Álmodjatok meg valamit együtt'}</small
					></span
				><span class="shortcut-arrow">→</span>
			</button>
		</div>
	{:else if active === 'advent'}
		<section class="feature-card full-view">
			<div class="feature-heading">
				<div>
					<span class="feature-icon"><CalendarDays size={18} /></span>
					<div>
						<p>Közös hagyomány</p>
						<h3>Adventi naptár</h3>
					</div>
				</div>
				<span class="count-pill">{adventDays.filter((day) => day.opened).length}/24 megnyitva</span>
			</div>
			<p class="feature-description">
				Az ablakok naponta nyílnak meg, és a korábban elérhető meglepetések később is várnak rátok.
			</p>
			<div class="advent-grid">
				{#each adventDays as day (day.dayNumber)}
					<button
						type="button"
						class:opened={day.opened}
						class:locked={!day.unlocked}
						disabled={saving}
						aria-disabled={!day.unlocked}
						aria-label={`${day.dayNumber}. adventi ablak${day.opened ? ', már megnyitva' : day.unlocked ? ', megnyitható' : ', még zárva'}`}
						onclick={() => openAdvent(day)}
					>
						<span>{day.dayNumber}</span>{#if day.opened}<small>Megnyitva</small
							>{:else if day.unlocked}<small>Nyisd ki</small>{:else}<small>Zárva</small>{/if}
					</button>
				{/each}
			</div>
		</section>
	{:else if active === 'gifts'}
		<section class="feature-card full-view gift-view">
			<div class="feature-heading">
				<div>
					<span class="feature-icon"><Gift size={18} /></span>
					<div>
						<p>Egy apró meglepetés</p>
						<h3>Virtuális ajándékok</h3>
					</div>
				</div>
			</div>
			<p class="feature-description">
				Küldj egy apró figyelmességet annak, akit szeretsz. Az üzeneted csak a kibontás pillanatában
				tárul fel.
			</p>
			<div class="gift-composer">
				<fieldset class="gift-picker">
					<legend>Válassz meglepetést</legend>
					<p class="gift-picker-hint">Mindegyikhez írhatsz egy személyes üzenetet.</p>
					<div class="gift-options">
						{#each giftTypes as option (option.value)}
							{@const Icon = option.icon}
							<label class="gift-option" class:selected={giftType === option.value}>
								<input
									class="gift-radio"
									type="radio"
									name="gift-type"
									value={option.value}
									bind:group={giftType}
									disabled={saving}
								/>
								<span class="gift-option-icon"><Icon size={19} strokeWidth={1.8} /></span>
								<span class="gift-option-copy">
									<strong>{option.label}</strong>
									<small>{option.description}</small>
								</span>
								<span class="gift-option-check" aria-hidden="true"><Check size={13} /></span>
							</label>
						{/each}
					</div>
				</fieldset>
				<div class="gift-message-panel">
					<div class="gift-selected-preview">
						<span class="gift-selected-icon"><SelectedGiftIcon size={20} /></span>
						<span class="gift-selected-copy">
							<small>A te választásod</small>
							<strong>{selectedGift.label}</strong>
						</span>
						<span class="gift-selected-sparkle" aria-hidden="true"><Sparkles size={18} /></span>
					</div>
					<label class="gift-message-field" for="gift-message">
						<span>
							Személyes üzenet
							<small>Csak kibontás után olvasható</small>
						</span>
						<textarea
							id="gift-message"
							class="gift-message-input"
							bind:value={giftMessage}
							placeholder="Írj pár sort, ami csak neki szól…"
							maxlength="1200"
							rows="5"
							required={giftType === 'love-note'}
							aria-describedby={giftType === 'love-note' && !giftMessage.trim()
								? 'gift-message-required'
								: undefined}
							disabled={saving}></textarea>
						{#if giftType === 'love-note' && !giftMessage.trim()}
							<small id="gift-message-required" class="gift-message-required">
								A szerelmes üzenet csak szöveggel küldhető el.
							</small>
						{/if}
					</label>
					<div class="gift-compose-footer">
						<div class="plus-option">
							<label>
								<input type="checkbox" bind:checked={plusDesign} disabled={!plusAccess || saving} />
								<span>Ünnepi Plus csomagolás</span>
							</label>
							{#if !plusAccess}
								<a href="/dashboard/billing">Ismerd meg a Plus csomagot</a>
							{/if}
						</div>
						<button
							type="button"
							class="primary-action gift-send-action"
							disabled={saving || !partner || (giftType === 'love-note' && !giftMessage.trim())}
							onclick={sendGift}
						>
							<Gift size={17} />
							{saving ? 'Küldés…' : 'Ajándék küldése'}
						</button>
					</div>
				</div>
			</div>
			<div class="gift-history-heading">
				<div>
					<h4>Ajándékaitok</h4>
					<p>A meglepetések itt várnak rátok.</p>
				</div>
				<span class="gift-history-count">{gifts.length} ajándék</span>
			</div>
			<div class="gift-history-sections">
				<section class="gift-history-group" aria-labelledby="received-gifts-heading">
					<div class="gift-history-section-heading">
						<h5 id="received-gifts-heading">Kapott ajándékok</h5>
						<span>{receivedGifts.length}</span>
					</div>
					<div class="collection-grid gift-history-list">
						{#each receivedGifts as gift (gift.id)}
							<article
								class="gift-history-card received"
								class:opened={gift.opened}
								class:plus={gift.plusDesign}
							>
								<span class="gift-history-icon" aria-hidden="true"><Gift size={20} /></span>
								<div class="gift-history-copy">
									<div class="gift-history-meta">
										<span>Neked érkezett</span>
										<span class="gift-status" class:opened={gift.opened}>
											{gift.opened ? 'Már kibontottad' : 'Új meglepetés'}
										</span>
									</div>
									<strong>Meglepetés</strong>
									{#if gift.plusDesign}<small class="gift-plus-label">Ünnepi Plus csomagolás</small
										>{/if}
								</div>
								<button
									type="button"
									class="gift-open-action"
									disabled={saving}
									aria-label={`${gift.opened ? 'Újra megnézem' : 'Kibontom'} a meglepetést`}
									onclick={() => openGift(gift.id, gift.opened)}
								>
									<Sparkles size={15} />
									{gift.opened ? 'Újra megnézem' : 'Kibontom'}
								</button>
							</article>
						{:else}
							<p class="empty-state gift-empty-state">Még nem érkezett ajándék hozzátok.</p>
						{/each}
					</div>
				</section>
				<section class="gift-history-group" aria-labelledby="sent-gifts-heading">
					<div class="gift-history-section-heading">
						<h5 id="sent-gifts-heading">Elküldött ajándékok</h5>
						<span>{sentGifts.length}</span>
					</div>
					<div class="collection-grid gift-history-list">
						{#each sentGifts as gift (gift.id)}
							{@const details = giftDetails(gift.giftType)}
							{@const Icon = details.icon}
							<article
								class="gift-history-card"
								class:opened={gift.opened}
								class:plus={gift.plusDesign}
							>
								<span class="gift-history-icon" aria-hidden="true"><Icon size={20} /></span>
								<div class="gift-history-copy">
									<div class="gift-history-meta">
										<span>Elküldted</span>
										<span class="gift-status" class:opened={gift.opened}>
											{gift.opened ? 'A párod felnyitotta' : 'Elküldve'}
										</span>
									</div>
									<strong>{details.label}</strong>
									{#if gift.plusDesign}<small class="gift-plus-label">Ünnepi Plus csomagolás</small
										>{/if}
								</div>
							</article>
						{:else}
							<p class="empty-state gift-empty-state">Még nem küldtetek ajándékot.</p>
						{/each}
					</div>
				</section>
			</div>
		</section>
	{:else if active === 'challenges'}
		<section class="feature-card full-view challenge-view">
			<div class="feature-heading">
				<div>
					<span class="feature-icon rose"><Heart size={18} /></span>
					<div>
						<p>Kapcsolódjatok ma is</p>
						<h3>Napi párkihívás</h3>
					</div>
				</div>
				{#if challenge?.completedAt}<span class="status-pill">Teljesítve</span>{/if}
			</div>
			{#if challenge}
				<p class="challenge-category">{challenge.category}</p>
				<h4>{challenge.title}</h4>
				<p class="feature-description">{challenge.description}</p>
				<div class="partner-progress large">
					<span class:done={challenge.completedByA}
						><Heart size={14} />{challengeParticipants[0]?.name ?? '1. társ'}</span
					><span class:done={challenge.completedByB}
						><Heart size={14} />{challengeParticipants[1]?.name ?? '2. társ'}</span
					>
				</div>
				<button
					type="button"
					class="primary-action"
					disabled={saving || challengeCompletedByMe}
					onclick={completeChallenge}
					>{challengeCompletedByMe ? 'Már teljesítetted' : 'Én is teljesítettem'}</button
				>
			{:else}<p class="empty-state">A mai közös kihívás még készül.</p>{/if}
			{#if achievements.length}<div class="badge-row">
					{#each achievements.filter((item) => item.unlockedAt) as achievement (achievement.title)}<span
							class="achievement-badge"
							><Sparkles size={14} />{achievement.secret
								? 'Titkos jelvény'
								: achievement.title}</span
						>{/each}
				</div>{/if}
			<details class="challenge-history">
				<summary>
					<span>Korábbi kihívások</span>
					<span class="count-pill">{challengeHistory.length}</span>
				</summary>
				{#if challengeHistory.length}
					<div class="challenge-history-list">
						{#each challengeHistory as previous (previous.id)}
							<article class="challenge-history-item">
								<div class="challenge-history-header">
									<div class="challenge-history-meta">
										<time datetime={previous.dateKey}>{formatChallengeDate(previous.dateKey)}</time>
										<span>{previous.category}</span>
									</div>
									<span
										class="challenge-history-status"
										class:completed={Boolean(previous.completedAt)}
									>
										{previous.completedAt ? 'Teljesítve' : 'Nem teljesült'}
									</span>
								</div>
								<h5>{previous.title}</h5>
								<p>{previous.description}</p>
								<div class="partner-progress history-progress">
									<span class:done={previous.completedByA}
										><Heart size={13} />{challengeParticipants[0]?.name ?? '1. társ'}</span
									>
									<span class:done={previous.completedByB}
										><Heart size={13} />{challengeParticipants[1]?.name ?? '2. társ'}</span
									>
								</div>
							</article>
						{/each}
					</div>
				{:else}
					<p class="empty-state">Még nincs korábbi kihívás.</p>
				{/if}
			</details>
		</section>
	{:else if active === 'wishlist'}
		<section class="feature-card full-view">
			<div class="feature-heading">
				<div>
					<span class="feature-icon"><TreePine size={18} /></span>
					<div>
						<p>Álmodjatok együtt</p>
						<h3>Közös kívánságlista</h3>
					</div>
				</div>
			</div>
			<p class="feature-description">
				A lefoglalás és a vásárlás titkos marad a kívánság tulajdonosa előtt.
			</p>
			<form
				class="wishlist-form"
				onsubmit={(event) => {
					event.preventDefault();
					void addWishlist();
				}}
			>
				<label class="sr-only" for="christmas-wish">Új kívánság</label><input
					id="christmas-wish"
					bind:value={wishlistTitle}
					placeholder={seasonal ? 'Mit szeretnél az ünnepekre?' : 'Mit szeretnél?'}
					maxlength="160"
				/>
				<button type="submit" class="primary-action" disabled={saving || !wishlistTitle.trim()}
					>Hozzáadás</button
				>
			</form>
			<div class="wishlist-grid">
				{#each wishlist as item (item.id)}
					<article class="wish-item">
						<span class="wish-spark" aria-hidden="true">✦</span>
						<div>
							<strong>{item.title}</strong>
							<small>
								{item.ownerId === participantId
									? 'A te kívánságod'
									: `Hozzáadta: ${participants.find((person) => person.id === item.ownerId)?.name ?? 'A párod'}`}
							</small>
						</div>
						{#if item.ownerId !== participantId}
							<button
								type="button"
								class="small-action"
								disabled={saving || (item.reserved === true && !item.reservedByMe)}
								onclick={() => wishlistAction(item.id, 'reserve')}
							>
								{item.reservedByMe
									? 'Lefoglalva nálad'
									: item.reserved
										? 'Lefoglalva'
										: 'Titkos foglalás'}
							</button>
							<button
								type="button"
								class="small-action muted"
								disabled={saving ||
									item.purchasedByMe === true ||
									(item.reserved === true && !item.reservedByMe)}
								onclick={() => wishlistAction(item.id, 'purchase')}
							>
								{item.purchasedByMe ? 'Megvásároltad' : 'Megvásároltam'}
							</button>
						{:else}
							<span class="private-hint">A meglepetés titok</span>
							{#if editingWishlistId === item.id}
								<form
									class="wishlist-edit-form"
									onsubmit={(event) => {
										event.preventDefault();
										void saveWishlist(item.id);
									}}
								>
									<label class="sr-only" for={`edit-wish-${item.id}`}>Kívánság módosítása</label>
									<input
										id={`edit-wish-${item.id}`}
										bind:value={editingWishlistTitle}
										maxlength="160"
									/>
									<button
										type="submit"
										class="small-action"
										disabled={saving || !editingWishlistTitle.trim()}>Mentés</button
									>
									<button
										type="button"
										class="small-action muted"
										disabled={saving}
										onclick={() => (editingWishlistId = null)}>Mégse</button
									>
								</form>
							{:else}
								<button
									type="button"
									class="small-action"
									disabled={saving}
									onclick={() => {
										editingWishlistId = item.id;
										editingWishlistTitle = item.title;
									}}>Szerkesztés</button
								>
								<button
									type="button"
									class="small-action muted"
									disabled={saving}
									onclick={() => removeWishlist(item.id)}>Törlés</button
								>
							{/if}
						{/if}
					</article>
				{:else}<p class="empty-state">A lista még üres. Kezdjétek egy apró közös álommal.</p>{/each}
			</div>
		</section>
	{:else if active === 'letters'}
		<section class="feature-card full-view letters-view">
			<div class="feature-heading">
				<div>
					<span class="feature-icon rose"><Mail size={18} /></span>
					<div>
						<p>Szavak, amik megmaradnak</p>
						<h3>Szerelmes levelek</h3>
					</div>
				</div>
			</div>
			<div class="letter-paper">
				<label
					>Levél címe <input
						bind:value={letterTitle}
						placeholder="Például: Amikor ezt olvasod…"
						maxlength="160"
					/></label
				>
				<label
					>Üzenet <textarea
						bind:value={letterBody}
						placeholder="Írd le, amit jó lenne később újra elolvasnia…"
						maxlength="5000"
						rows="6"></textarea></label
				>
				<label class="schedule-label"
					><Clock3 size={15} />Kézbesítés időpontja
					<input type="datetime-local" bind:value={letterDate} /></label
				>
				<button
					type="button"
					class="primary-action"
					disabled={saving || !partner || !letterBody.trim()}
					onclick={sendLetter}><Mail size={16} /> Levél ütemezése</button
				>
			</div>
			<div class="letter-list">
				{#each letters as letter (letter.id)}
					<article class="letter-envelope">
						<span aria-hidden="true">✉</span>
						<div>
							<strong>{letter.title}</strong><small
								>{letter.direction === 'received'
									? letter.available
										? 'Megérkezett hozzád'
										: 'Később nyílik ki'
									: 'Elküldött levél'}</small
							>
						</div>
						{#if letter.body}<details>
								<summary>Elolvasom</summary>
								<p>{letter.body}</p>
							</details>{/if}
					</article>
				{:else}<p class="empty-state">
						Az elküldött és neked címzett levelek itt várnak majd.
					</p>{/each}
			</div>
		</section>
	{:else}
		<section class="feature-card full-view memories-view">
			<div class="feature-heading">
				<div>
					<span class="feature-icon"><Image size={18} /></span>
					<div>
						<p>Őrizzétek meg az ünnepet</p>
						<h3>{seasonal ? 'Közös karácsonyi emlékek' : 'Közös emlékek'}</h3>
					</div>
				</div>
			</div>
			<p class="feature-description">
				A közös galériában találjátok a fotóitokat és videóitokat.
				{seasonal
					? ' Töltsétek fel az ünnepi pillanatokat, hogy jövőre is együtt idézhessétek fel őket.'
					: ' Töltsétek fel a közös pillanatokat, hogy később is együtt idézhessétek fel őket.'}
			</p>
			<a href="/dashboard/gallery" class="primary-action"
				><Image size={16} /> Megnyitom a közös galériát <span aria-hidden="true">→</span></a
			>
			{#if surprise}<div class="surprise-note">
					<Sparkles size={17} />
					<div>
						<strong>{surprise.title ?? 'Egy apró meglepetés'}</strong>
						<p>{surprise.body}</p>
					</div>
				</div>{/if}
		</section>
	{/if}
	<Dialog
		open={openedMessage !== null}
		title={openedMessage?.title ?? 'A mai ajándék'}
		description={openedMessage?.kind === 'advent'
			? `A ${openedMessage.dayNumber}. adventi ablak meglepetése`
			: openedMessage?.kind === 'gift'
				? 'Egy meglepetés a párodtól'
				: undefined}
		onClose={() => (openedMessage = null)}
	>
		{#if openedMessage}
			<div class="advent-gift-reveal">
				{#if openedMessage.kind === 'advent'}
					<div class="gift-stage">
						<div class="reveal-sparkles" aria-hidden="true">
							<span>✦</span><span>✧</span><span>✦</span><span>✧</span>
						</div>
						<div class="gift-box" aria-hidden="true">
							<div class="gift-box-body"><span class="gift-box-ribbon"></span></div>
							<div class="gift-lid"><span></span></div>
							<div class="gift-bow"><span></span><span></span><i></i></div>
						</div>
						<p class="gift-message" aria-live="polite">{openedMessage.body}</p>
					</div>
				{:else}
					<div class="gift-type-stage">
						<div class="gift-visual-stage">
							<div class="reveal-sparkles" aria-hidden="true">
								<span>✦</span><span>✧</span><span>✦</span><span>✧</span>
							</div>
							{#if openedMessage.giftType === 'chocolate'}
								<div class="gift-illustration chocolate-illustration" aria-hidden="true">
									<div class="chocolate-bar">
										<span></span><span></span><span></span><span></span><span></span><span></span>
									</div>
									<span class="chocolate-foil foil-left"></span>
									<span class="chocolate-foil foil-right"></span>
								</div>
							{:else if openedMessage.giftType === 'teddy'}
								<div class="gift-illustration teddy-illustration" aria-hidden="true">
									<div class="teddy-bear">
										<span class="teddy-ear teddy-ear-left"></span>
										<span class="teddy-ear teddy-ear-right"></span>
										<span class="teddy-arm teddy-arm-left"></span>
										<span class="teddy-arm teddy-arm-right"></span>
										<span class="teddy-foot teddy-foot-left"></span>
										<span class="teddy-foot teddy-foot-right"></span>
										<div class="teddy-body"><span class="teddy-heart"></span></div>
										<div class="teddy-head">
											<span class="teddy-eye teddy-eye-left"></span>
											<span class="teddy-eye teddy-eye-right"></span>
											<span class="teddy-muzzle"></span>
											<span class="teddy-nose"></span>
										</div>
									</div>
								</div>
							{:else if openedMessage.giftType === 'flowers'}
								<div class="gift-illustration flowers-illustration" aria-hidden="true">
									<div class="flower-bouquet">
										<span class="flower-stem flower-stem-left"></span>
										<span class="flower-stem flower-stem-center"></span>
										<span class="flower-stem flower-stem-right"></span>
										<span class="flower-stem flower-stem-inner-left"></span>
										<span class="flower-stem flower-stem-inner-right"></span>
										<span class="flower-leaf flower-leaf-left"></span>
										<span class="flower-leaf flower-leaf-right"></span>
										<span class="flower-leaf flower-leaf-inner-left"></span>
										<span class="flower-leaf flower-leaf-inner-right"></span>
										<div class="flower-bloom flower-bloom-left">
											<span></span><span></span><span></span><span></span><span></span><span
											></span><i></i>
										</div>
										<div class="flower-bloom flower-bloom-center">
											<span></span><span></span><span></span><span></span><span></span><span
											></span><i></i>
										</div>
										<div class="flower-bloom flower-bloom-right">
											<span></span><span></span><span></span><span></span><span></span><span
											></span><i></i>
										</div>
										<div class="flower-bloom flower-bloom-inner-left">
											<span></span><span></span><span></span><span></span><span></span><span
											></span><i></i>
										</div>
										<div class="flower-bloom flower-bloom-inner-right">
											<span></span><span></span><span></span><span></span><span></span><span
											></span><i></i>
										</div>
										<div class="bouquet-wrap"></div>
										<div class="bouquet-bow"><span></span><span></span><i></i></div>
									</div>
								</div>
							{:else if openedMessage.giftType === 'love-note'}
								<div class="gift-illustration note-illustration" aria-hidden="true">
									<div class="note-envelope"><span></span></div>
									<div class="note-paper"><span>♥</span></div>
								</div>
							{:else if openedMessage.giftType === 'voucher'}
								<div class="gift-illustration voucher-illustration" aria-hidden="true">
									<div class="voucher-ticket">
										<span class="voucher-heart">♥</span>
										<span class="voucher-title">ÖLELÉS</span>
										<span class="voucher-subtitle">EGY KÖZÖS PILLANAT</span>
										<span class="voucher-cut"></span>
									</div>
								</div>
							{:else}
								<div class="gift-illustration custom-illustration" aria-hidden="true">
									<div class="gift-box">
										<div class="gift-box-body"><span class="gift-box-ribbon"></span></div>
										<div class="gift-lid"><span></span></div>
										<div class="gift-bow"><span></span><span></span><i></i></div>
									</div>
								</div>
							{/if}
						</div>
						<p class="gift-message type-gift-message" aria-live="polite">
							{openedMessage.body}
						</p>
					</div>
				{/if}
			</div>
		{/if}
	</Dialog>
</div>

<style>
	.christmas-experience {
		--pine: #173a32;
		--pine-light: #24564a;
		--wine: #793b49;
		--wine-deep: #542b36;
		--champagne: #c6a66b;
		--ivory: #fffaf1;
		--muted: #716e67;
		display: grid;
		gap: 1.1rem;
		color: #262b28;
	}
	.christmas-hero {
		position: relative;
		display: grid;
		grid-template-columns: minmax(0, 1fr) 250px;
		gap: 1rem 2.25rem;
		overflow: hidden;
		padding: clamp(1.25rem, 3vw, 2rem);
		border: 1px solid rgba(198, 166, 107, 0.32);
		border-radius: 1.35rem;
		background:
			radial-gradient(ellipse at 86% 20%, rgba(198, 166, 107, 0.17), transparent 16rem),
			linear-gradient(120deg, #12372f, #1d453a 65%, #264f42);
		box-shadow: 0 16px 38px rgba(23, 58, 50, 0.12);
		color: var(--ivory);
	}
	.hero-copy {
		z-index: 1;
		align-self: center;
		max-width: 39rem;
	}
	.eyebrow,
	.feature-heading p {
		margin: 0;
		color: #dec996;
		font-size: 0.68rem;
		font-weight: 750;
		letter-spacing: 0.13em;
		text-transform: uppercase;
	}
	.hero-copy h2 {
		max-width: 35rem;
		margin: 0.55rem 0 0.45rem;
		color: var(--ivory);
		font-family: 'Lora', Georgia, serif;
		font-size: clamp(1.65rem, 3.2vw, 2.45rem);
		font-weight: 500;
		line-height: 1.14;
	}
	.hero-description {
		max-width: 37rem;
		margin: 0;
		color: rgba(255, 250, 241, 0.78);
		font-size: 0.9rem;
		line-height: 1.65;
	}
	.hero-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem;
		margin-top: 1.1rem;
	}
	.primary-action {
		display: inline-flex;
		min-height: 42px;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		border: 0;
		border-radius: 0.75rem;
		padding: 0.65rem 0.95rem;
		background: var(--wine);
		color: white;
		font: inherit;
		font-size: 0.82rem;
		font-weight: 700;
		text-decoration: none;
		cursor: pointer;
		transition:
			background 0.18s ease,
			transform 0.18s ease,
			box-shadow 0.18s ease;
	}
	.primary-action:hover:not(:disabled) {
		transform: translateY(-1px);
		background: var(--wine-deep);
		box-shadow: 0 7px 18px rgba(84, 43, 54, 0.2);
	}
	.primary-action:disabled {
		opacity: 0.52;
		cursor: not-allowed;
	}
	.hero-actions .primary-action {
		background: #d3b77f;
		color: #253a30;
	}
	.hero-actions .primary-action:hover:not(:disabled),
	.hero-actions .primary-action:focus-visible:not(:disabled) {
		background: #e2c98e;
		color: #1d3129;
		box-shadow: 0 7px 18px rgba(18, 38, 29, 0.3);
	}
	.hero-art {
		position: relative;
		z-index: 1;
		display: grid;
		align-content: center;
		justify-items: center;
		min-height: 310px;
		overflow: hidden;
		border: 1px solid rgba(255, 250, 241, 0.18);
		border-radius: 8rem 8rem 1.25rem 1.25rem;
		background:
			radial-gradient(ellipse at 50% 36%, rgba(201, 224, 203, 0.19), transparent 58%),
			linear-gradient(180deg, rgba(255, 255, 255, 0.075), rgba(7, 28, 23, 0.22));
		box-shadow: inset 0 1px rgba(255, 255, 255, 0.12);
	}
	.hero-art::before,
	.hero-art::after {
		position: absolute;
		border: 1px solid rgba(229, 206, 158, 0.2);
		border-radius: 50%;
		content: '';
		pointer-events: none;
	}
	.hero-art::before {
		width: 220px;
		height: 220px;
	}
	.hero-art::after {
		width: 246px;
		height: 246px;
		opacity: 0.55;
	}
	.hero-art :global(.globe) {
		position: relative;
		z-index: 1;
		margin-top: 0.4rem;
	}
	.tree-action {
		position: relative;
		z-index: 1;
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		margin-top: 0.75rem;
		border: 1px solid rgba(229, 206, 158, 0.32);
		border-radius: 999px;
		padding: 0.42rem 0.72rem;
		background: rgba(9, 29, 24, 0.3);
		color: #f0dba9;
		font: inherit;
		font-size: 0.67rem;
		cursor: pointer;
		transition:
			background 0.18s ease,
			border-color 0.18s ease;
	}
	.tree-action:hover:not(:disabled) {
		border-color: rgba(229, 206, 158, 0.65);
		background: rgba(9, 29, 24, 0.55);
	}
	.tree-action:disabled {
		opacity: 0.55;
		cursor: wait;
	}
	.progress-panel {
		grid-column: 1 / -1;
		padding-top: 0.85rem;
		border-top: 1px solid rgba(255, 250, 241, 0.18);
	}
	.progress-copy {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
		align-items: center;
		font-size: 0.76rem;
	}
	.progress-copy div {
		display: flex;
		gap: 0.7rem;
		align-items: baseline;
	}
	.progress-copy span {
		color: rgba(255, 250, 241, 0.64);
		font-size: 0.72rem;
	}
	.progress-percent {
		color: #e5ce9e;
	}
	.progress-track {
		height: 6px;
		margin-top: 0.55rem;
		overflow: hidden;
		border-radius: 5px;
		background: rgba(255, 255, 255, 0.17);
	}
	.progress-track span {
		display: block;
		height: 100%;
		border-radius: inherit;
		background: linear-gradient(90deg, #d5b875, #f1dfb3);
		transition: width 0.4s ease;
	}
	.countdown-wrap :global(.countdown) {
		border-color: rgba(229, 206, 158, 0.35);
		background: rgba(255, 255, 255, 0.1);
		color: var(--ivory);
	}
	.countdown-wrap :global(.countdown span) {
		color: #e5ce9e;
	}
	.countdown-wrap :global(small) {
		color: rgba(255, 250, 241, 0.8);
	}
	.experience-nav {
		display: flex;
		gap: 0.3rem;
		overflow-x: auto;
		padding: 0.3rem;
		border: 1px solid #e8e1d4;
		border-radius: 0.9rem;
		background: #fffdf8;
		scrollbar-width: thin;
	}
	.experience-nav button {
		display: inline-flex;
		flex: 0 0 auto;
		align-items: center;
		justify-content: center;
		gap: 0.42rem;
		min-height: 40px;
		border: 0;
		border-radius: 0.65rem;
		padding: 0.55rem 0.78rem;
		background: transparent;
		color: #686a62;
		font: inherit;
		font-size: 0.75rem;
		font-weight: 650;
		cursor: pointer;
		transition:
			background 0.16s ease,
			color 0.16s ease;
	}
	.experience-nav button:hover {
		background: #f3efe6;
		color: var(--pine);
	}
	.experience-nav button.active {
		background: var(--pine);
		color: white;
	}
	.experience-nav .nav-badge {
		display: inline-grid;
		min-width: 1.15rem;
		height: 1.15rem;
		place-items: center;
		border-radius: 999px;
		padding: 0 0.3rem;
		background: #b33156;
		color: #fff;
		font-size: 0.65rem;
		font-weight: 750;
		line-height: 1;
	}
	.overview-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0.9rem;
	}
	.feature-card {
		min-width: 0;
		border: 1px solid #e9e2d5;
		border-radius: 1rem;
		padding: 1.15rem;
		background: #fffdf8;
		box-shadow: 0 6px 20px rgba(42, 40, 31, 0.045);
	}
	.feature-heading {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.7rem;
	}
	.feature-heading > div {
		display: flex;
		min-width: 0;
		align-items: center;
		gap: 0.65rem;
	}
	.feature-heading h3 {
		margin: 0.12rem 0 0;
		color: var(--pine);
		font-family: 'Lora', Georgia, serif;
		font-size: 1.18rem;
		font-weight: 600;
	}
	.feature-heading p {
		color: #9c8050;
		font-size: 0.61rem;
		letter-spacing: 0.08em;
	}
	.feature-icon {
		display: grid;
		width: 38px;
		height: 38px;
		flex: 0 0 38px;
		place-items: center;
		border: 1px solid #e5d7b9;
		border-radius: 0.75rem;
		background: #f8f1e2;
		color: #8d7449;
	}
	.feature-icon.rose {
		border-color: #e8d6d4;
		background: #f7ece9;
		color: var(--wine);
	}
	.feature-description {
		margin: 0.75rem 0;
		color: var(--muted);
		font-size: 0.82rem;
		line-height: 1.55;
	}
	.count-pill,
	.status-pill {
		display: inline-flex;
		flex: 0 0 auto;
		align-items: center;
		border: 1px solid #e5ddcd;
		border-radius: 99px;
		padding: 0.3rem 0.55rem;
		color: #777064;
		background: #faf6ec;
		font-size: 0.65rem;
		font-weight: 650;
	}
	.status-pill {
		border-color: #d3e2d6;
		color: #42644e;
		background: #eff6ef;
	}
	.advent-preview {
		display: grid;
		grid-template-columns: repeat(6, minmax(0, 1fr));
		gap: 0.42rem;
		margin: 0.9rem 0;
	}
	.advent-preview button,
	.advent-grid button {
		display: grid;
		place-content: center;
		gap: 0.1rem;
		min-height: 48px;
		border: 1px solid #e4d7ba;
		border-radius: 0.7rem;
		background: linear-gradient(145deg, #fffaf0, #f4ead6);
		color: #745f3e;
		font: inherit;
		font-family: 'Lora', Georgia, serif;
		font-weight: 700;
		cursor: pointer;
		transition:
			transform 0.18s ease,
			border-color 0.18s ease,
			background 0.18s ease;
	}
	.advent-preview button:hover:not(:disabled),
	.advent-grid button:hover:not(:disabled) {
		transform: translateY(-2px);
		border-color: #c6a66b;
	}
	.advent-preview button.opened,
	.advent-grid button.opened {
		border-color: #b7cfc0;
		background: #eaf2eb;
		color: var(--pine);
	}
	.advent-preview button.locked,
	.advent-grid button.locked {
		background: #f2f0eb;
		color: #aaa69c;
		cursor: pointer;
	}
	.text-action {
		border: 0;
		padding: 0.35rem 0;
		background: transparent;
		color: var(--wine);
		font: inherit;
		font-size: 0.76rem;
		font-weight: 700;
		cursor: pointer;
	}
	.challenge-open-action {
		display: block;
		width: fit-content;
		margin-top: 0.75rem;
	}
	.text-action span {
		margin-left: 0.25rem;
	}
	.surprise-note {
		display: flex;
		gap: 0.6rem;
		margin: 0.75rem 0;
		border: 1px solid #e7d9b8;
		border-radius: 0.8rem;
		padding: 0.8rem;
		background: #fbf5e8;
		color: #806b43;
	}
	.surprise-note p {
		margin: 0.25rem 0 0;
		color: #625e54;
		font-size: 0.84rem;
		line-height: 1.5;
	}
	.advent-gift-reveal {
		text-align: center;
	}
	.gift-stage {
		position: relative;
		display: grid;
		height: 220px;
		place-items: end center;
		margin: -0.5rem auto 0;
		overflow: hidden;
		perspective: 700px;
	}
	.gift-visual-stage {
		position: relative;
		display: grid;
		width: min(100%, 230px);
		height: 180px;
		place-items: center;
	}
	.reveal-sparkles {
		position: absolute;
		z-index: 8;
		inset: 0;
		pointer-events: none;
	}
	.reveal-sparkles span {
		position: absolute;
		color: #e4c47f;
		font-size: 1.15rem;
		line-height: 1;
		text-shadow: 0 0 10px rgba(230, 199, 133, 0.65);
		opacity: 0;
		animation: reveal-sparkle-twinkle 1.8s ease-in-out infinite;
	}
	.reveal-sparkles span:nth-child(1) {
		top: 17%;
		left: 9%;
	}
	.reveal-sparkles span:nth-child(2) {
		top: 31%;
		right: 8%;
		color: #ef9eb4;
		animation-delay: 450ms;
	}
	.reveal-sparkles span:nth-child(3) {
		bottom: 24%;
		left: 15%;
		animation-delay: 900ms;
	}
	.reveal-sparkles span:nth-child(4) {
		right: 16%;
		bottom: 14%;
		color: #ef9eb4;
		animation-delay: 1.35s;
	}
	@keyframes reveal-sparkle-twinkle {
		0%,
		100% {
			opacity: 0;
			transform: scale(0.35) rotate(-25deg);
		}
		45%,
		65% {
			opacity: 1;
			transform: scale(1) rotate(10deg);
		}
	}
	.gift-box {
		position: relative;
		width: 132px;
		height: 112px;
		margin: 0 auto 0.5rem;
	}
	.gift-box-body {
		position: absolute;
		bottom: 0;
		left: 8px;
		width: 116px;
		height: 78px;
		overflow: hidden;
		border: 1px solid rgba(111, 53, 66, 0.22);
		border-radius: 0.65rem;
		background: linear-gradient(145deg, #c36e73, #8b3c4d);
		box-shadow: 0 10px 20px rgba(84, 43, 54, 0.2);
	}
	.gift-box-ribbon {
		position: absolute;
		top: 0;
		bottom: 0;
		left: 50%;
		width: 18px;
		background: linear-gradient(90deg, #dbb777, #f3d89c, #c79c5e);
		transform: translateX(-50%);
		animation: ribbon-release 350ms 280ms ease-in forwards;
	}
	.gift-lid {
		position: absolute;
		top: 22px;
		left: 0;
		z-index: 2;
		width: 132px;
		height: 25px;
		border: 1px solid rgba(111, 53, 66, 0.2);
		border-radius: 0.55rem;
		background: linear-gradient(180deg, #d98b83, #b85c68);
		box-shadow: 0 5px 9px rgba(84, 43, 54, 0.18);
		transform-origin: 50% 100%;
		transform-style: preserve-3d;
		animation: gift-lid-unfold 900ms 150ms cubic-bezier(0.2, 0.75, 0.25, 1) forwards;
	}
	.gift-lid span {
		position: absolute;
		top: 0;
		bottom: 0;
		left: 50%;
		width: 18px;
		background: linear-gradient(90deg, #dbb777, #f3d89c, #c79c5e);
		transform: translateX(-50%);
		animation: ribbon-release 280ms 220ms ease-in forwards;
	}
	.gift-bow {
		position: absolute;
		top: 2px;
		left: 50%;
		z-index: 3;
		width: 58px;
		height: 28px;
		transform: translateX(-50%);
		animation: bow-release 550ms 120ms ease-in forwards;
	}
	.gift-bow span {
		position: absolute;
		top: 4px;
		width: 27px;
		height: 18px;
		border: 5px solid #e8c984;
		border-radius: 50% 50% 0 50%;
	}
	.gift-bow span:first-child {
		left: 2px;
		transform: rotate(25deg);
	}
	.gift-bow span:nth-child(2) {
		right: 2px;
		border-radius: 50% 50% 50% 0;
		transform: rotate(-25deg);
	}
	.gift-bow i {
		position: absolute;
		top: 10px;
		left: 24px;
		width: 10px;
		height: 10px;
		border-radius: 50%;
		background: #f0d99e;
	}
	.gift-message {
		position: absolute;
		z-index: 4;
		bottom: 6.3rem;
		left: 50%;
		width: min(280px, calc(100% - 1rem));
		max-height: min(35vh, 12rem);
		overflow-y: auto;
		border: 1px solid #e8d6ad;
		border-radius: 0.9rem;
		padding: 0.8rem 1rem;
		background: linear-gradient(145deg, #fffaf1, #f3e5c7);
		box-shadow: 0 12px 26px rgba(48, 37, 28, 0.2);
		color: #342b2c;
		font-size: 0.9rem;
		line-height: 1.6;
		overflow-wrap: anywhere;
		white-space: pre-wrap;
		opacity: 0;
		transform: translate(-50%, 62px) scale(0.82);
		animation: gift-message-pop 700ms 1050ms cubic-bezier(0.18, 0.82, 0.25, 1) forwards;
	}
	.gift-type-stage {
		display: grid;
		justify-items: center;
		gap: 0.8rem;
		padding: 0.25rem 0 0.5rem;
	}
	.gift-illustration {
		position: relative;
		display: grid;
		width: min(100%, 230px);
		height: 150px;
		place-items: center;
		overflow: hidden;
	}
	.type-gift-message {
		position: relative;
		bottom: auto;
		left: auto;
		width: min(340px, calc(100% - 1rem));
		margin: 0 auto;
		transform: translateY(14px) scale(0.96);
		animation: gift-message-rise 650ms 700ms cubic-bezier(0.18, 0.82, 0.25, 1) forwards;
	}
	@keyframes gift-message-rise {
		to {
			opacity: 1;
			transform: translateY(0) scale(1);
		}
	}
	.chocolate-illustration {
		overflow: visible;
		perspective: 600px;
	}
	.chocolate-bar {
		position: relative;
		z-index: 1;
		display: grid;
		width: 116px;
		height: 72px;
		grid-template-columns: repeat(3, 1fr);
		grid-template-rows: repeat(2, 1fr);
		gap: 4px;
		border: 3px solid #613328;
		border-radius: 0.65rem;
		padding: 6px;
		background: linear-gradient(145deg, #7a422f, #45251f);
		box-shadow: 0 12px 20px rgba(58, 31, 25, 0.25);
		opacity: 0;
		transform: rotate(-8deg) scale(0.7);
		animation: chocolate-reveal 850ms 100ms cubic-bezier(0.18, 0.82, 0.25, 1) forwards;
	}
	.chocolate-bar span {
		border: 1px solid rgba(255, 227, 194, 0.24);
		border-radius: 0.28rem;
		background: linear-gradient(145deg, #9c6245, #68402f);
		box-shadow:
			inset 0 2px 3px rgba(255, 235, 210, 0.16),
			inset 0 -3px 4px rgba(40, 20, 15, 0.28);
	}
	.chocolate-foil {
		position: absolute;
		z-index: 2;
		top: 50%;
		width: 48px;
		height: 64px;
		border: 1px solid #d5b05c;
		border-radius: 0.35rem;
		background: repeating-linear-gradient(135deg, #f8e4a5 0 5px, #eacb78 5px 9px);
		box-shadow: 0 6px 12px rgba(82, 62, 25, 0.16);
		opacity: 0;
	}
	.foil-left {
		left: 34px;
		animation: chocolate-foil-left 700ms 300ms ease-out forwards;
	}
	.foil-right {
		right: 34px;
		animation: chocolate-foil-right 700ms 300ms ease-out forwards;
	}
	@keyframes chocolate-reveal {
		55% {
			opacity: 1;
			transform: rotate(5deg) scale(1.08);
		}
		to {
			opacity: 1;
			transform: rotate(-5deg) scale(1);
		}
	}
	@keyframes chocolate-foil-left {
		0% {
			opacity: 0;
			transform: translate(24px, -50%) rotate(18deg) scale(0.7);
		}
		45% {
			opacity: 1;
		}
		to {
			opacity: 1;
			transform: translate(-18px, -50%) rotate(-22deg);
		}
	}
	@keyframes chocolate-foil-right {
		0% {
			opacity: 0;
			transform: translate(-24px, -50%) rotate(-18deg) scale(0.7);
		}
		45% {
			opacity: 1;
		}
		to {
			opacity: 1;
			transform: translate(18px, -50%) rotate(22deg);
		}
	}
	.teddy-illustration {
		overflow: visible;
	}
	.teddy-bear {
		position: relative;
		width: 132px;
		height: 138px;
		transform: translateY(35px) scale(0.65) rotate(-8deg);
		opacity: 0;
		animation: teddy-reveal 1050ms 100ms cubic-bezier(0.2, 0.8, 0.25, 1) forwards;
	}
	.teddy-ear,
	.teddy-arm,
	.teddy-foot,
	.teddy-head,
	.teddy-body {
		position: absolute;
		border: 1px solid rgba(91, 52, 35, 0.18);
		background: linear-gradient(145deg, #d19a68, #a96843);
		box-shadow:
			inset 0 3px 5px rgba(255, 228, 190, 0.24),
			0 4px 8px rgba(74, 44, 30, 0.12);
	}
	.teddy-ear {
		top: 7px;
		z-index: 1;
		width: 34px;
		height: 36px;
		border-radius: 50%;
	}
	.teddy-ear::after {
		position: absolute;
		inset: 8px;
		border-radius: inherit;
		background: #e7b5a2;
		content: '';
	}
	.teddy-ear-left {
		left: 25px;
	}
	.teddy-ear-right {
		right: 25px;
	}
	.teddy-head {
		top: 17px;
		left: 30px;
		z-index: 3;
		width: 72px;
		height: 68px;
		border-radius: 48%;
	}
	.teddy-body {
		bottom: 7px;
		left: 37px;
		z-index: 2;
		width: 58px;
		height: 58px;
		border-radius: 48% 48% 42% 42%;
	}
	.teddy-arm {
		top: 79px;
		z-index: 1;
		width: 30px;
		height: 38px;
		border-radius: 50%;
	}
	.teddy-arm-left {
		left: 17px;
		transform: rotate(28deg);
	}
	.teddy-arm-right {
		right: 17px;
		transform: rotate(-28deg);
	}
	.teddy-foot {
		bottom: 0;
		z-index: 1;
		width: 38px;
		height: 27px;
		border-radius: 50%;
	}
	.teddy-foot-left {
		left: 27px;
	}
	.teddy-foot-right {
		right: 27px;
	}
	.teddy-eye {
		position: absolute;
		top: 27px;
		width: 6px;
		height: 8px;
		border-radius: 50%;
		background: #3c2924;
	}
	.teddy-eye-left {
		left: 20px;
	}
	.teddy-eye-right {
		right: 20px;
	}
	.teddy-muzzle {
		position: absolute;
		top: 39px;
		left: 25px;
		width: 22px;
		height: 16px;
		border-radius: 50%;
		background: #edc9a8;
	}
	.teddy-nose {
		position: absolute;
		top: 41px;
		left: 33px;
		z-index: 1;
		width: 7px;
		height: 6px;
		border-radius: 50%;
		background: #4a2d29;
	}
	.teddy-heart {
		position: absolute;
		top: 21px;
		left: 24px;
		width: 9px;
		height: 9px;
		border-radius: 1px 1px 2px;
		background: #c85675;
		box-shadow: 0 1px 2px rgba(79, 37, 46, 0.22);
		transform: rotate(-45deg);
	}
	.teddy-heart::before,
	.teddy-heart::after {
		position: absolute;
		width: 9px;
		height: 9px;
		border-radius: 50%;
		background: inherit;
		content: '';
	}
	.teddy-heart::before {
		top: -4px;
		left: 0;
	}
	.teddy-heart::after {
		top: 0;
		left: 4px;
	}
	@keyframes teddy-reveal {
		55% {
			opacity: 1;
			transform: translateY(-7px) scale(1.04) rotate(5deg);
		}
		75% {
			transform: translateY(2px) scale(0.98) rotate(-3deg);
		}
		to {
			opacity: 1;
			transform: translateY(0) scale(1) rotate(0);
		}
	}
	.flowers-illustration {
		height: 180px;
		overflow: visible;
		isolation: isolate;
	}
	.flowers-illustration::before {
		position: absolute;
		top: 12px;
		left: 50%;
		width: 136px;
		height: 136px;
		border-radius: 50%;
		background: radial-gradient(circle, rgba(246, 190, 204, 0.3), rgba(246, 190, 204, 0) 70%);
		content: '';
		opacity: 0;
		transform: translateX(-50%) scale(0.7);
		animation: bouquet-glow 1.2s 150ms ease-out forwards;
	}
	.flower-bouquet {
		position: absolute;
		bottom: 0;
		left: 50%;
		width: 190px;
		height: 175px;
		transform: translateX(-50%);
	}
	.flower-stem {
		position: absolute;
		bottom: 38px;
		z-index: 1;
		width: 6px;
		height: var(--stem-height, 84px);
		border-radius: 99px;
		background: linear-gradient(90deg, #47734c, #78a463 58%, #91b077);
		transform-origin: bottom center;
		transform: rotate(var(--stem-rotation, 0deg)) scaleY(0);
		animation: flower-stem-grow 750ms var(--stem-delay, 120ms) cubic-bezier(0.2, 0.75, 0.25, 1) both;
	}
	.flower-stem-left {
		left: 46px;
		--stem-rotation: -19deg;
		--stem-height: 87px;
	}
	.flower-stem-center {
		left: 92px;
		--stem-height: 105px;
		--stem-delay: 80ms;
	}
	.flower-stem-right {
		right: 44px;
		--stem-rotation: 19deg;
		--stem-height: 88px;
		--stem-delay: 180ms;
	}
	.flower-stem-inner-left {
		left: 69px;
		--stem-rotation: -8deg;
		--stem-height: 74px;
		--stem-delay: 260ms;
	}
	.flower-stem-inner-right {
		right: 68px;
		--stem-rotation: 8deg;
		--stem-height: 75px;
		--stem-delay: 320ms;
	}
	.flower-leaf {
		position: absolute;
		z-index: 2;
		width: 31px;
		height: 15px;
		border-radius: 100% 0 100% 0;
		background: linear-gradient(135deg, #a5c17a, #588152 72%);
		box-shadow: inset 1px 2px 2px rgba(255, 255, 255, 0.22);
		transform: rotate(var(--leaf-rotation, 0deg)) scale(0);
		transform-origin: center;
		animation: flower-leaf-open 520ms var(--leaf-delay, 430ms) ease-out both;
	}
	.flower-leaf-left {
		bottom: 62px;
		left: 31px;
		--leaf-rotation: -30deg;
	}
	.flower-leaf-right {
		right: 28px;
		bottom: 74px;
		--leaf-rotation: 34deg;
		--leaf-delay: 520ms;
	}
	.flower-leaf-inner-left {
		bottom: 48px;
		left: 63px;
		width: 24px;
		--leaf-rotation: -40deg;
		--leaf-delay: 610ms;
	}
	.flower-leaf-inner-right {
		right: 59px;
		bottom: 51px;
		width: 24px;
		--leaf-rotation: 38deg;
		--leaf-delay: 680ms;
	}
	.flower-bloom {
		--bloom-color: #e77da0;
		position: absolute;
		z-index: 3;
		width: 42px;
		height: 42px;
		transform: scale(0.1) rotate(-30deg);
		opacity: 0;
		animation:
			flower-open 780ms var(--bloom-delay, 360ms) cubic-bezier(0.18, 0.82, 0.25, 1) both,
			flower-sway 3.4s 1.65s ease-in-out infinite;
	}
	.flower-bloom-left {
		top: 39px;
		left: 22px;
		--bloom-color: #f08eaa;
		--bloom-delay: 460ms;
	}
	.flower-bloom-center {
		top: 4px;
		left: 75px;
		--bloom-color: #f2b94f;
		--bloom-delay: 360ms;
	}
	.flower-bloom-right {
		top: 38px;
		right: 18px;
		--bloom-color: #c87db4;
		--bloom-delay: 540ms;
	}
	.flower-bloom-inner-left {
		top: 69px;
		left: 48px;
		width: 36px;
		height: 36px;
		--bloom-color: #e88c78;
		--bloom-delay: 650ms;
	}
	.flower-bloom-inner-right {
		top: 66px;
		right: 43px;
		width: 36px;
		height: 36px;
		--bloom-color: #e89cae;
		--bloom-delay: 740ms;
	}
	.flower-bloom span {
		position: absolute;
		top: 2px;
		left: 15px;
		width: 12px;
		height: 20px;
		border-radius: 50%;
		background: linear-gradient(145deg, #fff1d2, var(--bloom-color) 45%);
		box-shadow:
			inset 1px 2px 3px rgba(255, 255, 255, 0.5),
			0 2px 3px rgba(80, 46, 48, 0.12);
		transform-origin: 50% 19px;
	}
	.flower-bloom span:nth-child(2) {
		transform: rotate(60deg);
	}
	.flower-bloom span:nth-child(3) {
		transform: rotate(120deg);
	}
	.flower-bloom span:nth-child(4) {
		transform: rotate(180deg);
	}
	.flower-bloom span:nth-child(5) {
		transform: rotate(240deg);
	}
	.flower-bloom span:nth-child(6) {
		transform: rotate(300deg);
	}
	.flower-bloom i {
		position: absolute;
		top: 15px;
		left: 15px;
		z-index: 1;
		width: 13px;
		height: 13px;
		border: 2px solid rgba(255, 255, 255, 0.65);
		border-radius: 50%;
		background: radial-gradient(circle at 35% 30%, #fff4bd, #edb748);
		box-shadow: 0 1px 3px rgba(70, 47, 21, 0.2);
	}
	.bouquet-wrap {
		position: absolute;
		bottom: 0;
		left: 50%;
		z-index: 4;
		width: 128px;
		height: 69px;
		border: 1px solid rgba(168, 88, 114, 0.25);
		border-radius: 12px 12px 30px 30px;
		background: linear-gradient(105deg, #f7d8dc 0 36%, #eeafbf 37% 62%, #d77f9b 63%);
		clip-path: polygon(0 0, 100% 0, 72% 100%, 28% 100%);
		filter: drop-shadow(0 6px 6px rgba(88, 48, 60, 0.16));
		transform: translateX(-50%) translateY(16px) scaleY(0.55);
		transform-origin: top center;
		opacity: 0;
		animation: bouquet-wrap-rise 700ms 680ms cubic-bezier(0.18, 0.82, 0.25, 1) forwards;
	}
	.bouquet-wrap::before {
		position: absolute;
		inset: 0;
		background: linear-gradient(
			105deg,
			transparent 38%,
			rgba(255, 255, 255, 0.35) 39% 43%,
			transparent 44%
		);
		clip-path: polygon(0 0, 100% 0, 72% 100%, 28% 100%);
		content: '';
	}
	.bouquet-bow {
		position: absolute;
		bottom: 24px;
		left: 50%;
		z-index: 6;
		width: 42px;
		height: 20px;
		transform: translateX(-50%) scale(0);
		animation: bouquet-bow-pop 480ms 1.05s cubic-bezier(0.18, 0.82, 0.25, 1) forwards;
	}
	.bouquet-bow span {
		position: absolute;
		top: 3px;
		width: 19px;
		height: 13px;
		border: 1px solid rgba(255, 255, 255, 0.45);
		border-radius: 80% 45% 80% 45%;
		background: linear-gradient(145deg, #d77491, #a94366);
		box-shadow: 0 2px 3px rgba(91, 42, 59, 0.2);
	}
	.bouquet-bow span:first-child {
		left: 1px;
		transform: rotate(25deg);
	}
	.bouquet-bow span:nth-child(2) {
		right: 1px;
		transform: scaleX(-1) rotate(25deg);
	}
	.bouquet-bow i {
		position: absolute;
		top: 7px;
		left: 17px;
		width: 9px;
		height: 9px;
		border: 1px solid rgba(255, 255, 255, 0.55);
		border-radius: 50%;
		background: #f0bfce;
		box-shadow: 0 1px 3px rgba(91, 42, 59, 0.25);
	}
	@keyframes bouquet-bow-pop {
		65% {
			transform: translateX(-50%) scale(1.16);
		}
		to {
			transform: translateX(-50%) scale(1);
		}
	}
	@keyframes flower-stem-grow {
		from {
			transform: rotate(var(--stem-rotation, 0deg)) scaleY(0);
		}
		to {
			transform: rotate(var(--stem-rotation, 0deg)) scaleY(1);
		}
	}
	@keyframes flower-leaf-open {
		from {
			opacity: 0;
			transform: rotate(var(--leaf-rotation, 0deg)) scale(0);
		}
		to {
			opacity: 1;
			transform: rotate(var(--leaf-rotation, 0deg)) scale(1);
		}
	}
	@keyframes flower-open {
		0% {
			opacity: 0;
			transform: scale(0.1) rotate(-30deg);
		}
		65% {
			opacity: 1;
			transform: scale(1.16) rotate(7deg);
		}
		100% {
			opacity: 1;
			transform: scale(1) rotate(0);
		}
	}
	@keyframes flower-sway {
		0%,
		100% {
			transform: scale(1) rotate(0);
		}
		50% {
			transform: scale(1) rotate(4deg);
		}
	}
	@keyframes bouquet-wrap-rise {
		0% {
			opacity: 0;
			transform: translateX(-50%) translateY(16px) scaleY(0.55);
		}
		65% {
			opacity: 1;
			transform: translateX(-50%) translateY(-3px) scaleY(1.04);
		}
		100% {
			opacity: 1;
			transform: translateX(-50%) translateY(0) scaleY(1);
		}
	}
	@keyframes bouquet-glow {
		to {
			opacity: 1;
			transform: translateX(-50%) scale(1);
		}
	}
	.note-envelope {
		position: absolute;
		bottom: 22px;
		z-index: 2;
		width: 132px;
		height: 82px;
		border: 1px solid #d58e9e;
		border-radius: 8px;
		background: linear-gradient(145deg, #f6c8d0, #e9a6b5);
		box-shadow: 0 10px 18px rgba(97, 45, 59, 0.16);
		animation: note-envelope-arrive 650ms 300ms ease-out both;
	}
	.note-envelope::before {
		position: absolute;
		inset: 0;
		background: linear-gradient(145deg, #f9dbe0, #e5a0ae);
		clip-path: polygon(0 0, 50% 58%, 100% 0);
		content: '';
	}
	.note-envelope span {
		position: absolute;
		inset: 0;
		z-index: 1;
		border-radius: inherit;
		background:
			linear-gradient(35deg, #e9a6b5 49%, transparent 50%),
			linear-gradient(-35deg, #f2bdc7 49%, transparent 50%);
		clip-path: polygon(0 35%, 50% 72%, 100% 35%, 100% 100%, 0 100%);
	}
	.note-paper {
		position: absolute;
		top: 21px;
		z-index: 1;
		display: grid;
		width: 90px;
		height: 72px;
		place-items: center;
		border: 1px solid #f0d7b0;
		border-radius: 6px;
		background: linear-gradient(145deg, #fffdf6, #f9edda);
		box-shadow: 0 4px 10px rgba(81, 57, 42, 0.13);
		color: #c34f70;
		font-size: 1.5rem;
		opacity: 0;
		animation: note-unfold 800ms 500ms cubic-bezier(0.2, 0.75, 0.25, 1) forwards;
	}
	@keyframes note-envelope-arrive {
		from {
			opacity: 0;
			transform: translateY(24px) rotate(-8deg);
		}
		to {
			opacity: 1;
			transform: translateY(0) rotate(0);
		}
	}
	@keyframes note-unfold {
		to {
			opacity: 1;
			transform: translateY(-28px) rotate(3deg);
		}
	}
	.voucher-ticket {
		position: relative;
		display: grid;
		width: 184px;
		height: 98px;
		align-content: center;
		justify-items: center;
		gap: 4px;
		border: 2px dashed #b88748;
		border-radius: 12px;
		background: linear-gradient(135deg, #fff5d9, #f3d9a1);
		box-shadow: 0 12px 20px rgba(75, 55, 27, 0.17);
		color: #745230;
		transform: rotate(-7deg) scale(0.65);
		opacity: 0;
		animation: voucher-arrive 800ms 120ms cubic-bezier(0.18, 0.82, 0.25, 1) forwards;
	}
	.voucher-heart {
		color: #b94f6b;
		font-size: 1.15rem;
		line-height: 1;
	}
	.voucher-title {
		font-family: 'Lora', Georgia, serif;
		font-size: 1rem;
		font-weight: 700;
		letter-spacing: 0.1em;
	}
	.voucher-subtitle {
		font-size: 0.55rem;
		font-weight: 700;
		letter-spacing: 0.08em;
	}
	.voucher-cut {
		position: absolute;
		top: 0;
		right: 27px;
		bottom: 0;
		border-left: 1px dashed rgba(116, 82, 48, 0.45);
	}
	@keyframes voucher-arrive {
		60% {
			opacity: 1;
			transform: rotate(4deg) scale(1.06);
		}
		to {
			opacity: 1;
			transform: rotate(-3deg) scale(1);
		}
	}
	.custom-illustration .gift-box {
		margin: 0;
	}
	@keyframes gift-lid-unfold {
		0% {
			transform: translateY(0) rotateX(0) rotateZ(0);
		}
		60% {
			transform: translate(4px, -24px) rotateX(-14deg) rotateZ(-5deg);
		}
		100% {
			transform: translate(8px, -42px) rotateX(-18deg) rotateZ(-8deg);
		}
	}
	@keyframes ribbon-release {
		to {
			opacity: 0;
			transform: translate(-50%, 12px) scaleY(0.35);
		}
	}
	@keyframes bow-release {
		to {
			opacity: 0;
			transform: translate(-30%, -48px) rotate(20deg) scale(0.75);
		}
	}
	@keyframes gift-message-pop {
		0% {
			opacity: 0;
			transform: translate(-50%, 62px) scale(0.82);
		}
		65% {
			opacity: 1;
			transform: translate(-50%, -8px) scale(1.02);
		}
		100% {
			opacity: 1;
			transform: translate(-50%, 0) scale(1);
		}
	}
	.challenge-category {
		margin: 1.1rem 0 0.35rem;
		color: #986f67;
		font-size: 0.69rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.08em;
	}
	.challenge-feature h4,
	.challenge-view h4 {
		margin: 0;
		color: var(--wine-deep);
		font-family: 'Lora', Georgia, serif;
		font-size: 1.15rem;
	}
	.partner-progress {
		display: flex;
		flex-wrap: wrap;
		gap: 0.45rem;
		margin: 0.85rem 0;
	}
	.partner-progress span {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		border: 1px solid #e4e0d7;
		border-radius: 99px;
		padding: 0.38rem 0.6rem;
		color: #77756e;
		background: #faf9f5;
		font-size: 0.68rem;
	}
	.partner-progress span.done {
		border-color: #c8dbc9;
		color: #3c674c;
		background: #eef5ed;
	}
	.challenge-history {
		margin-top: 1.35rem;
		border-top: 1px solid #e8e2d6;
		padding-top: 0.9rem;
	}
	.challenge-history summary {
		display: flex;
		align-items: center;
		gap: 0.55rem;
		color: var(--wine-deep);
		font-size: 0.86rem;
		font-weight: 700;
		cursor: pointer;
		list-style: none;
	}
	.challenge-history summary::-webkit-details-marker {
		display: none;
	}
	.challenge-history summary::after {
		margin-left: auto;
		content: '+';
		font-size: 1rem;
	}
	.challenge-history[open] summary::after {
		content: '-';
	}
	.challenge-history-list {
		display: grid;
		max-height: 32rem;
		gap: 0.6rem;
		overflow-y: auto;
		margin-top: 0.8rem;
		padding-right: 0.2rem;
	}
	.challenge-history-item {
		border: 1px solid #e9e2d5;
		border-radius: 0.8rem;
		padding: 0.8rem;
		background: #fffdf8;
	}
	.challenge-history-header,
	.challenge-history-meta {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 0.45rem;
	}
	.challenge-history-meta {
		color: #81796d;
		font-size: 0.68rem;
	}
	.challenge-history-meta time {
		font-weight: 700;
	}
	.challenge-history-status {
		margin-left: auto;
		border: 1px solid #e5ddcd;
		border-radius: 99px;
		padding: 0.25rem 0.5rem;
		color: #777064;
		background: #faf6ec;
		font-size: 0.63rem;
		font-weight: 650;
	}
	.challenge-history-status.completed {
		border-color: #c8dbc9;
		color: #3c674c;
		background: #eef5ed;
	}
	.challenge-history-item h5 {
		margin: 0.5rem 0 0.2rem;
		color: var(--wine-deep);
		font-family: 'Lora', Georgia, serif;
		font-size: 0.95rem;
	}
	.challenge-history-item > p {
		margin: 0;
		color: var(--muted);
		font-size: 0.76rem;
		line-height: 1.5;
	}
	.challenge-history-item .history-progress {
		margin: 0.6rem 0 0;
	}
	.activity-shortcut {
		display: flex;
		min-width: 0;
		align-items: center;
		gap: 0.7rem;
		border: 1px solid #e9e2d5;
		border-radius: 0.9rem;
		padding: 0.85rem;
		text-align: left;
		cursor: pointer;
		transition:
			transform 0.18s ease,
			box-shadow 0.18s ease;
	}
	.activity-shortcut:hover {
		transform: translateY(-2px);
		box-shadow: 0 8px 20px rgba(42, 40, 31, 0.08);
	}
	.gift-shortcut {
		background: linear-gradient(120deg, #f7eeea, #fffcf7);
	}
	.wish-shortcut {
		background: linear-gradient(120deg, #edf3ec, #fffcf7);
	}
	.shortcut-icon {
		display: grid;
		width: 38px;
		height: 38px;
		flex: 0 0 38px;
		place-items: center;
		border-radius: 0.7rem;
		background: #fff;
		color: var(--wine);
	}
	.wish-shortcut .shortcut-icon {
		color: var(--pine);
	}
	.activity-shortcut > span:nth-child(2) {
		display: grid;
		min-width: 0;
		gap: 0.2rem;
	}
	.activity-shortcut strong {
		color: #353a34;
		font-size: 0.78rem;
	}
	.activity-shortcut small {
		overflow: hidden;
		color: #77756e;
		font-size: 0.68rem;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.shortcut-arrow {
		margin-left: auto;
		color: #8e7853;
	}
	.full-view {
		padding: clamp(1rem, 3vw, 1.5rem);
	}
	.advent-pagination {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0.55rem;
		margin-top: 1rem;
	}
	.advent-pagination button {
		min-height: 44px;
		border: 1px solid #e4d7ba;
		border-radius: 0.7rem;
		padding: 0.55rem;
		background: #fffaf0;
		color: #745f3e;
		font: inherit;
		font-size: 0.8rem;
		font-weight: 700;
		cursor: pointer;
		transition:
			transform 0.18s ease,
			border-color 0.18s ease,
			background 0.18s ease;
	}
	.advent-pagination button:hover {
		transform: translateY(-1px);
		border-color: #c6a66b;
	}
	.advent-pagination button[aria-current='page'] {
		border-color: #b7cfc0;
		background: #eaf2eb;
		color: var(--pine);
	}
	.advent-pagination button:focus-visible {
		outline: 3px solid var(--accent-glow);
		outline-offset: 2px;
	}
	.advent-grid {
		display: grid;
		grid-template-columns: repeat(6, minmax(0, 1fr));
		gap: 0.6rem;
		margin-top: 1rem;
	}
	.advent-grid button {
		min-height: 74px;
	}
	.advent-grid button small {
		font-family: inherit;
		font-size: 0.59rem;
		font-weight: 550;
	}
	.gift-view {
		overflow: hidden;
	}
	.gift-composer {
		display: grid;
		grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
		gap: clamp(0.9rem, 2vw, 1.4rem);
		margin-top: 1.15rem;
		border: 1px solid #e8dfce;
		border-radius: 1.2rem;
		padding: clamp(0.9rem, 2vw, 1.25rem);
		background:
			radial-gradient(ellipse at 2% 2%, rgba(198, 166, 107, 0.12), transparent 19rem),
			linear-gradient(135deg, #fffdf8, #f8f4eb);
		box-shadow: 0 12px 30px rgba(66, 51, 35, 0.06);
		animation: gift-composer-enter 460ms cubic-bezier(0.2, 0.75, 0.25, 1) both;
	}
	.gift-picker {
		min-width: 0;
		margin: 0;
		border: 0;
		padding: 0;
	}
	.gift-picker legend {
		padding: 0;
		color: #343a35;
		font-size: 0.92rem;
		font-weight: 750;
	}
	.gift-picker-hint {
		margin: 0.22rem 0 0.8rem;
		color: #77746c;
		font-size: 0.72rem;
	}
	.gift-options {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0.55rem;
	}
	.gift-option {
		position: relative;
		display: grid;
		min-width: 0;
		min-height: 66px;
		grid-template-columns: 2.45rem minmax(0, 1fr) 1rem;
		align-items: center;
		gap: 0.55rem;
		border: 1px solid #e7e0d4;
		border-radius: 0.85rem;
		padding: 0.58rem;
		background: rgba(255, 255, 255, 0.76);
		cursor: pointer;
		transition:
			transform 180ms ease,
			border-color 180ms ease,
			background 180ms ease,
			box-shadow 180ms ease;
		animation: gift-option-enter 420ms cubic-bezier(0.2, 0.75, 0.25, 1) both;
	}
	.gift-option:nth-child(2) {
		animation-delay: 35ms;
	}
	.gift-option:nth-child(3) {
		animation-delay: 70ms;
	}
	.gift-option:nth-child(4) {
		animation-delay: 105ms;
	}
	.gift-option:nth-child(5) {
		animation-delay: 140ms;
	}
	.gift-option:nth-child(6) {
		animation-delay: 175ms;
	}
	.gift-option:hover {
		transform: translateY(-2px);
		border-color: #c9b486;
		box-shadow: 0 7px 16px rgba(66, 51, 35, 0.08);
	}
	.gift-option:focus-within {
		outline: 3px solid rgba(198, 166, 107, 0.26);
		outline-offset: 2px;
	}
	.gift-option.selected {
		border-color: #a8864c;
		background: linear-gradient(135deg, #fffaf0, #f6ecd8);
		box-shadow: 0 5px 15px rgba(111, 84, 43, 0.1);
	}
	.gift-option .gift-radio {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
		white-space: nowrap;
	}
	.gift-option-icon {
		display: grid;
		width: 2.4rem;
		height: 2.4rem;
		place-items: center;
		border-radius: 0.75rem;
		background: #f6efe3;
		color: #835247;
		transition:
			transform 180ms ease,
			background 180ms ease,
			color 180ms ease;
	}
	.gift-option.selected .gift-option-icon {
		transform: scale(1.05) rotate(-4deg);
		background: #ead9b9;
		color: #654139;
	}
	.gift-option-copy {
		display: grid;
		min-width: 0;
		gap: 0.2rem;
	}
	.gift-option-copy strong {
		overflow: hidden;
		color: #343a35;
		font-size: 0.72rem;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.gift-option-copy small {
		overflow: hidden;
		color: #77746c;
		font-size: 0.62rem;
		line-height: 1.35;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.gift-option-check {
		display: grid;
		width: 1rem;
		height: 1rem;
		place-items: center;
		border-radius: 50%;
		background: #816442;
		color: white;
		opacity: 0;
		transform: scale(0.72);
		transition:
			opacity 160ms ease,
			transform 160ms ease;
	}
	.gift-option.selected .gift-option-check {
		opacity: 1;
		transform: scale(1);
	}
	.gift-message-panel {
		display: grid;
		align-content: start;
		gap: 0.85rem;
		min-width: 0;
	}
	.gift-selected-preview {
		display: flex;
		min-height: 3.4rem;
		align-items: center;
		gap: 0.7rem;
		border: 1px solid rgba(198, 166, 107, 0.32);
		border-radius: 0.9rem;
		padding: 0.55rem 0.7rem;
		background: rgba(255, 255, 255, 0.66);
	}
	.gift-selected-icon {
		display: grid;
		width: 2.35rem;
		height: 2.35rem;
		flex: 0 0 2.35rem;
		place-items: center;
		border-radius: 0.72rem;
		background: #f6efe3;
		color: #835247;
	}
	.gift-selected-copy {
		display: grid;
		min-width: 0;
		gap: 0.12rem;
	}
	.gift-selected-copy small {
		color: #827762;
		font-size: 0.62rem;
		font-weight: 650;
		letter-spacing: 0.04em;
		text-transform: uppercase;
	}
	.gift-selected-copy strong {
		overflow: hidden;
		color: #343a35;
		font-size: 0.82rem;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.gift-selected-sparkle {
		display: grid;
		margin-left: auto;
		color: #ad8b50;
		animation: gift-sparkle-float 2.4s ease-in-out infinite;
	}
	.gift-message-field {
		display: grid;
		gap: 0.45rem;
		color: #4c5049;
		font-size: 0.75rem;
		font-weight: 750;
	}
	.gift-message-field > span {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.25rem 0.6rem;
	}
	.gift-message-field small {
		color: #858078;
		font-size: 0.65rem;
		font-weight: 500;
	}
	.gift-message-field .gift-message-required {
		color: #915160;
		font-weight: 650;
	}
	.gift-message-input {
		min-height: 8.6rem;
		border-color: #e1d9cb;
		border-radius: 0.85rem;
		padding: 0.85rem;
		background: rgba(255, 255, 255, 0.82);
		line-height: 1.55;
		transition:
			border-color 160ms ease,
			box-shadow 160ms ease;
	}
	.gift-message-input::placeholder {
		color: #a09a8e;
		opacity: 1;
	}
	.gift-message-input:focus {
		border-color: #ae8c54;
		outline: 3px solid rgba(198, 166, 107, 0.2);
	}
	.gift-compose-footer {
		display: grid;
		gap: 0.75rem;
	}
	.gift-compose-footer .plus-option {
		display: grid;
		gap: 0.45rem;
		margin: 0;
	}
	.gift-compose-footer .plus-option label {
		color: #5f5a4f;
		font-size: 0.72rem;
	}
	.gift-compose-footer .plus-option a {
		width: fit-content;
		margin-left: 1.45rem;
		color: #87515d;
		font-size: 0.7rem;
		text-decoration-thickness: 1px;
		text-underline-offset: 3px;
	}
	.gift-send-action {
		width: 100%;
		min-height: 46px;
		background: linear-gradient(115deg, #8b4857, #713846);
		box-shadow: 0 7px 16px rgba(111, 54, 68, 0.16);
	}
	.gift-history-heading {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		margin: 1.55rem 0 0.2rem;
	}
	.gift-history-heading h4 {
		margin: 0;
		color: #343a35;
		font-family: 'Lora', Georgia, serif;
		font-size: 1rem;
	}
	.gift-history-heading p {
		margin: 0.2rem 0 0;
		color: #77746c;
		font-size: 0.72rem;
	}
	.gift-history-count {
		flex: 0 0 auto;
		border: 1px solid #e7e0d4;
		border-radius: 999px;
		padding: 0.3rem 0.6rem;
		background: #faf7f0;
		color: #706b60;
		font-size: 0.66rem;
		font-weight: 650;
	}
	.gift-history-sections {
		display: grid;
		gap: 1.2rem;
		margin-top: 0.9rem;
	}
	.gift-history-group {
		min-width: 0;
	}
	.gift-history-section-heading {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		margin-bottom: 0.55rem;
	}
	.gift-history-section-heading h5 {
		margin: 0;
		color: #49443d;
		font-family: 'Lora', Georgia, serif;
		font-size: 0.84rem;
	}
	.gift-history-section-heading > span {
		display: inline-grid;
		min-width: 1.35rem;
		height: 1.35rem;
		place-items: center;
		border: 1px solid #e7e0d4;
		border-radius: 999px;
		padding: 0 0.35rem;
		background: #faf7f0;
		color: #706b60;
		font-size: 0.63rem;
		font-weight: 700;
	}
	.gift-history-list {
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0.75rem;
	}
	.gift-history-card {
		display: grid;
		min-width: 0;
		grid-template-columns: 2.7rem minmax(0, 1fr) auto;
		align-items: center;
		gap: 0.65rem;
		border: 1px solid #e8e1d6;
		border-radius: 0.95rem;
		padding: 0.75rem;
		background: #fffdfa;
		box-shadow: 0 4px 12px rgba(49, 45, 37, 0.035);
		animation: gift-history-enter 380ms ease both;
		transition:
			transform 180ms ease,
			border-color 180ms ease,
			box-shadow 180ms ease;
	}
	.gift-history-card:hover {
		transform: translateY(-2px);
		border-color: #d3c3a5;
		box-shadow: 0 9px 20px rgba(49, 45, 37, 0.08);
	}
	.gift-history-icon {
		display: grid;
		width: 2.7rem;
		height: 2.7rem;
		place-items: center;
		border: 1px solid #eee3ce;
		border-radius: 0.85rem;
		background: linear-gradient(145deg, #fffaf0, #f2e7d4);
		color: #805247;
	}
	.gift-history-card.received .gift-history-icon {
		border-color: #ead1d3;
		background: linear-gradient(145deg, #fff8f8, #f2e1e2);
		color: #874a56;
	}
	.gift-history-card.plus {
		border-color: #d4bd8e;
		background: linear-gradient(125deg, #fffaf0, #fffdfa 70%);
	}
	.gift-history-copy {
		display: grid;
		min-width: 0;
		gap: 0.2rem;
	}
	.gift-history-meta {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.35rem;
		color: #817c70;
		font-size: 0.63rem;
	}
	.gift-history-copy > strong {
		overflow: hidden;
		color: #363b35;
		font-size: 0.8rem;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.gift-status {
		border: 1px solid #ead8b2;
		border-radius: 999px;
		padding: 0.2rem 0.45rem;
		background: #fbf4e4;
		color: #80643b;
		font-size: 0.59rem;
		font-weight: 700;
	}
	.gift-status.opened {
		border-color: #cfe0d3;
		background: #eef6ef;
		color: #41654d;
	}
	.gift-plus-label {
		color: #947348;
		font-size: 0.62rem;
	}
	.gift-open-action {
		display: inline-flex;
		min-height: 36px;
		align-items: center;
		justify-content: center;
		gap: 0.35rem;
		border: 1px solid #d5c29d;
		border-radius: 0.7rem;
		padding: 0.45rem 0.65rem;
		background: #faf3e6;
		color: #705536;
		font: inherit;
		font-size: 0.68rem;
		font-weight: 750;
		cursor: pointer;
		transition:
			transform 160ms ease,
			background 160ms ease,
			box-shadow 160ms ease;
	}
	.gift-open-action:hover:not(:disabled) {
		transform: translateY(-1px);
		background: #f2e6ce;
		box-shadow: 0 5px 12px rgba(66, 51, 35, 0.1);
	}
	.gift-open-action:disabled {
		opacity: 0.55;
		cursor: not-allowed;
	}
	.gift-empty-state {
		padding: 1.1rem;
		background: linear-gradient(120deg, #fffaf0, #fffdf8);
	}
	@keyframes gift-composer-enter {
		from {
			opacity: 0;
			transform: translateY(10px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}
	@keyframes gift-option-enter {
		from {
			opacity: 0;
			transform: translateY(7px) scale(0.985);
		}
		to {
			opacity: 1;
			transform: translateY(0) scale(1);
		}
	}
	@keyframes gift-history-enter {
		from {
			opacity: 0;
			transform: translateY(6px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}
	@keyframes gift-sparkle-float {
		0%,
		100% {
			transform: translateY(0) rotate(0);
		}
		50% {
			transform: translateY(-3px) rotate(8deg);
		}
	}
	.letter-paper label {
		display: grid;
		gap: 0.4rem;
		color: #605f58;
		font-size: 0.74rem;
		font-weight: 700;
	}
	input,
	textarea {
		width: 100%;
		box-sizing: border-box;
		border: 1px solid #ded9ce;
		border-radius: 0.65rem;
		padding: 0.7rem 0.75rem;
		background: #fffefa;
		color: #303630;
		font: inherit;
		font-size: 0.82rem;
	}
	input:focus,
	textarea:focus {
		outline: 3px solid rgba(198, 166, 107, 0.25);
		border-color: #b39761;
	}
	textarea {
		resize: vertical;
	}
	.collection-grid,
	.letter-list {
		display: grid;
		gap: 0.6rem;
		margin-top: 1rem;
	}
	.letter-envelope {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.7rem;
		border: 1px solid #eee6d9;
		border-radius: 0.8rem;
		padding: 0.75rem;
		background: #fff;
	}
	.letter-envelope > div {
		display: grid;
		flex: 1;
		gap: 0.2rem;
	}
	.letter-envelope strong {
		color: #45443e;
		font-size: 0.77rem;
	}
	.letter-envelope small {
		color: #858078;
		font-size: 0.68rem;
	}
	.small-action {
		min-height: 34px;
		border: 1px solid #dfd4bd;
		border-radius: 0.55rem;
		padding: 0.4rem 0.6rem;
		background: #faf5ea;
		color: #6f5c3c;
		font: inherit;
		font-size: 0.67rem;
		font-weight: 700;
		cursor: pointer;
	}
	.small-action.muted {
		border-color: #e8e4dc;
		background: #fff;
		color: #74736e;
	}
	.empty-state {
		grid-column: 1 / -1;
		margin: 0;
		border: 1px dashed #ded5c5;
		border-radius: 0.75rem;
		padding: 1rem;
		color: #77746c;
		font-size: 0.8rem;
		line-height: 1.5;
	}
	.wishlist-form {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		gap: 0.6rem;
		margin: 1rem 0;
	}
	.plus-option {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.35rem 0.8rem;
		margin: -0.25rem 0 1rem;
		color: #6f5c3c;
		font-size: 0.75rem;
	}
	.plus-option label {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		font-weight: 700;
	}
	.plus-option input {
		width: auto;
		accent-color: #987b46;
	}
	.plus-option a {
		color: var(--wine);
		font-weight: 650;
	}
	.wishlist-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0.65rem;
	}
	.wishlist-edit-form {
		display: flex;
		flex: 1 1 100%;
		flex-wrap: wrap;
		gap: 0.4rem;
	}
	.wishlist-edit-form input {
		flex: 1 1 10rem;
	}
	.wish-item {
		display: flex;
		min-width: 0;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
		border: 1px solid #eae3d7;
		border-radius: 0.75rem;
		padding: 0.7rem;
		background: white;
	}
	.wish-spark {
		color: #b3965d;
	}
	.wish-item > div {
		display: grid;
		flex: 1;
		min-width: 5rem;
		gap: 0.22rem;
	}
	.wish-item strong {
		overflow-wrap: anywhere;
		color: #45443e;
		font-size: 0.75rem;
	}
	.wish-item small,
	.private-hint {
		color: #858078;
		font-size: 0.64rem;
	}
	.letter-paper {
		display: grid;
		gap: 0.85rem;
		max-width: 47rem;
		margin: 1rem auto;
		border: 1px solid #e8dcc5;
		border-radius: 0.85rem;
		padding: clamp(0.85rem, 3vw, 1.4rem);
		background: repeating-linear-gradient(#fffdf6, #fffdf6 31px, #eee6d8 32px);
		box-shadow: 0 6px 18px rgba(55, 43, 29, 0.06);
	}
	.letter-paper input,
	.letter-paper textarea {
		background: rgba(255, 254, 250, 0.8);
	}
	.schedule-label {
		display: flex !important;
		flex-wrap: wrap;
		align-items: center;
	}
	.schedule-label input {
		flex-basis: 100%;
	}
	.letter-envelope > span {
		color: #9a5962;
		font-size: 1.3rem;
	}
	.letter-envelope details {
		flex-basis: 100%;
		color: #6d675f;
		font-size: 0.78rem;
	}
	.letter-envelope summary {
		color: var(--wine);
		cursor: pointer;
		font-weight: 700;
	}
	.letter-envelope details p {
		margin-bottom: 0;
		font-family: 'Lora', Georgia, serif;
		white-space: pre-wrap;
	}
	.memories-view > .primary-action {
		margin-top: 0.4rem;
	}
	.surprise-note {
		margin-top: 1rem;
	}
	.badge-row {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin-top: 1rem;
	}
	.achievement-badge {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		border: 1px solid #e5d7b9;
		border-radius: 99px;
		padding: 0.4rem 0.65rem;
		color: #806b43;
		background: #fbf5e8;
		font-size: 0.68rem;
	}
	.loading-panel {
		margin: 0;
		border-radius: 0.7rem;
		padding: 0.75rem 0.9rem;
		font-size: 0.79rem;
	}
	.loading-panel {
		border: 1px solid #e9e2d5;
		background: #fffdf8;
		color: #77746c;
	}
	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		margin: -1px;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
		white-space: nowrap;
		border: 0;
	}
	button:focus-visible,
	a:focus-visible,
	summary:focus-visible {
		outline: 3px solid #bb9c5e;
		outline-offset: 3px;
	}
	:global(.dark) .christmas-experience .experience-nav,
	:global(.dark) .christmas-experience .feature-card,
	:global(.dark) .christmas-experience .activity-shortcut,
	:global(.dark) .christmas-experience .letter-envelope,
	:global(.dark) .christmas-experience .wish-item,
	:global(.dark) .christmas-experience .surprise-note,
	:global(.dark) .christmas-experience .achievement-badge,
	:global(.dark) .christmas-experience .loading-panel {
		border-color: var(--border-subtle);
		background: var(--surface-2);
		color: var(--text-primary);
	}
	:global(.dark) .christmas-experience .experience-nav button,
	:global(.dark) .christmas-experience .feature-heading h3,
	:global(.dark) .christmas-experience .feature-card h4,
	:global(.dark) .christmas-experience .activity-shortcut strong,
	:global(.dark) .christmas-experience .letter-envelope strong,
	:global(.dark) .christmas-experience .wish-item strong {
		color: var(--text-primary);
	}
	:global(.dark) .christmas-experience .experience-nav button:hover:not(.active),
	:global(.dark) .christmas-experience .experience-nav button:focus-visible:not(.active) {
		background: var(--surface-3);
		color: var(--text-primary);
	}
	:global(.dark) .christmas-experience .feature-description,
	:global(.dark) .christmas-experience .activity-shortcut small,
	:global(.dark) .christmas-experience .letter-envelope small,
	:global(.dark) .christmas-experience .loading-panel {
		color: var(--text-secondary);
	}
	:global(.dark) .christmas-experience .challenge-history {
		border-top-color: var(--border-subtle);
	}
	:global(.dark) .christmas-experience .challenge-history summary,
	:global(.dark) .christmas-experience .challenge-history-item h5 {
		color: var(--text-primary);
	}
	:global(.dark) .christmas-experience .challenge-history summary .count-pill {
		border-color: var(--border-strong);
		color: var(--text-secondary);
		background: var(--surface-3);
	}
	:global(.dark) .christmas-experience .challenge-history-item {
		border-color: var(--border-subtle);
		background: var(--surface-1);
	}
	:global(.dark) .christmas-experience .challenge-history-meta,
	:global(.dark) .christmas-experience .challenge-history-item > p {
		color: var(--text-secondary);
	}
	:global(.dark) .christmas-experience .challenge-history-status {
		border-color: var(--border-strong);
		color: var(--text-secondary);
		background: var(--surface-3);
	}
	:global(.dark) .christmas-experience .challenge-history-status.completed,
	:global(.dark) .christmas-experience .challenge-history-item .partner-progress span.done {
		border-color: #42644e;
		color: #c3e4cb;
		background: #23392d;
	}
	:global(.dark) .christmas-experience .challenge-history-item .partner-progress span {
		border-color: var(--border-strong);
		color: var(--text-secondary);
		background: var(--surface-3);
	}
	:global(.dark) .christmas-experience input,
	:global(.dark) .christmas-experience textarea {
		border-color: var(--border-subtle);
		background: var(--surface-1);
		color: var(--text-primary);
	}
	:global(.dark) .christmas-experience .gift-composer {
		border-color: var(--border-subtle);
		background:
			radial-gradient(ellipse at 2% 2%, rgba(198, 166, 107, 0.08), transparent 19rem),
			linear-gradient(135deg, var(--surface-2), var(--surface-1));
		box-shadow: 0 12px 30px rgba(0, 0, 0, 0.16);
	}
	:global(.dark) .christmas-experience .gift-picker legend,
	:global(.dark) .christmas-experience .gift-history-heading h4,
	:global(.dark) .christmas-experience .gift-history-section-heading h5 {
		color: var(--text-primary);
	}
	:global(.dark) .christmas-experience .gift-picker-hint,
	:global(.dark) .christmas-experience .gift-history-heading p,
	:global(.dark) .christmas-experience .gift-message-field small {
		color: var(--text-secondary);
	}
	:global(.dark) .christmas-experience .gift-option {
		border-color: var(--border-subtle);
		background: var(--surface-1);
	}
	:global(.dark) .christmas-experience .gift-option:hover {
		border-color: var(--border-strong);
		background: var(--surface-3);
	}
	:global(.dark) .christmas-experience .gift-option.selected {
		border-color: #b89a65;
		background: linear-gradient(135deg, #302a20, #282820);
		box-shadow: 0 5px 16px rgba(0, 0, 0, 0.18);
	}
	:global(.dark) .christmas-experience .gift-option .gift-radio {
		border: 0;
		padding: 0;
		background: transparent;
	}
	:global(.dark) .christmas-experience .gift-option-icon,
	:global(.dark) .christmas-experience .gift-selected-icon {
		background: var(--surface-3);
		color: #e4c88f;
	}
	:global(.dark) .christmas-experience .gift-option.selected .gift-option-icon {
		background: #51432b;
		color: #f0d7a4;
	}
	:global(.dark) .christmas-experience .gift-option-copy strong,
	:global(.dark) .christmas-experience .gift-selected-copy strong,
	:global(.dark) .christmas-experience .gift-history-copy > strong {
		color: var(--text-primary);
	}
	:global(.dark) .christmas-experience .gift-option-copy small,
	:global(.dark) .christmas-experience .gift-selected-copy small,
	:global(.dark) .christmas-experience .gift-history-meta {
		color: var(--text-secondary);
	}
	:global(.dark) .christmas-experience .gift-selected-preview {
		border-color: var(--border-subtle);
		background: var(--surface-1);
	}
	:global(.dark) .christmas-experience .gift-selected-sparkle {
		color: #e4c88f;
	}
	:global(.dark) .christmas-experience .gift-message-field,
	:global(.dark) .christmas-experience .gift-compose-footer .plus-option label {
		color: var(--text-secondary);
	}
	:global(.dark) .christmas-experience .gift-message-field .gift-message-required {
		color: #e5b3bd;
	}
	:global(.dark) .christmas-experience .gift-message-input {
		border-color: var(--border-strong);
		background: var(--surface-1);
		color: var(--text-primary);
	}
	:global(.dark) .christmas-experience .gift-message-input::placeholder {
		color: var(--text-muted);
		opacity: 1;
	}
	:global(.dark) .christmas-experience .gift-compose-footer .plus-option a {
		color: #e5b3bd;
	}
	:global(.dark) .christmas-experience .gift-history-count {
		border-color: var(--border-strong);
		background: var(--surface-3);
		color: var(--text-secondary);
	}
	:global(.dark) .christmas-experience .gift-history-section-heading > span {
		border-color: var(--border-strong);
		background: var(--surface-3);
		color: var(--text-secondary);
	}
	:global(.dark) .christmas-experience .gift-history-card {
		border-color: var(--border-subtle);
		background: var(--surface-2);
		box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);
	}
	:global(.dark) .christmas-experience .gift-history-card:hover {
		border-color: var(--border-strong);
		box-shadow: 0 9px 20px rgba(0, 0, 0, 0.2);
	}
	:global(.dark) .christmas-experience .gift-history-card.plus {
		border-color: #75633f;
		background: linear-gradient(125deg, #302a20, var(--surface-2) 70%);
	}
	:global(.dark) .christmas-experience .gift-history-icon,
	:global(.dark) .christmas-experience .gift-history-card.received .gift-history-icon {
		border-color: var(--border-strong);
		background: var(--surface-3);
		color: #e4c88f;
	}
	:global(.dark) .christmas-experience .gift-history-card.received .gift-history-icon {
		color: #e5b3bd;
	}
	:global(.dark) .christmas-experience .gift-status {
		border-color: #665527;
		background: #382d17;
		color: #f2c967;
	}
	:global(.dark) .christmas-experience .gift-status.opened {
		border-color: #42644e;
		background: #23392d;
		color: #c3e4cb;
	}
	:global(.dark) .christmas-experience .gift-plus-label {
		color: #e5cc98;
	}
	:global(.dark) .christmas-experience .gift-open-action {
		border-color: #75633f;
		background: #382f20;
		color: #f0d7a4;
	}
	:global(.dark) .christmas-experience .gift-open-action:hover:not(:disabled) {
		background: #4a3e27;
	}
	:global(.dark) .christmas-experience .gift-empty-state {
		border-color: var(--border-strong);
		background: var(--surface-1);
		color: var(--text-secondary);
	}
	:global(.dark) .christmas-experience .letter-paper {
		border-color: var(--border-strong);
		background: repeating-linear-gradient(
			var(--surface-1),
			var(--surface-1) 31px,
			var(--surface-3) 32px
		);
		box-shadow: 0 8px 24px rgba(0, 0, 0, 0.24);
	}
	:global(.dark) .christmas-experience .letter-paper label {
		color: var(--text-secondary);
	}
	:global(.dark) .christmas-experience .letter-paper input,
	:global(.dark) .christmas-experience .letter-paper textarea {
		border-color: var(--border-strong);
		background: var(--surface-2);
		color: var(--text-primary);
	}
	:global(.dark) .christmas-experience .letter-paper input::placeholder,
	:global(.dark) .christmas-experience .letter-paper textarea::placeholder {
		color: var(--text-muted);
		opacity: 1;
	}
	:global(.dark) .christmas-experience .letter-paper input:focus,
	:global(.dark) .christmas-experience .letter-paper textarea:focus {
		border-color: var(--accent);
		outline: 3px solid var(--accent-glow);
	}
	:global(.dark) .christmas-experience .advent-pagination button {
		border-color: var(--border-subtle);
		background: var(--surface-1);
		color: var(--text-primary);
	}
	:global(.dark) .christmas-experience .advent-pagination button[aria-current='page'] {
		border-color: #42644e;
		background: #23392d;
		color: #c3e4cb;
	}
	:global(.dark) .christmas-experience .advent-preview button,
	:global(.dark) .christmas-experience .advent-grid button {
		border-color: var(--border-subtle);
		background: var(--surface-1);
		color: var(--text-primary);
	}
	:global(.dark) .christmas-experience .advent-preview button.opened,
	:global(.dark) .christmas-experience .advent-grid button.opened {
		border-color: #42644e;
		background: #23392d;
		color: #c3e4cb;
	}
	:global(.dark) .christmas-experience .advent-preview button.locked,
	:global(.dark) .christmas-experience .advent-grid button.locked {
		background: var(--surface-3);
		color: var(--text-muted);
	}
	@media (max-width: 700px) {
		.christmas-experience {
			gap: 0.8rem;
		}
		.christmas-hero {
			grid-template-columns: minmax(0, 1fr);
			gap: 1rem;
			padding: 1.05rem;
			border-radius: 1rem;
		}
		.hero-copy h2 {
			font-size: 1.55rem;
		}
		.hero-description {
			font-size: 0.78rem;
		}
		.hero-art {
			min-height: 290px;
			border-radius: 7rem 7rem 1rem 1rem;
		}
		.hero-actions {
			align-items: flex-start;
			flex-direction: column;
			gap: 0.6rem;
		}
		.progress-copy {
			align-items: flex-start;
		}
		.progress-copy div {
			align-items: flex-start;
			flex-direction: column;
			gap: 0.15rem;
		}
		.experience-nav {
			margin-inline: -1px;
		}
		.experience-nav button {
			min-height: 43px;
			padding-inline: 0.62rem;
		}
		.experience-nav button span {
			font-size: 0.68rem;
		}
		.overview-grid {
			grid-template-columns: 1fr;
		}
		.overview-grid > .activity-shortcut {
			grid-column: auto;
		}
		.advent-preview {
			grid-template-columns: repeat(6, minmax(0, 1fr));
			gap: 0.32rem;
		}
		.advent-preview button {
			min-height: 43px;
		}
		.advent-grid {
			grid-template-columns: repeat(4, minmax(0, 1fr));
			gap: 0.45rem;
		}
		.advent-grid button {
			min-height: 64px;
		}
		.wishlist-grid {
			grid-template-columns: 1fr;
		}
		.gift-composer,
		.gift-history-list {
			grid-template-columns: 1fr;
		}
		.wishlist-form {
			grid-template-columns: 1fr;
		}
		.primary-action {
			min-height: 44px;
		}
		.feature-card {
			padding: 0.9rem;
		}
	}
	@media (max-width: 370px) {
		.tree-action {
			max-width: calc(100% - 1rem);
		}
		.gift-options {
			grid-template-columns: 1fr;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.christmas-experience *,
		.christmas-experience *::before,
		.christmas-experience *::after {
			scroll-behavior: auto !important;
			transition-duration: 0.01ms !important;
			animation-duration: 0.01ms !important;
			animation-iteration-count: 1 !important;
		}
		.gift-box-ribbon,
		.gift-lid,
		.gift-lid span,
		.gift-bow,
		.reveal-sparkles span,
		.gift-message {
			animation-delay: 0ms !important;
		}
	}
</style>
