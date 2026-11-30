/** Reference lists for the catalog screens: currencies and country dialling codes. */

export interface CurrencyInfo {
    code: string;
    name: string;
    symbol: string;
}

export const CURRENCIES: CurrencyInfo[] = [
    { code: 'INR', name: 'Indian rupee', symbol: '₹' },
    { code: 'USD', name: 'US dollar', symbol: '$' },
    { code: 'AED', name: 'UAE dirham', symbol: 'د.إ' },
    { code: 'EUR', name: 'Euro', symbol: '€' },
    { code: 'GBP', name: 'British pound', symbol: '£' },
    { code: 'SAR', name: 'Saudi riyal', symbol: '﷼' },
    { code: 'QAR', name: 'Qatari riyal', symbol: 'QR' },
    { code: 'KWD', name: 'Kuwaiti dinar', symbol: 'KD' },
    { code: 'OMR', name: 'Omani rial', symbol: 'OMR' },
    { code: 'BHD', name: 'Bahraini dinar', symbol: 'BD' },
    { code: 'SGD', name: 'Singapore dollar', symbol: 'S$' },
    { code: 'MYR', name: 'Malaysian ringgit', symbol: 'RM' },
    { code: 'AUD', name: 'Australian dollar', symbol: 'A$' },
    { code: 'CAD', name: 'Canadian dollar', symbol: 'C$' },
    { code: 'NZD', name: 'New Zealand dollar', symbol: 'NZ$' },
    { code: 'LKR', name: 'Sri Lankan rupee', symbol: 'Rs' },
    { code: 'NPR', name: 'Nepalese rupee', symbol: 'Rs' },
    { code: 'BDT', name: 'Bangladeshi taka', symbol: '৳' },
    { code: 'PKR', name: 'Pakistani rupee', symbol: 'Rs' },
    { code: 'THB', name: 'Thai baht', symbol: '฿' },
    { code: 'IDR', name: 'Indonesian rupiah', symbol: 'Rp' },
    { code: 'PHP', name: 'Philippine peso', symbol: '₱' },
    { code: 'VND', name: 'Vietnamese dong', symbol: '₫' },
    { code: 'JPY', name: 'Japanese yen', symbol: '¥' },
    { code: 'CNY', name: 'Chinese yuan', symbol: '¥' },
    { code: 'HKD', name: 'Hong Kong dollar', symbol: 'HK$' },
    { code: 'KRW', name: 'South Korean won', symbol: '₩' },
    { code: 'CHF', name: 'Swiss franc', symbol: 'CHF' },
    { code: 'SEK', name: 'Swedish krona', symbol: 'kr' },
    { code: 'NOK', name: 'Norwegian krone', symbol: 'kr' },
    { code: 'DKK', name: 'Danish krone', symbol: 'kr' },
    { code: 'ZAR', name: 'South African rand', symbol: 'R' },
    { code: 'NGN', name: 'Nigerian naira', symbol: '₦' },
    { code: 'KES', name: 'Kenyan shilling', symbol: 'KSh' },
    { code: 'EGP', name: 'Egyptian pound', symbol: 'E£' },
    { code: 'TRY', name: 'Turkish lira', symbol: '₺' },
    { code: 'BRL', name: 'Brazilian real', symbol: 'R$' },
    { code: 'MXN', name: 'Mexican peso', symbol: 'MX$' },
];

export const currencyInfo = (code: string): CurrencyInfo | undefined => CURRENCIES.find((c) => c.code === code);

export interface Country {
    iso: string;
    name: string;
    /** Dial code without the plus sign. */
    dial: string;
}

