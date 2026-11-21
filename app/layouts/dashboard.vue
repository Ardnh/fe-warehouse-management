<script setup lang="ts">
import type { NavigationMenuItem } from '@nuxt/ui'
import { useToast } from '@nuxt/ui/runtime/composables/useToast.js'
import type { SidebarSection } from '~/models'
import { useAuthStore } from '~/stores'
import { INITIAL_SIDEBAR } from '~/constants'

const route = useRoute()
const toast = useToast()
const { hasAccess, hasAccessModule } = useAccess()
const authStore = useAuthStore()
const userStore = useUserStore()

const open = ref(false)
const activePageName = ref('Dashboard')

const links = [
   {
      type: 'label',
      label: 'Analytics',
   },
   {
      type: 'trigger',
      label: 'Overview',
      description: 'Overview page',
      icon: 'i-lucide-house',
      to: '/dashboard',
      permission: 'overview:',
      onSelect: () => {
         activePageName.value = 'Overview'
         useHead({ title: `Dashboard | ${activePageName.value}` })
      },
   },
   {
      type: 'label',
      label: 'Master Data',
   },
   {
      type: 'trigger',
      label: 'Customer',
      description: 'Customer management',
      icon: 'i-lucide-users',
      to: '/dashboard/customer',
      permission: 'customer:',
      onSelect: () => {
         activePageName.value = 'Customer'
         useHead({ title: `Dashboard | ${activePageName.value}` })
      },
   },
   {
      type: 'trigger',
      label: 'Product',
      description: 'Product management',
      icon: 'i-lucide-package',
      to: '/dashboard/product',
      permission: 'product:',
      onSelect: () => {
         activePageName.value = 'Product'
         useHead({ title: `Dashboard | ${activePageName.value}` })
      },
   },
   {
      type: 'trigger',
      label: 'Warehouse',
      description: 'Warehouse management',
      icon: 'i-lucide-warehouse',
      to: '/dashboard/warehouse',
      permission: 'warehouse:',
      onSelect: () => {
         activePageName.value = 'Warehouse'
         useHead({ title: `Dashboard | ${activePageName.value}` })
      },
   },
   {
      type: 'trigger',
      label: 'Locations',
      description: 'Location management',
      icon: 'i-lucide-map-pin',
      to: '/dashboard/location',
      permission: 'location:',
      onSelect: () => {
         activePageName.value = 'Locations'
         useHead({ title: `Dashboard | ${activePageName.value}` })
      },
   },
   {
      type: 'trigger',
      label: 'UOMS',
      description: 'UOMS management',
      icon: 'i-lucide-ruler',
      to: '/dashboard/uoms',
      permission: 'uoms:',
      onSelect: () => {
         activePageName.value = 'UOMS'
         useHead({ title: `Dashboard | ${activePageName.value}` })
      },
   },
   {
      type: 'label',
      label: 'Transactions',
   },
   {
      type: 'trigger',
      label: 'Inbound Orders',
      icon: 'i-lucide-package-plus',
      description: 'Inbound Orders management',
      to: '/dashboard/inbound-orders',
      permission: 'inbound-order:',
      onSelect: () => {
         activePageName.value = 'Inbound Orders'
         useHead({ title: `Dashboard | ${activePageName.value}` })
      },
   },
   {
      type: 'trigger',
      label: 'Receivings',
      icon: 'i-lucide-clipboard-check',
      description: 'Receivings management',
      to: '/dashboard/receivings',
      permission: 'receiving:',
      onSelect: () => {
         activePageName.value = 'Receivings'
         useHead({ title: `Dashboard | ${activePageName.value}` })
      },
   },
   {
      type: 'trigger',
      label: 'Handling Unit',
      icon: 'i-lucide-boxes',
      description: 'Handling Unit management',
      to: '/dashboard/handling-unit',
      permission: 'handling-unit:',
      onSelect: () => {
         activePageName.value = 'Handling Unit'
         useHead({ title: `Dashboard | ${activePageName.value}` })
      },
   },
   {
      type: 'label',
      label: 'Users Management',
   },
   {
      type: 'trigger',
      label: 'Users',
      description: 'Users management',
      icon: 'i-lucide-circle-user',
      to: '/dashboard/users',
      permission: 'user:',
      onSelect: () => {
         activePageName.value = 'Users'
         useHead({ title: `Dashboard | ${activePageName.value}` })
      },
   },
   {
      type: 'trigger',
      label: 'Roles',
      description: 'Roles management',
      icon: 'i-lucide-user-shield',
      to: '/dashboard/roles',
      permission: 'role:',
      onSelect: () => {
         activePageName.value = 'Roles'
         useHead({ title: `Dashboard | ${activePageName.value}` })
      },
   },
] satisfies NavigationMenuItem[]

