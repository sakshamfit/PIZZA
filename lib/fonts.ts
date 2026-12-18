// The two brand faces, kept in this repo and served from this site (no request to Google at build or page load, no font swap jump).
import localFont from 'next/font/local';

export const bebas = localFont({ src: './fonts/BebasNeue-latin.woff2', weight: '400', style: 'normal', display: 'swap', variable: '--font-bebas', fallback: ['Impact', 'Arial Narrow', 'sans-serif'] });
export const inter = localFont({ src: './fonts/Inter-latin.woff2', weight: '400 700', style: 'normal', display: 'swap', variable: '--font-inter', fallback: ['system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Arial', 'sans-serif'] });
export const fontVars = `${bebas.variable} ${inter.variable}`;
