import DefaultTheme from 'vitepress/theme'
import { h } from 'vue'
import AsideManagedPromo from './components/AsideManagedPromo.vue'

export default {
  extends: DefaultTheme,
  Layout() {
    return h(DefaultTheme.Layout, null, {
      'aside-outline-after': () => h(AsideManagedPromo),
    })
  },
}
