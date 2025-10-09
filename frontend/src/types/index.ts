// Common types used throughout the application

export interface NavLink {
  label: string
  href: string
}

export interface Feature {
  id: string
  title: string
  description: string
  icon: React.ReactNode
  iconColor?: string
}

export type ButtonVariant = 'primary' | 'secondary' | 'ghost'
export type ButtonSize = 'sm' | 'md' | 'lg'