const buildSidebarMenuByPermissions = computed<NavigationMenuItem[]>(() => {
   const modules: NavigationMenuItem[] = []

   for (const item of links) {
      if (item.type === 'label') {
         modules.push(item)
      }

      if (item.type === 'trigger') {
         if (hasAccessModule(item.permission)) {
            modules.push(item)
         }
      }
   }

   return modules
   // const { analytics, master_data, transactions, user_management } = initialSidebarMenu
   // return [...analytics, ...master_data, ...transactions, ...user_management]
})

const showModal = () => {
   open.value = !open.value
}

async function onLogout() {
   await authStore.logout()
}

onBeforeMount(() => {
   useHead({ title: `Dashboard | ${activePageName.value}` })
})
</script>
<template>
   <UDashboardGroup unit="rem">
      <UDashboardSidebar
         id="default"
         v-model:open="open"
         collapsible
         resizable
         class="bg-elevated/25"
         :ui="{
            footer: 'lg:border-t lg:border-default bg-default',
            body: 'bg-default',
            header: 'bg-default',
         }"
      >
         <template #header="{ collapsed }">
            <div class="font-extrabold text-4xl flex justify-center text-amber-500 italic w-full">WMS.GO</div>
         </template>

         <template #default="{ collapsed }">
            <UDashboardSearchButton :collapsed="collapsed" class="bg-transparent ring-default" />
            <UNavigationMenu :collapsed="collapsed" :items="buildSidebarMenuByPermissions" orientation="vertical" tooltip popover />
         </template>

         <template #footer="{ collapsed }">
            <div class="flex w-full flex-col gap-1">
               <UButton
                  to="/dashboard/profile"
                  icon="i-lucide-circle-user-round"
                  :label="collapsed ? undefined : 'My profile'"
                  color="neutral"
                  variant="ghost"
                  class="w-full"
                  :block="collapsed"
               />
               <UButton icon="i-lucide-log-out" :label="collapsed ? undefined : 'Sign out'" color="error" variant="ghost" class="w-full" :block="collapsed" @click="onLogout" />
            </div>
         </template>
      </UDashboardSidebar>

      <UDashboardPanel hboardPanel id="home" :ui="{ body: 'bg-muted' }">
         <template #header>
            <UDashboardNavbar :title="activePageName" :ui="{ right: 'gap-3' }">
               <template #leading>
                  <UDashboardSidebarCollapse />
               </template>

               <template #right>
                  <!-- <UButton
                            v-if="activePageName !== 'Dashboard'"
                            icon="i-lucide-plus"
                            size="md"
                            color="primary"
                            variant="solid"
                            @click="showModal"
                        >
                            New {{ activePageName }}
                        </UButton> -->
                  <UColorModeButton />
               </template>
            </UDashboardNavbar>
         </template>

         <template #body>
            <Transition name="page" mode="out-in">
               <div :key="$route.fullPath">
                  <slot />
               </div>
            </Transition>
         </template>
      </UDashboardPanel>
   </UDashboardGroup>
</template>
