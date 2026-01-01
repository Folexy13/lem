import { createContext, useContext, useState, useEffect, ReactNode } from 'react'

export interface Currency {
  code: string
  symbol: string
  name: string
  rate: number // Exchange rate relative to USD
}

export const currencies: Currency[] = [
  { code: 'USD', symbol: '$', name: 'US Dollar', rate: 1 },
  { code: 'EUR', symbol: '€', name: 'Euro', rate: 0.92 },
  { code: 'GBP', symbol: '£', name: 'British Pound', rate: 0.79 },
  { code: 'NGN', symbol: '₦', name: 'Nigerian Naira', rate: 1580 },
  { code: 'GHS', symbol: '₵', name: 'Ghanaian Cedi', rate: 15.5 },
  { code: 'KES', symbol: 'KSh', name: 'Kenyan Shilling', rate: 129 },
  { code: 'ZAR', symbol: 'R', name: 'South African Rand', rate: 18.5 },
  { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar', rate: 1.35 },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar', rate: 1.52 },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen', rate: 149 },
  { code: 'CNY', symbol: '¥', name: 'Chinese Yuan', rate: 7.24 },
  { code: 'INR', symbol: '₹', name: 'Indian Rupee', rate: 83 },
]

interface CurrencyContextType {
  currency: Currency
  setCurrency: (currency: Currency) => void
  formatAmount: (amount: number, showSymbol?: boolean) => string
  convertAmount: (amount: number, fromCurrency?: string) => number
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined)

export const CurrencyProvider = ({ children }: { children: ReactNode }) => {
  const [currency, setCurrencyState] = useState<Currency>(() => {
    const saved = localStorage.getItem('preferred_currency')
    if (saved) {
      const savedCurrency = currencies.find(c => c.code === saved)
      return savedCurrency || currencies[0]
    }
    return currencies[0] // Default to USD
  })

  useEffect(() => {
    localStorage.setItem('preferred_currency', currency.code)
  }, [currency])

  const setCurrency = (newCurrency: Currency) => {
    setCurrencyState(newCurrency)
  }

  const formatAmount = (amount: number, showSymbol: boolean = true): string => {
    const converted = convertAmount(amount)
    const formatted = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(converted)
    
    return showSymbol ? `${currency.symbol}${formatted}` : formatted
  }

  const convertAmount = (amount: number, fromCurrency: string = 'USD'): number => {
    // Convert from source currency to USD first, then to target currency
    const fromRate = currencies.find(c => c.code === fromCurrency)?.rate || 1
    const usdAmount = amount / fromRate
    return usdAmount * currency.rate
  }

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency, formatAmount, convertAmount }}>
      {children}
    </CurrencyContext.Provider>
  )
}

export const useCurrency = () => {
  const context = useContext(CurrencyContext)
  if (!context) {
    throw new Error('useCurrency must be used within a CurrencyProvider')
  }
  return context
}