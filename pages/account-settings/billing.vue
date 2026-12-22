<template>
    <div v-if="showSkeleton" data-testid="menu-loading"
        class="flex max-w-full flex-col lg:max-w-5xl mx-auto my-10 gap-5">
        <div class="flex-1 flex flex-col lg:flex-row gap-5 items-start">
            <div v-for="i in 2" :key="i" class="w-full flex flex-col rounded-2xl border border-[var(--p-content-border-color)] p-6">
                <div class="flex items-center justify-between">
                    <Skeleton width="6rem" height="1.25rem" />
                    <Skeleton width="4rem" height="1.1rem" borderRadius="9999px" />
                </div>
                <div class="mt-3 flex items-baseline gap-1">
                    <Skeleton width="5rem" height="2.25rem" />
                    <Skeleton width="3rem" height="1rem" />
                </div>
                <div class="mt-6 flex flex-col gap-3">
                    <div v-for="j in 4" :key="j" class="flex justify-between gap-3">
                        <Skeleton width="40%" height="1rem" />
                        <Skeleton width="25%" height="1rem" />
                    </div>
                </div>
                <Skeleton class="mt-5" height="2.25rem" borderRadius="6px" />
            </div>
        </div>
    </div>
    <div v-else-if="data?.doNotShow">
        Billing disabled
    </div>
    <div v-else class="flex max-w-full flex-col lg:max-w-5xl mx-auto my-10 gap-5">
        <div class="flex-1 flex flex-col lg:flex-row gap-5 items-start">
            <PlanCard class="w-full" :name="proPlan.name" :price="proPlan.price" :period="proPlan.period"
                :features="proFeatures" highlighted>
                <div class="mt-5 flex flex-col gap-2">
                    <template v-if="data?.plan === planName">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <span>{{ data?.endsAt ? 'Ends' : 'Renews' }} at {{ formatDateTime(data?.endsAt ||
                                data?.renewsAt || undefined)
                            }}</span>
                            <Tag :value="statusLabel" :severity="statusSeverity" rounded />
                        </div>
                        <Button v-if="data?.isCancelled" label="Resume Subscription" outlined
                            :loading="toggleSubsPending" fluid @click="() => toggleSubs(false)" class="mt-3" />
                        <Button v-else :loading="toggleSubsPending" label="Cancel Renew" outlined class="mt-3"
                            @click="() => cancelDialogVisible = true" />
                        <Button label="Manage Billing" outlined :loading="updatePaymentPending" fluid
                            @click="() => updatePayment()" class="mt-3" />
                    </template>
                    <div v-if="data?.plan !== planName">
                        <DiscountLabel />
                        <Button label="Checkout" outlined :loading="isPending" fluid
                            @click="() => mutate()" class="mt-3" data-testid="checkout_btn" />
                    </div>
                </div>
            </PlanCard>
            <PlanCard class="w-full" :name="freePlan.name" :price="freePlan.price" :features="freeFeatures">
                <Button v-if="data?.plan !== planName" class="mt-5" label="Your current plan" outlined disabled
                    data-testid="btn_free_current" />
            </PlanCard>
        </div>
        <div class="text-center text-sm text-gray-500 mt-5">
            <p>Questions about billing? Contact us at
                <a href="mailto:contact@distapp.app" class="underline">contact@distapp.app</a>
            </p>
        </div>

        <Dialog v-model:visible="cancelDialogVisible" modal header="Cancel Renewal"
            :style="{ width: 'min(26rem, 90vw)' }">
            <div class="flex flex-col gap-4">
                <p class="text-sm">
                    Your subscription will stay active until
                    <span class="font-semibold">{{ formatDateOnly(data?.endsAt || data?.renewsAt || undefined) }}</span>.
                    You won't be charged again after that, and you can resume your subscription anytime before then.
                </p>
                <div class="flex justify-end gap-2">
                    <Button type="button" label="Keep Subscription"
                        @click="cancelDialogVisible = false" />
                    <Button type="button" label="Cancel Renewal" severity="danger" outlined
                        :loading="toggleSubsPending" @click="confirmCancelRenewal" />
                </div>
            </div>
        </Dialog>
    </div>
</template>

<script setup lang="ts">
import Skeleton from 'primevue/skeleton'
import { formatDateOnly, formatDateTime } from '#imports'

const { plans, freeFeatures, proFeatures } = usePricingPlans()
const proPlan = plans.find(p => p.name === 'Pro')!
const freePlan = plans.find(p => p.name === 'Free')!

const { data, status, refresh } = useFetch('/api/billing2/current-billing')

const showSkeleton = computed(() => (!status.value || status.value === 'pending') && !data.value)

const statusLabels: Record<string, string> = {
    active: 'Active',
    trialing: 'Trialing',
    past_due: 'Past due',
    paused: 'Paused',
    canceled: 'Canceled',
    unpaid: 'Unpaid',
    incomplete: 'Incomplete',
    incomplete_expired: 'Incomplete expired',
    trial_ended: 'Trial ended',
}

const statusSeverities: Record<string, 'success' | 'info' | 'warn' | 'secondary' | 'danger'> = {
    active: 'success',
    trialing: 'info',
    past_due: 'warn',
    paused: 'secondary',
    canceled: 'danger',
    unpaid: 'danger',
    incomplete: 'danger',
    incomplete_expired: 'danger',
    trial_ended: 'danger',
}

const statusLabel = computed(() => {
    if (data.value?.isCancelled) return 'Canceling'
    const value = data.value?.status
    return value ? statusLabels[value] ?? value : ''
})

const statusSeverity = computed(() => {
    if (data.value?.isCancelled) return 'warn'
    const value = data.value?.status
    return value ? statusSeverities[value] ?? 'secondary' : 'secondary'
})

const { mutate, isPending } = useMutation({
    mutationFn: () => $fetch.raw('/api/billing2/checkout', {
        method: 'get',
        query: {
            'checkoutOrigin': window.origin,
        },
    }).then(e => {
        location.href = e._data!
    })
})
const cancelDialogVisible = ref(false)

const { mutate: toggleSubs, isPending: toggleSubsPending } = useMutation({
    mutationFn: async (isCancel: boolean) => {
        await $fetch.raw('/api/billing2/toggle-subs', {
            method: 'get',
            query: {
                'isCancel': isCancel,
            },
        })
        await new Promise(r => setTimeout(r, 1500))
        refresh()
    }
})

const confirmCancelRenewal = () => {
    cancelDialogVisible.value = false
    toggleSubs(true)
}

const { mutate: updatePayment, isPending: updatePaymentPending } = useMutation({
    mutationFn: async () => {
        const r = await $fetch.raw('/api/billing2/update-payment', {
            method: 'get',
        })
        window.open(r._data, '_blank')
    }
})

const planName = 'DistApp Pro'
</script>
