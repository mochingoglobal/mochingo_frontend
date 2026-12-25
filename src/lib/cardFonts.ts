/** Free Google fonts for the premium templates. Loaded only by the code that draws those templates. */
import { Anton, Bowlby_One, Cormorant_Garamond, Dancing_Script, Great_Vibes, Jost, Lora, Montserrat, Oswald, Playfair_Display, Poppins } from 'next/font/google';

export const fontCormorant = Cormorant_Garamond({ subsets: ['latin'], weight: ['400', '500', '600', '700'], display: 'swap' });
export const fontScript = Dancing_Script({ subsets: ['latin'], weight: ['400', '500', '700'], display: 'swap' });
export const fontPlayfair = Playfair_Display({ subsets: ['latin'], weight: ['400', '500', '600', '700'], style: ['normal', 'italic'], display: 'swap', variable: '--font-playfair' });
export const fontJost = Jost({ subsets: ['latin'], weight: ['400', '500', '600', '700'], display: 'swap' });
export const fontAnton = Anton({ subsets: ['latin'], weight: '400', display: 'swap' });
export const fontPoppins = Poppins({ subsets: ['latin'], weight: ['500', '600', '700'], display: 'swap' });
export const fontBowlby = Bowlby_One({ subsets: ['latin'], weight: '400', display: 'swap' });
export const fontLora = Lora({ subsets: ['latin'], weight: ['400', '500', '700'], display: 'swap' });
export const fontMontserrat = Montserrat({ subsets: ['latin'], weight: ['400', '500', '700'], display: 'swap' });
export const fontOswald = Oswald({ subsets: ['latin'], weight: ['400', '500', '700'], display: 'swap' });
export const fontVibes = Great_Vibes({ subsets: ['latin'], weight: '400', display: 'swap' });
