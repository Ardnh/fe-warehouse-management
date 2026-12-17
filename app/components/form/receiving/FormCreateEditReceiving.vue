<script setup lang="ts">
import * as z from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'
import type { CreateReceivingRequest, InboundOrder, Product, Receiving, ReceivingStatus, UpdateReceivingRequest } from '~/models'

const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{
   close: []
   submit: [{ payload: CreateReceivingRequest | UpdateReceivingRequest; removedItemIds: string[] }]
   'order-change': [orderId: string]
}>()

const props = withDefaults(
   defineProps<{
      data?: Receiving
      inboundOrders?: InboundOrder[]
      inboundOrder?: InboundOrder
      products?: Product[]
      loading?: boolean
      orderLoading?: boolean
   }>(),
   {
      inboundOrders: () => [],
      products: () => [],
      loading: false,
      orderLoading: false,
   }
)

const formId = useId()
const isEditing = computed(() => Boolean(props.data))
const statuses: ReceivingStatus[] = ['draft', 'partial', 'completed', 'cancelled']
const statusOptions = statuses.map((value) => ({ label: value.charAt(0).toUpperCase() + value.slice(1), value }))

const schema = z
   .object({
      inbound_order_id: z.string().min(1, 'Inbound order wajib dipilih'),
      status: z.enum(['draft', 'partial', 'completed', 'cancelled']),
      received_at: z.string().optional(),
      notes: z.string().max(1000, 'Catatan maksimal 1000 karakter').optional(),
      items: z.array(
         z.object({
            id: z.string().optional(),
            inbound_order_item_id: z.string().min(1),
            product_id: z.string().min(1),
            received_qty: z.number().int().min(0, 'Qty tidak boleh negatif'),
            expected_qty: z.number().int().min(0),
            remaining_qty: z.number().int().min(0),
            original_received_qty: z.number().int().min(0),
         })
      ),
   })
   .superRefine((value, context) => {
      if (!isEditing.value && !value.items.some((item) => item.received_qty > 0)) {
         context.addIssue({ code: 'custom', path: ['items'], message: 'Masukkan jumlah diterima pada minimal satu item' })
      }
      value.items.forEach((item, index) => {
         if (item.id && item.received_qty === 0) {
            context.addIssue({ code: 'custom', path: ['items', index, 'received_qty'], message: 'Item yang sudah tercatat harus memiliki jumlah lebih dari 0' })
         }
         const maxQty = item.id ? item.remaining_qty + item.original_received_qty : item.remaining_qty
         if (item.received_qty > maxQty) {
            context.addIssue({ code: 'custom', path: ['items', index, 'received_qty'], message: 'Qty melebihi jumlah yang masih dapat diterima' })
         }
      })
   })

type Schema = z.output<typeof schema>

const removedItemIds = ref<string[]>([])
const state = reactive<Schema>({
   inbound_order_id: '',
   status: 'draft',
   received_at: '',
   notes: '',
   items: [],
})

const orderOptions = computed(() => {
   const options = props.inboundOrders
      .filter((order) => ['OPEN', 'PARTIALLY_RECEIVED'].includes(order.status) || order.id === state.inbound_order_id)
      .map((order) => ({ label: order.order_number, value: order.id }))

   if (props.inboundOrder?.id === state.inbound_order_id && !options.some((option) => option.value === state.inbound_order_id)) {
      options.push({ label: props.inboundOrder.order_number, value: props.inboundOrder.id })
   }

   return options
})

function toLocalDateTime(value?: string | null) {
   const date = value ? new Date(value) : new Date()
   if (Number.isNaN(date.getTime())) return ''
   const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
   return local.toISOString().slice(0, 16)
}

function populateOrderItems(order?: InboundOrder) {
   if (!order || order.id !== state.inbound_order_id) return
   state.items = (order.items ?? []).map((orderItem) => {
      const existing = props.data?.items?.find((item) => item.inbound_order_item_id === orderItem.id)
      return {
         id: existing?.id,
         inbound_order_item_id: orderItem.id,
         product_id: orderItem.product_id,
         expected_qty: orderItem.expected_qty,
         received_qty: existing?.received_qty ?? 0,
         remaining_qty: existing?.remaining_qty ?? orderItem.remaining_qty,
         original_received_qty: existing?.received_qty ?? 0,
      }
   })
}

function resetState() {
   state.inbound_order_id = props.data?.inbound_order_id ?? ''
   state.status = props.data?.status ?? 'draft'
   state.received_at = toLocalDateTime(props.data?.received_at)
   state.notes = props.data?.notes ?? ''
   state.items = []
   removedItemIds.value = []
   populateOrderItems(props.inboundOrder)
   if (state.inbound_order_id) emit('order-change', state.inbound_order_id)
}

function onOrderChange(orderId: string) {
   state.inbound_order_id = orderId
   state.items = []
   removedItemIds.value = []
   emit('order-change', orderId)
   populateOrderItems(props.inboundOrder)
}

function removeItem(index: number) {
   const item = state.items[index]
   if (!item) return
   if (item.id && !removedItemIds.value.includes(item.id)) removedItemIds.value.push(item.id)
   state.items.splice(index, 1)
}

function onSubmit(event: FormSubmitEvent<Schema>) {
   const items = event.data.items
      .filter((item) => item.received_qty > 0)
      .map(({ expected_qty: _expectedQty, remaining_qty: _remainingQty, original_received_qty: _originalReceivedQty, ...item }) => item)
   const receivedAt = event.data.received_at ? new Date(event.data.received_at).toISOString() : undefined

   if (isEditing.value) {
      emit('submit', {
         payload: {
            status: event.data.status,
            received_at: receivedAt,
            notes: event.data.notes || undefined,
            items,
         },
         removedItemIds: [...removedItemIds.value],
      })
      return
   }

   emit('submit', {
      payload: {
         inbound_order_id: event.data.inbound_order_id,
         received_at: receivedAt,
         notes: event.data.notes || undefined,
         items: items.map(({ id: _id, ...item }) => item),
      },
      removedItemIds: [],
   })
}

