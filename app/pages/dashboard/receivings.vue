<script setup lang="ts">
import { watchDebounced } from '@vueuse/core'
import type { Row } from '@tanstack/vue-table'
import DeleteConfirmationModal from '~/components/modal/DeleteConfirmationModal.vue'
import { useReceivingStore } from '~/stores'
import type { CreateReceivingRequest, BaseParams, InboundOrder, Product, Receiving, ReceivingStatus, UpdateReceivingRequest } from '~/models'

definePageMeta({
   layout: 'dashboard',
   ssr: false,
   middleware: ['auth', 'permission'],
   permission: 'receiving:read',
})

const receivingStore = useReceivingStore()
const inboundOrderStore = useInboundOrderStore()
const productStore = useProductStore()
const toast = useToast()
const UButton = resolveComponent('UButton')
const UBadge = resolveComponent('UBadge')
const USelect = resolveComponent('USelect')

const { receivings, pagination } = storeToRefs(receivingStore)
const { orders } = storeToRefs(inboundOrderStore)
const { products } = storeToRefs(productStore)

const isFormOpen = ref(false)
const isDeleteDialogOpen = ref(false)
const selectedReceiving = ref<Receiving>()
const receivingDetail = ref<Receiving>()
const selectedInboundOrder = ref<InboundOrder>()
const isOrderLoading = ref(false)
const search = ref('')
const query = reactive<BaseParams>({ page: 1, page_size: 20, search: '' })

const statusOptions = (['draft', 'partial', 'completed', 'cancelled'] as ReceivingStatus[]).map((value) => ({
   label: value.charAt(0).toUpperCase() + value.slice(1),
   value,
}))

function getStatusColor(status: ReceivingStatus) {
   if (status === 'completed') return 'success'
   if (status === 'cancelled') return 'error'
   if (status === 'partial') return 'warning'
   return 'neutral'
}

function formatDate(value?: string | null) {
   if (!value) return '-'
   const date = new Date(value)
   return Number.isNaN(date.getTime()) ? '-' : new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

function orderNumber(receiving: Receiving) {
   return orders.value.find((order) => order.id === receiving.inbound_order_id)?.order_number ?? receiving.inbound_order_id
}

const columns = [
   {
      accessorKey: 'receiving_number',
      header: 'Receiving number',
      cell: ({ row }: { row: Row<Receiving> }) => h('span', { class: 'font-mono font-semibold text-highlighted' }, row.original.receiving_number),
   },
   {
      accessorKey: 'inbound_order_id',
      header: 'Inbound order',
      cell: ({ row }: { row: Row<Receiving> }) => h('span', { class: 'font-mono text-sm' }, orderNumber(row.original)),
   },
   {
      accessorKey: 'received_at',
      header: 'Received at',
      cell: ({ row }: { row: Row<Receiving> }) => formatDate(row.original.received_at),
   },
   {
      accessorKey: 'items',
      header: 'Items / qty',
      cell: ({ row }: { row: Row<Receiving> }) => {
         const items = row.original.items ?? []
         return items.length ? `${items.length} / ${items.reduce((total, item) => total + item.received_qty, 0)}` : '-'
      },
   },
   {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }: { row: Row<Receiving> }) => h(UBadge, { color: getStatusColor(row.original.status), variant: 'subtle' }, () => row.original.status),
   },
   {
      id: 'actions',
      meta: { class: { th: 'text-right', td: 'text-right' } },
      cell: ({ row }: { row: Row<Receiving> }) =>
         h('div', { class: 'flex justify-end gap-2' }, [
            h(USelect, {
               modelValue: row.original.status,
               items: statusOptions,
               valueKey: 'value',
               size: 'sm',
               class: 'w-32',
               'aria-label': 'Update receiving status',
               'onUpdate:modelValue': (status: ReceivingStatus) => updateStatus(row.original, status),
            }),
            h(UButton, {
               icon: 'i-lucide-pencil',
               color: 'neutral',
               variant: 'soft',
               size: 'sm',
               'aria-label': 'Edit receiving',
               onClick: () => openEditForm(row.original),
            }),
            h(UButton, {
               icon: 'i-lucide-trash-2',
               color: 'error',
               variant: 'soft',
               size: 'sm',
               'aria-label': 'Delete receiving',
               loading: receivingStore.isLoading('receiving.remove'),
               onClick: () => openDeleteDialog(row.original),
            }),
         ]),
   },
]

