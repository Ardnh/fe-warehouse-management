<script setup lang="ts">
import { watchDebounced } from '@vueuse/core'
import type { Row } from '@tanstack/vue-table'
import DeleteConfirmationModal from '~/components/modal/DeleteConfirmationModal.vue'
import type { ProductFormPayload } from '~/components/form/product/FormCreateEditProduct.vue'
import type { BaseParams, CreateProductRequest, Product, UpdateProductRequest } from '~/models'

// Stores and state
const productStore = useProductStore()
const customerStore = useCustomerStore()
const uomStore = useUomStore()

const { products, productPagination } = storeToRefs(productStore)
const { customers } = storeToRefs(customerStore)
const { uoms } = storeToRefs(uomStore)

const toast = useToast()
const UButton = resolveComponent('UButton')
const UBadge = resolveComponent('UBadge')

const isFormOpen = ref(false)
const isDeleteDialogOpen = ref(false)
const selectedProduct = ref<Product>()
const search = ref('')

const query = reactive<BaseParams>({
   page: 1,
   page_size: 20,
   search: '',
})

// Table
const columns = [
   {
      accessorKey: 'sku',
      header: 'SKU',
      cell: ({ row }: { row: Row<Product> }) => h('span', { class: 'font-mono font-semibold text-highlighted' }, row.original.sku),
   },
   {
      accessorKey: 'name',
      header: 'Nama product',
      cell: ({ row }: { row: Row<Product> }) =>
         h('div', [
            h('p', { class: 'font-medium text-highlighted' }, row.original.name),
            h('p', { class: 'text-xs text-muted' }, row.original.customer?.name || 'Customer tidak tersedia'),
         ]),
   },
   {
      accessorKey: 'uom',
      header: 'UOM',
      cell: ({ row }: { row: Row<Product> }) => h(UBadge, { color: 'primary', variant: 'subtle' }, () => row.original.uom?.code || row.original.uom_id),
   },
   {
      accessorKey: 'barcode',
      header: 'Barcode',
      cell: ({ row }: { row: Row<Product> }) => row.original.barcode || '-',
   },
   {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }: { row: Row<Product> }) =>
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
      cell: ({ row }: { row: Row<Product> }) =>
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
               loading: productStore.isLoading('product.remove'),
               'aria-label': `Hapus ${row.original.name}`,
               onClick: () => openDeleteDialog(row.original),
            }),
         ]),
   },
]

// Data loading
async function loadProducts() {
   await productStore.findAllProducts({ ...query })
}

async function loadFormOptions() {
   await Promise.all([
      customerStore.findAllCustomers({
         page: 1,
         page_size: 100,
         search: '',
      }),
      uomStore.findAllUoms({
         page: 1,
         page_size: 100,
         search: '',
      }),
   ])
}

// Form actions
function openCreateForm() {
   selectedProduct.value = undefined
   isFormOpen.value = true
}

async function openEditForm(product: Product) {
   selectedProduct.value = product
   isFormOpen.value = true

   const detail = await productStore.findById(product.id)
   if (detail) selectedProduct.value = detail
}

function closeForm() {
   isFormOpen.value = false
   selectedProduct.value = undefined
}

async function submitForm({ payload }: { payload: ProductFormPayload }) {
   const isEditing = Boolean(selectedProduct.value)

   try {
      const result = isEditing ? await productStore.update(selectedProduct.value!.id, payload as UpdateProductRequest) : await productStore.create(payload as CreateProductRequest)

      if (!result.ok) {
         toast.add({
            title: result.error?.message ?? 'Gagal menyimpan product',
            color: 'error',
         })
         return
      }

      toast.add({
         title: `Product berhasil ${isEditing ? 'diperbarui' : 'dibuat'}`,
         color: 'success',
      })
      closeForm()
      await loadProducts()
   } catch (error) {
      toast.add({
         title: 'Gagal menyimpan product',
         description: error instanceof Error ? error.message : 'Silakan coba lagi.',
         color: 'error',
      })
   }
}

// Delete actions
function openDeleteDialog(product: Product) {
   selectedProduct.value = product
   isDeleteDialogOpen.value = true
}

async function confirmDelete() {
   if (!selectedProduct.value) return

   try {
      const result = await productStore.deleteProduct(selectedProduct.value.id)

      if (!result.ok) {
         toast.add({
            title: result.error?.message ?? 'Gagal menghapus product',
            color: 'error',
         })
         return
      }

      isDeleteDialogOpen.value = false
      selectedProduct.value = undefined

      if (products.value.length === 1 && query.page > 1) {
         query.page -= 1
      }

      toast.add({ title: 'Product berhasil dihapus', color: 'success' })
      await loadProducts()
   } catch (error) {
      toast.add({
         title: 'Gagal menghapus product',
         description: error instanceof Error ? error.message : 'Silakan coba lagi.',
         color: 'error',
      })
   }
}

// Search and pagination
function changePage(page: number) {
   query.page = page
   loadProducts()
}

watchDebounced(
   search,
   (value) => {
      query.search = value.trim()
      query.page = 1
      loadProducts()
   },
   { debounce: 200 }
)

// Page setup
onMounted(async () => {
   await Promise.all([loadProducts(), loadFormOptions()])
})

definePageMeta({
   layout: 'dashboard',
   ssr: false,
   middleware: ['auth', 'permission'],
   permission: 'product:read',
})

useHead({ title: 'Dashboard | Product' })
</script>

<template>
   <div class="flex h-full min-h-0 flex-col gap-5">
      <header class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
         <div>
            <h1 class="text-xl font-semibold text-highlighted">Products</h1>
            <p class="mt-1 text-sm text-muted">Kelola katalog product dan satuan ukurannya.</p>
         </div>
         <UButton icon="i-lucide-plus" label="Tambah product" color="primary" @click="openCreateForm" />
      </header>

      <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
         <UInput v-model="search" icon="i-lucide-search" placeholder="Cari SKU, nama, barcode, atau customer..." class="w-full sm:max-w-sm" aria-label="Cari product" />
         <p class="text-sm text-muted">{{ productPagination.total_items }} product</p>
      </div>

      <div class="min-h-0 flex-1 overflow-auto rounded-lg border border-default bg-default">
         <UTable
            :data="products"
            :columns="columns"
            :loading="productStore.isLoading('product.findAll')"
            loading-color="primary"
            loading-animation="carousel"
            class="min-w-220"
            :ui="{ root: 'border-0' }"
            :empty="search ? 'Product tidak ditemukan.' : 'Belum ada product.'"
         />
      </div>

      <div class="flex justify-end">
         <UPagination
            v-if="productPagination.total_pages > 1"
            :page="productPagination.current_page"
            :page-count="productPagination.page_size"
            :total="productPagination.total_items"
            show-edges
            @update:page="changePage"
         />
      </div>
   </div>

   <FormProductFormCreateEditProduct
      v-model:open="isFormOpen"
      :data="selectedProduct"
      :customers="customers"
      :uoms="uoms"
      :loading="productStore.isLoading('product.create') || productStore.isLoading('product.update') || productStore.isLoading('product.findById')"
      @close="closeForm"
      @submit="submitForm"
   />

   <DeleteConfirmationModal v-model:open="isDeleteDialogOpen" :item-name="selectedProduct?.name" :loading="productStore.isLoading('product.remove')" @delete="confirmDelete" />
</template>
