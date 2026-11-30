<script setup lang="ts">
definePageMeta({
   layout: 'dashboard',
   ssr: false,
   middleware: ['auth', 'permission'],
   permission: 'receiving:read',
})

// useHead({
//     title: "Dashboard | Receivings",
// });
</script>

<template>
   <div>Receivings</div>
</template>
