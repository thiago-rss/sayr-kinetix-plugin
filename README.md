# Sayr Kinetix

Instrumento gerativo de física gravitacional, síntese microtonal 24-TET e arte abstrata cinética desenvolvido em **JUCE 8 (C++20 + WebView)** para macOS (**Standalone**, **Audio Unit** e **VST3**).

## Recursos Principais

- **Três camadas físicas simultâneas:** Pêndulos acoplados (até 4 cadeias com 2 a 5 elos), Órbitas gravitacionais (1 a 8 corpos) e Partículas colisionais (2 a 24 corpos), combináveis livremente ou isoladas.
- **Três motores de síntese em C++20:**
  - **Corda (Karplus-Strong):** linha de atraso física excitada com ruído filtrado e amortecimento dinâmico.
  - **FM:** síntese expressiva de 2 operadores com razão inarmônica metálica.
  - **Pad:** três osciladores (duas dentes-de-serra desafinadas + sub senoidal) com filtro SVF ressonante.
- **Espaço e modulação:** Delay stereo ping-pong + Reverb FDN Householder de 4 canais modulados pela energia cinética, posição e velocidade dos corpos.
- **Afinação microtonal 24-TET:** 7 escalas universais (Pentatônica, Cromática, Dórica e 4 sistemas de quartos de tom 24-TET) com escolha da nota fundamental.
- **12 Artefatos Físicos:** presets completos cobrindo pêndulos microtonais, drones orbitais, câmaras percussivas, vórtices e colisores híbridos.
- **Palco Abstrato Full-Bleed:** pintura mineral em poças orgânicas, núcleo gravitacional inspirado em *O Problema dos Três Corpos* (alternando entre **Era Estável**, **Sizígia** e **Era Caótica**) e zonas tonais de alto destaque com metamorfose pseudo-aleatória entre 6 arquétipos abstratos.

## Instalação Rápida (macOS Apple Silicon)

1. Baixe e descompacte o arquivo `Sayr-Kinetix-v1.0.0-macOS-arm64.zip`.
2. Clique duas vezes em **`Instalar-Sayr-Kinetix.command`** (ou rode no Terminal). O script copia automaticamente:
   - `Sayr Kinetix.component` para `~/Library/Audio/Plug-Ins/Components/`
   - `Sayr Kinetix.vst3` para `~/Library/Audio/Plug-Ins/VST3/`
   - Remove atributos de quarentena e abre o aplicativo Standalone `Sayr Kinetix.app`.

## Compilação Local

Requisitos: macOS 13+, Xcode Command Line Tools, CMake 3.22+, Ninja e JUCE 8.

```bash
git clone --depth 1 --branch 8.0.6 https://github.com/juce-framework/JUCE.git third_party/JUCE
cmake -B build -G Ninja -DCMAKE_BUILD_TYPE=Release
cmake --build build --config Release --target SayrKinetix_Standalone SayrKinetix_AU SayrKinetix_VST3 -j 8
```

## Licença

MIT — Sayr Audio Labs.
