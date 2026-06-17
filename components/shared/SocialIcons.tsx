import {
  Facebook,
  Instagram,
  Linkedin,
  Twitter,
  Youtube,
} from 'lucide-react'

type Social = {
  linkedin?: string | null
  twitter?: string | null
  instagram?: string | null
  facebook?: string | null
  youtube?: string | null
}

type Props = {
  social?: Social | null
  className?: string
}

const ICONS: Array<[keyof Social, typeof Linkedin, string]> = [
  ['linkedin', Linkedin, 'LinkedIn'],
  ['twitter', Twitter, 'Twitter / X'],
  ['instagram', Instagram, 'Instagram'],
  ['facebook', Facebook, 'Facebook'],
  ['youtube', Youtube, 'YouTube'],
]

export function SocialIcons({ social, className }: Props) {
  if (!social) return null
  const entries = ICONS.filter(([k]) => social[k])
  if (entries.length === 0) return null

  return (
    <ul className={`flex items-center gap-3 ${className ?? ''}`}>
      {entries.map(([k, Icon, label]) => (
        <li key={k}>
          <a
            href={social[k] ?? '#'}
            aria-label={label}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border text-muted transition hover:border-primary hover:text-primary"
          >
            <Icon className="h-4 w-4" />
          </a>
        </li>
      ))}
    </ul>
  )
}
