import type { ChangeEvent } from 'react'
import type { generateFullPricing } from './engine/calculator'

export type FormData = Record<string, any>
export type FormErrors = Record<string, string>
export interface CalculatorStepProps { data: FormData; onChange: (field: string, value: any) => void; errors?: FormErrors }
export interface PricingSummaryProps { data: FormData; results: ReturnType<typeof generateFullPricing> }
export type InputChange = ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
