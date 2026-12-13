import { supabase } from '@/lib/supabase'

/**
 * @table ss_settings
 * @rls public_read (SELECT: anon + authenticated, USING is_deleted = FALSE)
 * @write authenticated (ALL: authenticated only)
 * @grant SELECT TO anon; SELECT,INSERT,UPDATE,DELETE TO authenticated
 */
export interface SsSetting {
  /** 主键ID / ID @format uuid */
  id: string
  /** 配置标识 / Slug */
  slug: string
  /** 产品名称 / Product Name */
  product_name: string
  /** 产品简介 / Tagline */
  tagline: string
  /** 运行状态 / Status Badge */
  status_badge: string
  /** 货币代码 / Currency Code */
  currency_code: string
  /** 货币符号 / Currency Symbol */
  currency_symbol: string
  /** 年付折扣 / Annual Discount */
  annual_discount_pct: number
  /** 可用性承诺 / SLA Uptime */
  sla_uptime: string
  /** 联系邮箱 / Contact Email */
  contact_email: string
  /** 直联电话 / WhatsApp Phone */
  whatsapp_phone: string
  /** 办公地址 / HQ Address */
  hq_address: string
  /** 服务时区 / Timezone */
  timezone: string
  /** 安全合规 / Security Summary */
  security_summary: string
  /** 是否删除 / Is Deleted */
  is_deleted: boolean
  /** 创建时间 / Created At @format date-time */
  created_at: string
  /** 更新时间 / Updated At @format date-time */
  updated_at: string
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function getSsSettings(): Promise<SsSetting[]> {
  const { data, error } = await supabase.from('ss_settings').select('*').eq('is_deleted', false)
  if (error) throw error
  return Array.isArray(data) ? data : []
}

export async function getSsSettingBySlug(slug: string): Promise<SsSetting | null> {
  const { data, error } = await supabase
    .from('ss_settings')
    .select('*')
    .eq('slug', slug)
    .eq('is_deleted', false)
    .maybeSingle()
  if (error) return null
  return data
}

export async function getSsSettingById(id: string): Promise<SsSetting | null> {
  if (!UUID_RE.test(id)) return null
  const { data, error } = await supabase.from('ss_settings').select('*').eq('id', id).eq('is_deleted', false).maybeSingle()
  if (error) return null
  return data
}

export async function createSsSetting(
  input: Omit<SsSetting, 'id' | 'created_at' | 'updated_at' | 'is_deleted'>
): Promise<SsSetting | null> {
  const { data, error } = await supabase.from('ss_settings').insert(input).select().single()
  if (error) throw error
  return data
}

export async function updateSsSetting(id: string, input: Partial<SsSetting>): Promise<SsSetting | null> {
  if (!UUID_RE.test(id)) return null
  const { data, error } = await supabase.from('ss_settings').update(input).eq('id', id).select().single()
  if (error) throw error
  return data
}

export async function deleteSsSetting(id: string): Promise<boolean> {
  if (!UUID_RE.test(id)) return false
  const { error } = await supabase.from('ss_settings').update({ is_deleted: true }).eq('id', id)
  if (error) throw error
  return true
}
