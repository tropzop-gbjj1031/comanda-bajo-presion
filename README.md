# La comanda bajo presión

Actividad web interactiva para reflexionar sobre cómo se relacionan la **memoria** (proceso básico), la **emoción** (proceso activador) y el **pensamiento** (proceso superior). Funciona en celular y computador, sin registro.

## Cómo se juega

1. Mira la comanda durante 20 segundos, sin anotar ni tomar foto.
2. Cuando se oculte, responde de memoria.
3. La ronda 1 es en calma; la ronda 2 tiene cronómetro sonando y reclamos en audio (con texto en pantalla).
4. Al final compara las dos rondas: platos recordados, aciertos, tensión y la decisión bajo presión.

Dura unos 3 minutos. Es mejor con sonido.

## Aviso

Es una actividad para reflexionar. **No es una medición científica ni un diagnóstico**: las dos comandas son distintas y la práctica de la primera ronda influye en la segunda.

## Privacidad

El juego no pide datos personales, no usa cookies ni analítica y no guarda ni envía las respuestas. El botón «Copiar mi resultado» solo copia el texto al portapapeles de quien juega. El servicio donde se aloje la página puede registrar datos técnicos de las visitas (por ejemplo, la dirección IP).

## Sonido

- Voces **sintéticas** generadas con el modelo Supertonic-3 mediante VoiceStudio. No imitan ni clonan a ninguna persona.
- Ambiente de cocina de la ronda 2: fragmento del video «[FREE] Sonido de cocina de restaurante de comida rápida | Efecto de sonido», presentado por su autor como efecto gratuito. Los derechos son de su autor.
- Efectos (reloj, timbre, papel) creados en el navegador con Web Audio.

## Probar en el computador

```
python -m http.server 8000
```

Luego abre `http://localhost:8000`. Abrir `index.html` con doble clic no carga las voces.
