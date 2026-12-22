// Lo que la ciudad y el servidor comparten: el inventario y los carros que se pueden manejar.
export const OBJETOS = {   // cada = milisegundos entre tiros
  paraguas: { nombre: 'Paraguas' },
  pistola: { nombre: 'Pistola', dano: 34, cada: 260 },
  ak: { nombre: 'AK-47', dano: 26, cada: 105, auto: true },
  escopeta: { nombre: 'Escopeta', dano: 100, cada: 850 },
  mini: { nombre: 'Minigun', dano: 18, cada: 90, auto: true },
};
export const CARROS = [{ nombre: 'Rosso 430', color: 0xb3221f }];
