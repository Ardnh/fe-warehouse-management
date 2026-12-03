<script setup lang="ts">
import { watchDebounced } from '@vueuse/core'
import type { Row } from '@tanstack/vue-table'
import DeleteConfirmationModal from '~/components/modal/DeleteConfirmationModal.vue'
import type { CustomerFormPayload } from '~/components/form/customer/FormCreateEditCustomer.vue'
import type { BaseParams, Customer } from '~/models'

// Stores and state
const customerStore = useCustomerStore()
const { customers, customerPagination } = storeToRefs(customerStore)
const toast = useToast()
const UButton = resolveComponent('UButton')
const UBadge = resolveComponent('UBadge')

const isFormOpen = ref(false)
const isDeleteDialogOpen = ref(false)
const selectedCustomer = ref<Customer>()
const search = ref('')
const query = reactive<BaseParams>({
   page: 1,
   page_size: 20,
   search: '',
})

// Table
const columns = [
   {
      accessorKey: 'code',
      header: 'Kode',
      cell: ({ row }: { row: Row<Customer> }) => h('span', { class: 'font-mono font-semibold text-highlighted' }, row.original.code),
   },
   {
      accessorKey: 'name',
      header: 'Nama',
      cell: ({ row }: { row: Row<Customer> }) =>
         h('div', [h('p', { class: 'font-medium text-highlighted' }, row.original.name), h('p', { class: 'text-xs text-muted' }, row.original.email)]),
   },
   { accessorKey: 'phone', header: 'Telepon' },
   {
      accessorKey: 'address',
      header: 'Alamat',
      cell: ({ row }: { row: Row<Customer> }) => h('span', { class: 'line-clamp-2 max-w-sm text-sm text-muted' }, row.original.address),
   },
   {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }: { row: Row<Customer> }) =>
         h(
            UBadge,
            {
               color: row.original.status === 'active' ? 'success' : 'neutral',
               variant: 'subtle',
            },
            () => (row.original.status === 'active' ? 'Aktif' : 'Nonaktif')
         ),
   },
   {
      id: 'actions',
      meta: { class: { th: 'text-right', td: 'text-right' } },
      cell: ({ row }: { row: Row<Customer> }) =>
         h('div', { class: 'flex justify-end gap-1' }, [
            h(UButton, {
               icon: 'i-lucide-pencil',
               color: 'neutral',
               variant: 'soft',
               size: 'sm',
               'aria-label': `Edit ${row.original.name}`,
               onClick: () => openEditForm(row.original),
            }),
            h(UButton, {
               icon: 'i-lucide-trash-2',
               color: 'error',
               variant: 'soft',
               size: 'sm',
               loading: customerStore.isLoading('customer.remove'),
               'aria-label': `Hapus ${row.original.name}`,
               onClick: () => openDeleteDialog(row.original),
            }),
         ]),
   },
]

// Data loading
async function loadCustomers() {
   await customerStore.findAllCustomers({ ...query })
}

// Form actions
function openCreateForm() {
   selectedCustomer.value = undefined
   isFormOpen.value = true
}

async function openEditForm(customer: Customer) {
   selectedCustomer.value = customer
   isFormOpen.value = true

   const detail = await customerStore.findById(customer.id)
   if (detail?.ok) selectedCustomer.value = detail.data.data
}

function closeForm() {
   isFormOpen.value = false
   selectedCustomer.value = undefined
}

async function submitForm({ payload }: { payload: CustomerFormPayload }) {
   try {
      if (selectedCustomer.value) {
         await customerStore.update(selectedCustomer.value.id, payload as Exclude<CustomerFormPayload, { code: string }>)
      } else {
         await customerStore.create(payload as Extract<CustomerFormPayload, { code: string }>)
      }

      toast.add({
         title: `Customer berhasil ${selectedCustomer.value ? 'diperbarui' : 'dibuat'}`,
         color: 'success',
      })
      closeForm()
      await loadCustomers()
   } catch (error) {
      toast.add({
         title: 'Gagal menyimpan customer',
         description: error instanceof Error ? error.message : 'Silakan coba lagi.',
         color: 'error',
      })
   }
}

// Delete actions
function openDeleteDialog(customer: Customer) {
   selectedCustomer.value = customer
   isDeleteDialogOpen.value = true
}

async function confirmDelete() {
   if (!selectedCustomer.value) return

   try {
      await customerStore.deleteCustomer(selectedCustomer.value.id)
      isDeleteDialogOpen.value = false
      selectedCustomer.value = undefined

      if (customers.value.length === 1 && query.page > 1) {
         query.page -= 1
      }

      toast.add({ title: 'Customer berhasil dihapus', color: 'success' })
      await loadCustomers()
   } catch (error) {
      toast.add({
         title: 'Gagal menghapus customer',
         description: error instanceof Error ? error.message : 'Silakan coba lagi.',
         color: 'error',
      })
   }
}

// Search and pagination
function changePage(page: number) {
   query.page = page
   loadCustomers()
}

watchDebounced(
   search,
   (value) => {
      query.search = value.trim()
      query.page = 1
      loadCustomers()
   },
   { debounce: 200 }
)

// Page setup
onMounted(loadCustomers)

definePageMeta({
   layout: 'dashboard',
   ssr: false,
   middleware: ['auth', 'permission'],
   permission: 'customer:read',
})

useHead({ title: 'Dashboard | Customer' })
</script>

<template>
   <div class="flex h-full min-h-0 flex-col gap-5">
      <header class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
         <div>
            <h1 class="text-xl font-semibold text-highlighted">Customers</h1>
            <p class="mt-1 text-sm text-muted">Kelola data customer dan kontaknya.</p>
         </div>
         <UButton icon="i-lucide-plus" label="Tambah customer" color="primary" @click="openCreateForm" />
      </header>

      <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
         <UInput v-model="search" icon="i-lucide-search" placeholder="Cari kode, nama, email, atau telepon..." class="w-full sm:max-w-sm" aria-label="Cari customer" />
         <p class="text-sm text-muted">{{ customerPagination.total_items }} customer</p>
      </div>

      <div class="min-h-0 flex-1 overflow-auto rounded-lg border border-default bg-default">
         <UTable
            :data="customers"
            :columns="columns"
            :loading="customerStore.isLoading('customer.findAll')"
            loading-color="primary"
            loading-animation="carousel"
            class="min-w-220"
            :ui="{ root: 'border-0' }"
            :empty="search ? 'Customer tidak ditemukan.' : 'Belum ada customer.'"
         />
      </div>

      <div class="flex justify-end">
         <UPagination
            v-if="customerPagination.total_pages > 1"
            :page="customerPagination.current_page"
            :page-count="customerPagination.page_size"
            :total="customerPagination.total_items"
            show-edges
            @update:page="changePage"
         />
      </div>
   </div>

   <FormCustomerFormCreateEditCustomer
      v-model:open="isFormOpen"
      :data="selectedCustomer"
      :loading="customerStore.isLoading('customer.create') || customerStore.isLoading('customer.update') || customerStore.isLoading('customer.findById')"
      @close="closeForm"
      @submit="submitForm"
   />

   <DeleteConfirmationModal v-model:open="isDeleteDialogOpen" :item-name="selectedCustomer?.name" :loading="customerStore.isLoading('customer.remove')" @delete="confirmDelete" />
</template>
