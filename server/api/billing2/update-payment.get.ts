export async function getActiveSubs(userId: string) {
    const polar = createPollar()
    const activeSubs = await polar.subscriptions.list({
        metadata: {
            userId: userId,
        },
        limit: 2,
        sorting: ['-started_at']
    }).then(e => e.items.find(s => s.status === 'active' || s.status === 'past_due'))
    return activeSubs
}

export default defineEventHandler(async event => {
    if (!isBillingEnabled(event)) {
        throw createError({
            message: 'Billing disabled',
        })
    }

    const polar = createPollar()
    const activeSubs = await getActiveSubs(event.context.auth.userId)
    if (!activeSubs) {
        throw createError({
            message: `You cannot update payment. You don't have subscription.`
        })
    }

    const { customer_portal_url } = await polar.customerSessions.create({
        customer_id: activeSubs.customer_id,
    })
    return customer_portal_url
})