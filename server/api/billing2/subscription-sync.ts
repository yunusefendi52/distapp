import { syncUserSubscription } from "../billing/subscription-sync";
import { Webhooks } from '../../polar/webhookHandler'

export default defineEventHandler((event) => {
    const { } = useRuntimeConfig(event)
    const webhooksHandler = Webhooks({
        webhookSecret: getPolarEnv().webhookSecretKey,
        onPayload: async (payload) => {
            if (payload.type === 'subscription.active'
                || payload.type === 'subscription.canceled'
                || payload.type === 'subscription.revoked'
                || payload.type === 'subscription.uncanceled') {
                await syncUserSubscription(
                    event.context.drizzle,
                    payload.data.metadata.userId as string,
                    payload.data.metadata.p_user_id as string,
                    payload.data.id, {
                    card_brand: '-',
                    created_at: payload.data.created_at,
                    customer_id: payload.data.customer_id,
                    ends_at: payload.data.ends_at || null,
                    first_subscription_item: {
                        created_at: payload.data.created_at,
                        updated_at: payload.data.modified_at || '',
                        price_id: 0,
                        quantity: 0, // Do not set this to other value, we use this null in db to detect user active subs from db
                        subscription_id: 0,
                    },
                    product_id: 0,
                    product_name: payload.data.product.name,
                    renews_at: payload.data.current_period_end,
                    status: payload.data.status,
                    status_formatted: payload.data.status,
                    test_mode: getPolarTestMode(),
                    updated_at: payload.data.modified_at || '',
                    user_email: payload.data.customer.email || null,
                    user_name: payload.data.customer.name || '',
                    variant_id: 0,
                    variant_name: '',
                }, '', payload.type)
            }
        },
    });

    return webhooksHandler(event);
});
