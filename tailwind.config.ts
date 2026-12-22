import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: { 50:"#eef4fb",100:"#d7e5f4",600:"#14406e",700:"#0d3159",800:"#082544",900:"#051a30" },
        brand: { 50:"#fff3ea",100:"#ffe3cf",400:"#ff8a3d",500:"#ff6a00",600:"#e85d00" },
      },
      fontFamily: { sans: ["Inter","system-ui","-apple-system","Segoe UI","Roboto","sans-serif"] },
      boxShadow: { card: "0 10px 30px rgba(8,37,68,.10)", glow: "0 18px 45px rgba(255,106,0,.28)" },
    },
  },
  plugins: [],
};
export default config;
