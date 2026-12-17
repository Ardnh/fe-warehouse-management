import { INITIAL_PAGINATION, RECEIVING_KEYS } from '~/constants'
import { useReceivingRepository } from '~/repositories'
import { cleanObject } from '~/utils'
import type {
   BaseParams,
   CreateReceivingRequest,
   Pagination,
   Receiving,
   ReceivingItem,
   ReceivingItemRequest,
   UpdateReceivingItemRequest,
   UpdateReceivingRequest,
} from '~/models'

export const useReceivingStore = defineStore('receiving', () => {
   const repository = useReceivingRepository()
   const { run, isLoading } = useAsync()

   const receivings = ref<Receiving[]>([])
   const receiving = ref<Receiving | null>(null)
   const items = ref<ReceivingItem[]>([])
   const pagination = ref<Pagination>({ ...INITIAL_PAGINATION })

   const findAll = async (query: BaseParams) => {
      const result = await run(RECEIVING_KEYS.findAll, (signal) => repository.findAll(cleanObject(query), { signal }))
      if (!result.ok) return result
      receivings.value = result.data.data
      pagination.value = result.data.pagination
      return result
   }

   const findById = async (id: string) => {
      const result = await run(RECEIVING_KEYS.findById, (signal) => repository.findById(id, { signal }))
      if (!result.ok) return result
      receiving.value = result.data.data
      return result
   }

   const create = async (payload: CreateReceivingRequest) =>
      run(RECEIVING_KEYS.create, (signal) => repository.create(payload, { signal }))

   const update = async (id: string, payload: UpdateReceivingRequest) =>
      run(RECEIVING_KEYS.update, (signal) => repository.update(id, payload, { signal }))

   const deleteReceiving = async (id: string) =>
      run(RECEIVING_KEYS.remove, (signal) => repository.delete(id, { signal }))

   const findAllItems = async (id: string) => {
      const result = await run(RECEIVING_KEYS.findAllItems, (signal) => repository.findAllItems(id, { signal }))
      if (!result.ok) return result
      items.value = result.data.data
      return result
   }

   const findItemById = async (id: string, itemId: string) =>
      run(RECEIVING_KEYS.findItemById, (signal) => repository.findItemById(id, itemId, { signal }))

   const createItem = async (id: string, payload: ReceivingItemRequest) =>
      run(RECEIVING_KEYS.createItem, (signal) => repository.createItem(id, payload, { signal }))

   const updateItem = async (id: string, itemId: string, payload: UpdateReceivingItemRequest) =>
      run(RECEIVING_KEYS.updateItem, (signal) => repository.updateItem(id, itemId, payload, { signal }))

   const deleteItem = async (id: string, itemId: string) =>
      run(RECEIVING_KEYS.removeItem, (signal) => repository.deleteItem(id, itemId, { signal }))

   return {
      receivings,
      receiving,
      items,
      pagination,
      findAll,
      findById,
      create,
      update,
      deleteReceiving,
      findAllItems,
      findItemById,
      createItem,
      updateItem,
      deleteItem,
      isLoading,
   }
})
