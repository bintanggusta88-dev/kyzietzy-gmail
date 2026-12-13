import { supabase } from '@/lib/supabase'

/**
 * @table ss_demo_slots
 * @rls public_read (SELECT: anon + authenticated, USING is_active AND NOT is_deleted)
 * @write authenticated (ALL: authenticated only)
 * @grant SELECT TO anon; SELECT,INSERT,UPDATE,DELETE TO authenticated
 * @note 席位扣减由 provision_saas_trial / cancel_saas_trial 原子完成
 */
export interface SsDemoSlot {
  /** 主键ID / ID @format uuid */
  id: string
  /** 档期标识 / Slot Slug */
  slug: string
  /** 演示日期 / Slot Date @format date */
  slot_date: string
  /** 演示时间 / Slot Time */
  slot_time: string
  /** 主讲工程师 / Engineer Name */
  engineer_name: string
  /** 演示主题 / Session Topic */
  session_topic: string
  /** 总席位数 / Max Seats */
  max_seats: number
  /** 已约席位 / Booked Seats */
  booked_seats: number
  /** 是否启用 / Is Active */
  is_active: boolean
  /** 是否删除 / Is Deleted */
  is_deleted: boolean
  /** 创建时间 / Created At @format date-time */
  created_at: string
  /** 更新时间 / Updated At @format date-time */
  updated_at: string
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function getSsDemoSlots(): Promise<SsDemoSlot[]> {
  const { data, error } = await supabase
    .from('ss_demo_slots')
    .select('*')
    .eq('is_deleted', false)
    .eq('is_active', true)
    .order('slot_date', { ascending: true })
  if (error) throw error
  return Array.isArray(data) ? data : []
}

export async function getSsDemoSlotBySlug(slug: string): Promise<SsDemoSlot | null> {
  const { data, error } = await supabase
    .from('ss_demo_slots')
    .select('*')
    .eq('slug', slug)
    .eq('is_deleted', false)
    .maybeSingle()
  if (error) return null
  return data
}

export async function getSsDemoSlotById(id: string): Promise<SsDemoSlot | null> {
  if (!UUID_RE.test(id)) return null
  const { data, error } = await supabase
    .from('ss_demo_slots')
    .select('*')
    .eq('id', id)
    .eq('is_deleted', false)
    .maybeSingle()
  if (error) return null
  return data
}

export async function createSsDemoSlot(
  input: Omit<SsDemoSlot, 'id' | 'created_at' | 'updated_at' | 'is_deleted'>
): Promise<SsDemoSlot | null> {
  const { data, error } = await supabase.from('ss_demo_slots').insert(input).select().single()
  if (error) throw error
  return data
}

export async function updateSsDemoSlot(id: string, input: Partial<SsDemoSlot>): Promise<SsDemoSlot | null> {
  if (!UUID_RE.test(id)) return null
  const { data, error } = await supabase.from('ss_demo_slots').update(input).eq('id', id).select().single()
  if (error) throw error
  return data
}

export async function deleteSsDemoSlot(id: string): Promise<boolean> {
  if (!UUID_RE.test(id)) return false
  const { error } = await supabase.from('ss_demo_slots').update({ is_deleted: true }).eq('id', id)
  if (error) throw error
  return true
}
