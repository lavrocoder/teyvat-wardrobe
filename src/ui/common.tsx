import {
  useEffect,
  useRef,
  useState,
  type PropsWithChildren,
  type ReactNode,
} from 'react'
import {
  Aperture,
  Diamond,
  Droplets,
  Flame,
  Flower2,
  Gem,
  Snowflake,
  Wind,
  X,
  Zap,
} from 'lucide-react'
import { imageUrl } from '../catalog'

export function Picture({
  icon,
  className = '',
  alt = '',
}: {
  icon: string
  className?: string
  alt?: string
}) {
  const [failed, setFailed] = useState('')
  if (!icon || failed === icon)
    return (
      <span className={'fallback ' + className} aria-label={alt || undefined}>
        <Diamond size={24} />
      </span>
    )
  return (
    <img
      src={imageUrl(icon)}
      alt={alt}
      loading="lazy"
      className={className}
      onError={() => setFailed(icon)}
    />
  )
}
const elementIcons = {
  Анемо: Wind,
  Дендро: Flower2,
  Электро: Zap,
  Гидро: Droplets,
  Пиро: Flame,
  Крио: Snowflake,
  Гео: Gem,
}
export function Element({ name }: { name: string }) {
  const Icon = elementIcons[name as keyof typeof elementIcons] || Aperture
  return (
    <span className="element" data-element={name}>
      <Icon size={14} aria-hidden="true" />
      {name}
    </span>
  )
}
export function Modal({
  title,
  children,
  close,
}: PropsWithChildren<{ title: string; close: () => void }>) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => {
      el.close()
    }
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
    >
      <div className="dialog-head">
        <h2>{title}</h2>
        <button
          className="icon-btn"
          type="button"
          aria-label="Закрыть"
          onClick={close}
        >
          <X size={20} />
        </button>
      </div>
      {children}
    </dialog>
  )
}
export function Field({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  )
}
export function NumberField({
  label,
  value,
  min,
  max,
  change,
  step = 1,
}: {
  label: string
  value: number | null
  min: number
  max?: number
  step?: number | string
  change: (v: number | null) => void
}) {
  return (
    <Field label={label}>
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        value={value ?? ''}
        placeholder="Неизвестно"
        onChange={(e) =>
          change(e.target.value === '' ? null : Number(e.target.value))
        }
      />
    </Field>
  )
}
export const message = (e: unknown) =>
  e instanceof Error ? e.message : 'Не удалось выполнить операцию'
export function download(
  name: string,
  content: string,
  type = 'application/json',
) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
