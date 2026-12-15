<script setup lang="ts">
import { watchDebounced } from '@vueuse/core'
import type { Row } from '@tanstack/vue-table'
import DeleteConfirmationModal from '~/components/modal/DeleteConfirmationModal.vue'
import type { InboundOrderFormPayload } from '~/components/form/inbound-order/FormCreateEditInboundOrder.vue'
import type { BaseParams, Customer, InboundOrder, Product } from '~/models'

// Stores and state
const inboundOrderStore = useInboundOrderStore()
const customerStore = useCustomerStore()
const productStore = useProductStore()
const warehouseStore = useWarehouseStore()

const { orders, pagination } = storeToRefs(inboundOrderStore)
const { customers } = storeToRefs(customerStore)
const { products } = storeToRefs(productStore)
const { warehouses } = storeToRefs(warehouseStore)

const toast = useToast()
const UButton = resolveComponent('UButton')
const UBadge = resolveComponent('UBadge')
const USelect = resolveComponent('USelect')

const isFormOpen = ref(false)
const isDeleteDialogOpen = ref(false)
const selectedOrder = ref<InboundOrder>()
const search = ref('')
const query = reactive<BaseParams>({
   page: 1,
   page_size: 20,
   search: '',
})

const statuses = ['DRAFT', 'OPEN', 'PARTIALLY_RECEIVED', 'RECEIVED', 'CANCELLED']
const statusOptions = statuses.map((value) => ({
   label: value.replaceAll('_', ' '),
   value,
}))

function getStatusColor(status: string) {
   if (status === 'RECEIVED') return 'success'
   if (status === 'CANCELLED') return 'error'
   if (status === 'OPEN' || status === 'PARTIALLY_RECEIVED') return 'primary'
   return 'neutral'
}

// Table
const columns = [
   {
      accessorKey: 'order_number',
      header: 'Order number',
      cell: ({ row }: { row: Row<InboundOrder> }) => h('span', { class: 'font-mono font-semibold text-highlighted' }, row.original.order_number),
   },
   {
      accessorKey: 'customer_id',
      header: 'Customer',
      cell: ({ row }: { row: Row<InboundOrder> }) => customers.value.find((customer: Customer) => customer.id === row.original.customer_id)?.name || row.original.customer_id,
   },
   {
      accessorKey: 'expected_arrival_at',
      header: 'Expected arrival',
      cell: ({ row }: { row: Row<InboundOrder> }) =>
         row.original.expected_arrival_at
            ? new Intl.DateTimeFormat('id-ID', {
                 dateStyle: 'medium',
              }).format(new Date(row.original.expected_arrival_at))
            : '-',
   },
   {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }: { row: Row<InboundOrder> }) => h(UBadge, { color: getStatusColor(row.original.status), variant: 'subtle' }, () => row.original.status.replaceAll('_', ' ')),
   },
   {
      accessorKey: 'items',
      header: 'Items',
      cell: ({ row }: { row: Row<InboundOrder> }) => row.original.items?.length ?? '-',
   },
   {
      id: 'actions',
      meta: { class: { th: 'text-right', td: 'text-right' } },
      cell: ({ row }: { row: Row<InboundOrder> }) =>
         h('div', { class: 'flex justify-end gap-1' }, [
            h(USelect, {
               modelValue: row.original.status,
               items: statusOptions,
               valueKey: 'value',
               size: 'sm',
               class: 'w-36',
               'aria-label': 'Update status',
               'onUpdate:modelValue': (status: string) => updateOrderStatus(row.original, status),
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
               icon: 'i-lucide-trash-2',
               color: 'error',
               variant: 'soft',
               size: 'sm',
               loading: inboundOrderStore.isLoading('inboundOrder.remove'),
               'aria-label': 'Hapus',
               onClick: () => openDeleteDialog(row.original),
            }),
         ]),
   },
]

// Data loading
async function loadOrders() {
   await inboundOrderStore.findAll({ ...query })
}

async function loadFormOptions() {
   await Promise.all([
      customerStore.findAllCustomers({ page: 1, page_size: 100, search: '' }),
      productStore.findAllProducts({ page: 1, page_size: 100, search: '' }),
      warehouseStore.findAllWarehouses({ page: 1, page_size: 100, search: '' }),
   ])
}

// Form actions
function openCreateForm() {
   selectedOrder.value = undefined
   isFormOpen.value = true
}

async function openEditForm(order: InboundOrder) {
   selectedOrder.value = order
   isFormOpen.value = true

   const detail = await inboundOrderStore.findById(order.id)
   if (detail?.ok) {
      selectedOrder.value = detail.data.data
      if (!detail.data.data.items) {
         await inboundOrderStore.findAllItems(order.id)
      }
   }
}

