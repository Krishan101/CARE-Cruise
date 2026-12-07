import { useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Link } from '@astryxdesign/core/Link'
import { Selector } from '@astryxdesign/core/Selector'
import { Spinner } from '@astryxdesign/core/Spinner'
import { VStack } from '@astryxdesign/core/Stack'
import { TextInput } from '@astryxdesign/core/TextInput'
import { fieldError, toInlineError } from '../../lib/errors.ts'
import {
  DataTable,
  EmptyState,
  fieldStatus,
  focusFirstInvalid,
  optionalLabel,
  Page,
  PageHeader,
  RuleNotice,
  SidePanel,
} from '../../ui/index.ts'
import type { DataColumn } from '../../ui/index.ts'
import { useCatalogList, useSaveCatalog } from './api.ts'
import type { CatalogDef } from './defs.tsx'
import { toBody, toFormValues, validate } from './form.ts'
import type { FieldDef, FormValues } from './form.ts'

function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(target.tagName)
}

/** One catalog: page header with the create action, tabs, searchable table, create/edit side panel. */
export function CatalogTab<Row extends Record<string, unknown>>({ def, tabs }: { def: CatalogDef<Row>; tabs: ReactNode }) {
  const list = useCatalogList<Row>(def.path)
  const [q, setQ] = useState('')
  const [panel, setPanel] = useState<{ isOpen: boolean; row: Row | null; session: number }>({
    isOpen: false,
    row: null,
    session: 0,
  })

  const open = (row: Row | null) => setPanel((p) => ({ isOpen: true, row, session: p.session + 1 }))
  const close = () => setPanel((p) => ({ ...p, isOpen: false }))

  // `N` starts the page's create action (DESIGN.md §Keyboard).
  const isOpen = panel.isOpen
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'n' || e.ctrlKey || e.metaKey || e.altKey || isOpen || isTyping(e.target)) return
      e.preventDefault()
      setPanel((p) => ({ isOpen: true, row: null, session: p.session + 1 }))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isOpen])

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase()
    const all = list.data ?? []
    return needle ? all.filter((r) => def.searchText(r).toLowerCase().includes(needle)) : all
  }, [list.data, q, def])

  const columns: DataColumn<Row>[] = [
    { key: def.idKey, header: def.nameHeader, render: (r) => <Link onClick={() => open(r)}>{def.name(r)}</Link> },
    ...def.columns,
  ]

  const createButton = <Button label={def.createLabel} variant="primary" onClick={() => open(null)} />
  const loadError = toInlineError(list.error)

  return (
    <Page>
      <VStack gap={4}>
        <PageHeader title="Catalogs" actions={createButton} />
        {tabs}
      </VStack>
      {list.isPending ? (
        <Spinner aria-label={`Loading ${def.noun}s`} />
      ) : loadError ? (
        <RuleNotice kind="page" status="error" title={`Could not load the ${def.noun}s`} description={loadError.message} />
      ) : (
        <DataTable
          rows={rows}
          columns={columns}
          idKey={def.idKey}
          noun={def.noun}
          search={{ value: q, onChange: setQ, label: `Search ${def.noun}s`, placeholder: `Search ${def.noun}s` }}
          empty={
            q.trim() ? (
              <EmptyState title={`No ${def.noun}s match the search`} />
            ) : (
              <EmptyState title={def.emptyTitle} action={createButton} />
            )
          }
        />
      )}
      <CatalogPanel key={panel.session} def={def} row={panel.row} isOpen={panel.isOpen} onClose={close} />
    </Page>
  )
}

/** Create or edit one row. Checks every CHECK domain before saving; server field errors show under the field. */
function CatalogPanel<Row extends Record<string, unknown>>({
  def,
  row,
  isOpen,
  onClose,
}: {
  def: CatalogDef<Row>
  row: Row | null
  isOpen: boolean
  onClose: () => void
}) {
  const save = useSaveCatalog<Row>(def.path)
  const initial = useMemo(() => toFormValues(def.fields, row ?? undefined), [def, row])
  const [values, setValues] = useState<FormValues>(initial)
  const [checked, setChecked] = useState(false)
  const fieldsRef = useRef<HTMLElement>(null)

  const body = toBody(def.fields, values)
  const local = validate(def.schema, def.fields, body)
  const isDirty = def.fields.some((f) => values[f.key] !== initial[f.key])
  const warning = def.warning?.(body)

  const serverError = toInlineError(save.error)
  const isFieldError = serverError?.field != null && def.fields.some((f) => f.key === serverError.field)
  const formError = serverError && !isFieldError ? serverError.message : undefined

  const errorFor = (key: string) => (checked ? local[key] : undefined) ?? fieldError(save.error, key)

  const submit = () => {
    setChecked(true)
    if (Object.keys(local).length > 0) {
      requestAnimationFrame(() => focusFirstInvalid(fieldsRef.current))
      return
    }
    const id = row ? (row[def.idKey] as number) : null
    save.mutate({ id, body }, { onSuccess: onClose })
  }

  const set = (key: string) => (v: string | null) => setValues((prev) => ({ ...prev, [key]: v ?? '' }))

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={onClose}
      title={row ? `Edit ${def.name(row)}` : def.createLabel}
      isDirty={isDirty}
      primary={{ label: row ? 'Save changes' : `Create ${def.noun}`, onSubmit: submit, isLoading: save.isPending }}
    >
      <VStack gap={4} ref={fieldsRef}>
        {def.fields.map((f, i) => (
          <CatalogField key={f.key} field={f} value={values[f.key] ?? ''} onChange={set(f.key)} error={errorFor(f.key)} isFirst={i === 0} />
        ))}
        {warning && <RuleNotice kind="soft" message={warning} />}
        {formError && <RuleNotice kind="hard" message={formError} />}
      </VStack>
    </SidePanel>
  )
}

function CatalogField({
  field: f,
  value,
  onChange,
  error,
  isFirst,
}: {
  field: FieldDef
  value: string
  onChange: (v: string | null) => void
  error: string | undefined
  isFirst: boolean
}) {
  const isOptional = f.kind === 'optionalText' || f.kind === 'optionalAge'
  if (f.kind === 'select') {
    return (
      <Selector
        label={f.label}
        description={f.help}
        placeholder={`Choose a ${f.label.toLowerCase()}`}
        options={(f.options ?? []).map((o) => ({ value: o.value, label: o.label }))}
        value={value || undefined}
        onChange={onChange}
        status={fieldStatus(error)}
      />
    )
  }
  const inputMode = f.kind === 'bathrooms' || f.kind === 'money' ? 'decimal' : f.kind === 'text' || f.kind === 'optionalText' ? undefined : 'numeric'
  return (
    <TextInput
      label={optionalLabel(f.label, isOptional)}
      description={f.help}
      value={value}
      onChange={onChange}
      inputMode={inputMode}
      status={fieldStatus(error)}
      {...(isFirst ? { 'data-autofocus': true } : {})}
    />
  )
}
