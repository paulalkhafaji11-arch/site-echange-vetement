import React from 'react'

export default function ReliableUserBadge({ user, size = 'md', showLabel = true }) {
  if (!user || !user.badges || !user.badges.includes('reliable_user')) {
    return null
  }

  const sizeClasses = {
    sm: 'w-6 h-6 text-xs',
    md: 'w-8 h-8 text-sm',
    lg: 'w-10 h-10 text-base'
  }

  const containerSize = sizeClasses[size] || sizeClasses.md

  return (
    <div className="flex items-center gap-2">
      <div
        className={`${containerSize} rounded-full bg-gradient-to-br from-amber-300 to-amber-500 flex items-center justify-center text-white font-bold shadow-md`}
        title="Utilisateur fiable - Plus de 10 échanges réussis"
      >
        ✓
      </div>
      {showLabel && (
        <span className="text-xs font-semibold text-amber-700 bg-amber-100 px-2 py-1 rounded-full">
          Utilisateur fiable
        </span>
      )}
    </div>
  )
}
