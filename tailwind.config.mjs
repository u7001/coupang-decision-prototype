import { tailwindConfig } from '@storefront-ui/react/tailwind-config';
export default {
  presets: [tailwindConfig],
  content: [
    './src/**/*.{mjs,js}',
    './dist/shop.js',
    './node_modules/@storefront-ui/react/dist/**/*.{mjs,js}'
  ],
  corePlugins: { preflight: false },
};
