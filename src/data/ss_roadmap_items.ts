import { supabase } from '@/lib/supabase'

/**
 * @table ss_roadmap_items
 * @rls public_read (SELECT: anon + authenticated, USING is_active AND NOT is_deleted)
 * @write authenticated (ALL: authenticated only)
 * @grant SELECT TO anon; SELECT,INSERT,UPDATE,DELETE TO authenticated
 * @rpc upvote_saas_roadmap(p_item_slug TEXT), SECURITY DEFINER, anon EXECUTE
 */
export interface SsRoadmapItem {
  /** 主键ID / ID @format uuid */
  id: string
  /** 条目标识 / Item Slug */
  slug: string
  /** 功能标题 / Title */
  title: string
  /** 功能模块 / Category Tag */
  category_tag: string
  /** 研发阶段 / Status Stage */
  status_stage: string
  /** 计划季度 / Release Quarter */
  release_quarter: string
  /** 功能说明 / Summary */
  summary: string
  /** 投票计数 / Vote Count */
  vote_count: number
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

export async function getSsRoadmapItems(): Promise<SsRoadmapItem[]> {
  const { data, error } = await supabase
    .from('ss_roadmap_items')
    .select('*')
    .eq('is_deleted', false)
    .eq('is_active', true)
    .order('sort_order', { ascending: true })
  if (error) throw error
  return Array.isArray(data) ? data : []
}

export async function getSsRoadmapItemBySlug(slug: string): Promise<SsRoadmapItem | null> {
  const { data, error } = await supabase
    .from('ss_roadmap_items')
    .select('*')
    .eq('slug', slug)
    .eq('is_deleted', false)
    .maybeSingle()
  if (error) return null
  return data
}

export async function getSsRoadmapItemById(id: string): Promise<SsRoadmapItem | null> {
  if (!UUID_RE.test(id)) return null
  const { data, error } = await supabase
    .from('ss_roadmap_items')
    .select('*')
    .eq('id', id)
    .eq('is_deleted', false)
    .maybeSingle()
  if (error) return null
  return data
}

export async function createSsRoadmapItem(
  input: Omit<SsRoadmapItem, 'id' | 'created_at' | 'updated_at' | 'is_deleted'>
): Promise<SsRoadmapItem | null> {
  const { data, error } = await supabase.from('ss_roadmap_items').insert(input).select().single()
  if (error) throw error
  return data
}

export async function updateSsRoadmapItem(id: string, input: Partial<SsRoadmapItem>): Promise<SsRoadmapItem | null> {
  if (!UUID_RE.test(id)) return null
  const { data, error } = await supabase.from('ss_roadmap_items').update(input).eq('id', id).select().single()
  if (error) throw error
  return data
}

export async function deleteSsRoadmapItem(id: string): Promise<boolean> {
  if (!UUID_RE.test(id)) return false
  const { error } = await supabase.from('ss_roadmap_items').update({ is_deleted: true }).eq('id', id)
  if (error) throw error
  return true
}

/** 匿名可用：原子累加路线图投票数 */
export async function upvoteRoadmapItem(slug: string): Promise<{ slug: string; vote_count: number } | null> {
  const { data, error } = await supabase.rpc('upvote_saas_roadmap', { p_item_slug: slug })
  if (error) throw error
  const row = Array.isArray(data) ? data[0] : data
  return row || null
}
