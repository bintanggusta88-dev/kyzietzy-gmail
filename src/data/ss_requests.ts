import { supabase } from '@/lib/supabase'

/**
 * @table ss_requests
 * @rls authenticated_only (ALL: authenticated only), anon 已 REVOKE ALL，匿名零读权
 * @grant SELECT,INSERT,UPDATE,DELETE TO authenticated（anon 无任何权限）
 * @rpc submit_saas_request, SECURITY DEFINER，anon EXECUTE
 * @note 隐私表：匿名提交工单必须走 RPC，禁止直接 INSERT/SELECT
 */
export interface SsRequest {
  /** 主键ID / ID @format uuid */
  id: string
  /** 工单编号 / Request Code */
  request_code: string
  /** 请求类型 / Request Type */
  request_type: string
  /** 所属机构 / Company Name */
  company_name: string
  /** 提交人 / Sender Name */
  sender_name: string
  /** 处理状态 / Status */
  status: string
  /** 联系邮箱 / Sender Email @format email */
  sender_email: string
  /** 请求主题 / Subject Line */
  subject_line: string
  /** 详细需求 / Detail Body */
  detail_body: string
  /** 是否删除 / Is Deleted */
  is_deleted: boolean
  /** 创建时间 / Created At @format date-time */
  created_at: string
  /** 更新时间 / Updated At @format date-time */
  updated_at: string
}

export interface SubmitRequestInput {
  request_type: string
  sender_name: string
  sender_email: string
  company_name: string
  subject_line: string
  detail_body: string
  code_prefix?: string
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function getSsRequests(): Promise<SsRequest[]> {
  const { data, error } = await supabase
    .from('ss_requests')
    .select('*')
    .eq('is_deleted', false)
    .order('created_at', { ascending: false })
  if (error) throw error
  return Array.isArray(data) ? data : []
}

export async function getSsRequestById(id: string): Promise<SsRequest | null> {
  if (!UUID_RE.test(id)) return null
  const { data, error } = await supabase.from('ss_requests').select('*').eq('id', id).eq('is_deleted', false).maybeSingle()
  if (error) return null
  return data
}

export async function createSsRequest(
  input: Omit<SsRequest, 'id' | 'created_at' | 'updated_at' | 'is_deleted'>
): Promise<SsRequest | null> {
  const { data, error } = await supabase.from('ss_requests').insert(input).select().single()
  if (error) throw error
  return data
}

export async function updateSsRequest(id: string, input: Partial<SsRequest>): Promise<SsRequest | null> {
  if (!UUID_RE.test(id)) return null
  const { data, error } = await supabase.from('ss_requests').update(input).eq('id', id).select().single()
  if (error) throw error
  return data
}

export async function deleteSsRequest(id: string): Promise<boolean> {
  if (!UUID_RE.test(id)) return false
  const { error } = await supabase.from('ss_requests').update({ is_deleted: true }).eq('id', id)
  if (error) throw error
  return true
}

/** 匿名可用：提交安全资料包 / VPC / 功能需求工单 */
export async function submitSaasRequest(input: SubmitRequestInput): Promise<{ request_code: string; status: string } | null> {
  const { data, error } = await supabase.rpc('submit_saas_request', {
    p_request_type: input.request_type,
    p_sender_name: input.sender_name,
    p_sender_email: input.sender_email,
    p_company_name: input.company_name,
    p_subject_line: input.subject_line,
    p_detail_body: input.detail_body,
    p_code_prefix: input.code_prefix ?? 'SS',
  })
  if (error) throw error
  const row = Array.isArray(data) ? data[0] : data
  return row || null
}