async function loadReceivings() {
   const result = await receivingStore.findAll({ ...query })
   if (result && !result.ok && result.error) {
      toast.add({ title: 'Gagal memuat receiving', description: result.error.message, color: 'error' })
   }
}

async function loadFormOptions() {
   const [ordersResult, productsResult] = await Promise.all([
      inboundOrderStore.findAll({ page: 1, page_size: 100, search: '' }),
      productStore.findAllProducts({ page: 1, page_size: 100, search: '' }),
   ])
   if (ordersResult && !ordersResult.ok && ordersResult.error) {
      toast.add({ title: 'Gagal memuat inbound order', description: ordersResult.error.message, color: 'error' })
   }
   if (productsResult && !productsResult.ok && productsResult.error) {
      toast.add({ title: 'Gagal memuat product', description: productsResult.error.message, color: 'error' })
   }
}

function openCreateForm() {
   selectedReceiving.value = undefined
   receivingDetail.value = undefined
   selectedInboundOrder.value = undefined
   isFormOpen.value = true
}

async function loadInboundOrder(orderId: string) {
   if (!orderId) {
      selectedInboundOrder.value = undefined
      return
   }
   isOrderLoading.value = true
   const result = await inboundOrderStore.findById(orderId)
   if (result?.ok && result.data.data.id === orderId) {
      selectedInboundOrder.value = result.data.data
   } else if (result && !result.ok && result.error) {
      toast.add({ title: 'Gagal memuat item inbound order', description: result.error.message, color: 'error' })
   }
   isOrderLoading.value = false
}

async function openEditForm(receiving: Receiving) {
   selectedReceiving.value = receiving
   receivingDetail.value = receiving
   isFormOpen.value = true

   const result = await receivingStore.findById(receiving.id)
   if (!result || !result.ok) {
      toast.add({ title: 'Gagal memuat receiving', description: result && !result.ok ? (result.error?.message ?? 'Silakan coba lagi.') : 'Silakan coba lagi.', color: 'error' })
      return
   }
   let detail = result.data.data
   if (!detail.items) {
      const itemsResult = await receivingStore.findAllItems(receiving.id)
      if (!itemsResult?.ok) {
         toast.add({
            title: 'Gagal memuat receiving items',
            description: itemsResult && !itemsResult.ok ? (itemsResult.error?.message ?? 'Silakan coba lagi.') : 'Silakan coba lagi.',
            color: 'error',
         })
         return
      }
      detail = { ...detail, items: itemsResult.data.data }
   }

   receivingDetail.value = detail
   selectedReceiving.value = detail
   await loadInboundOrder(detail.inbound_order_id)
}

function closeForm() {
   isFormOpen.value = false
   selectedReceiving.value = undefined
   receivingDetail.value = undefined
   selectedInboundOrder.value = undefined
}

async function submitForm({ payload, removedItemIds }: { payload: CreateReceivingRequest | UpdateReceivingRequest; removedItemIds: string[] }) {
   const editing = selectedReceiving.value

   if (editing) {
      for (const itemId of removedItemIds) {
         const deleteResult = await receivingStore.deleteItem(editing.id, itemId)
         if (!deleteResult.ok) {
            toast.add({ title: 'Gagal menghapus receiving item', description: deleteResult.error?.message ?? 'Silakan coba lagi.', color: 'error' })
            return
         }
      }
   }

   const result = editing ? await receivingStore.update(editing.id, payload as UpdateReceivingRequest) : await receivingStore.create(payload as CreateReceivingRequest)

   if (!result.ok) {
      toast.add({
         title: `Gagal ${editing ? 'memperbarui' : 'membuat'} receiving`,
         description: result.error?.message ?? 'Silakan coba lagi.',
         color: 'error',
      })
      return
   }

   toast.add({ title: `Receiving berhasil ${editing ? 'diperbarui' : 'dibuat'}`, color: 'success' })
   closeForm()
   await loadReceivings()
}

