# Onirik · Valle 04

## Descargar y jugar

1. En GitHub, pulsa **Code → Download ZIP**.
2. Extrae todo el ZIP. En Windows, usa **Extraer todo**.
3. Dentro de la carpeta extraída, abre **index.html** con doble clic en Chrome o Edge.
4. Elige **Jugar en solitario** o **Cooperativo**. Pulsa **Esc** para pausar.

Mantén las carpetas assets, src y styles junto a index.html. El juego se abre directamente desde el disco. Para jugar por código necesitas conexión a Internet.

## Probar con tres jugadores

Cada persona descarga la misma versión y abre su propia copia de index.html. En **Cooperativo**, escriban sus apodos. Una persona elige **Crear sala** y comparte el código de diez caracteres con las otras dos. Cada invitado pulsa **Unirme** con ese código. Cuando el indicador muestre **3/3**, todos deben pulsar **Continuar**. El anfitrión debe mantener abierta la pestaña.

PeerJS gestiona el encuentro por código y WebRTC transmite la partida. El modo manual permite intercambiar una oferta y una respuesta por invitado. Algunas redes requieren un servidor TURN, que no está incluido.

## Organización

Los scripts clásicos diferidos se cargan en el orden de index.html y comparten el ámbito global. Esto permite abrir el juego desde el explorador de archivos sin servidor ni compilación.

- src/core contiene el arranque, el tiempo y la simulación.
- src/world contiene el terreno, el bosque, el enemigo, el ciclo solar y la visibilidad.
- src/player contiene los controles, la cámara, la mira, el combate y los módulos.
- src/render contiene WebGL, los modelos, la cinemática y la vista 2D de respaldo.
- src/ui contiene los menús, el taller y el mapa.
- src/audio contiene la mezcla y síntesis de sonido.
- assets/audio contiene las muestras de Kenney Impact Sounds. La licencia CC0 está en licenses/Kenney-License.txt.
- src/network contiene el estado compartido y WebRTC.
- styles contiene la interfaz y los menús.

Con Node.js moderno, ejecuta `node --test tests/game.test.cjs` dentro de esta carpeta para comprobar la carga, la simulación, el combate y la conexión simulada de tres jugadores.
