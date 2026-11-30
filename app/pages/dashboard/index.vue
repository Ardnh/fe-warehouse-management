<script setup lang="ts">
import { useUserStore } from '#imports'
import { onMounted } from 'vue'

const userStore = useUserStore()
const { userProfile } = storeToRefs(userStore)

definePageMeta({
   layout: 'dashboard',
   ssr: false,
   middleware: ['auth'],
})
</script>

<template>
   <pre>{{ userProfile }}</pre>
</template>

<style lang="scss" scoped></style>