function closeForm() {
   isFormOpen.value = false
   selectedOrder.value = undefined
}

async function submitForm({ payload }: { payload: InboundOrderFormPayload }) {
   try {
      if (selectedOrder.value) {
         await inboundOrderStore.update(selectedOrder.value.id, payload)
      } else {
         await inboundOrderStore.create(payload as Extract<InboundOrderFormPayload, { customer_id: string }>)
      }

      toast.add({
         title: `Inbound order berhasil ${selectedOrder.value ? 'diperbarui' : 'dibuat'}`,
         color: 'success',
      })
      closeForm()
      await loadOrders()
   } catch (error) {
      toast.add({
         title: 'Gagal menyimpan inbound order',
         description: error instanceof Error ? error.message : 'Silakan coba lagi.',
         color: 'error',
      })
   }
}

// Status and delete actions
async function updateOrderStatus(order: InboundOrder, status: string) {
   console.log('order')
   console.log(order)
   console.log(status)

   if (status === order.status) return

   try {
      await inboundOrderStore.updateStatus(order.id, { status })
      order.status = status
      toast.add({ title: 'Status berhasil diperbarui', color: 'success' })
   } catch {
      toast.add({ title: 'Gagal memperbarui status', color: 'error' })
   }
}

function openDeleteDialog(order: InboundOrder) {
   selectedOrder.value = order
   isDeleteDialogOpen.value = true
}

async function confirmDelete() {
   if (!selectedOrder.value) return

   try {
      await inboundOrderStore.deleteOrder(selectedOrder.value.id)
      isDeleteDialogOpen.value = false
      selectedOrder.value = undefined

      if (orders.value.length === 1 && query.page > 1) {
         query.page -= 1
      }

      toast.add({
         title: 'Inbound order berhasil dihapus',
         color: 'success',
      })
      await loadOrders()
   } catch {
      toast.add({ title: 'Gagal menghapus inbound order', color: 'error' })
   }
}

// Search and pagination
function changePage(page: number) {
   query.page = page
   loadOrders()
}

watchDebounced(
   search,
   (value) => {
      query.search = value.trim()
      query.page = 1
      loadOrders()
   },
   { debounce: 200 }
)

// Page setup
onMounted(async () => {
   await Promise.all([loadOrders(), loadFormOptions()])
})

definePageMeta({
   layout: 'dashboard',
   ssr: false,
   middleware: ['auth', 'permission'],
   permission: 'inbound-order:read',
})

useHead({ title: 'Dashboard | Inbound Orders' })
</script>

<template>
   <div class="flex h-full min-h-0 flex-col gap-5">
      <header class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
         <div>
            <h1 class="text-xl font-semibold text-highlighted">Inbound Orders</h1>
            <p class="mt-1 text-sm text-muted">Kelola penerimaan barang dari customer.</p>
         </div>
         <UButton icon="i-lucide-plus" label="Inbound order" color="primary" @click="openCreateForm" />
      </header>

      <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
         <UInput v-model="search" icon="i-lucide-search" placeholder="Cari order number..." class="w-full sm:max-w-sm" aria-label="Cari inbound order" />
         <p class="text-sm text-muted">{{ pagination.total_items }} order</p>
      </div>

      <div class="min-h-0 flex-1 overflow-auto rounded-lg border border-default bg-default">
         <UTable
            :data="orders"
            :columns="columns"
            :loading="inboundOrderStore.isLoading('inboundOrder.findAll')"
            loading-color="primary"
            loading-animation="carousel"
            class="min-w-250"
            :ui="{ root: 'border-0' }"
            :empty="search ? 'Order tidak ditemukan.' : 'Belum ada inbound order.'"
         />
      </div>

      <div class="flex justify-end">
         <UPagination
            v-if="pagination.total_pages > 1"
            :page="pagination.current_page"
            :page-count="pagination.page_size"
            :total="pagination.total_items"
            show-edges
            @update:page="changePage"
         />
      </div>
   </div>

   <FormInboundOrderFormCreateEditInboundOrder
      v-model:open="isFormOpen"
      :data="selectedOrder"
      :customers="customers"
      :products="products"
      :warehouses="warehouses"
      :loading="inboundOrderStore.isLoading('inboundOrder.create') || inboundOrderStore.isLoading('inboundOrder.update') || inboundOrderStore.isLoading('inboundOrder.findById')"
      @close="closeForm"
      @submit="submitForm"
   />

   <DeleteConfirmationModal
      v-model:open="isDeleteDialogOpen"
      :item-name="selectedOrder?.order_number"
      :loading="inboundOrderStore.isLoading('inboundOrder.remove')"
      @delete="confirmDelete"
   />
</template>
