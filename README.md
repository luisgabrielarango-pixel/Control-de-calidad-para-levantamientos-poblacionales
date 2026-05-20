# Taller 1 - Gestión y análisis de encuestas

Aplicación web en React + Vite para capturar, validar, consolidar y analizar encuestas poblacionales.

## Funcionalidades

- Formulario de captura sin datos sensibles como documento o fecha de expedición.
- Validación de ciudad contra departamento.
- Validación de fechas en formato estándar `AAAA-MM-DD`.
- Clasificación automática por grupos etarios: `18-24`, `25-35`, `36-55` y `56+`.
- Base inicial con 20 registros ficticios.
- Métricas por ciudad, departamento, escolaridad, fecha de captura, jornada y encuestador.
- Tabla dinámica de escolaridad por ciudad, departamento y grupo etario.
- Exportación en `.txt`, `.csv` y `.xlsx`.

## Ejecutar

```bash
npm install
npm run dev
```

## Construir

```bash
npm run build
```
