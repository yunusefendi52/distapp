export default defineEventHandler(async event => {
    const userId = event.context.auth.userId
    const db = event.context.drizzle
    const usages = await db.select({
        orgDisplayName: tables.organizations.displayName,
        orgId: tables.organizations.id,
        storageSize: sql<number>`sum(${tables.artifacts.fileContentLength}) + sum(coalesce(${tables.artifacts.fileApkContentLength}, 0))`,
    })
        .from(tables.artifacts)
        .rightJoin(tables.organizationsPeople, eq(tables.organizationsPeople.organizationId, tables.artifacts.organizationId))
        .rightJoin(tables.organizations, eq(tables.organizations.id, tables.organizationsPeople.organizationId))
        .rightJoin(tables.users, eq(tables.users.id, tables.organizationsPeople.userId))
        .groupBy(tables.organizations.id, tables.organizations.displayName, tables.organizations.name)
        .where(and(
            eq(tables.users.id, userId),
            eq(tables.organizationsPeople.role, 'owner'),
        ))

    const firstOrgId = usages.find(e => true)?.orgId
    if (!firstOrgId) {
        const {
            APP_LIMIT_SIZE_ARTIFACT_MB,
            APP_LIMIT_PRO_SIZE_ARTIFACT_MB,
        } = useRuntimeConfig(event)
        const ownerUserSubs = await getUserSubFromDb(event)
        const isSubsActive = checkIfSubsActive(event, ownerUserSubs)
        return {
            totalStorage: 0,
            maxUserArtifactSize: isSubsActive ? APP_LIMIT_PRO_SIZE_ARTIFACT_MB : APP_LIMIT_SIZE_ARTIFACT_MB,
            usages: [] as typeof usages,
        }
    }

    const [userFeature, artifactSize] = await Promise.all([getUserFeature(event, firstOrgId), getArtifactSizeByOrg(event, firstOrgId)])
    const maxUserArtifactSize = userFeature.artifactSizeLimit

    return {
        totalStorage: artifactSize.artifactSize || 0,
        maxUserArtifactSize,
        usages,
    }
})