watch(
   () => [open.value, props.data] as const,
   ([isOpen]) => {
      if (isOpen) resetState()
   },
   { immediate: true }
)

watch(
   () => props.inboundOrder,
   (order) => populateOrderItems(order)
)
watch(open, (value) => {
   if (!value) emit('close')
})
</script>

<template>
   <UModal v-model:open="open" :title="isEditing ? 'Edit Receiving' : 'New Receiving'" :dismissible="!loading" :ui="{ footer: 'justify-end' }" class="sm:max-w-3xl">
      <template #body>
         <UForm :id="formId" :schema="schema" :state="state" class="space-y-4" @submit="onSubmit">
            <div class="grid gap-4 sm:grid-cols-2">
               <UFormField label="Inbound order" name="inbound_order_id" required>
                  <USelectMenu
                     :model-value="state.inbound_order_id"
                     :items="orderOptions"
                     value-key="value"
                     class="w-full"
                     placeholder="Pilih inbound order"
                     :disabled="loading || isEditing"
                     @update:model-value="onOrderChange"
                  />
               </UFormField>
               <UFormField v-if="isEditing" label="Status" name="status" required>
                  <USelectMenu v-model="state.status" :items="statusOptions" value-key="value" class="w-full" :disabled="loading" />
               </UFormField>
               <UFormField label="Received at" name="received_at">
                  <UInput v-model="state.received_at" type="datetime-local" class="w-full" :disabled="loading" />
               </UFormField>
            </div>

            <UFormField label="Catatan" name="notes">
               <UTextarea v-model="state.notes" :rows="2" class="w-full" placeholder="Catatan tambahan" :disabled="loading" />
            </UFormField>

            <div class="border-t border-default pt-4">
               <h3 class="font-semibold text-highlighted">Items received</h3>
               <p class="mt-1 text-xs text-muted">Isi jumlah aktual. Item dengan jumlah 0 tidak akan ditambahkan ke receiving.</p>
            </div>

            <div v-if="orderLoading" class="flex items-center gap-2 py-4 text-sm text-muted">
               <UIcon name="i-lucide-loader-circle" class="size-4 animate-spin" /> Memuat item inbound order...
            </div>
            <UAlert
               v-if="!isEditing && state.items.length && !state.items.some((item) => item.remaining_qty > 0)"
               color="warning"
               variant="subtle"
               title="Semua item sudah diterima"
               description="Inbound order ini tidak memiliki sisa quantity yang dapat diterima."
            />
            <div v-if="!orderLoading && state.items.length" class="space-y-3">
               <div
                  v-for="(item, index) in state.items"
                  :key="item.inbound_order_item_id"
                  class="grid items-end gap-3 rounded-md border border-default p-3 sm:grid-cols-[minmax(0,1fr)_8rem_8rem_auto]"
               >
                  <div class="min-w-0">
                     <p class="truncate font-medium text-highlighted">
                        {{ products.find((product) => product.id === item.product_id)?.sku || item.product_id }}
                        <span v-if="products.find((product) => product.id === item.product_id)?.name" class="font-normal text-muted"
                           >· {{ products.find((product) => product.id === item.product_id)?.name }}</span
                        >
                     </p>
                     <p class="mt-1 text-xs text-muted">Expected: {{ item.expected_qty }}</p>
                     <p class="text-xs text-muted">{{ item.id ? 'Remaining after this receiving' : 'Remaining to receive' }}: {{ item.remaining_qty }}</p>
                     <input v-model="item.inbound_order_item_id" type="hidden" :name="`items.${index}.inbound_order_item_id`" />
                     <input v-model="item.product_id" type="hidden" :name="`items.${index}.product_id`" />
                  </div>
                  <UFormField label="Received qty" :name="`items.${index}.received_qty`" required>
                     <UInputNumber
                        v-model="item.received_qty"
                        class="w-full"
                        :min="item.id ? 1 : 0"
                        :max="item.id ? item.remaining_qty + item.original_received_qty : item.remaining_qty"
                        :increment="false"
                        :decrement="false"
                        :disabled="loading || (!item.id && item.remaining_qty === 0)"
                     />
                  </UFormField>
                  <p class="pb-2 text-xs text-muted">{{ item.id ? 'Existing item' : 'New item' }}</p>
                  <UButton
                     type="button"
                     icon="i-lucide-trash-2"
                     color="error"
                     variant="soft"
                     size="sm"
                     class="mb-1"
                     :disabled="loading"
                     :aria-label="`Remove item ${index + 1}`"
                     @click="removeItem(index)"
                  />
               </div>
            </div>
            <UAlert
               v-else-if="state.inbound_order_id"
               color="warning"
               variant="subtle"
               title="Order item tidak tersedia"
               description="Pilih order lain atau periksa kembali inbound order tersebut."
            />
            <UAlert v-else color="neutral" variant="subtle" title="Pilih inbound order" description="Item yang dapat diterima akan ditampilkan setelah memilih order." />
         </UForm>
      </template>

      <template #footer="{ close }">
         <UButton label="Batal" color="neutral" variant="soft" :disabled="loading" @click="close" />
         <UButton
            :label="isEditing ? 'Simpan perubahan' : 'Buat receiving'"
            color="primary"
            icon="i-lucide-save"
            type="submit"
            :form="formId"
            :loading="loading || orderLoading"
            :disabled="orderLoading || (!isEditing && !state.items.some((item) => item.remaining_qty > 0))"
         />
      </template>
   </UModal>
</template>
