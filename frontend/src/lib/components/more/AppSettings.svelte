<script lang="ts">
	import { Info } from '@lucide/svelte';
	import AccountSettings from './AccountSettings.svelte';
	import AppInformationDialog from './AppInformationDialog.svelte';
	import ExportLibrarySetting from './ExportLibrarySetting.svelte';
	import ImportLibrarySetting from './ImportLibrarySetting.svelte';
	import SettingRow from './SettingRow.svelte';
	import SyncStatusSetting from './SyncStatusSetting.svelte';

	let appInformationDialog: AppInformationDialog;
</script>

<section aria-label="Data &amp; support" class="grid gap-6 lg:gap-8">
	<SyncStatusSetting />
	<div class="grid grid-cols-2 items-start gap-3">
		<ImportLibrarySetting />
		<ExportLibrarySetting />
	</div>
	<AccountSettings />
	<div class="border-t border-(--more-muted)/20 pt-2">
		<SettingRow title="About" icon={Info} tone="accent" onclick={() => appInformationDialog.open()} />
	</div>
</section>

<AppInformationDialog bind:this={appInformationDialog} />
