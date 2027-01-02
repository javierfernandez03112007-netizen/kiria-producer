# Plan de la escena — «¡Con su cabeza dentro!» (ascensores)

Un bloque de cuatro plantas al que le han puesto el ascensor POR FUERA: una torre de acero y cristal en la esquina, sobre la acera de la avenida. Así el dron ve el hueco entero, como una casa de muñecas: a la izquierda, los rellanos abiertos con sus puertas de ascensor; a la derecha, el cristal con la cabina iluminada y gente dentro; arriba del todo, el cuarto de máquinas abierto. De día, con el sol bajo.

## El mapa (sitios.js manda)
La pared de los rellanos es el plano x = 30 (mira a −X, al solar: desde ahí vuela el dron). Rellanos en voladizo x 28,45…30, z −6,2…0. Torre x 28,20…29,95, z 0,12…1,92. La puerta de cada planta está en la cara de la torre que mira a −Z (a la izquierda). Suelos: bajo 0,10 · 1.º 4,30 · 2.º 7,25 · 3.º 10,20 · 4.º 13,15 · cuarto de máquinas 16,10. La oferta, en la pared lisa (z −13…−6,8).

## Qué pasa (estado.js manda)
1. «¡Ese ascensor va a BAJAR… con su CABEZA dentro!» Planta 3. ÉL (un vecino en pijama) tiene medio cuerpo dentro del hueco, mirando hacia ABAJO a ver dónde está el ascensor. Lo tiene encima: la cabina baja con dos vecinos dentro, que golpean el cristal. ELLA corre, lo coge del cuello del pijama y lo saca; la cabina pasa por donde estaba su cabeza. No le pasa nada a nadie.
2. «¿No estaba PARADO? Parado, sí. APAGADO… no.» La cabina se queda quieta entre dos plantas; el dron sube por los cables hasta el motor, que sigue con la luz roja.
3. «corta el MOTOR. Solo el motor: los de dentro quieren LUZ.» El compañero baja la palanca grande (MOTOR): se apaga la roja y se para la polea. La otra (LUZ CABINA) ni la toca: abajo, la cabina sigue encendida y los de dentro saludan.
4. «Y BLOQUÉALO… que siempre hay un LISTO que lo vuelve a dar.» Candado. El mismo vecino llega y va a darle a la palanca: no se mueve, y el compañero le dice que no con el dedo.
5. «Desde ABAJO del todo: abre, mira dónde está… y CIERRA.» El dron se tira por la torre hasta el suelo. El compañero abre la puerta de abajo, mira hacia arriba con la linterna (sin meter la cabeza) y cierra.
6. «Luego, a la planta de ARRIBA. Y antes de moverla… ¡TODAS las puertas, cerradas!» Ella, en el 4.º, encima de la cabina. Las luces de las puertas se ponen verdes una a una; las dos que estaban abiertas se cierran.
7. «Y hablando entre vosotros TODO el rato.» La emisora: ondas entre el de abajo y la de arriba.
8. «Ojo: se ha parado a un PALMO del tercero. ¿A qué planta vas TÚ? ¡Comenta!» La cabina baja y se queda a un palmo del suelo del 3.º. ¿3.º o 4.º?
9. La oferta: la lona cae por la pared. 10. La vuelta: el vecino ya está otra vez con la cabeza dentro.

## Módulos
ciudad.js (con el edificio dentro: edificio.js) · torre.js (acero, cristal, puertas, luces) · cabina.js (cabina, cables, contrapeso) · maquinas.js (motor, cuadro, candado) · vecino.js (él) · bombera.js (ella) · companero.js (él, el del cuarto de máquinas y el de abajo) · dentro.js (los dos de la cabina) · lona.js · rotulos.js · camara.js · contacto.js
