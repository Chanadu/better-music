<script lang="ts">
	import { onMount } from 'svelte';
	import { online } from 'svelte/reactivity/window';
	import AccountSettingRow from './AccountSettingRow.svelte';
	import AccountActionDialog from './AccountActionDialog.svelte';
	import SettingSection from './SettingSection.svelte';
	import { LockKeyhole, LogOut, Mail, Trash2 } from '@lucide/svelte';
	import { accountApi } from '$lib/scripts/api';
	import { logout } from '$lib/scripts/auth';
	import { pendingRecords, storageProblem, syncStatus } from '$lib/scripts/database';
	import { libraryDataHref } from '$lib/scripts/library-navigation';

	let accountEmail = $state('');
	let loadFailed = $state(false);
	let loadingAccount = $state(false);
	let actionDialog = $state<AccountActionDialog>();
	let logoutError = $state('');
	let loggingOut = $state(false);
	const accountRequest = new AbortController();
	const accountMessages = {
		offline: 'Connect to the internet to manage your account.',
		browser: 'Open Better Music in a browser that supports Web Locks to manage your account.',
		storage: 'Use Try again in the local storage notice above to manage your account.',
		pending: 'Sync your saved changes before managing your account.',
		syncing: 'Account actions are available after the library finishes syncing.',
		error: 'Could not load your account details.',
		loading: 'Loading account details…',
	};
	let accountBlocker: keyof typeof accountMessages | null = $derived(
		online.current !== true ? 'offline'
		: !navigator.locks ? 'browser'
		: $storageProblem ? 'storage'
		: $pendingRecords.length ? 'pending'
		: $syncStatus.state === 'connecting' ? 'syncing'
		: loadFailed ? 'error'
		: !accountEmail ? 'loading'
		: null,
	);
	let actionsDisabled = $derived(accountBlocker !== null);
	let logoutDisabled = $derived(actionsDisabled || loggingOut);

	async function loadAccount() {
		if (accountEmail || loadingAccount || online.current !== true) return;

		loadingAccount = true;
		loadFailed = false;
		try {
			const { email } = await accountApi.get({ signal: accountRequest.signal });
			accountEmail = email;
		} catch {
			if (!accountRequest.signal.aborted) loadFailed = true;
		} finally {
			loadingAccount = false;
		}
	}

	onMount(() => {
		let lastSync: number | null = null;
		void loadAccount();

		const unsubscribe = syncStatus.subscribe(({ lastSyncedAt }) => {
			if (lastSyncedAt !== null && lastSyncedAt !== lastSync) {
				lastSync = lastSyncedAt;
				void loadAccount();
			}
		});

		return () => {
			accountRequest.abort();
			unsubscribe();
		};
	});

	async function signOut() {
		if (logoutDisabled) return;

		loggingOut = true;
		logoutError = '';
		try {
			await logout();
			location.assign('/login');
		} catch (error) {
			logoutError = error instanceof Error ? error.message : 'Could not sign out. Try again.';
		} finally {
			loggingOut = false;
		}
	}
</script>

<svelte:window ononline={loadAccount} />

<SettingSection label="Personal details">
	<div>
		{#if accountBlocker}
			<div class="mb-3 flex flex-wrap items-center gap-x-3 rounded-lg bg-(--bm-secondary)/55 px-3 text-sm">
				<p class="py-2.5 text-(--bm-text-muted)" role="status">{accountMessages[accountBlocker]}</p>
				{#if accountBlocker === 'error'}
					<button type="button" class="more-inline-action" onclick={loadAccount}>Retry account lookup</button>
				{:else if accountBlocker === 'pending' || accountBlocker === 'syncing'}
					<a href={libraryDataHref} class="more-inline-action">Library data</a>
				{/if}
			</div>
		{/if}
		<div class="grid gap-1.5 lg:gap-2">
			<AccountSettingRow
				title="Email address"
				description={accountEmail}
				actionLabel="Change"
				icon={Mail}
				disabled={actionsDisabled}
				onclick={() => actionDialog?.open('email', accountEmail)}
			/>

			<AccountSettingRow
				title="Password"
				description="Change your account password"
				actionLabel="Change"
				icon={LockKeyhole}
				disabled={actionsDisabled}
				onclick={() => actionDialog?.open('password')}
			/>

			<AccountSettingRow
				title="Sign out"
				description={logoutError || 'Sign out of Better Music on this device'}
				actionLabel={loggingOut ? 'Signing out...' : 'Sign out'}
				icon={LogOut}
				tone="accent"
				disabled={logoutDisabled}
				onclick={signOut}
			/>

			<AccountSettingRow
				title="Delete account"
				description="Permanently remove your library and account"
				actionLabel="Delete"
				icon={Trash2}
				tone="error"
				disabled={actionsDisabled}
				onclick={() => actionDialog?.open('delete')}
			/>
		</div>
	</div>
</SettingSection>

<AccountActionDialog bind:this={actionDialog} />
