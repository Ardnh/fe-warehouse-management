<script setup lang="ts">
import * as z from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'
import { useDateFormat } from '@vueuse/core'
import type { CreateInboundOrderRequest, Customer, InboundOrder, Product, UpdateInboundOrderRequest, Warehouse } from '~/models'

const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{
   close: []
   submit: [{ payload: InboundOrderFormPayload }]
}>()

const props = withDefaults(
   defineProps<{
      data?: InboundOrder
      customers?: Customer[]
      products?: Product[]
      warehouses?: Warehouse[]
      loading?: boolean
   }>(),
   {
      customers: () => [],
      products: () => [],
      warehouses: () => [],
      loading: false,
   }
)

const formId = useId()
const isEditing = computed(() => Boolean(props.data))

const schema = z.object({
   warehouse_id: z.string().min(1, 'Warehouse wajib dipilih'),
   customer_id: z.string().min(1, 'Customer wajib dipilih'),
   expected_arrival_at: z.string().optional(),
   notes: z.string().max(1000).optional(),
   items: z
      .array(
         z.object({
            id: z.string().optional(),
            product_id: z.string().min(1, 'Product wajib dipilih'),
            expected_qty: z.number().int().gt(0, 'Qty harus lebih dari 0'),
         })
      )
      .min(1, 'Tambahkan minimal satu item'),
})

type Schema = z.output<typeof schema>
export type InboundOrderFormPayload = CreateInboundOrderRequest | UpdateInboundOrderRequest

const state = reactive<Schema>({
   warehouse_id: '',
   customer_id: '',
   expected_arrival_at: '',
   notes: '',
   items: [],
})

const warehouseOptions = computed(() =>
   props.warehouses.map((warehouse) => ({
      label: `${warehouse.location?.code || warehouse.location_id} · ${warehouse.location?.name || 'Warehouse'}`,
      value: warehouse.id,
   }))
)

const customerOptions = computed(() =>
   props.customers.map((customer) => ({
      label: `${customer.code} · ${customer.name}`,
      value: customer.id,
   }))
)

const productOptions = computed(() => {
   const customerId = state.customer_id
   if (!customerId) return []

   return props.products
      .filter((product) => product.customer_id === customerId)
      .map((product) => ({
         label: `${product.sku} · ${product.name}`,
         value: product.id,
      }))
})

// Form state and item actions
function resetState() {
   state.warehouse_id = props.data?.warehouse_id ?? ''
   state.customer_id = props.data?.customer_id ?? ''
   state.expected_arrival_at = props.data?.expected_arrival_at ? props.data.expected_arrival_at.slice(0, 16) : ''
   state.notes = props.data?.notes ?? ''
   state.items = (props.data?.items ?? []).map((item) => ({
      id: item.id,
      product_id: item.product_id,
      expected_qty: item.expected_qty,
   }))

   if (!state.items.length) addItem()
}

function addItem() {
   state.items.push({ product_id: '', expected_qty: 1 })
}

function removeItem(index: number) {
   if (state.items.length > 1) state.items.splice(index, 1)
}

function onSubmit(event: FormSubmitEvent<Schema>) {
   const items = event.data.items.map(({ id, ...item }) => ({
      ...(id ? { id } : {}),
      ...item,
   }))

   const payload = {
      warehouse_id: event.data.warehouse_id,
      customer_id: event.data.customer_id,
      expected_arrival_at: event.data.expected_arrival_at ? useDateFormat(event.data.expected_arrival_at, 'YYYY-MM-DD').value : undefined,
      notes: event.data.notes || undefined,
      items,
   }

   console.log(payload)

   emit('submit', { payload })
}

watch(
   () => [open.value, props.data] as const,
   ([isOpen]) => {
      if (isOpen) resetState()
   },
   { immediate: true }
)

watch(open, (value) => {
   if (!value) emit('close')
})
</script>

<template>
   <UModal v-model:open="open" :title="isEditing ? 'Edit Inbound Order' : 'New Inbound Order'" :dismissible="!loading" :ui="{ footer: 'justify-end' }" class="sm:max-w-3xl">
      <template #body>
         <UForm :id="formId" :schema="schema" :state="state" class="space-y-4" @submit="onSubmit">
            <div class="grid gap-4 sm:grid-cols-2">
               <UFormField label="Warehouse" name="warehouse_id" required>
                  <USelectMenu v-model="state.warehouse_id" :items="warehouseOptions" value-key="value" class="w-full" placeholder="Pilih warehouse" :disabled="loading" />
               </UFormField>
               <UFormField label="Customer" name="customer_id" required>
                  <USelectMenu v-model="state.customer_id" :items="customerOptions" value-key="value" class="w-full" placeholder="Pilih customer" :disabled="loading" />
               </UFormField>
               <UFormField label="Expected arrival" name="expected_arrival_at">
                  <UInput v-model="state.expected_arrival_at" type="date" class="w-full" :disabled="loading" />
               </UFormField>
            </div>

            <UFormField label="Catatan" name="notes">
               <UTextarea v-model="state.notes" :rows="2" class="w-full" placeholder="Catatan tambahan" :disabled="loading" />
            </UFormField>

            <div class="flex items-center justify-between border-t border-default pt-4">
               <div>
                  <h3 class="font-semibold text-highlighted">Order items</h3>
                  <p class="text-xs text-muted">Product yang akan diterima.</p>
               </div>
               <UButton type="button" icon="i-lucide-plus" size="sm" variant="soft" label="Tambah item" :disabled="loading" @click="addItem" />
            </div>

            <div v-for="(item, index) in state.items" :key="item.id || index" class="grid items-start gap-3 sm:grid-cols-[minmax(0,1fr)_9rem_auto]">
               <UFormField :label="`Product ${index + 1}`" :name="`items.${index}.product_id`" required>
                  <USelectMenu
                     v-model="item.product_id"
                     :disabled="loading || state.customer_id === ''"
                     :items="productOptions"
                     value-key="value"
                     class="w-full"
                     placeholder="Pilih product"
                  />
               </UFormField>
               <UFormField label="Expected qty" :name="`items.${index}.expected_qty`" required>
                  <UInputNumber v-model="item.expected_qty" class="w-full" :disabled="loading" :increment="false" :decrement="false" />
               </UFormField>
               <UButton
                  v-if="state.items.length > 1"
                  type="button"
                  icon="i-lucide-trash-2"
                  color="error"
                  variant="soft"
                  size="sm"
                  class="mt-6"
                  :disabled="loading"
                  :aria-label="`Hapus item ${index + 1}`"
                  @click="removeItem(index)"
               />
            </div>
         </UForm>
      </template>

      <template #footer="{ close }">
         <UButton label="Batal" color="neutral" variant="soft" :disabled="loading" @click="close" />
         <UButton :label="isEditing ? 'Simpan perubahan' : 'Buat order'" color="primary" icon="i-lucide-save" type="submit" :form="formId" :loading="loading" />
      </template>
   </UModal>
</template>
