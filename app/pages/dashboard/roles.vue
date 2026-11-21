<script setup lang="ts">
import RolePage from '~/components/modules/role/RolePage.vue'

definePageMeta({
   layout: 'dashboard',
   ssr: false,
   middleware: ['auth', 'permission'],
   permission: 'role:read',
})
</script>

<template>
   <RolePage />
</template>
