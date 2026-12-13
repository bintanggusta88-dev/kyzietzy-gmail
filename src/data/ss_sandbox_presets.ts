import { supabase } from '@/lib/supabase'

/**
 * @table ss_sandbox_presets
 * @rls public_read (SELECT: anon + authenticated, USING is_active AND NOT is_deleted)
 * @write authenticated (ALL: authenticated only)
 * @grant SELECT TO anon; SELECT,INSERT,UPDATE,DELETE TO authenticated
 */
export interface SsSandboxPreset {
  /** 主键ID / ID @format uuid */
  id: string
  /** 用例标识 / Preset Slug */
  slug: string
  /** 场景名称 / Preset Label */
  preset_label: string
  /** 调用方法 / Method Badge */
  method_badge: string
  /** 接口路径 / Endpoint Path */
  endpoint_path: string
  /** 响应延迟 / Latency Ms */
  latency_ms: number
  /** 输入示例 / Request Sample */
  request_sample: string
  /** 输出示例 / Response Sample */
  response_sample: string
  /** 场景说明 / Summary Note */
  summary_note: string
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

export async function getSsSandboxPresets(): Promise<SsSandboxPreset[]> {
  const { data, error } = await supabase
    .from('ss_sandbox_presets')
    .select('*')
    .eq('is_deleted', false)
    .eq('is_active', true)
    .order('sort_order', { ascending: true })
  if (error) throw error
  return Array.isArray(data) ? data : []
}

export async function getSsSandboxPresetBySlug(slug: string): Promise<SsSandboxPreset | null> {
  const { data, error } = await supabase
    .from('ss_sandbox_presets')
    .select('*')
    .eq('slug', slug)
    .eq('is_deleted', false)
    .maybeSingle()
  if (error) return null
  return data
}

export async function getSsSandboxPresetById(id: string): Promise<SsSandboxPreset | null> {
  if (!UUID_RE.test(id)) return null
  const { data, error } = await supabase
    .from('ss_sandbox_presets')
    .select('*')
    .eq('id', id)
    .eq('is_deleted', false)
    .maybeSingle()
  if (error) return null
  return data
}

export async function createSsSandboxPreset(
  input: Omit<SsSandboxPreset, 'id' | 'created_at' | 'updated_at' | 'is_deleted'>
): Promise<SsSandboxPreset | null> {
  const { data, error } = await supabase.from('ss_sandbox_presets').insert(input).select().single()
  if (error) throw error
  return data
}

export async function updateSsSandboxPreset(
  id: string,
  input: Partial<SsSandboxPreset>
): Promise<SsSandboxPreset | null> {
  if (!UUID_RE.test(id)) return null
  const { data, error } = await supabase.from('ss_sandbox_presets').update(input).eq('id', id).select().single()
  if (error) throw error
  return data
}

export async function deleteSsSandboxPreset(id: string): Promise<boolean> {
  if (!UUID_RE.test(id)) return false
  const { error } = await supabase.from('ss_sandbox_presets').update({ is_deleted: true }).eq('id', id)
  if (error) throw error
  return true
}
