import type { ReactNode } from 'react'
import Card from './Card'

interface FeatureCardProps {
  icon: ReactNode
  title: string
  description: string
  iconColor?: string
}

export default function FeatureCard({ 
  icon, 
  title, 
  description, 
  iconColor = 'bg-purple-600' 
}: FeatureCardProps) {
  return (
    <Card hover>
      <div className={`w-12 h-12 ${iconColor} rounded-lg flex items-center justify-center mb-4 mx-auto`}>
        {icon}
      </div>
      <h3 className="text-xl font-bold text-white mb-2">{title}</h3>
      <p className="text-gray-400">{description}</p>
    </Card>
  )
}

