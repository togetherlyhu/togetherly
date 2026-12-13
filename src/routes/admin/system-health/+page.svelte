<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import AnimatedButton from '$lib/components/ui/AnimatedButton.svelte';
	import Dialog from '$lib/components/ui/Dialog.svelte';
	import { toastStore } from '$lib/stores/toast.svelte';
	import { Cloud, Cpu, Database, HardDrive, Mail, RefreshCw, Server } from 'lucide-svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	let runningCleanup = $state(false);
	let refreshing = $state(false);
	let abortingStuckUploads = $state(false);
	let confirmingFileSync = $state(false);
	let syncingR2Files = $state(false);
	let runningTest = $state<'email' | 'r2' | 'postgres' | null>(null);
	let emailTestOpen = $state(false);
	let testEmailRecipient = $state('');

	async function runCleanup() {
		runningCleanup = true;
		try {
			const res = await fetch('/api/admin/cleanup', { method: 'POST' });
			const result = await res.json();
			if (!res.ok) throw new Error(result.error ?? 'Nem sikerült elindítani a takarítást.');
			toastStore.success(
				`Takarítás kész: ${result.expiredSessions} munkamenet, ${result.expiredTrash} lomtárelem, ${result.staleProcessing} feldolgozás.`
			);
		} catch (error) {
			toastStore.error(
				error instanceof Error ? error.message : 'Nem sikerült elindítani a takarítást.'
			);
		} finally {
			runningCleanup = false;
			await invalidateAll();
		}
	}

	async function refreshDiagnostics() {
		refreshing = true;
		try {
			await invalidateAll();
		} finally {
			refreshing = false;
		}
	}

	async function abortStuckUploads() {
		abortingStuckUploads = true;
		try {
			const res = await fetch('/api/admin/cleanup/r2-uploads', { method: 'POST' });
			const result = await res.json();
			if (!res.ok) throw new Error(result.error ?? 'Nem sikerült megszakítani a feltöltéseket.');
			const message = `R2-ben megszakítva: ${result.aborted}; hibák: ${result.failed + result.databaseErrors}.`;
			if (result.failed + result.databaseErrors > 0)
				toastStore.push(message, { variant: 'warning' });
			else toastStore.success(message);
		} catch (error) {
			toastStore.error(
				error instanceof Error ? error.message : 'Nem sikerült megszakítani a feltöltéseket.'
			);
		} finally {
			abortingStuckUploads = false;
		}
	}

	async function syncFilesWithR2() {
		syncingR2Files = true;
		try {
			const res = await fetch('/api/admin/cleanup/r2-files', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ confirm: true })
			});
			const result = await res.json();
			if (!res.ok) throw new Error(result.error ?? 'Nem sikerült szinkronizálni a fájlokat.');
			const message = `Ellenőrizve: ${result.checked}; hiányzó fájlok törölve: ${result.removedFiles}; hibák: ${result.failedChecks}.`;
			if (result.failedChecks > 0) toastStore.push(message, { variant: 'warning' });
			else toastStore.success(message);
			confirmingFileSync = false;
			await invalidateAll();
		} catch (error) {
			toastStore.error(
				error instanceof Error ? error.message : 'Nem sikerült szinkronizálni a fájlokat.'
			);
		} finally {
			syncingR2Files = false;
		}
	}

	async function testService(service: 'email' | 'r2' | 'postgres', recipientEmail?: string) {
		runningTest = service;
		try {
			const res = await fetch('/api/admin/system-health/test', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ service, ...(recipientEmail ? { recipientEmail } : {}) })
			});
			const result = await res.json();
			if (!res.ok) throw new Error(result.error ?? 'A teszt sikertelen.');
			toastStore.success(
				`${service === 'email' ? 'Email' : service === 'r2' ? 'R2' : 'PostgreSQL'}: ${
					service === 'email'
						? `Teszt email elküldve ide: ${recipientEmail}.`
						: 'Kapcsolat rendben.'
				}`
			);
			if (service === 'email') {
				emailTestOpen = false;
				testEmailRecipient = '';
			}
		} catch (error) {
			toastStore.error(
				`${service === 'email' ? 'Email' : service === 'r2' ? 'R2' : 'PostgreSQL'}: ${
					error instanceof Error ? error.message : 'A teszt sikertelen.'
				}`
			);
		} finally {
			runningTest = null;
		}
	}

	function submitEmailTest(event: SubmitEvent) {
		event.preventDefault();
		const recipientEmail = testEmailRecipient.trim();
		if (!recipientEmail) {
			toastStore.error('Add meg a címzett email-címét.');
			return;
		}
		if (recipientEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail)) {
			toastStore.error('Adj meg egy érvényes email-címet.');
			return;
		}
		void testService('email', recipientEmail);
	}

	const statusColor = (status: string) =>
		status === 'ok' ? 'text-status-completed' : 'text-status-cancelled';
	const formatBytes = (bytes: number) => {
		if (!Number.isFinite(bytes) || bytes < 0) return '—';
		if (bytes < 1024) return `${bytes} B`;
		const units = ['KB', 'MB', 'GB', 'TB'];
		let value = bytes / 1024;
		let unit = 0;
		while (value >= 1024 && unit < units.length - 1) {
			value /= 1024;
			unit++;
		}
		return `${value.toFixed(1)} ${units[unit]}`;
	};
	const formatUptime = (seconds: number) => {
		const days = Math.floor(seconds / 86400);
		const hours = Math.floor((seconds % 86400) / 3600);
		const minutes = Math.floor((seconds % 3600) / 60);
		return `${days} nap ${hours} óra ${minutes} perc`;
	};
