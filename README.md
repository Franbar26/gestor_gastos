# Gastos en familia

App web (responsive) para llevar el control de gastos familiares.

## Qué incluye
- Ingreso mensual único (por mes).
- Carga de gastos por integrante (5 integrantes, nombres editables).
- Categorías fijas: Comida, Servicios, Transporte, Salud, Educación, Hogar, Ocio, Otros.
- Resumen del mes: ingreso / gastado / disponible + gasto por integrante y por categoría.
- Historial por mes.
- Comparación de categorías a lo largo de los meses (gráfico + tabla).
- Acceso simple con código familiar + selección de "quién sos" (sin email/contraseña).

## Cómo correrlo
```bash
npm install
npm run dev
```
Abrir el link que muestra Vite (ej. http://localhost:5173).

Para build de producción:
```bash
npm run build
npm run preview
```

## Nota importante (sincronización)
Esta versión guarda los datos en el **navegador de cada dispositivo** (localStorage). Eso significa que:
- funciona perfecto para probar y para uso en un solo dispositivo,
- **no sincroniza** entre distintos celulares/PC todavía.

Para que los 5 integrantes carguen gastos y todos vean lo mismo en cualquier dispositivo, el siguiente paso es conectar una base compartida (recomendado: **Supabase**). La estructura de datos de la app ya está preparada para ese paso.

## Acceso
- Código familiar inicial: `1234` (se puede cambiar en Ajustes).
