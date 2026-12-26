# kid-pomodoro

**Ayudá a tu hijo a esperar mientras trabajás en casa.**

Es un reloj de dibujos para niños que todavía no leen la hora. Cada dibujo es un ratito de espera: cuando pasa, se pone
gris. Los verdes son el momento de jugar juntos. Tu hijo mira, cuenta cuántos dibujos faltan y vuelve a sus juguetes.

<img src="docs/screenshots/work.png" alt="Cinco dibujos en fila: dos grises, el tercero con borde negro y el último verde con una bola" width="600">

## Cómo funciona

1. **Empezá la espera.** Mantené presionado el dibujo de la pantalla de inicio por 5 segundos y elegí un tiempo, por
   ejemplo "20 y jugamos 5".
2. **Trabajá tranquilo.** El dibujo con borde negro es el de ahora. Los grises ya pasaron.
3. **Pantalla verde: "¡A jugar!".** Terminó la espera. Se queda así hasta que llegués y mantengás presionado el botón, así
   que si una reunión se alarga, tu hijo no pierde tiempo de juego.
4. **Pantalla celeste: "Ya jugamos".** Terminó el juego. Mantené presionado el botón cuando estén listos para otra espera.

<img src="docs/screenshots/ready.png" alt="Pantalla verde con una bola, el texto ¡A jugar! y el botón para empezar" width="420"> <img src="docs/screenshots/done.png" alt="Pantalla celeste con un sol, el texto Ya jugamos y el botón para empezar" width="420">

## El menú para adultos

Mantené presionado el primer dibujo por 5 segundos, aunque ya esté gris. En las pantallas verde y celeste, mantené
presionado el dibujo grande. El menú se cierra solo después de 15 segundos sin tocarlo.

<img src="docs/screenshots/panel.png" alt="Menú con botones para pasar de etapa, pausar, reiniciar, detener y cambiar los tiempos" width="600">

- **Pasar a la siguiente etapa, pausar, reiniciar o detener todo**, al instante. En pausa, el borde del dibujo se ve punteado.
- **Cambiar los tiempos** de espera (hasta 300 minutos) y de juego (hasta 60), y cuántas vueltas se ven (hasta 4). Tocá "Guardar tiempos" para aplicarlos.
- **El tiempo que ya pasó cuenta.** Si pasás de 5 a 10 minutos y ya van 3, faltan 7. Si acortás la espera a menos de lo que
  ya pasó, queda 1 minuto para que podás dejar la tableta en su lugar.

## Es aburrido a propósito

No tiene sonidos, números, premios ni personajes, y no reacciona cuando un niño lo toca. Así lo mira un momento y sigue
jugando. Como no suena, revisá la pantalla de vez en cuando.

Si cerrás la página, el tiempo sigue corriendo y al volver aparece donde corresponde. Cada teléfono o tableta lleva su propia espera, y nada sale del aparato.

## En una tableta fija

1. Abrí la página y dejá la tableta conectada al cargador, donde se vea pero no se alcance.
2. Activá la fijación de pantalla en los ajustes de seguridad de Android, con PIN para salir, y fijá el navegador.
3. En las opciones de desarrollador, activá "Permanecer activo" para que la pantalla no se apague mientras carga.
4. Apagá las notificaciones y bajá el volumen a cero.

## Con los dibujos de tu hijo

Poné tu propia copia de la página en un servidor, guardá las fotos de los dibujos en una carpeta `drawings/` y agregalas en
`config.js`. Ahí también están los tiempos del menú. Si una foto no carga, aparece una figura simple.

## Licencia

MIT, ver [LICENSE](LICENSE). Cómo se hizo: [PROMPT.md](PROMPT.md) (en inglés). Para programar: [DEVELOPING.md](DEVELOPING.md)
(en inglés).
