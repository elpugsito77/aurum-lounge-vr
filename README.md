# Aurum Lounge VR

Casino de juego en realidad virtual, hecho con three.js y WebXR. También se juega en la computadora.
Todo es dinero de juego: no se compra, no se vende y no se cobra nada.

- **Casino:** Texas Hold'em, craps, ruleta, blackjack y tragamonedas, con caja, bar, boutique y espejo.
- **Ciudad:** café, hotel, azotea, peatones con historia y un carro para manejar.
- **Estudio ragdoll:** pones muñecos y objetos, decides qué hace cada uno y dices ¡Acción!
- **Música:** reproductor oficial de Spotify con tus propias listas.

## Correrlo

```
npm install
npm start
```

Abre http://localhost:8787. `npm test` prueba las reglas, los pagos y las salas.

## Partes

- `docs/`: la página, sin compilar. `docs/comun/` tiene las reglas, que usan igual el navegador y el servidor.
- `servidor/`: salas en línea para Node o para Cloudflare Workers con Durable Objects.

## Créditos

Las manos parten de los modelos de [WebXR Input Profiles](https://github.com/immersive-web/webxr-input-profiles) (licencia MIT, en `docs/modelos/LICENCIA.txt`).
