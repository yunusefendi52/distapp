export default defineEventHandler(async event => {
    if (!isBillingEnabled(event)) {
        return undefined
    }

    const discountId = getDiscountByUser(event.context.auth?.userId || '')
    if (!discountId) {
        return undefined
    }

    const polar = createPollar()
    const discount = await polar.discounts.get(discountId)
    if (!validateIfDiscountValid(discount.ends_at)) {
        return undefined;
    }

    const basisPoints = "basis_points" in discount ? discount.basis_points : 0
    return {
        basisPoints: basisPoints,
        maxRedemptions: discount.max_redemptions,
        startsAt: discount.starts_at,
        endsAt: discount.ends_at,
    }
})

export function validateIfDiscountValid(discountEndsAt: string | null) {
    const now = new Date()
    const nowDate = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const endsAt = discountEndsAt ? new Date(discountEndsAt) : null
    // Validate only if discount has expiry
    if (endsAt && nowDate >= endsAt) {
        return false
    }

    return true
}