</script>

<svelte:head>
	<title>Rendszerállapot — Admin — Togetherly</title>
</svelte:head>

<div class="health-page min-w-0 space-y-6">
	<div
		class="health-page-header flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
	>
		<h1 class="font-serif text-2xl text-text-primary sm:text-3xl">Rendszerállapot</h1>
		<div class="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
			<AnimatedButton
				variant="secondary"
				size="sm"
				onclick={refreshDiagnostics}
				disabled={refreshing || runningCleanup || abortingStuckUploads}
				class="w-full sm:w-auto"
			>
				<RefreshCw class="h-4 w-4 {refreshing ? 'animate-spin' : ''}" />
				<span>Frissítés</span>
			</AnimatedButton>
			<AnimatedButton
				variant="secondary"
				size="sm"
				onclick={runCleanup}
				disabled={runningCleanup || abortingStuckUploads || refreshing}
				class="w-full sm:w-auto"
			>
				<RefreshCw class="h-4 w-4 {runningCleanup ? 'animate-spin' : ''}" />
				<span>Takarítás futtatása</span>
			</AnimatedButton>
		</div>
	</div>

	<section aria-labelledby="server-details-heading">
		<h2 id="server-details-heading" class="mb-3 font-serif text-xl text-text-primary sm:text-2xl">
			Szerver és erőforrások
		</h2>
		<div class="grid min-w-0 gap-4 lg:grid-cols-2">
			<AnimatedCard class="min-w-0">
				<div class="mb-4 flex items-center gap-3">
					<Server class="h-5 w-5 text-text-muted" />
					<h3 class="font-medium text-text-primary">Futtatókörnyezet</h3>
				</div>
				<dl class="health-metrics space-y-2 text-sm">
					<div class="flex justify-between gap-4">
						<dt class="text-text-muted">Gépnév</dt>
						<dd class="break-all text-right text-text-secondary">
							{data.diagnostics.server.hostname}
						</dd>
					</div>
					<div class="flex justify-between gap-4">
						<dt class="text-text-muted">Operációs rendszer</dt>
						<dd class="text-right text-text-secondary">
							{data.diagnostics.server.platform} ({data.diagnostics.server.architecture})
						</dd>
					</div>
					<div class="flex justify-between gap-4">
						<dt class="text-text-muted">Node.js</dt>
						<dd class="text-text-secondary">{data.diagnostics.server.nodeVersion}</dd>
					</div>
					<div class="flex justify-between gap-4">
						<dt class="text-text-muted">Folyamat futásideje</dt>
						<dd class="text-text-secondary">
							{formatUptime(data.diagnostics.server.uptimeSeconds)}
						</dd>
					</div>
				</dl>
			</AnimatedCard>

			<AnimatedCard class="min-w-0">
				<div class="mb-4 flex items-center gap-3">
					<Cpu class="h-5 w-5 text-text-muted" />
					<h3 class="font-medium text-text-primary">CPU és memória</h3>
				</div>
				<dl class="health-metrics space-y-2 text-sm">
					<div class="flex justify-between gap-4">
						<dt class="text-text-muted">Logikai CPU-k</dt>
						<dd class="text-text-secondary">{data.diagnostics.server.cpuCount}</dd>
					</div>
					<div class="flex justify-between gap-4">
						<dt class="text-text-muted">Rendszerterhelés (1 / 5 / 15 perc)</dt>
						<dd class="text-right text-text-secondary">
							{data.diagnostics.server.loadAverage.map((n) => n.toFixed(2)).join(' / ')}
						</dd>
					</div>
					<div class="flex justify-between gap-4">
						<dt class="text-text-muted">Folyamat CPU-ideje / futásidő</dt>
						<dd class="text-text-secondary">
							{data.diagnostics.server.processCpuPercent.toFixed(1)}%
						</dd>
					</div>
					<div class="flex justify-between gap-4">
						<dt class="text-text-muted">Rendszermemória (szabad / összes)</dt>
						<dd class="text-right text-text-secondary">
							{formatBytes(data.diagnostics.server.systemMemoryAvailable)} / {formatBytes(
								data.diagnostics.server.systemMemoryTotal
							)}
						</dd>
					</div>
					<div class="flex justify-between gap-4">
						<dt class="text-text-muted">Folyamat memória (RSS)</dt>
						<dd class="text-text-secondary">
							{formatBytes(data.diagnostics.server.processMemory.rss)}
						</dd>
					</div>
					<div class="flex justify-between gap-4">
						<dt class="text-text-muted">Heap (használt / összes)</dt>
						<dd class="text-text-secondary">
							{formatBytes(data.diagnostics.server.processMemory.heapUsed)} / {formatBytes(
								data.diagnostics.server.processMemory.heapTotal
							)}
						</dd>
					</div>
				</dl>
			</AnimatedCard>

			<AnimatedCard class="min-w-0">
				<div class="mb-4 flex items-center gap-3">
					<HardDrive class="h-5 w-5 text-text-muted" />
					<h3 class="font-medium text-text-primary">Alkalmazásszerver lemezterülete</h3>
				</div>
				{#if data.diagnostics.disk.status === 'ok'}
					<dl class="health-metrics space-y-2 text-sm">
						<div class="flex justify-between gap-4">
							<dt class="text-text-muted">Elérési út</dt>
							<dd class="break-all text-right text-text-secondary">{data.diagnostics.disk.path}</dd>
						</div>
						<div class="flex justify-between gap-4">
							<dt class="text-text-muted">Szabad / összes</dt>
							<dd class="text-text-secondary">
								{formatBytes(data.diagnostics.disk.availableBytes)} / {formatBytes(
									data.diagnostics.disk.totalBytes
								)}
							</dd>
						</div>
					</dl>
				{:else}
					<p class="text-sm text-status-cancelled">{data.diagnostics.disk.message}</p>
				{/if}
				<p class="mt-3 text-xs text-text-muted">A konténer fájlrendszere; nem az R2-tárhely.</p>
			</AnimatedCard>
		</div>
	</section>

	<section aria-labelledby="database-details-heading">
		<h2 id="database-details-heading" class="mb-3 font-serif text-xl text-text-primary sm:text-2xl">
			Adatbázis
		</h2>
		<AnimatedCard class="min-w-0">
			{#if data.diagnostics.database.status === 'ok'}
				{@const dbInfo = data.diagnostics.database.details}
				<div class="mb-4 flex items-center gap-3">
					<Database class="h-5 w-5 text-text-muted" />
					<p class="font-medium text-status-completed">Kapcsolat rendben</p>
				</div>
				<div class="grid min-w-0 gap-5 lg:grid-cols-2">
					<dl class="health-metrics space-y-2 text-sm">
						<div class="flex justify-between gap-4">
							<dt class="text-text-muted">Adatbázis</dt>
							<dd class="text-text-secondary">{dbInfo.database}</dd>
						</div>
						<div class="flex justify-between gap-4">
							<dt class="text-text-muted">PostgreSQL-verzió</dt>
							<dd class="text-text-secondary">{dbInfo.version}</dd>
						</div>
						<div class="flex justify-between gap-4">
							<dt class="text-text-muted">Adatbázis mérete</dt>
							<dd class="text-text-secondary">
								{dbInfo.size} ({formatBytes(Number(dbInfo.size_bytes))})
							</dd>
						</div>
						<div class="flex justify-between gap-4">
							<dt class="text-text-muted">Kapcsolatok / maximum</dt>
							<dd class="text-text-secondary">
								{dbInfo.connection_count} / {dbInfo.max_connections}
							</dd>
						</div>
						<div class="flex justify-between gap-4">
							<dt class="text-text-muted">Aktív / tétlen kapcsolatok</dt>
							<dd class="text-text-secondary">
								{dbInfo.active_connections} / {dbInfo.idle_connections}
							</dd>
						</div>
						<div class="flex justify-between gap-4">
							<dt class="text-text-muted">Alkalmazás pool (összes / tétlen / várakozó)</dt>
							<dd class="text-text-secondary">
								{dbInfo.poolTotal} / {dbInfo.poolIdle} / {dbInfo.poolWaiting}
							</dd>
						</div>
					</dl>
					<dl class="health-metrics space-y-2 text-sm">
						<div class="flex justify-between gap-4">
							<dt class="text-text-muted">Commit / rollback</dt>
							<dd class="text-text-secondary">
								{Number(dbInfo.transactions_committed).toLocaleString()} / {Number(
									dbInfo.transactions_rolled_back
								).toLocaleString()}
							</dd>
						</div>
						<div class="flex justify-between gap-4">
							<dt class="text-text-muted">Deadlockok</dt>
							<dd class="text-text-secondary">{Number(dbInfo.deadlocks).toLocaleString()}</dd>
						</div>
						<div class="flex justify-between gap-4">
							<dt class="text-text-muted">Befejezett fájlok</dt>
							<dd class="text-text-secondary">
								{dbInfo.files.completedCount.toLocaleString()} ({formatBytes(
									Number(dbInfo.files.completedBytes)
								)})
							</dd>
						</div>
						<div class="flex justify-between gap-4">
							<dt class="text-text-muted">Aktív, befejezett fájlok mérete</dt>
							<dd class="text-text-secondary">
								{formatBytes(Number(dbInfo.files.liveCompletedBytes))}
							</dd>
						</div>
						<div class="flex justify-between gap-4">
							<dt class="text-text-muted">Függő / sikertelen feltöltések</dt>
							<dd class="text-text-secondary">
								{dbInfo.files.pendingCount} / {dbInfo.files.failedCount}
							</dd>
						</div>
						<div class="flex justify-between gap-4">
							<dt class="text-text-muted">Lomtárban lévő fájlok</dt>
							<dd class="text-text-secondary">{dbInfo.files.trashedCount}</dd>
						</div>
					</dl>
				</div>
			{:else}
				<p class="text-sm text-status-cancelled" role="alert">
					Adatbázis-diagnosztika nem érhető el: {data.diagnostics.database.message}
				</p>
			{/if}
		</AnimatedCard>
		<AnimatedCard class="mt-4 min-w-0">
			<div class="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
				<div class="min-w-0">
					<h3 class="font-medium text-text-primary">Adatbázis-fájlok egyeztetése az R2-vel</h3>
					<p class="mt-1 text-sm text-text-secondary">
						Ellenőrzi a befejezett feltöltések eredeti fájljait. A biztosan hiányzó R2-objektumokhoz
						tartozó fájl- és fotórekordokat törli; átmeneti vagy jogosultsági hibánál nem töröl.
					</p>
				</div>
				{#if !confirmingFileSync}
					<AnimatedButton
						variant="danger"
						class="w-full sm:w-auto"
						onclick={() => (confirmingFileSync = true)}
						disabled={syncingR2Files}
					>
						<span>Fájlok ellenőrzése és egyeztetése</span>
					</AnimatedButton>
				{:else}
					<div class="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
						<AnimatedButton
							variant="secondary"
							class="w-full sm:w-auto"
							onclick={() => (confirmingFileSync = false)}
							disabled={syncingR2Files}
						>
							<span>Mégse</span>
						</AnimatedButton>
						<AnimatedButton
							variant="danger"
							class="w-full sm:w-auto"
							onclick={syncFilesWithR2}
							disabled={syncingR2Files}
							loading={syncingR2Files}
						>
							<span>Törlés és egyeztetés megerősítése</span>
						</AnimatedButton>
					</div>
				{/if}
			</div>
		</AnimatedCard>
	</section>

	<section aria-labelledby="r2-details-heading">
		<h2 id="r2-details-heading" class="mb-3 font-serif text-xl text-text-primary sm:text-2xl">
			R2 objektumtár
		</h2>
		<AnimatedCard class="min-w-0">
			{#if data.diagnostics.r2.status === 'ok'}
				{@const r2Info = data.diagnostics.r2.details}
				<div class="mb-4 flex items-center gap-3">
					<Cloud class="h-5 w-5 text-text-muted" />
					<p class="font-medium text-status-completed">Kapcsolat rendben</p>
				</div>
				<dl class="health-metrics space-y-2 text-sm">
					<div class="flex justify-between gap-4">
						<dt class="text-text-muted">Bucket</dt>
						<dd class="text-text-secondary">{r2Info.bucket}</dd>
					</div>
					<div class="flex justify-between gap-4">
						<dt class="text-text-muted">Végpont / régió</dt>
						<dd class="text-right text-text-secondary">
							{r2Info.endpointHost ?? '—'} / {r2Info.region}
						</dd>
					</div>
					<div class="flex justify-between gap-4">
						<dt class="text-text-muted">Folyamatban lévő multipart feltöltések</dt>
						<dd class="text-text-secondary">{r2Info.multipartCount}</dd>
					</div>
					<div class="flex justify-between gap-4">
						<dt class="text-text-muted">Legrégebbi feltöltés indítása</dt>
						<dd class="text-text-secondary">
							{r2Info.oldestMultipartStartedAt
								? new Date(r2Info.oldestMultipartStartedAt).toLocaleString('hu-HU')
								: 'Nincs folyamatban lévő feltöltés'}
						</dd>
					</div>
				</dl>
				<p class="mt-3 text-xs text-text-muted">
					A fájlszám és tárhelyhasználat az adatbázisban nyilvántartott fájlok alapján látható; az
					R2 API nem ad közvetlen bucket-összesítést.
				</p>
			{:else}
				<p class="text-sm text-status-cancelled" role="alert">
					R2-diagnosztika nem érhető el: {data.diagnostics.r2.message}
				</p>
			{/if}
		</AnimatedCard>
	</section>

	<section aria-labelledby="service-tests-heading">
		<h2 id="service-tests-heading" class="mb-3 font-serif text-xl text-text-primary sm:text-2xl">
			Kapcsolat tesztelése
		</h2>
		<AnimatedCard class="min-w-0">
			<p class="mb-4 text-sm text-text-secondary">
				Az email teszt előtt megadhatod, melyik címre küldjük a próbaüzenetet.
			</p>
			<div class="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:gap-3">
				<AnimatedButton
					variant="secondary"
					size="sm"
					onclick={() => (emailTestOpen = true)}
					disabled={runningTest !== null}
					class="w-full sm:w-auto"
				>
					<Mail class="h-4 w-4" />
					<span>Email teszt</span>
				</AnimatedButton>
				<AnimatedButton
					variant="secondary"
					size="sm"
					onclick={() => testService('r2')}
					disabled={runningTest !== null}
					loading={runningTest === 'r2'}
					class="w-full sm:w-auto"
				>
					<Cloud class="h-4 w-4" />
					<span>R2 teszt</span>
				</AnimatedButton>
				<AnimatedButton
					variant="secondary"
					size="sm"
					onclick={() => testService('postgres')}
					disabled={runningTest !== null}
					loading={runningTest === 'postgres'}
					class="w-full sm:w-auto"
				>
					<Database class="h-4 w-4" />
					<span>PostgreSQL teszt</span>
				</AnimatedButton>
			</div>
		</AnimatedCard>
	</section>

	<div class="grid gap-4 sm:grid-cols-2">
		{#each Object.entries((data.health.checks ?? {}) as Record<string, { status: string; message?: string }>) as [name, check] (name)}
			<AnimatedCard>
				<div class="flex items-center gap-4">
					<div class="flex h-10 w-10 items-center justify-center rounded-full bg-surface-2">
						{#if name === 'database'}
							<Database class="h-5 w-5" />
						{:else}
							<HardDrive class="h-5 w-5" />
						{/if}
					</div>
					<div class="min-w-0 flex-1">
						<p class="text-sm text-text-muted">{name === 'database' ? 'Adatbázis' : 'Tárhely'}</p>
						<p class="font-medium {statusColor(check.status)}">
							{check.status === 'ok' ? 'Működik' : 'Hiba'}
						</p>
						{#if check.message}
							<p class="text-xs text-text-muted">{check.message}</p>
						{/if}
					</div>
				</div>
			</AnimatedCard>
		{/each}
	</div>

	<AnimatedCard>
		<h2 class="mb-3 font-serif text-xl text-text-primary">Állapot összefoglaló</h2>
		<p class="text-sm text-text-secondary">
			Összesített állapot: <span class="font-medium {statusColor(data.health.status)}"
				>{data.health.status}</span
			>
		</p>
		<p class="mt-1 text-xs text-text-muted">
			Utolsó ellenőrzés: {new Date(data.health.timestamp).toLocaleString('hu-HU')}
		</p>
	</AnimatedCard>

	<AnimatedCard>
		<div class="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
			<div>
				<h2 class="font-serif text-xl text-text-primary">Elakadt R2-feltöltések</h2>
				<p class="mt-1 text-sm text-text-secondary">
					Megszakítja az 5 percnél régebbi, még folyamatban lévő multipart feltöltéseket, és
					frissíti a hozzájuk tartozó munkamenetek állapotát.
				</p>
			</div>
			<AnimatedButton
				variant="danger"
				onclick={abortStuckUploads}
				disabled={runningCleanup || abortingStuckUploads}
				loading={abortingStuckUploads}
				class="w-full sm:w-auto"
			>
				<span>Elakadt feltöltések megszakítása</span>
			</AnimatedButton>
		</div>
	</AnimatedCard>

	<Dialog
		open={emailTestOpen}
		title="Teszt email küldése"
		description="Add meg, melyik címre küldjük a próbaüzenetet."
		onClose={() => (emailTestOpen = false)}
	>
		<form class="space-y-5" onsubmit={submitEmailTest} novalidate>
			<label for="test-email-recipient" class="block space-y-2">
				<span class="text-sm font-medium text-text-primary">Címzett email-címe</span>
				<input
					id="test-email-recipient"
					bind:value={testEmailRecipient}
					type="email"
					name="recipientEmail"
					autocomplete="email"
					maxlength="254"
					required
					placeholder="nev@example.com"
					class="email-test-input"
				/>
			</label>
			<p class="text-xs text-text-muted">Egy tesztüzenet kerül elküldésre a megadott címre.</p>
			<div class="flex justify-end gap-2">
				<AnimatedButton variant="ghost" onclick={() => (emailTestOpen = false)}>
					Mégse
				</AnimatedButton>
				<AnimatedButton
					type="submit"
					loading={runningTest === 'email'}
					disabled={runningTest !== null}
				>
					Tesztküldés
				</AnimatedButton>
			</div>
		</form>
	</Dialog>
</div>

<style>
	.email-test-input {
		width: 100%;
		min-height: 3rem;
		padding: 0.75rem 1rem;
		border: 1px solid var(--border-strong);
		border-radius: 0.75rem;
		background: var(--surface-1);
		color: var(--text-primary);
		transition:
			border-color 150ms ease,
			box-shadow 150ms ease;
	}

	.email-test-input::placeholder {
		color: var(--text-muted);
		opacity: 1;
	}

	.email-test-input:focus-visible {
		border-color: var(--accent);
		outline: 2px solid var(--accent-glow);
		outline-offset: 2px;
	}

	.health-metrics > div {
		min-width: 0;
		align-items: flex-start;
	}

	.health-metrics dt {
		min-width: 0;
	}

	.health-metrics dd {
		min-width: 0;
		overflow-wrap: anywhere;
	}

	@media (max-width: 520px) {
		.health-metrics > div {
			display: grid;
			grid-template-columns: minmax(0, 1fr);
			gap: 0.125rem;
		}

		.health-metrics dd {
			text-align: left;
		}
	}
</style>
