'use client'

import { Check, GitCompare } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import { COMPARE_MAX, useCompare } from './compare-context'

type Props = {
  isin?: string | null
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

export function AddToCompareButton({ isin, size = 'sm', className }: Props) {
  const { isins, hydrated, has, add, remove } = useCompare()
  if (!isin) return null

  const isSelected = hydrated && has(isin)
  const isFull = hydrated && !isSelected && isins.length >= COMPARE_MAX
  const handleClick = () => {
    if (isSelected) remove(isin)
    else add(isin)
  }

  return (
    <Button
      type="button"
      onClick={handleClick}
      variant={isSelected ? 'solid' : 'outline'}
      size={size}
      disabled={isFull}
      className={cn(className)}
    >
      {isSelected ? (
        <>
          <Check className="h-3.5 w-3.5" />
          In Compare
        </>
      ) : (
        <>
          <GitCompare className="h-3.5 w-3.5" />
          {isFull ? 'Compare full' : 'Add to Compare'}
        </>
      )}
    </Button>
  )
}
