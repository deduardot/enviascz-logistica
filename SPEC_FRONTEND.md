# Especificación Técnica — Frontend EnviaSCZ (React + Vite + Tailwind CSS v4)

## Propósito y Dominio
SPA desacoplada para la gestión general de encomiendas en Bolivia (empresas, comercios y personas naturales). NO incluir referencias a redes sociales específicas ni nombres de patrones de diseño en la interfaz o archivos.

## Stack y Configuración Obligatoria
- React + Vite + Tailwind CSS v4 (`@tailwindcss/vite`), React Router DOM, Axios, `lucide-react`, `qrcode.react`.
- **Tailwind v4 + Modo Oscuro:** Configurar `tailwindcss()` en `vite.config.js`. En `src/index.css` usar obligatoriamente:
  ```css
  @import "tailwindcss";
  @custom-variant dark (&:where(.dark, .dark *));