<script setup lang="ts">
import { watchDebounced } from '@vueuse/core'
import type { Row } from '@tanstack/vue-table'
import DeleteConfirmationModal from '~/components/modal/DeleteConfirmationModal.vue'
import type { WarehouseFormPayload } from '~/components/form/warehouse/FormCreateEditWarehouse.vue'
import type { BaseParams, Warehouse } from '~/models'

// Stores and state
const router = useRouter()
const warehouseStore = useWarehouseStore()
const locationStore = useLocationStore()
const { warehouses, warehousePagination } = storeToRefs(warehouseStore)
const { locations } = storeToRefs(locationStore)
const toast = useToast()
const UButton = resolveComponent('UButton')
const UBadge = resolveComponent('UBadge')

const isFormOpen = ref(false)
const isDeleteDialogOpen = ref(false)
const selectedWarehouse = ref<Warehouse>()
const search = ref('')
const query = reactive<BaseParams>({
   page: 1,
   page_size: 20,
   search: '',
})

// Table
const columns = [
   {
      accessorKey: 'location',
      header: 'Location',
      cell: ({ row }: { row: Row<Warehouse> }) =>
         h('div', [
            h('p', { class: 'font-medium text-highlighted' }, row.original.location?.name || row.original.location_id),
            h('p', { class: 'font-mono text-xs text-muted' }, row.original.location?.code || '-'),
         ]),
   },
   {
      accessorKey: 'type',
      header: 'Tipe',
      cell: ({ row }: { row: Row<Warehouse> }) => h(UBadge, { color: 'neutral', variant: 'subtle' }, () => row.original.location?.type || 'WAREHOUSE'),
   },
   {
      accessorKey: 'zones',
      header: 'Zones',
      cell: ({ row }: { row: Row<Warehouse> }) => row.original.zones?.length ?? 0,
   },
   {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }: { row: Row<Warehouse> }) =>
         h(
            UBadge,
            {
               color: row.original.status === 'ACTIVE' ? 'success' : 'neutral',
               variant: 'subtle',
            },
            () => (row.original.status === 'ACTIVE' ? 'Aktif' : 'Nonaktif')
         ),
   },
   {
      accessorKey: 'updated_at',
      header: 'Terakhir diubah',
      cell: ({ row }: { row: Row<Warehouse> }) =>
         new Intl.DateTimeFormat('id-ID', {
            dateStyle: 'medium',
         }).format(new Date(row.original.updated_at)),
   },
   {
      id: 'actions',
      meta: { class: { th: 'text-right', td: 'text-right' } },
      cell: ({ row }: { row: Row<Warehouse> }) =>
         h('div', { class: 'flex justify-end gap-1' }, [
            h(UButton, {
               icon: 'i-lucide-trash-2',
               color: 'error',
               variant: 'soft',
               size: 'sm',
               loading: warehouseStore.isLoading('warehouse.remove'),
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
               onClick: () => viewWarehouse(row.original),
            }),
         ]),
   },
]

// Data loading
async function loadWarehouses() {
   await warehouseStore.findAllWarehouses({ ...query })
}

async function loadLocations() {
   await locationStore.findAllLocations({
      page: 1,
      page_size: 100,
      search: '',
   })
}

// Form actions
function openCreateForm() {
   selectedWarehouse.value = undefined
   isFormOpen.value = true
}

async function openEditForm(warehouse: Warehouse) {
   selectedWarehouse.value = warehouse
   isFormOpen.value = true

   const detail = await warehouseStore.findById(warehouse.id)
   if (detail.ok) selectedWarehouse.value = detail.data.data
}

function closeForm() {
   isFormOpen.value = false
   selectedWarehouse.value = undefined
}

async function submitForm({ payload }: { payload: WarehouseFormPayload }) {
   try {
      const result = selectedWarehouse.value
         ? await warehouseStore.update(selectedWarehouse.value.id, payload)
         : await warehouseStore.create(payload as Extract<WarehouseFormPayload, { location_id: string }>)

      if (!result.ok) {
         toast.add({
            title: result.error?.message ?? 'Gagal menyimpan warehouse',
            color: 'error',
         })
         return
      }

      toast.add({
         title: `Warehouse berhasil ${selectedWarehouse.value ? 'diperbarui' : 'dibuat'}`,
         color: 'success',
      })
      closeForm()
      await loadWarehouses()
   } catch (error) {
      toast.add({
         title: 'Gagal menyimpan warehouse',
         description: error instanceof Error ? error.message : 'Silakan coba lagi.',
         color: 'error',
      })
   }
}

