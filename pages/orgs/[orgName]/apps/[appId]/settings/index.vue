<template>
    <AppBarContainer>
        <div class="flex flex-row flex-1 gap-2 items-center">
            <NuxtLink :to="{
                name: 'orgs-orgName-apps-appId-index-releases',
                params: { orgName, appId: appName },
            }">
                <Button icon="pi pi-arrow-left" text rounded aria-label="Back to app"
                    v-tooltip.top="'Back to app'" data-testid="back_to_app_btn" />
            </NuxtLink>
            <AppTitle :title="title" />
            <div v-if="status === 'pending'">
                <ProgressSpinner style="width: 22px; height: 22px" strokeWidth="6" />
            </div>
        </div>
    </AppBarContainer>
    <div class="flex flex-col gap-3 px-4 py-3">
        <AppTabMenu :items="items" />
        <NuxtPage />
    </div>
</template>

<script setup lang="ts">
const route = useRoute()

const items = ref<MenuItem[]>([
    {
        label: 'App Info',
        routeName: 'app-info-settings',
        command: navigateFromTab,
    },
    {
        label: 'API Keys',
        routeName: 'app-info-api-keys',
        command: navigateFromTab,
    },
    {
        label: 'Retention',
        routeName: 'app-info-retention',
        command: navigateFromTab,
    },
    {
        label: 'Danger',
        icon: 'pi pi-exclamation-triangle',
        routeName: 'settings-danger-app',
        command: navigateFromTab,
    },
])

if (import.meta.client) {
    watchEffect(() => {
        if (route.name === 'orgs-orgName-apps-appId-settings') {
            navigateTo({
                name: items.value[0].routeName,
                replace: true,
            })
        }
    })
}

const { params } = useRoute()

const appName = params.appId as string
const orgName = params.orgName as string

const detailApp = useFetch('/api/detail-app', {
    query: {
        appName: appName,
        orgName: orgName,
    },
})
const { status } = detailApp

const title = useTitleApp(computed(() => {
    const appDisplayName = detailApp.data.value?.displayName
    return appDisplayName ? `${appDisplayName} Settings` : 'Settings'
}))
</script>

<style></style>