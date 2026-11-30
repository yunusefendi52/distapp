<template>
  <div class="aside-managed-promo">
    <p class="aside-managed-promo__title">Try DistApp</p>
    <p class="aside-managed-promo__text">
      Skip the server setup and start distributing your apps right away.
    </p>
    <a class="aside-managed-promo__link" href="https://distapp.app/" target="_blank" rel="noreferrer">
      Get started
    </a>
  </div>
</template>

<style scoped>
.aside-managed-promo {
  margin-top: 16px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  padding: 16px;
  background: var(--vp-c-bg-soft);
}

.aside-managed-promo__title {
  margin: 0;
  font-size: 13px;
  font-weight: 600;
  color: var(--vp-c-text-1);
}

.aside-managed-promo__text {
  margin: 8px 0 0;
  font-size: 13px;
  line-height: 1.5;
  color: var(--vp-c-text-2);
}

.aside-managed-promo__link {
  display: inline-block;
  margin-top: 12px;
  font-size: 13px;
  font-weight: 600;
  color: var(--vp-c-brand-1);
  text-decoration: none;
}

.aside-managed-promo__link:hover {
  color: var(--vp-c-brand-2);
}
</style>