async function updateStatus(receiving: Receiving, status: ReceivingStatus) {
   if (status === receiving.status) return
   const result = await receivingStore.update(receiving.id, { status })
   if (!result.ok) {
      toast.add({ title: 'Gagal memperbarui status', description: result.error?.message ?? 'Silakan coba lagi.', color: 'error' })
      return
   }
   receiving.status = status
   toast.add({ title: 'Status receiving berhasil diperbarui', color: 'success' })
}

function openDeleteDialog(receiving: Receiving) {
   selectedReceiving.value = receiving
   isDeleteDialogOpen.value = true
}

async function confirmDelete() {
   if (!selectedReceiving.value) return
   const result = await receivingStore.deleteReceiving(selectedReceiving.value.id)
   if (!result.ok) {
      toast.add({ title: 'Gagal menghapus receiving', description: result.error?.message ?? 'Silakan coba lagi.', color: 'error' })
      return
   }

   isDeleteDialogOpen.value = false
   selectedReceiving.value = undefined
   if (receivings.value.length === 1 && query.page > 1) query.page -= 1
   toast.add({ title: 'Receiving berhasil dihapus', color: 'success' })
   await loadReceivings()
}

function changePage(page: number) {
   query.page = page
   loadReceivings()
}

watchDebounced(
   search,
   (value) => {
      query.search = value.trim()
      query.page = 1
      loadReceivings()
   },
   { debounce: 200 }
)

onMounted(async () => {
   await Promise.all([loadReceivings(), loadFormOptions()])
})

useHead({ title: 'Dashboard | Receivings' })
</script>

<template>
   <div class="flex h-full min-h-0 flex-col gap-5">
      <header class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
         <div>
            <h1 class="text-xl font-semibold text-highlighted">Receivings</h1>
            <p class="mt-1 text-sm text-muted">Catat dan kelola penerimaan barang dari inbound order.</p>
         </div>
         <UButton icon="i-lucide-plus" label="Receiving" color="primary" @click="openCreateForm" />
      </header>

      <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
         <UInput v-model="search" icon="i-lucide-search" placeholder="Cari nomor receiving..." class="w-full sm:max-w-sm" aria-label="Cari receiving" />
         <p class="text-sm text-muted">{{ pagination.total_items }} receiving</p>
      </div>

      <div class="min-h-0 flex-1 overflow-auto rounded-lg border border-default bg-default">
         <UTable
            :data="receivings"
            :columns="columns"
            :loading="receivingStore.isLoading('receiving.findAll')"
            loading-color="primary"
            loading-animation="carousel"
            class="min-w-250"
            :ui="{ root: 'border-0' }"
            :empty="search ? 'Receiving tidak ditemukan.' : 'Belum ada receiving.'"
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

   <FormReceivingFormCreateEditReceiving
      v-model:open="isFormOpen"
      :data="receivingDetail"
      :inbound-orders="orders"
      :inbound-order="selectedInboundOrder"
      :products="products"
      :loading="receivingStore.isLoading('receiving.create') || receivingStore.isLoading('receiving.update') || receivingStore.isLoading('receiving.findById')"
      :order-loading="isOrderLoading"
      @close="closeForm"
      @order-change="loadInboundOrder"
      @submit="submitForm"
   />

   <DeleteConfirmationModal
      v-model:open="isDeleteDialogOpen"
      :item-name="selectedReceiving?.receiving_number"
      :loading="receivingStore.isLoading('receiving.remove')"
      @delete="confirmDelete"
   />
</template>
