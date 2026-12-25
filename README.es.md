# Loopuff

[简体中文](README.zh.md) · [繁體中文](README.zh-Hant.md) · [English](README.md) · [Deutsch](README.de.md) · [Español](README.es.md) · [Français](README.fr.md) · [Tiếng Việt](README.vi.md) · [Русский](README.ru.md) · [Українська](README.uk.md) · [العربية](README.ar.md) · [日本語](README.ja.md) · [한국어](README.ko.md)

Aprende programación y Tolang jugando.

Lee código, predice el resultado, modifica el programa y resuelve problemas nuevos sin una plantilla.

[shixilin.com/games/loopuff](https://shixilin.com/games/loopuff/es/)

[La cámara estelar](https://shixilin.com/games/loopuff/es/play/vault/) incluye tres mecanismos conectados. Abre cerrojos con cálculos, prueba nombres y envía señales en orden. Puedes volver a jugar con pistas nuevas; se guardan tu código y tres sellos.

[Despacho del puerto estelar](https://shixilin.com/games/loopuff/es/play/dispatch/): Dirige la carga con condiciones, bucles, funciones y mensajes que cooperan. Cada ronda nueva trae nuevos datos de despacho.

[Infiltración en el banco](https://shixilin.com/games/loopuff/es/play/heist/): Escribe una estrategia que interprete a la patrulla y saque el maletín. Cada decisión cambia una partida continua.

## Código actual

Trece misiones abarcan los fundamentos de programación, las condiciones, los bucles, las funciones y las respuestas en Tolang, y después los mensajes y la recepción conjunta. Cada misión incluye actividades de predicción, explicación y modificación, además de una tarea independiente; en las cuatro primeras también se escribe un programa corto desde un editor vacío. El curso y la interfaz están disponibles en 11 idiomas. Los programas se ejecutan localmente en un intérprete didáctico con límites de funcionamiento y ejecución, no en el compilador completo de Tolang ni en TVM. Las tareas independientes comprueban la salida real y el uso de los conceptos solicitados que contribuyen a producirla; la velocidad al escribir no afecta a las calificaciones.

Los retos de programación se evalúan sobre 100 puntos según la ejecución, la salida y los requisitos. Puedes corregir y reenviar; la velocidad al escribir y la coincidencia con el ejemplo no cuentan.

En la cuarta misión, la salida del programa decide cuántas casillas avanza la serpiente. Ejecuta el código, mira dónde se detiene y cambia el cálculo hasta que llegue a la fruta.

## Desarrollo

```sh
npm test
npm run build
npm run dev
```

## Normas de idioma

La interfaz, las lecciones, las preguntas, las pistas y los errores usan el idioma elegido. Los nombres chinos son 环灵 y 環靈; los demás idiomas usan Loopuff. Los identificadores y símbolos del código no se traducen. El texto árabe va de derecha a izquierda; el código, de izquierda a derecha.

## Licencia

[PolyForm Noncommercial 1.0.0](LICENSE)

PolyForm Noncommercial 1.0.0. El uso comercial requiere autorización escrita por separado.

Creado por Shixi Lin.
