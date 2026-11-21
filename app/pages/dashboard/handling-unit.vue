<script setup lang="ts">
definePageMeta({
   layout: 'dashboard',
   ssr: false,
   middleware: ['auth', 'permission'],
   permission: 'handling-unit:read',
})

// useHead({
//     title: "Dashboard | Handling Unit",
// });
</script>

<template>
   <div>Handling Unit</div>
</template>
