import { fontAnton, fontCormorant, fontJost, fontLora, fontMontserrat, fontOswald, fontPlayfair, fontPoppins, fontScript, fontVibes } from '@/lib/cardFonts';

/** The font choices customers get for button text, as the class that applies each one. */
export const TEXT_FONT_CLASS: Record<string, string> = {
    serif: fontCormorant.className, sans: fontJost.className, script: fontScript.className, display: fontPlayfair.className, lora: fontLora.className,
    montserrat: fontMontserrat.className, poppins: fontPoppins.className, oswald: fontOswald.className, anton: fontAnton.className, vibes: fontVibes.className,
};
