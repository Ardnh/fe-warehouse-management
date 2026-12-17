import { useApi } from '~/composables'
import type { RequestOptions } from '~/constants'
import type {
   BaseResponse,
   CreateReceivingRequest,
   ReceivingByIdResponse,
   ReceivingItemByIdResponse,
   ReceivingItemsResponse,
   ReceivingItemRequest,
   ReceivingResponse,
   UpdateReceivingItemRequest,
   UpdateReceivingRequest,
} from '~/models'

export const useReceivingRepository = () => {
   const { api } = useApi()

   return {
      findAll: (query: Record<string, unknown>, opts?: RequestOptions) => api<ReceivingResponse>('/receiving', { query, signal: opts?.signal }),
      findById: (id: string, opts?: RequestOptions) => api<ReceivingByIdResponse>(`/receiving/${id}`, { signal: opts?.signal }),
      create: (payload: CreateReceivingRequest, opts?: RequestOptions) => api<BaseResponse>('/receiving', { method: 'POST', body: payload, signal: opts?.signal }),
      update: (id: string, payload: UpdateReceivingRequest, opts?: RequestOptions) => api<BaseResponse>(`/receiving/${id}`, { method: 'PUT', body: payload, signal: opts?.signal }),
      delete: (id: string, opts?: RequestOptions) => api<BaseResponse>(`/receiving/${id}`, { method: 'DELETE', signal: opts?.signal }),
      findAllItems: (id: string, opts?: RequestOptions) => api<ReceivingItemsResponse>(`/receiving/${id}/item`, { signal: opts?.signal }),
      findItemById: (id: string, itemId: string, opts?: RequestOptions) => api<ReceivingItemByIdResponse>(`/receiving/${id}/item/${itemId}`, { signal: opts?.signal }),
      createItem: (id: string, payload: ReceivingItemRequest, opts?: RequestOptions) =>
         api<BaseResponse>(`/receiving/${id}/item`, { method: 'POST', body: payload, signal: opts?.signal }),
      updateItem: (id: string, itemId: string, payload: UpdateReceivingItemRequest, opts?: RequestOptions) =>
         api<BaseResponse>(`/receiving/${id}/item/${itemId}`, { method: 'PUT', body: payload, signal: opts?.signal }),
      deleteItem: (id: string, itemId: string, opts?: RequestOptions) => api<BaseResponse>(`/receiving/${id}/item/${itemId}`, { method: 'DELETE', signal: opts?.signal }),
   }
}
