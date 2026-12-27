import { randomUUID } from 'node:crypto'
import type { VercelRequest, VercelResponse } from '@vercel/node'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Employee, EmployeeStatus } from '../src/lib/types'
import { requireAdmin } from './_lib/auth'
import { decrypt, encrypt, assertEncryptionKey } from './_lib/crypto'
import { getServiceClient } from './_lib/supabaseAdmin'
import {
  allowMethods,
  emailValue,
  enumValue,
  handleCors,
  handleError,
  HttpError,
  json,
  optDate,
  optString,
  optUuid,
  reqString,
  readJson,
  uuidValue,
} from './_lib/http'

const STATUSES = ['active', 'on_leave', 'inactive'] as const
const COLUMNS =
  'id, full_name, email, role_title, department, site_id, status, hired_on, phone_enc, notes_enc, created_at'
const LIST_LIMIT = 500

type EmployeeRow = {
  id: string
  full_name: string
  email: string
  role_title: string | null
  department: string | null
  site_id: string | null
  status: EmployeeStatus
  hired_on: string | null
  phone_enc: string | null
  notes_enc: string | null
  created_at: string
}

type ParsedFields = {
  full_name?: string
  email?: string
  role_title?: string | null
  department?: string | null
  site_id?: string | null
  status?: EmployeeStatus
  hired_on?: string | null
  phone?: string | null
  notes?: string | null
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (handleCors(req, res)) return
  if (!allowMethods(req, res, ['GET', 'POST', 'PATCH', 'DELETE'])) return

  const admin = await requireAdmin(req, res)
  if (!admin) return

  try {
    const db = getServiceClient()
    if (req.method === 'GET') return await listEmployees(res, db)
    if (req.method === 'POST') return await createEmployee(req, res, db)
    if (req.method === 'PATCH') return await updateEmployee(req, res, db)
    return await deleteEmployee(req, res, db)
  } catch (err) {
    handleError(res, err, 'employees')
  }
}

async function listEmployees(res: VercelResponse, db: SupabaseClient): Promise<void> {
  assertEncryptionKey()
  const { data, error } = await db
    .from('employees')
    .select(COLUMNS)
    .order('full_name', { ascending: true })
    .limit(LIST_LIMIT)
  if (error) throw error
  json(res, 200, { employees: (data as EmployeeRow[]).map(toEmployee) })
}

async function createEmployee(req: VercelRequest, res: VercelResponse, db: SupabaseClient): Promise<void> {
  const fields = parseFields(readJson(req), 'create')
  fields.status ??= 'active'
  const id = randomUUID()
  const { data, error } = await db.from('employees').insert({ id, ...toRow(fields, id) }).select(COLUMNS).single()
  if (error) throwDbError(error)
  json(res, 201, { employee: toEmployee(data as EmployeeRow) })
}

async function updateEmployee(req: VercelRequest, res: VercelResponse, db: SupabaseClient): Promise<void> {
  const body = readJson(req)
  const id = uuidValue(body.id, 'id')
  const row = toRow(parseFields(body, 'update'), id)
  if (Object.keys(row).length === 0) throw new HttpError(400, 'No fields to update.')
  row.updated_at = new Date().toISOString()

  const { data, error } = await db.from('employees').update(row).eq('id', id).select(COLUMNS).maybeSingle()
  if (error) throwDbError(error)
  if (!data) throw new HttpError(404, 'Employee not found.')
  json(res, 200, { employee: toEmployee(data as EmployeeRow) })
}

async function deleteEmployee(req: VercelRequest, res: VercelResponse, db: SupabaseClient): Promise<void> {
  const id = uuidValue(readJson(req).id, 'id')
  const { data, error } = await db.from('employees').delete().eq('id', id).select('id').maybeSingle()
  if (error) throw error
  if (!data) throw new HttpError(404, 'Employee not found.')
  json(res, 200, { ok: true })
}

/** Validates input. In create mode, required fields must be present. In update mode, only provided keys are parsed. */
function parseFields(body: Record<string, unknown>, mode: 'create' | 'update'): ParsedFields {
  const has = (key: string) => body[key] !== undefined
  const out: ParsedFields = {}

  if (mode === 'create' || has('full_name')) {
    out.full_name = reqString(body.full_name, 'full_name', { min: 2, max: 160, singleLine: true })
  }
  if (mode === 'create' || has('email')) out.email = emailValue(body.email)
  if (has('role_title')) out.role_title = optString(body.role_title, 'role_title', { max: 120, singleLine: true })
  if (has('department')) out.department = optString(body.department, 'department', { max: 80, singleLine: true })
  if (has('site_id')) out.site_id = optUuid(body.site_id, 'site_id')
  if (has('status')) out.status = enumValue(body.status, 'status', STATUSES)
  if (has('hired_on')) out.hired_on = optDate(body.hired_on, 'hired_on')
  if (has('phone')) out.phone = optString(body.phone, 'phone', { max: 40, singleLine: true })
  if (has('notes')) out.notes = optString(body.notes, 'notes', { max: 5000, multiline: true })
  return out
}

/** Maps validated fields to DB columns. phone and notes are encrypted here and never stored in plain text. */
function toRow(fields: ParsedFields, id: string): Record<string, unknown> {
  const row: Record<string, unknown> = {}
  if (fields.full_name !== undefined) row.full_name = fields.full_name
  if (fields.email !== undefined) row.email = fields.email
  if (fields.role_title !== undefined) row.role_title = fields.role_title
  if (fields.department !== undefined) row.department = fields.department
  if (fields.site_id !== undefined) row.site_id = fields.site_id
  if (fields.status !== undefined) row.status = fields.status
  if (fields.hired_on !== undefined) row.hired_on = fields.hired_on
  if (fields.phone !== undefined) row.phone_enc = fields.phone === null ? null : encrypt(fields.phone, `employees:${id}:phone`)
  if (fields.notes !== undefined) row.notes_enc = fields.notes === null ? null : encrypt(fields.notes, `employees:${id}:notes`)
  return row
}

function toEmployee(row: EmployeeRow): Employee {
  return {
    id: row.id,
    full_name: row.full_name,
    email: row.email,
    role_title: row.role_title,
    department: row.department,
    site_id: row.site_id,
    status: row.status,
    hired_on: row.hired_on,
    phone: decryptField(row.phone_enc, 'phone', row.id),
    notes: decryptField(row.notes_enc, 'notes', row.id),
    created_at: row.created_at,
  }
}

/** Decrypts one field. A tampered or unreadable value comes back as null and is logged by row id only. */
function decryptField(payload: string | null, field: string, rowId: string): string | null {
  if (!payload) return null
  try {
    return decrypt(payload, `employees:${rowId}:${field}`)
  } catch {
    console.error(`[employees] could not decrypt ${field} for row ${rowId}`)
    return null
  }
}

function throwDbError(error: { code?: string }): never {
  if (error.code === '23505') throw new HttpError(409, 'An employee with this email already exists.')
  if (error.code === '23503') throw new HttpError(400, 'The selected site does not exist.')
  throw error
}
