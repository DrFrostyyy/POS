// currency formatting utility
const CURRENCY_SYMBOLS = {
  PHP: '₱',
  USD: '$',
  EUR: '€',
  GBP: '£',
  JPY: '¥',
  AUD: 'A$',
}

const CURRENCY_FORMATS = {
  PHP: { symbol: '₱', position: 'before', decimals: 2 },
  USD: { symbol: '$', position: 'before', decimals: 2 },
  EUR: { symbol: '€', position: 'before', decimals: 2 },
  GBP: { symbol: '£', position: 'before', decimals: 2 },
  JPY: { symbol: '¥', position: 'before', decimals: 0 },
  AUD: { symbol: 'A$', position: 'before', decimals: 2 },
}

export function formatCurrency(amount, currency = 'PHP') {
  if (amount === null || amount === undefined || isNaN(amount)) {
    amount = 0
  }
  const format = CURRENCY_FORMATS[currency] || CURRENCY_FORMATS.PHP
  const numAmount = parseFloat(amount)
  
  // format with commas for thousands
  const formattedAmount = numAmount.toLocaleString('en-US', {
    minimumFractionDigits: format.decimals,
    maximumFractionDigits: format.decimals
  })
  
  if (format.position === 'before') {
    return `${format.symbol}${formattedAmount}`
  } else {
    return `${formattedAmount} ${format.symbol}`
  }
}

export function formatNumber(number) {
  if (number === null || number === undefined || isNaN(number)) {
    return '0'
  }
  return parseFloat(number).toLocaleString('en-US')
}

export function getCurrencySymbol(currency = 'PHP') {
  return CURRENCY_SYMBOLS[currency] || '₱'
}

