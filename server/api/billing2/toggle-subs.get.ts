import { getActiveSubs } from "./update-payment.get"

export default defineEventHandler(async event => {
    if (!isBillingEnabled(event)) {
        throw createError({
            message: 'Billing disabled',
        })
    }

    const { isCancel: isCancelStr } = getQuery(event)
    const isCancel = isCancelStr === 'true'
    const polar = createPollar()
    const activeSubs = await getActiveSubs(event.context.auth.userId)
    if (!activeSubs) {
        throw createError({
            message: `You cannot update subscription. You don't have subscription.`
        })
    }
    await polar.subscriptions.update(activeSubs.id, {
        cancel_at_period_end: isCancel,
    })
})