export const COUNTRIES: Country[] = [
    { iso: 'IN', name: 'India', dial: '91' },
    { iso: 'AE', name: 'United Arab Emirates', dial: '971' },
    { iso: 'US', name: 'United States', dial: '1' },
    { iso: 'GB', name: 'United Kingdom', dial: '44' },
    { iso: 'SA', name: 'Saudi Arabia', dial: '966' },
    { iso: 'QA', name: 'Qatar', dial: '974' },
    { iso: 'KW', name: 'Kuwait', dial: '965' },
    { iso: 'OM', name: 'Oman', dial: '968' },
    { iso: 'BH', name: 'Bahrain', dial: '973' },
    { iso: 'SG', name: 'Singapore', dial: '65' },
    { iso: 'MY', name: 'Malaysia', dial: '60' },
    { iso: 'LK', name: 'Sri Lanka', dial: '94' },
    { iso: 'NP', name: 'Nepal', dial: '977' },
    { iso: 'BD', name: 'Bangladesh', dial: '880' },
    { iso: 'PK', name: 'Pakistan', dial: '92' },
    { iso: 'AU', name: 'Australia', dial: '61' },
    { iso: 'NZ', name: 'New Zealand', dial: '64' },
    { iso: 'CA', name: 'Canada', dial: '1' },
    { iso: 'DE', name: 'Germany', dial: '49' },
    { iso: 'FR', name: 'France', dial: '33' },
    { iso: 'IT', name: 'Italy', dial: '39' },
    { iso: 'ES', name: 'Spain', dial: '34' },
    { iso: 'NL', name: 'Netherlands', dial: '31' },
    { iso: 'IE', name: 'Ireland', dial: '353' },
    { iso: 'CH', name: 'Switzerland', dial: '41' },
    { iso: 'SE', name: 'Sweden', dial: '46' },
    { iso: 'NO', name: 'Norway', dial: '47' },
    { iso: 'DK', name: 'Denmark', dial: '45' },
    { iso: 'TR', name: 'Turkey', dial: '90' },
    { iso: 'EG', name: 'Egypt', dial: '20' },
    { iso: 'ZA', name: 'South Africa', dial: '27' },
    { iso: 'NG', name: 'Nigeria', dial: '234' },
    { iso: 'KE', name: 'Kenya', dial: '254' },
    { iso: 'TH', name: 'Thailand', dial: '66' },
    { iso: 'ID', name: 'Indonesia', dial: '62' },
    { iso: 'PH', name: 'Philippines', dial: '63' },
    { iso: 'VN', name: 'Vietnam', dial: '84' },
    { iso: 'JP', name: 'Japan', dial: '81' },
    { iso: 'KR', name: 'South Korea', dial: '82' },
    { iso: 'CN', name: 'China', dial: '86' },
    { iso: 'HK', name: 'Hong Kong', dial: '852' },
    { iso: 'BR', name: 'Brazil', dial: '55' },
    { iso: 'MX', name: 'Mexico', dial: '52' },
    { iso: 'MV', name: 'Maldives', dial: '960' },
    { iso: 'JO', name: 'Jordan', dial: '962' },
    { iso: 'LB', name: 'Lebanon', dial: '961' },
];

/** Splits a stored number (digits, country code first) into country + national part. */
export function splitPhone(value: string, fallbackIso = 'IN'): { country: Country; national: string } {
    const digits = (value || '').replace(/\D/g, '');
    const fallback = COUNTRIES.find((c) => c.iso === fallbackIso) || COUNTRIES[0];
    if (!digits) return { country: fallback, national: '' };
    const byLength = [...COUNTRIES].sort((a, b) => b.dial.length - a.dial.length);
    const hit = byLength.find((c) => digits.startsWith(c.dial) && digits.length > c.dial.length);
    // Older records hold a bare 10-digit Indian number with no country code. Singapore (65) and Maldives (960)
    // numbers with their code are also 10 digits, so those two prefixes are not treated as bare.
    const looksBareIndian = fallback.iso === 'IN' && digits.length === 10 && /^[6-9]/.test(digits) && !digits.startsWith('65') && !digits.startsWith('96');
    if (!hit || looksBareIndian) return { country: fallback, national: digits };
    return { country: hit, national: digits.slice(hit.dial.length) };
}
