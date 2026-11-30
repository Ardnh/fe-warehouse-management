<script setup lang="ts">
definePageMeta({
   layout: 'default',
})

useHead({
   title: '403 - Access Forbidden',
})
</script>

<template>
   <div class="min-h-[80vh] flex items-center justify-center px-6 py-12">
      <div class="w-full max-w-lg text-center">
         <!-- Error Illustration -->
         <div class="relative mx-auto mb-8 flex size-24 items-center justify-center rounded-3xl bg-error-50 dark:bg-error-950/30">
            <UIcon name="i-lucide-shield-alert" class="size-12 text-error-500" />
         </div>

         <!-- Error Code -->
         <h1 class="text-7xl font-bold tracking-tight text-highlighted">403</h1>

         <h2 class="mt-4 text-2xl font-semibold text-highlighted">Access Forbidden</h2>

         <p class="mx-auto mt-3 max-w-md text-sm leading-6 text-muted">
            You don't have permission to access this page. Please contact your administrator if you believe this is a mistake.
         </p>

         <!-- Actions -->
         <div class="mt-8 flex flex-wrap items-center justify-center gap-3">
            <UButton to="/dashboard" icon="i-lucide-layout-dashboard" color="primary"> Back to Dashboard </UButton>

            <UButton variant="outline" color="neutral" icon="i-lucide-arrow-left" @click="$router.back()"> Go Back </UButton>
         </div>

         <!-- Footer -->
         <p class="mt-12 text-xs text-muted">Error Code: 403 · Forbidden</p>
      </div>
   </div>
</template>