// Delete and detail actions
function openDeleteDialog(warehouse: Warehouse) {
   selectedWarehouse.value = warehouse
   isDeleteDialogOpen.value = true
}

async function confirmDelete() {
   if (!selectedWarehouse.value) return

   try {
      const result = await warehouseStore.deleteWarehouse(selectedWarehouse.value.id)
      if (!result.ok) {
         toast.add({
            title: result.error?.message ?? 'Gagal menghapus warehouse',
            color: 'error',
         })
         return
      }

      isDeleteDialogOpen.value = false
      selectedWarehouse.value = undefined
      if (warehouses.value.length === 1 && query.page > 1) query.page -= 1

      toast.add({ title: 'Warehouse berhasil dihapus', color: 'success' })
      await loadWarehouses()
   } catch {
      toast.add({ title: 'Gagal menghapus warehouse', color: 'error' })
   }
}

function viewWarehouse(warehouse: Warehouse) {
   router.push(`/dashboard/warehouse/${warehouse.id}`)
}

// Search and pagination
function changePage(page: number) {
   query.page = page
   loadWarehouses()
}

watchDebounced(
   search,
   (value) => {
      query.search = value.trim()
      query.page = 1
      loadWarehouses()
   },
   { debounce: 200 }
)

// Page setup
onMounted(async () => {
   await Promise.all([loadWarehouses(), loadLocations()])
})

definePageMeta({
   layout: 'dashboard',
   ssr: false,
   middleware: ['auth', 'permission'],
   permission: 'warehouse:read',
})

useHead({ title: 'Dashboard | Warehouse' })
</script>

<template>
   <div class="flex h-full min-h-0 flex-col gap-5">
      <header class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
         <div>
            <h1 class="text-xl font-semibold text-highlighted">Warehouse</h1>
            <p class="mt-1 text-sm text-muted">Kelola warehouse berdasarkan location.</p>
         </div>
         <UButton icon="i-lucide-plus" label="Tambah warehouse" color="primary" @click="openCreateForm" />
      </header>

      <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
         <UInput v-model="search" icon="i-lucide-search" placeholder="Cari location atau warehouse..." class="w-full sm:max-w-sm" aria-label="Cari warehouse" />
         <p class="text-sm text-muted">{{ warehousePagination.total_items }} warehouse</p>
      </div>

      <div class="min-h-0 flex-1 overflow-auto rounded-lg border border-default bg-default">
         <UTable
            :data="warehouses"
            :columns="columns"
            :loading="warehouseStore.isLoading('warehouse.findAll')"
            loading-color="primary"
            loading-animation="carousel"
            class="min-w-220"
            :ui="{ root: 'border-0' }"
            :empty="search ? 'Warehouse tidak ditemukan.' : 'Belum ada warehouse.'"
         />
      </div>

      <div class="flex justify-end">
         <UPagination
            v-if="warehousePagination.total_pages > 1"
            :page="warehousePagination.current_page"
            :page-count="warehousePagination.page_size"
            :total="warehousePagination.total_items"
            show-edges
            @update:page="changePage"
         />
      </div>
   </div>

   <FormWarehouseFormCreateEditWarehouse
      v-model:open="isFormOpen"
      :data="selectedWarehouse"
      :locations="locations"
      :loading="warehouseStore.isLoading('warehouse.create') || warehouseStore.isLoading('warehouse.update') || warehouseStore.isLoading('warehouse.findById')"
      @close="closeForm"
      @submit="submitForm"
   />

   <DeleteConfirmationModal
      v-model:open="isDeleteDialogOpen"
      :item-name="selectedWarehouse?.location?.name || selectedWarehouse?.location_id"
      :loading="warehouseStore.isLoading('warehouse.remove')"
      @delete="confirmDelete"
   />
</template>
