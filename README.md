# Asteroids

Clon del clásico arcade **Asteroids** implementado en canvas HTML5 puro, sin dependencias ni bundler.

## Descripción

Nave espacial en un campo de asteroides con envolvimiento de bordes (el espacio es toroidal). Destruye asteroides para sumar puntos: los grandes se parten en medianos, los medianos en pequeños. Al destruir asteroides pueden aparecer los power-ups de velocidad, escudo y triple disparo. También aparecen estrellas fugaces: asteroides especiales rápidos que desaparecen con el tiempo.

## Tecnologías

- **HTML5 Canvas** — renderizado 2D
- **JavaScript (ES6+)** — lógica del juego en un solo archivo `game.js`
- Sin frameworks, sin bundler, sin dependencias

## Cómo correr

Abre `index.html` directamente en el navegador (doble clic), o usa un servidor local:

```bash
npx serve .
```

Luego visita `http://localhost:3000`.

## Controles

| Tecla     | Acción     |
| --------- | ---------- |
| `←` `→`   | Rotar nave |
| `↑`       | Propulsar  |
| `Espacio` | Disparar   |
| `C`       | Cambiar nave |

## Puntuación

| Asteroide | Puntos |
| --------- | ------ |
| Grande    | 20     |
| Mediano   | 50     |
| Pequeño   | 100    |

## Características

- 3 vidas con invencibilidad temporal al reaparecer (parpadeo)
- Asteroides se parten en fragmentos más pequeños al ser destruidos
- Partículas de explosión al destruir asteroides
- Power-up **Velocidad** (`V`): al destruir un asteroide puede aparecer (15% de probabilidad, repartida a partes iguales entre los tres power-ups); al recogerlo, la nave se mueve y gira al doble de velocidad durante 5 segundos, con indicador en HUD
- Power-up **Escudo** (`E`): aparece con la misma probabilidad; al recogerlo, la nave queda rodeada por un anillo azul durante 5 segundos. Los asteroides que la toquen son absorbidos y desaparecen sin dividirse ni otorgar puntos, y la nave no pierde vidas. El escudo se reinicia al morir o al cambiar de nivel, y se muestra un contador en el HUD
- Power-up **Triple** (`3`): comparte la probabilidad de aparición de los otros power-ups; al recogerlo, cada disparo lanza 3 balas en abanico (una al frente y dos desviadas) de color cian durante 5 segundos, con cuenta atrás en el HUD
- **Estrella fugaz**: asteroide especial que aparece cada cierto tiempo desde un borde, se mueve rápido, tiene estela, desaparece con el tiempo o al salir de pantalla, otorga puntos bonus y no se divide
- **Naves seleccionables**: 5 diseños (CLÁSICA, CAZA, NEÓN, FANTASMA y TITÁN) que se cambian con `C` en cualquier momento; el color del propulsor y los iconos de vidas siguen la nave elegida, que se recuerda entre recargas mediante `localStorage`
- **Nave TITÁN**: nave morada dos veces más grande que las demás. Su mayor tamaño también amplía su área de colisión y, mientras está seleccionada, otorga el doble de puntos por cada asteroide destruido
