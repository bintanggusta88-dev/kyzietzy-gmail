import { supabase } from '@/lib/supabase'

/**
 * @table ss_trials
 * @rls authenticated_only (ALL: authenticated only), anon 已 REVOKE ALL，匿名零读权
 * @grant SELECT,INSERT,UPDATE,DELETE TO authenticated（anon 无任何权限）
 * @rpc provision_saas_trial / lookup_saas_trial / cancel_saas_trial, SECURITY DEFINER，anon EXECUTE
 * @note 隐私表：前端匿名访问必须经由 RPC，禁止直接 SELECT
 */
export interface SsTrial {
  /** 主键ID / ID @format uuid */
  id: string
  /** 沙盒通行码 / Trial Code */
  trial_code: string
  /** 套餐名称 / Plan Name */
  plan_name: string
  /** 公司团队 / Company Name */
  company_name: string
  /** 联系人 / Contact Name */
  contact_name: string
  /** 预约状态 / Status */
  status: string
  /** 核验令牌 / Receipt Token */
  receipt_token: string
  /** 套餐标识 / Plan Slug */
  plan_slug: string
  /** 计费周期 / Billing Cycle */
  billing_cycle: string
  /** 团队席位 / Seat Count */
  seat_count: number
  /** 服务端报价 / Computed Total */
  computed_total: number
  /** 档期标识 / Slot Slug */
  slot_slug: string
  /** 预约日期 / Slot Date @format date */
  slot_date: string
  /** 预约时间 / Slot Time */
  slot_time: string
  /** 对接工程师 / Engineer Name */
  engineer_name: string
  /** 工作邮箱 / Contact Email @format email */
  contact_email: string
  /** 联系电话 / Contact Phone */
  contact_phone: string
  /** 测试场景 / Use Case Note */
  use_case_note: string
  /** 是否删除 / Is Deleted */
  is_deleted: boolean
  /** 创建时间 / Created At @format date-time */
  created_at: string
  /** 更新时间 / Updated At @format date-time */
  updated_at: string
}

export interface TrialLookupResult {
  trial_code: string
  receipt_token: string
  plan_name: string
  billing_cycle: string
  seat_count: number
  computed_total: number
  slot_date: string
  slot_time: string
  engineer_name: string
  company_name: string
  status: string
}

export interface ProvisionTrialInput {
  plan_slug: string
  billing_cycle: string
  seat_count: number
  slot_slug: string
  company_name: string
  contact_name: string
  contact_email: string
  contact_phone?: string
  use_case_note?: string
  code_prefix?: string
}

export interface ProvisionTrialResult {
  trial_code: string
  receipt_token: string
  plan_name: string
  billing_cycle: string
  seat_count: number
  computed_total: number
  slot_date: string
  slot_time: string
  engineer_name: string
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function getSsTrials(): Promise<SsTrial[]> {
  const { data, error } = await supabase
    .from('ss_trials')
    .select('*')
    .eq('is_deleted', false)
    .order('created_at', { ascending: false })
  if (error) throw error
  return Array.isArray(data) ? data : []
}

export async function getSsTrialById(id: string): Promise<SsTrial | null> {
  if (!UUID_RE.test(id)) return null
  const { data, error } = await supabase.from('ss_trials').select('*').eq('id', id).eq('is_deleted', false).maybeSingle()
  if (error) return null
  return data
}

export async function updateSsTrial(id: string, input: Partial<SsTrial>): Promise<SsTrial | null> {
  if (!UUID_RE.test(id)) return null
  const { data, error } = await supabase.from('ss_trials').update(input).eq('id', id).select().single()
  if (error) throw error
  return data
}

export async function deleteSsTrial(id: string): Promise<boolean> {
  if (!UUID_RE.test(id)) return false
  const { error } = await supabase.from('ss_trials').update({ is_deleted: true }).eq('id', id)
  if (error) throw error
  return true
}

/** 匿名可用：服务端按 ss_plans + ss_settings 重算报价并原子锁定席位 */
export async function provisionTrial(input: ProvisionTrialInput): Promise<ProvisionTrialResult | null> {
  const { data, error } = await supabase.rpc('provision_saas_trial', {
    p_plan_slug: input.plan_slug,
    p_billing_cycle: input.billing_cycle,
    p_seat_count: input.seat_count,
    p_slot_slug: input.slot_slug,
    p_company_name: input.company_name,
    p_contact_name: input.contact_name,
    p_contact_email: input.contact_email,
    p_contact_phone: input.contact_phone ?? '',
    p_use_case_note: input.use_case_note ?? '',
    p_code_prefix: input.code_prefix ?? 'SS',
  })
  if (error) throw error
  const row = Array.isArray(data) ? data[0] : data
  return row || null
}

/** 匿名可用：凭通行码 + 邮箱或令牌查单（不返回 PII 敏感字段） */
export async function lookupTrial(trialCode: string, contactOrToken: string): Promise<TrialLookupResult | null> {
  const { data, error } = await supabase.rpc('lookup_saas_trial', {
    p_trial_code: trialCode,
    p_contact_or_token: contactOrToken,
  })
  if (error) throw error
  const row = Array.isArray(data) ? data[0] : data
  return row || null
}

/** 匿名可用：退约并把席位归还档期 */
export async function cancelTrial(trialCode: string, receiptToken: string): Promise<{ trial_code: string; status: string } | null> {
  const { data, error } = await supabase.rpc('cancel_saas_trial', {
    p_trial_code: trialCode,
    p_receipt_token: receiptToken,
  })
  if (error) throw error
  const row = Array.isArray(data) ? data[0] : data
  return row || null
}
