<script setup lang="ts">
import DeleteConfirmationModal from '~/components/modal/DeleteConfirmationModal.vue'
import type { ZoneFormPayload } from '~/components/form/zone/FormCreateEditZone.vue'
import type { Row as TableRow } from '@tanstack/vue-table'
import type { Zone } from '~/models'

// Route and stores
const route = useRoute()
const router = useRouter()
const warehouseId = route.params.id as string
const warehouseStore = useWarehouseStore()
const zoneStore = useZoneStore()
const { warehouse } = storeToRefs(warehouseStore)
const { zones } = storeToRefs(zoneStore)
const toast = useToast()
const UButton = resolveComponent('UButton')
const UBadge = resolveComponent('UBadge')

const isFormOpen = ref(false)
const isDeleteDialogOpen = ref(false)
const selectedZone = ref<Zone>()

function getStatusColor(status: string) {
   return status === 'ACTIVE' ? 'success' : 'neutral'
}

// Zone table
const columns = [
   {
      accessorKey: 'code',
      header: 'Kode',
      cell: ({ row }: { row: TableRow<Zone> }) => h('span', { class: 'font-mono font-semibold text-highlighted' }, row.original.code),
   },
   {
      accessorKey: 'name',
      header: 'Nama zone',
      cell: ({ row }: { row: TableRow<Zone> }) => h('span', { class: 'font-medium text-highlighted' }, row.original.name),
   },
   {
      accessorKey: 'type',
      header: 'Tipe',
      cell: ({ row }: { row: TableRow<Zone> }) => h(UBadge, { color: 'primary', variant: 'subtle' }, () => row.original.type),
   },
   {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }: { row: TableRow<Zone> }) =>
         h(
            UBadge,
            {
               color: getStatusColor(row.original.status),
               variant: 'subtle',
            },
            () => (row.original.status === 'ACTIVE' ? 'Aktif' : 'Nonaktif')
         ),
   },
   {
      id: 'actions',
      meta: { class: { th: 'text-right', td: 'text-right' } },
      cell: ({ row }: { row: TableRow<Zone> }) =>
         h('div', { class: 'flex justify-end gap-1' }, [
            h(UButton, {
               icon: 'i-lucide-trash-2',
               color: 'error',
               variant: 'soft',
               size: 'sm',
               loading: zoneStore.isLoading('zone.remove'),
               'aria-label': 'Hapus',
               onClick: () => openDeleteDialog(row.original),
            }),
            h(UButton, {
               icon: 'i-lucide-pencil',
               color: 'neutral',
               variant: 'soft',
               size: 'sm',
               'aria-label': 'Edit',
               onClick: () => openEditForm(row.original),
            }),
            h(UButton, {
               icon: 'i-lucide-external-link',
               color: 'neutral',
               variant: 'soft',
               size: 'sm',
               'aria-label': 'Lihat',
               onClick: () => viewZone(row.original),
            }),
         ]),
   },
]

// Data loading
async function loadWarehouseDetails() {
   await Promise.all([
      warehouseStore.findById(warehouseId),
      zoneStore.findByWarehouseId(
         {
            page: 1,
            page_size: 100,
            search: '',
         },
         warehouseId
      ),
   ])
}

// Zone form actions
function openCreateForm() {
   selectedZone.value = undefined
   isFormOpen.value = true
}

async function openEditForm(zone: Zone) {
   selectedZone.value = zone
   isFormOpen.value = true

   const detail = await zoneStore.findById(zone.id)
   if (detail.ok) selectedZone.value = detail.data.data
}

function closeForm() {
   isFormOpen.value = false
   selectedZone.value = undefined
}

async function submitForm({ payload }: { payload: ZoneFormPayload }) {
   try {
      const result = selectedZone.value
         ? await zoneStore.update(selectedZone.value.id, payload)
         : await zoneStore.create(payload as Extract<ZoneFormPayload, { warehouse_id: string }>)

      if (!result.ok) {
         toast.add({
            title: result.error?.message ?? 'Gagal menyimpan zone',
            color: 'error',
         })
         return
      }

      toast.add({
         title: `Zone berhasil ${selectedZone.value ? 'diperbarui' : 'dibuat'}`,
         color: 'success',
      })
      closeForm()
      await loadWarehouseDetails()
   } catch (error) {
      toast.add({
         title: 'Gagal menyimpan zone',
         description: error instanceof Error ? error.message : 'Silakan coba lagi.',
         color: 'error',
      })
   }
}

