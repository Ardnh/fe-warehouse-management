import type { BasePagination, BaseResponse } from './common.model'

export interface ReceivingResponse extends BaseResponse, BasePagination {
   data: Receiving[]
}

export interface ReceivingByIdResponse extends BaseResponse {
   data: Receiving
}

export interface ReceivingItemsResponse extends BaseResponse {
   data: ReceivingItem[]
}

export interface ReceivingItemByIdResponse extends BaseResponse {
   data: ReceivingItem
}

export interface Receiving {
   id: string
   location_id: string
   inbound_order_id: string
   receiving_number: string
   status: ReceivingStatus
   received_at?: string | null
   received_by?: string | null
   notes?: string | null
   created_at: string
   updated_at: string
   items?: ReceivingItem[]
}

export interface ReceivingItem {
   id: string
   receiving_id: string
   inbound_order_item_id: string
   product_id: string
   expected_qty: number
   received_qty: number
   remaining_qty: number
   created_at: string
   updated_at: string
}

export type ReceivingStatus = 'draft' | 'partial' | 'completed' | 'cancelled'

export interface ReceivingItemRequest {
   inbound_order_item_id: string
   product_id: string
   received_qty: number
}

export interface UpdateReceivingItemRequest extends ReceivingItemRequest {
   id?: string
}

export interface CreateReceivingRequest {
   inbound_order_id: string
   received_at?: string
   received_by?: string
   notes?: string
   items: ReceivingItemRequest[]
}

export interface UpdateReceivingRequest {
   status?: ReceivingStatus
   received_at?: string
   received_by?: string
   notes?: string
   items?: UpdateReceivingItemRequest[]
}
