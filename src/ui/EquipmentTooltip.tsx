import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react'
import { createPortal } from 'react-dom'
import { artifacts, weapons } from '../catalog'
import { type Artifact, type Weapon } from '../domain/wardrobe'

const formatNumber = new Intl.NumberFormat('ru-RU', {
  maximumFractionDigits: 3,
})

function statText(stat: NonNullable<Artifact['main']>, bonus = false) {
  const percent = stat.name.endsWith(' %')
  const name = percent ? stat.name.slice(0, -2) : stat.name
  if (stat.value === null) return name
  return (
    name +
    ' ' +
    (bonus ? '+' : '') +
    formatNumber.format(stat.value) +
    (percent ? '%' : '')
  )
}

export function EquipmentTooltip({
  item,
  children,
}: PropsWithChildren<{ item: Artifact | Weapon }>) {
  const weapon = 'refinement' in item ? item : null
  const artifact = 'main' in item ? item : null
  const name = weapon
    ? weapons.get(item.key)?.name
    : artifacts.get(item.key)?.name
  const rarity = weapon
    ? (weapons.get(item.key)?.rarity ?? null)
    : (artifact?.rarity ?? null)
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLSpanElement>(null)
  const panel = useRef<HTMLSpanElement>(null)
  const id = useId()

  useLayoutEffect(() => {
    if (!open || !trigger.current || !panel.current) return
    const anchor = trigger.current.getBoundingClientRect()
    const tooltip = panel.current
    const gap = 8
    const { innerWidth, innerHeight } = window
    const left = Math.min(anchor.left, innerWidth - tooltip.offsetWidth - gap)
    const above = anchor.top - tooltip.offsetHeight - gap
    const below = anchor.bottom + gap
    const top =
      above >= gap
        ? above
        : Math.min(below, innerHeight - tooltip.offsetHeight - gap)
    tooltip.style.left = Math.max(gap, left) + 'px'
    tooltip.style.top = Math.max(gap, top) + 'px'
    const close = () => setOpen(false)
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close()
    }
    window.addEventListener('scroll', close, true)
    window.addEventListener('resize', close)
    window.addEventListener('keydown', dismiss)
    return () => {
      window.removeEventListener('scroll', close, true)
      window.removeEventListener('resize', close)
      window.removeEventListener('keydown', dismiss)
    }
  }, [open])

  return (
    <span
      ref={trigger}
      className="equipment-hover"
      aria-describedby={open ? id : undefined}
      onPointerEnter={(event) => {
        if (event.pointerType !== 'touch') setOpen(true)
      }}
      onPointerLeave={() => setOpen(false)}
      onPointerDown={() => setOpen(false)}
    >
      {children}
      {open &&
        createPortal(
          <span
            className="equipment-tooltip"
            ref={panel}
            id={id}
            role="tooltip"
          >
            <strong>{name}</strong>
            {artifact?.main && <span>{statText(artifact.main)}</span>}
            {(rarity !== null || item.level !== null) && (
              <span className="equipment-tooltip-rank">
                <span
                  aria-label={
                    rarity !== null ? 'Редкость: ' + rarity : undefined
                  }
                >
                  {'★'.repeat(rarity ?? 0)}
                </span>
                {artifact && item.level !== null && <b>+{item.level}</b>}
              </span>
            )}
            {weapon && (
              <>
                <span>Уровень {weapon.level ?? 'неизвестен'}</span>
                <span>Пробуждение {weapon.refinement ?? 'неизвестно'}</span>
              </>
            )}
            {artifact && artifact.substats.length > 0 && (
              <span className="equipment-tooltip-substats">
                {artifact.substats.map((stat) => (
                  <span
                    key={stat.name}
                    className={stat.inactive ? 'inactive-stat' : undefined}
                  >
                    {statText(stat, true)}
                    {stat.inactive && ' (неактивно)'}
                  </span>
                ))}
              </span>
            )}
          </span>,
          document.body,
        )}
    </span>
  )
}
