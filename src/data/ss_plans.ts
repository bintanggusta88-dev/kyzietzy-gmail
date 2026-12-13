import { supabase } from '@/lib/supabase'

/**
 * @table ss_plans
 * @rls public_read (SELECT: anon + authenticated, USING is_active AND NOT is_deleted)
 * @write authenticated (ALL: authenticated only)
 * @grant SELECT TO anon; SELECT,INSERT,UPDATE,DELETE TO authenticated
 */
export interface SsPlan {
  /** 主键ID / ID @format uuid */
  id: string
  /** 套餐标识 / Plan Slug */
  slug: string
  /** 套餐名称 / Plan Name */
  plan_name: string
  /** 等级标签 / Tier Badge */
  tier_badge: string
  /** 基础月价 / Monthly Price */
  monthly_price: number
  /** 计费单位 / Unit Label */
  unit_label: string
  /** 包含席位 / Included Seats */
  included_seats: number
  /** 加席单价 / Extra Seat Price */
  extra_seat_price: number
  /** 权益清单 / Highlights CSV */
  highlights_csv: string
  /** 支持说明 / SLA Note */
  sla_note: string
  /** 是否推荐 / Is Featured */
  is_featured: boolean
  /** 排序权重 / Sort Order */
  sort_order: number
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

export async function getSsPlans(): Promise<SsPlan[]> {
  const { data, error } = await supabase
    .from('ss_plans')
    .select('*')
    .eq('is_deleted', false)
    .eq('is_active', true)
    .order('sort_order', { ascending: true })
  if (error) throw error
  return Array.isArray(data) ? data : []
}

export async function getSsPlanBySlug(slug: string): Promise<SsPlan | null> {
  const { data, error } = await supabase
    .from('ss_plans')
    .select('*')
    .eq('slug', slug)
    .eq('is_deleted', false)
    .maybeSingle()
  if (error) return null
  return data
}

export async function getSsPlanById(id: string): Promise<SsPlan | null> {
  if (!UUID_RE.test(id)) return null
  const { data, error } = await supabase.from('ss_plans').select('*').eq('id', id).eq('is_deleted', false).maybeSingle()
  if (error) return null
  return data
}

export async function createSsPlan(
  input: Omit<SsPlan, 'id' | 'created_at' | 'updated_at' | 'is_deleted'>
): Promise<SsPlan | null> {
  const { data, error } = await supabase.from('ss_plans').insert(input).select().single()
  if (error) throw error
  return data
}

export async function updateSsPlan(id: string, input: Partial<SsPlan>): Promise<SsPlan | null> {
  if (!UUID_RE.test(id)) return null
  const { data, error } = await supabase.from('ss_plans').update(input).eq('id', id).select().single()
  if (error) throw error
  return data
}

export async function deleteSsPlan(id: string): Promise<boolean> {
  if (!UUID_RE.test(id)) return false
  const { error } = await supabase.from('ss_plans').update({ is_deleted: true }).eq('id', id)
  if (error) throw error
  return true
}