// Zone delete and navigation actions
function openDeleteDialog(zone: Zone) {
   selectedZone.value = zone
   isDeleteDialogOpen.value = true
}

async function confirmDelete() {
   if (!selectedZone.value) return

   try {
      const result = await zoneStore.deleteZone(selectedZone.value.id)
      if (!result.ok) {
         toast.add({
            title: result.error?.message ?? 'Gagal menghapus zone',
            color: 'error',
         })
         return
      }

      isDeleteDialogOpen.value = false
      selectedZone.value = undefined
      toast.add({ title: 'Zone berhasil dihapus', color: 'success' })
      await loadWarehouseDetails()
   } catch {
      toast.add({ title: 'Gagal menghapus zone', color: 'error' })
   }
}

function viewZone(zone: Zone) {
   router.push(`/dashboard/zones/${zone.id}`)
}

// Page setup
onMounted(loadWarehouseDetails)

definePageMeta({ layout: 'dashboard', ssr: false })
useHead({ title: 'Dashboard | Warehouse Detail' })
</script>

<template>
   <div class="flex h-full min-h-0 flex-col gap-5">
      <header class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
         <div class="flex items-start gap-3">
            <UButton icon="i-lucide-arrow-left" color="neutral" variant="soft" aria-label="Kembali" @click="router.push('/dashboard/warehouse')" />
            <div>
               <h1 class="text-xl font-semibold text-highlighted">
                  {{ warehouse?.location?.name || 'Warehouse detail' }}
               </h1>
               <p class="mt-1 font-mono text-sm text-muted">
                  {{ warehouse?.location?.code || warehouseId }}
               </p>
            </div>
         </div>
         <UBadge v-if="warehouse" :color="getStatusColor(warehouse.status)" variant="subtle">
            {{ warehouse.status === 'ACTIVE' ? 'Aktif' : 'Nonaktif' }}
         </UBadge>
      </header>

      <div v-if="warehouse" class="grid gap-4 sm:grid-cols-3">
         <UCard>
            <p class="text-xs text-muted">Location</p>
            <p class="mt-1 font-medium text-highlighted">
               {{ warehouse.location?.name || warehouse.location_id }}
            </p>
         </UCard>
         <UCard>
            <p class="text-xs text-muted">Address</p>
            <p class="mt-1 text-sm text-highlighted">
               {{ warehouse.location?.address || '-' }}
            </p>
         </UCard>
         <UCard>
            <p class="text-xs text-muted">Zones</p>
            <p class="mt-1 text-2xl font-semibold text-highlighted">
               {{ zones.length }}
            </p>
         </UCard>
      </div>

      <UCard class="min-h-0 flex-1">
         <template #header>
            <div class="flex items-center justify-between">
               <div>
                  <h2 class="font-semibold text-highlighted">Zones</h2>
                  <p class="text-sm text-muted">Kelola area operasional di warehouse ini.</p>
               </div>
               <UButton icon="i-lucide-plus" label="Tambah zone" color="primary" @click="openCreateForm" />
            </div>
         </template>

         <UTable
            :data="zones"
            :columns="columns"
            :loading="zoneStore.isLoading('zone.findAll')"
            loading-color="primary"
            loading-animation="carousel"
            class="min-w-180"
            :ui="{ root: 'border-0' }"
            empty="Belum ada zone."
         />
      </UCard>

      <FormZoneFormCreateEditZone
         v-if="warehouse"
         v-model:open="isFormOpen"
         :data="selectedZone"
         :warehouse-id="warehouse.id"
         :loading="zoneStore.isLoading('zone.create') || zoneStore.isLoading('zone.update') || zoneStore.isLoading('zone.findById')"
         @close="closeForm"
         @submit="submitForm"
      />

      <DeleteConfirmationModal v-model:open="isDeleteDialogOpen" :item-name="selectedZone?.name" :loading="zoneStore.isLoading('zone.remove')" @delete="confirmDelete" />
   </div>
</template>
