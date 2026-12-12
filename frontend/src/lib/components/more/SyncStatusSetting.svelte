<script lang="ts">
	import { CircleAlert, CircleCheck, CloudOff, RefreshCw } from '@lucide/svelte';
	import {
		syncStatus,
		syncProblems,
		type SyncProblem,
		resolveSyncProblem,
		storageProblem,
		pendingRecords,
		refreshDatabaseData,
		needsInitialLibrarySync,
	} from '$lib/scripts/database';
	import DeleteConfirmationDialog from '../common/DeleteConfirmationDialog.svelte';
	import SettingSection from './SettingSection.svelte';

	let busy = $state(false);
	let error = $state('');
	let removalDialog = $state<HTMLDialogElement>();
	let removal = $state.raw<SyncProblem>();
	let removalAvailable = $derived(
		$syncProblems.some(
			(problem) => problem.kind === removal?.kind && problem.id === removal.id && !problem.deleted,
		),
	);
	const formatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });
	let message = $derived(error || $storageProblem || ($syncStatus.state === 'error' ? $syncStatus.error : '') || '');
	let syncing = $derived(busy || $syncStatus.state === 'connecting');
	let offline = $derived($syncStatus.state === 'offline');
	let pending = $derived($pendingRecords.length);
	let StatusIcon = $derived(
		syncing ? RefreshCw
		: message ? CircleAlert
		: offline ? CloudOff
		: pending ? RefreshCw
		: CircleCheck,
	);
	let status = $derived(
		syncing ?
			$needsInitialLibrarySync ? 'Downloading library…'
			:	'Syncing library…'
		: message ? 'Sync paused'
		: offline ? 'Offline'
		: pending ? `${pending} ${pending === 1 ? 'change' : 'changes'} waiting to sync`
		: 'Library is up to date',
	);

	async function perform(action: () => Promise<unknown>) {
		busy = true;
		error = '';
		try {
			await action();
		} catch (value) {
			error = value instanceof Error ? value.message : String(value);
		} finally {
			busy = false;
		}
	}

	function requestRemoval(problem: SyncProblem) {
		removal = problem;
		removalDialog?.showModal();
	}
</script>

<SettingSection label="Library sync">
	<div class="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
		<div class="flex min-w-0 items-start gap-2.5">
			<StatusIcon
				size={18}
				class={[
					'mt-0.5 shrink-0',
					message ? 'text-error' : 'text-(--more-accent)',
					syncing && 'motion-safe:animate-spin',
				]}
				aria-hidden="true"
			/>
			<div class="min-w-0">
				<p class="text-sm font-semibold" class:text-error={Boolean(message)} role="status">{status}</p>
				<p class="mt-1 text-xs text-(--more-muted)">
					{offline && !message ?
						'Changes stay saved on this device.'
					:	`Last synced: ${$syncStatus.lastSyncedAt ? formatter.format($syncStatus.lastSyncedAt) : 'Not yet'}`}
				</p>
			</div>
		</div>
		<button
			type="button"
			class="more-inline-action min-h-11 min-w-28 gap-2"
			disabled={busy || offline}
			onclick={() => perform(refreshDatabaseData)}
		>
			<RefreshCw size={15} class="shrink-0" aria-hidden="true" />
			{busy ? 'Syncing…'
			: message ? 'Retry'
			: 'Sync now'}
		</button>
	</div>
	{#if $syncProblems.length}
		<ul class="mt-4 space-y-3">
			{#each $syncProblems as problem (`${problem.kind}:${problem.id}`)}
				<li class="text-sm">
					<p><strong>{problem.label}</strong>: {problem.message}</p>
					{#if problem.deleted}
						<button
							class="more-inline-action"
							disabled={busy}
							onclick={() => perform(() => resolveSyncProblem(problem, true))}>Undo deletion</button
						>
					{:else}
						<a class="more-inline-action" href={problem.href}>Open record</a>
						<button class="more-inline-action" disabled={busy} onclick={() => requestRemoval(problem)}
							>Remove record</button
						>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}
	{#if message}
		<p class="text-error mt-3 text-sm wrap-anywhere" role="alert">{message}</p>
		<p class="mt-3 text-sm text-(--more-muted)">
			Your edits remain saved locally. Correct the affected record or <a href="/login" class="link link-primary"
				>sign in to the same account</a
			>, then retry. Export your library before clearing browser data.
		</p>
		{#if /authenticat|sign in/i.test(message)}
			<a class="more-inline-action mt-3" href="/login">Sign in again</a>
		{/if}
	{/if}
</SettingSection>

<DeleteConfirmationDialog
	bind:dialog={removalDialog}
	title="Remove library record?"
	description={removal ?
		`“${removal.label}” will be removed from your library on this device. The removal will sync to your other devices when possible.`
	:	''}
	confirmLabel="Remove record"
	disabledReason={removalAvailable ? undefined : 'This record no longer needs sync recovery.'}
	onconfirm={async () => {
		if (removal && removalAvailable) await resolveSyncProblem(removal, false);
	}}
/>
