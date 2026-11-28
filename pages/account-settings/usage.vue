<template>
    <div v-if="status === 'pending' && !data" class="py-2 flex flex-col gap-4" data-testid="usage-loading">
        <AppCard>
            <div class="flex flex-col gap-4">
                <div class="flex flex-col gap-2">
                    <Skeleton width="10rem" height="1.25rem" />
                    <Skeleton width="18rem" height="0.875rem" />
                </div>
                <div class="flex flex-col gap-2">
                    <Skeleton width="12rem" height="2rem" />
                    <Skeleton width="100%" height="0.75rem" borderRadius="9999px" />
                    <div class="flex justify-between gap-4">
                        <Skeleton width="8rem" height="0.75rem" />
                        <Skeleton width="6rem" height="0.75rem" />
                    </div>
                </div>
            </div>
        </AppCard>
        <div class="flex flex-col">
            <div v-for="i in 3" :key="i"
                class="flex items-center gap-4 border-b border-[var(--p-content-border-color)] px-4 py-3 last:border-0">
                <Skeleton width="12rem" height="1rem" />
                <Skeleton width="6rem" height="1rem" class="ml-auto" />
                <Skeleton width="4rem" height="1rem" />
            </div>
        </div>
    </div>

    <div v-else-if="status === 'error'" class="py-2">
        <AppCard>
            <div class="flex flex-col gap-3">
                <span class="font-medium">Unable to load usage</span>
                <span class="text-sm text-[var(--p-text-muted-color)]">Something went wrong while loading your storage usage.</span>
                <div>
                    <Button label="Try again" outlined size="small" @click="() => refresh()" />
                </div>
            </div>
        </AppCard>
    </div>

    <div v-else class="py-2 flex flex-col gap-4">
        <AppCard>
            <div class="flex flex-col gap-4">
                <div class="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                    <div class="flex flex-col gap-1">
                        <span class="text-lg font-semibold">Storage usage</span>
                        <span class="text-sm text-[var(--p-text-muted-color)]">Total artifact storage across organizations you own.</span>
                    </div>
                    <NuxtLink :to="{ name: 'account-settings-billing' }"
                        class="text-sm font-medium text-[var(--p-text-color)] underline underline-offset-2">
                        Manage billing
                    </NuxtLink>
                </div>

                <div class="flex flex-col gap-2">
                    <div class="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                        <span class="text-3xl font-semibold">{{ formatStorageSize(totalStorageBytes) }}</span>
                        <span class="text-[var(--p-text-muted-color)]">/ {{ formatStorageSize(maxStorageBytes) }}</span>
                        <span class="text-sm text-[var(--p-text-muted-color)]">used</span>
                    </div>

                    <ProgressBar :value="usagePercentValue" :showValue="false" class="usage-progress"
                        :pt="{ value: { style: { background: usageBarColor } } }"
                        :aria-label="`Storage usage ${usagePercentLabel}`" />
                    <div class="flex flex-wrap justify-between gap-x-4 gap-y-1 text-sm text-[var(--p-text-muted-color)]">
                        <span>{{ remainingLabel }}</span>
                        <span>{{ usagePercentLabel }} used</span>
                    </div>
                </div>

                <div class="text-sm text-[var(--p-text-muted-color)]">
                    <span>{{ proFeatures[0]?.desc2 }}</span>
                </div>
            </div>
        </AppCard>

        <DataTable :show-gridlines="false" :value="data?.usages || []" class="my-4">
            <Column field="orgDisplayName" header="Organization Name"></Column>
            <Column header="Size">
                <template #body="{ data }">
                    {{ data.storageSize ? `${formatStorageSize(data.storageSize)}` : '0 GB' }}
                </template>
            </Column>
        </DataTable>
    </div>
</template>

<script setup lang="ts">
import { formatBytes } from '#imports'

const { proFeatures } = usePricingPlans()

const { data, status, refresh } = useFetch('/api/usage/get-usage')

const totalStorageBytes = computed(() => Number(data.value?.totalStorage || 0))
const maxStorageBytes = computed(() => Math.max(0, Number(data.value?.maxUserArtifactSize || 0) * 1024 * 1024))

const usagePercent = computed(() => {
    if (!maxStorageBytes.value) return 0
    return (totalStorageBytes.value / maxStorageBytes.value) * 100
})
const usagePercentValue = computed(() => Math.min(100, Math.max(0, usagePercent.value)))
const usagePercentLabel = computed(() => formatPercent(usagePercent.value))

const remainingBytes = computed(() => Math.max(0, maxStorageBytes.value - totalStorageBytes.value))
const remainingLabel = computed(() => {
    if (maxStorageBytes.value <= 0) return 'No storage limit configured'
    if (remainingBytes.value <= 0) return 'Storage limit reached'
    return `${formatStorageSize(remainingBytes.value)} remaining`
})

const usageBarColor = computed(() => {
    if (usagePercent.value >= 100) return 'var(--p-red-500)'
    if (usagePercent.value >= 90) return 'var(--p-orange-500)'
    return 'var(--p-primary-color)'
})


const formatStorageSize = (bytes: number) => formatBytes(bytes, 2, true) || '0 B'

const formatPercent = (value: number) => {
    if (!Number.isFinite(value) || value <= 0) return '0%'
    if (value < 0.1) return '<0.1%'
    if (value >= 100) return `${Math.round(value)}%`
    return `${value.toFixed(value >= 10 ? 0 : 1)}%`
}
</script>

<style scoped>
:deep(.usage-progress) {
    height: 0.75rem;
}
</style>
