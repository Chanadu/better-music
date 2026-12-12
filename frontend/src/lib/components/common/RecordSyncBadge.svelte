<script lang="ts">
	import RecordSyncSymbol from './RecordSyncSymbol.svelte';

	import { getRecordSyncStatus, pendingRecords, syncStatus } from '$lib/scripts/database';
	import type { EntityId, LibraryEntity } from '$lib/scripts/types';

	let {
		entity,
		id,
		linkToRecovery = false,
	}: { entity: LibraryEntity; id: EntityId; linkToRecovery?: boolean } = $props();
	let status = $derived(getRecordSyncStatus($pendingRecords, entity, id, $syncStatus.state));
</script>

<RecordSyncSymbol {status} {linkToRecovery} />
